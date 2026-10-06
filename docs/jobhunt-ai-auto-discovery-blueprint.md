# JobHunt AI — Auto Discovery, Scoring & Semi-Auto Apply Module

> Blueprint for Cline / Codex / Antigravity. Build ONE milestone at a time, commit after each, and never skip Phase 0.

---

## 0. Goal

Add a module to the existing **JobHunt AI** app that:

1. **Discovers** jobs automatically from multiple sources.
2. **Filters + scores** each job against the user's profile using the user's own evaluation framework (stack match, location/visa eligibility, experience gap, language requirements).
3. **Tailors** resume emphasis + cover note per job — honestly, never fabricating.
4. **Queues** matches for human review, then **assists applying** using the user's own logged-in browser session.
5. **Tracks** everything and updates status from Gmail.

### Non-negotiable principles

- **Semi-automation, not blind spam.** Default = human reviews and clicks Submit. Full auto only for low-risk ATS forms and only behind an explicit per-source flag.
- **Honesty guardrail.** Tailoring may reorder/emphasize real experience. It must never invent employers, titles, dates, skills, or metrics. Candidate discloses real location upfront.
- **No credential storage.** Never store job-platform passwords. Use the user's existing browser session (extension) or official OAuth only.
- **Free-tier first.** LLM calls go through a provider router (Groq → Gemini Flash → Cerebras/OpenRouter). Claude API is optional and only for tailoring.
- **Respect platform ToS.** No scraping of LinkedIn/Indeed pages. Use public ATS endpoints, RSS, official APIs, and email alerts.
- **Quality over volume.** Hard daily cap on applications (default 10).

---

## 1. Phase 0 — Audit the existing codebase (DO FIRST)

Before writing code, produce `docs/AUDIT.md` answering:

- Framework, folder layout, DB + ORM, auth method, deployment target.
- Where these already live (reuse, don't rebuild):
  - Cover letter generation
  - Gmail integration (OAuth scopes, token storage, sync jobs)
  - Browser extension (manifest version, content scripts, messaging with the app)
  - Recruiter contacts manager
  - Interview prep
- Existing LLM client code and env variables.
- Existing tables/models that overlap with: `jobs`, `applications`, `profiles`.

**Reuse map (expected):**

| New need | Reuse from existing |
|---|---|
| Tailored cover note | existing cover letter generator (add JD-aware + honesty guard) |
| Status updates from email | existing Gmail integration |
| Form autofill on ATS pages | existing browser extension |
| Outreach to hiring manager | existing recruiter contacts manager |
| Prep for shortlisted jobs | existing interview prep |

If an overlap exists, **extend the model with migrations**; do not create duplicate tables.

---

## 1.5 Status Report & No-Repeat Protocol (MANDATORY, right after Phase 0)

Parts of this blueprint may **already exist** in the codebase, and several LLM provider keys are **already wired into existing features**. The agent must NOT rebuild, duplicate, or silently replace anything that already works.

### Rules

1. **Check before you build.** For every milestone (M1–M10) and every item in sections 3–12, search the repo first.
2. **Classify each item** as one of:
   - `DONE` — works and is used. **Do not touch. Do not repeat.**
   - `PARTIAL` — some of it exists. Build **only the missing gap**, reusing the existing code.
   - `MISSING` — build it.
   - `DUPLICATE` — the same thing exists in two places. **Report it only. Do not merge or delete without user approval.**
3. **Report first, build later.** Produce `docs/STATUS_REPORT.md` and **STOP**. Wait for the user's approval before writing any feature code.
4. **Never print, log, or commit secret values.** Report only env variable *names* and where they are used. Confirm `.env*` is in `.gitignore`.
5. **No silent refactors.** If an existing feature uses a provider client directly (e.g. its own Groq/Gemini call), leave it as is. Propose migrating it to the shared router as a separate, optional task.

### `docs/STATUS_REPORT.md` — required format

**A. Milestone status**

| Item | Status (DONE / PARTIAL / MISSING / DUPLICATE) | Evidence (file paths, functions) | What is left to do |
|---|---|---|---|

**B. API / provider inventory** (one row per provider; list every env var name found, including duplicates such as `GROQ_API_KEY` and `GROQ_API_KEY_2`)

| Provider | Env var name(s) found | Used by which feature(s) (file paths) | Own client wrapper or shared? | Duplicate usage? | Notes (errors, hard-coded model names, no fallback, etc.) |
|---|---|---|---|---|---|

**C. Findings**
- Features that call a provider directly with no fallback.
- Hard-coded model names that may be outdated.
- Places where keys or PII may leak into logs or prompts.
- Anything already built that overlaps with this blueprint.

**D. Proposed plan** — only the PARTIAL/MISSING work, in milestone order, with an effort estimate. Ask the user to approve or change it.

---

## 2. Architecture

```
Sources ──► Fetch ──► Normalize ──► Dedupe ──► Hard Filter ──► LLM Score
                                                                  │
                      Review Queue ◄── Tailor (resume + note) ◄───┘ (score ≥ threshold)
                           │
                  User approves ──► Extension autofill ──► User clicks Submit
                           │
                      Tracker ◄── Gmail sync (status updates)
```

Run discovery on a schedule (Vercel Cron or GitHub Actions — both free): every 6 hours.

---

## 3. Data model (adapt names to the existing schema)

```sql
-- master profile: single source of truth for honesty guard
profile_master (
  id, user_id,
  summary text,
  skills jsonb,            -- [{name, years, level}]
  experience jsonb,        -- [{company, title, start, end, bullets[]}]
  projects jsonb,
  languages jsonb,
  location text,           -- real location, disclosed upfront
  visa_notes text,
  salary_expectation jsonb,
  notice_period_days int
)

job_sources ( id, type, config jsonb, enabled bool, last_run_at )
-- type: greenhouse | lever | ashby | rss | remoteok | gmail_alert

jobs (
  id, source_id, external_id, url, company, title, location,
  remote_type, description text, posted_at, fetched_at,
  fingerprint text UNIQUE      -- hash(company|title|location) for dedupe
)

job_scores (
  id, job_id, user_id, hard_filter_pass bool, reject_reason text,
  score int, breakdown jsonb, reasoning text, model text, created_at
)

applications (
  id, job_id, user_id,
  status text,    -- queued | approved | applied | viewed | interview | rejected | offer | skipped
  tailored_note text, resume_variant jsonb,
  applied_at, followup_at, notes
)

provider_usage ( provider, date, request_count, token_count )  -- for free-tier budgeting
```

---

## 4. Job sources

Prefer sources that are public and stable. **Verify each endpoint is still live before relying on it.**

| Source | How |
|---|---|
| Greenhouse | `https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs?content=true` |
| Lever | `https://api.lever.co/v0/postings/{company}?mode=json` |
| Ashby | `https://api.ashbyhq.com/posting-api/job-board/{board_name}` |
| RemoteOK | public JSON feed (keep their attribution requirement) |
| We Work Remotely | RSS feeds |
| LinkedIn / Indeed alerts | parse **alert emails** via existing Gmail integration (no page scraping) |

Config lives in `job_sources.config`, e.g. a list of company board tokens the user cares about. Start with 30–50 target companies.

Each fetcher implements:

```ts
interface JobFetcher {
  type: string;
  fetch(config: unknown): Promise<RawJob[]>;
}
```

Normalize into one `NormalizedJob` shape, compute `fingerprint`, upsert (skip if exists).

---

## 5. Hard filters (pure code, no LLM)

Run before any LLM call to save quota. Reject with a stored `reject_reason`:

- Location/visa mismatch (e.g. "US only", "must be authorized to work in…", no remote-international).
- Experience requirement far above candidate (e.g. "8+ years" when candidate has 2–3).
- Language requirement the candidate lacks.
- Stack has zero overlap with candidate skills.
- Salary clearly below the candidate's floor (only when stated).
- Blocklisted companies, stale posts (> 30 days).

Keep rules in a config file so the user can tweak without code changes.

---

## 6. LLM provider router

### 6.1 Providers the user already has keys for

The project's `.env` already contains keys for the providers below. **Use these. Do not add new providers** unless the user asks. Exact env var names must come from the repo audit (section 1.5), not from guesses.

| Provider | Role in this module | Caveats the agent must respect |
|---|---|---|
| Groq (Llama 3.3 70B) | **Tier 1** — bulk JD scoring | Free, fast. Respect per-model RPM/RPD limits shown in the Groq console |
| Google Gemini (Flash) | **Tier 1** — scoring + embeddings | Free, but limits are only visible in AI Studio and change often. Use Flash models only |
| Cerebras | **Tier 1** — scoring fallback | Very fast; limits may be undocumented, so read them from the console |
| OpenRouter | **Tier 2** — fallback, free model variants | Daily cap on free models is small; availability not guaranteed |
| SambaNova | **Tier 2** — fallback | Check current free/trial status before depending on it |
| Cohere | **Tier 3** — embeddings / rerank only | The free key is a trial key with a monthly call cap. Its terms may restrict production/commercial use, so verify before using it in the live SaaS |
| Together AI | **Tier 3** — optional | Credit-based, will run out. Treat as a bonus, never as a dependency |
| Hugging Face Inference | **Tier 3** — optional | Very small free credit. Use only for light tasks |
| DeepSeek, Kimi/Moonshot, GLM/Zhipu | **Tier 4** — optional quality fallback for tailoring | Usually pay-per-use or balance-based. Use only if the key has balance, and check their data/privacy terms before sending any candidate data |

### 6.2 Routing rules

- **Scoring (high volume):** Tier 1 → Tier 2 only. Never burn Tier 3/4 on bulk scoring.
- **Tailoring (low volume, quality matters):** best available of Tier 1 → Tier 4, user's choice via config.
- **Embeddings:** use embeddings to pre-rank jobs against the profile **before** any LLM call, so only the top candidates get scored. Use Gemini embeddings first, Cohere/HF as fallback.
- **Multiple keys per provider:** if the same provider has two keys, check first whether they belong to the same account. Keys from the same account share one quota, so rotating them gives no benefit. Do **not** build rotation across multiple free accounts to bypass limits; that can violate provider terms. Rotate across **providers** instead.
- **Per-feature isolation:** the router must not change how existing features call their providers (see 1.5 rule 5).
- **Budget guard:** track usage per provider per day (`provider_usage`) and stop at ~80% of the limit read from config.

### 6.3 Router sketch

All providers expose OpenAI-compatible endpoints (verify per provider). Build one router with fallback on 429/5xx. The array below is **illustrative only**; build it from the inventory in `STATUS_REPORT.md`:

```ts
type Provider = { name: string; baseURL: string; apiKey: string; model: string; dailyBudget: number };

const providers: Provider[] = [
  { name: "groq",   baseURL: "https://api.groq.com/openai/v1", apiKey: process.env.GROQ_API_KEY!, model: "<current-groq-model>", dailyBudget: 10000 },
  { name: "gemini", baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/", apiKey: process.env.GEMINI_API_KEY!, model: "<current-flash-model>", dailyBudget: 1000 },
  { name: "openrouter", baseURL: "https://openrouter.ai/api/v1", apiKey: process.env.OPENROUTER_API_KEY!, model: "<free-model-id>", dailyBudget: 40 },
];

async function llmJSON<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
  for (const p of providers) {
    if (await overBudget(p)) continue;
    try {
      const out = await callOpenAICompatible(p, prompt);   // ask for JSON only
      return schema.parse(JSON.parse(stripFences(out)));   // validate with Zod
    } catch (e) {
      if (isRateLimit(e) || isServerError(e)) continue;    // next provider
      if (e instanceof SyntaxError || e instanceof ZodError) continue; // retry on next provider
      throw e;
    }
  }
  throw new Error("All providers exhausted");
}
```

Notes:
- Model names and limits change often → keep them in env/config, never hard-code.
- Log every call to `provider_usage` and stop at ~80% of the known daily cap.
- Free tiers may use data for training → **strip PII** (phone, address, email, links) from anything sent. Send only skills + experience summary.

---

## 7. Scoring

### Output schema (Zod)

```ts
const ScoreSchema = z.object({
  score: z.number().min(0).max(100),
  breakdown: z.object({
    stack_match: z.number().min(0).max(100),
    location_visa: z.number().min(0).max(100),
    experience_fit: z.number().min(0).max(100),
    language_fit: z.number().min(0).max(100),
  }),
  missing_skills: z.array(z.string()),
  red_flags: z.array(z.string()),
  reasoning: z.string().max(600),
  recommend_apply: z.boolean(),
});
```

### Prompt skeleton

```
You are screening a job for a candidate. Be strict and honest.
Return ONLY valid JSON matching the schema. No markdown.

CANDIDATE (summary, no PII):
{{profile_summary}}
Skills: {{skills}}
Experience: ~{{years}} years
Location: {{location}} (candidate needs remote or relocation support)
Languages: {{languages}}

JOB:
Title: {{title}} | Company: {{company}} | Location: {{location}}
Description: {{description_truncated_to_6000_chars}}

Score on: stack_match, location_visa, experience_fit, language_fit (0-100 each),
then an overall score. List missing skills and red flags. Do not assume skills
the candidate does not have.
```

- Threshold default: **score ≥ 70 and recommend_apply = true** → goes to tailoring.
- Store everything in `job_scores`. Never re-score the same `job_id` + profile version.

---

## 8. Tailoring (with honesty guard)

Inputs: `profile_master`, job description, score breakdown.

Outputs:
1. **Resume variant** — a JSON of *which* existing bullets/skills to put first and which keywords to surface. It does not rewrite facts.
2. **Cover note** — 120–180 words, specific to the company/role, reuse the existing cover-letter generator with the JD.
3. **Draft answers** to common screening questions (why this role, notice period, location).

### Honesty guard (mandatory second pass)

After generation, run a validator:

- Extract every claim (tool, title, employer, years, metric) from the tailored output.
- Each claim must be traceable to `profile_master`. If not → remove it and log a warning.
- Never output a skill the candidate marked as absent. Where the JD wants a skill the candidate lacks, the note may say "currently learning" only if the profile says so.

Use Groq/Gemini for drafts. Optionally use Claude API for the final cover note if the user adds a key later.

---

## 9. Review queue (UI)

New page: **/matches**

- Cards sorted by score with: company, title, score, breakdown bars, missing skills, red flags, posted age.
- Actions: **Approve**, **Skip**, **Edit note**, **Open job**.
- Filters: score range, source, remote type, posted within N days.
- Daily cap counter ("7/10 applications today").
- Approve moves status to `approved` and prepares the autofill payload for the extension.

---

## 10. Apply assist (extension)

Use the **existing browser extension**:

1. User opens "Apply" from an approved match → job URL opens in their browser, **already logged in as themselves**.
2. Extension content script detects ATS type (Greenhouse / Lever / Ashby / Workable) and **pre-fills** fields from `profile_master` + tailored note + uploads the resume variant.
3. Extension highlights unfilled/uncertain fields. **User reviews and clicks Submit.**
4. On confirmed submission (detect success page or user clicks "Mark as applied"), extension calls the app API → `applied`, `applied_at`, `followup_at = +7 days`.

Rules:
- No password handling, no cookie export, no headless login on the server.
- Per-ATS adapters in separate files so they can break independently.
- Optional: `autoSubmit` flag, **off by default**, only for Greenhouse/Lever, and capped by the daily limit.
- Randomized human-like pacing; never run bulk loops.

---

## 11. Tracking & Gmail sync

Reuse the existing Gmail integration:

- Parse confirmation, rejection, and interview-invite emails → update `applications.status`.
- Match emails to applications by company name + sender domain + recent `applied_at`.
- Create follow-up reminders (day 7) with a drafted follow-up email.
- Link shortlisted → existing **Interview Prep**.
- Link high-score jobs → existing **Recruiter contacts manager** for outreach drafts.

---

## 12. Analytics (small, useful)

- Funnel: discovered → passed filter → scored ≥ threshold → approved → applied → response → interview.
- Response rate by source, by score band, and by time-to-apply (posting age). Use this to tune thresholds.

---

## 13. Milestones (build in order)

| # | Milestone | Done when |
|---|---|---|
| M0 | Audit + reuse map (`docs/AUDIT.md`) | Document reviewed by user |
| M1 | DB migrations + `JobFetcher` interface + Greenhouse & Lever fetchers + dedupe | `npm run fetch` stores deduped jobs |
| M2 | Hard-filter engine with config + unit tests | Rejections stored with reasons |
| M3 | LLM provider router + usage tracking + PII stripper | Fallback proven by simulated 429 |
| M4 | Scoring pipeline (Zod-validated) + cache | 50 jobs scored; no duplicates re-scored |
| M5 | `/matches` review queue UI | Approve/skip works, daily cap enforced |
| M6 | Tailoring + honesty-guard validator | Validator catches an injected fake claim in a test |
| M7 | Extension autofill for Greenhouse + Lever | Form prefilled; user submits manually |
| M8 | Gmail status sync + follow-ups | Rejection email flips status automatically |
| M9 | Scheduler (cron) + analytics | Runs every 6h without manual trigger |
| M10 | More sources (Ashby, RSS, RemoteOK, alert emails) | New source added via config only |

---

## 14. How to work (instructions for the coding agent)

1. Read this file fully. Complete **M0 (audit)** and the **Status Report (section 1.5)**, then **STOP and report to the user**. Write no feature code until the user approves the plan. If something is already done, say so; never redo it.
2. For each milestone: write a short plan → implement → add tests → run lint/typecheck/tests → commit with message `feat(M#): …`.
3. Do **not** refactor unrelated existing features.
4. Prefer extending existing modules over creating parallel ones.
5. Keep secrets in env vars; add every new variable to `.env.example`.
6. Every external fetch needs timeouts, retries with backoff, and clear logging.
7. If an endpoint, model name, or free-tier limit is uncertain, make it configurable and note it in `docs/ASSUMPTIONS.md`.
8. Ask before adding any dependency larger than a small utility.

### Environment variables

Provider keys (Groq, Gemini, Cerebras, OpenRouter, SambaNova, Cohere, DeepSeek, Together, Kimi, Hugging Face, GLM) **already exist** in the project. Reuse the existing variable names exactly as found in the repo and do not rename or duplicate them. Add only the new variables below to `.env.example` (names only, no values):

```
ANTHROPIC_API_KEY=            # optional, tailoring only
DAILY_APPLY_CAP=10
SCORE_THRESHOLD=70
CRON_SECRET=
```

---

## 15. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Free-tier limits change | Config-driven limits, multi-provider fallback, usage tracking |
| ATS form changes break autofill | Per-ATS adapters, graceful "fill manually" fallback |
| Account flags on job platforms | No scraping/bots on LinkedIn/Indeed; user-session assist only; daily cap |
| LLM hallucinated claims in resume | Honesty-guard validator + master-profile traceability |
| PII leakage to free providers | PII stripper before every LLM call |
| Low response rate from over-applying | Threshold ≥ 70, daily cap, apply within 48h of posting |

---

## 16. Definition of done

- A new matched job appears in `/matches` within 6 hours of posting, with a score and reasoning.
- User can approve → autofill → submit in under 2 minutes.
- Application status updates itself from Gmail.
- All LLM calls survive a single provider outage.
- No fabricated claim ever reaches a submitted application.
