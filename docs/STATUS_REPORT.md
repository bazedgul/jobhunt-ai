# JobHunt AI — Status Report & No-Repeat Protocol (Section 1.5)

> Status analysis of existing codebase against the Auto Discovery, Scoring & Semi-Auto Apply Blueprint.  
> Non-negotiable rule: **Never rebuild, duplicate, or silently replace anything that already works.**

---

## A. Milestone Status (M0 – M10)

| Item | Status | Evidence (File Paths, Functions) | What is Left to Do |
|---|---|---|---|
| **M0: Audit + Reuse Map** | **DONE** | [docs/AUDIT.md](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/docs/AUDIT.md), [docs/STATUS_REPORT.md](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/docs/STATUS_REPORT.md) | Awaiting user review and approval. |
| **M1: DB Migrations + JobFetcher Interface + Greenhouse & Lever + Dedupe** | **PARTIAL** | Existing sources in [src/lib/jobs/](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/jobs/) (`remoteOkAPI.js`, `remotiveAPI.js`, `jobicyAPI.js`, `arbeitnowAPI.js`, `theMuseAPI.js`, `adzunaAPI.js`). Table `public.jobs` in [database/MASTER_SETUP.sql](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/database/MASTER_SETUP.sql). | 1. Add SQL migration for `job_sources`, `job_scores`, `provider_usage`, and `jobs.fingerprint` (unique hash).<br>2. Define unified `JobFetcher` interface.<br>3. Implement Greenhouse and Lever public API fetchers.<br>4. Implement deduplication pipeline by fingerprint. |
| **M2: Hard-Filter Engine with Config + Unit Tests** | **MISSING** | UI search filters exist in [AIJobFinderPage.jsx](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/pages/AIJobFinderPage.jsx), but no automated hard-filtering pipeline exists. | 1. Implement pure-code filter engine evaluating location/visa, experience delta, language, stack overlap, and stale age (>30d).<br>2. Store rejection reasons (`reject_reason`).<br>3. Create test suite verifying zero LLM calls on disqualified jobs. |
| **M3: LLM Provider Router + Usage Tracking + PII Stripper** | **PARTIAL** | Multi-provider fallback and key rotation implemented in [src/lib/ai/aiClient.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/aiClient.js) and [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js). | 1. Implement PII stripper (scrub emails, phone numbers, exact addresses, and external links before sending to AI).<br>2. Implement `provider_usage` logging and 80% daily cap budget guard.<br>3. Add routing tiers (Tier 1 for bulk scoring; Tier 1–4 for tailoring).<br>4. Add simulated 429 fallback automated test. |
| **M4: Scoring Pipeline (Zod-validated) + Cache** | **PARTIAL** | Basic scoring implemented in [src/lib/jobs/jobMatchingAI.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/jobs/jobMatchingAI.js) (`scoreJob`). | 1. Align scoring schema with blueprint `ScoreSchema` (`stack_match`, `location_visa`, `experience_fit`, `language_fit`, `missing_skills`, `red_flags`, `recommend_apply`).<br>2. Validate with Zod.<br>3. Cache results in `job_scores` to never re-score identical jobs. |
| **M5: `/matches` Review Queue UI** | **MISSING** | No dedicated review queue tab exists in [src/App.jsx](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/App.jsx). | 1. Build `/matches` view with cards showing score breakdown bars, missing skills, red flags, and age.<br>2. Add Approve / Skip / Edit Note actions.<br>3. Enforce daily application counter (e.g. 7/10). |
| **M6: Tailoring + Honesty-Guard Validator** | **PARTIAL** | Generic cover letter generator in [CoverLetterModal.jsx](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/components/CoverLetterModal.jsx). | 1. Generate resume variant JSON (reordering real bullets/skills for relevance).<br>2. Generate concise, JD-aware cover note (120–180 words).<br>3. Generate screening question draft answers.<br>4. Build **Honesty-Guard Validator** that cross-checks claims against `user_profiles` and rejects fabricated claims. |
| **M7: Extension Autofill for Greenhouse + Lever** | **PARTIAL** | Manifest V3 extension with messaging in [extension/](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/extension/) and [dashboard-sync.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/extension/content/dashboard-sync.js). Scrapers exist for LinkedIn, Indeed, Glassdoor, etc. | 1. Add ATS detection and autofill adapters for Greenhouse (`boards.greenhouse.io`) and Lever (`jobs.lever.co`).<br>2. Fill candidate info from approved match payload while leaving Submit for user click. |
| **M8: Gmail Status Sync + Follow-ups** | **PARTIAL** | Email fetching, categorization, and job matching exist in [src/lib/gmailApi.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/gmailApi.js) and [src/lib/jobMatcher.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/jobMatcher.js). | 1. Trigger automated status updates (`rejected`, `interview_1`, `offer`) in `jobs` / `job_application_history` upon email sync.<br>2. Auto-schedule Day-7 follow-up reminder draft for sent applications. |
| **M9: Scheduler (Cron) + Analytics** | **MISSING** | Analytics page exists in [src/pages/AnalyticsPage.jsx](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/pages/AnalyticsPage.jsx). No automated 6h cron exists. | 1. Create 6-hour discovery cron task (Vercel Cron endpoint with `CRON_SECRET` or GitHub Action).<br>2. Build funnel analytics (Discovered → Filtered → Scored ≥70 → Approved → Applied → Response). |
| **M10: More Sources (Ashby, RSS, RemoteOK, Alert Emails)** | **PARTIAL** | RemoteOK, Remotive, Jobicy, Arbeitnow, The Muse, and Adzuna already implemented in [src/lib/jobs/](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/jobs/). | 1. Add Ashby API fetcher (`api.ashbyhq.com`).<br>2. Add We Work Remotely RSS feed parser.<br>3. Add Gmail job alert parser adapter to convert alert emails into discovered job records. |

---

## B. API / Provider Inventory

| Provider | Env Var Name(s) Found | Used By Which Feature(s) (File Paths) | Own Client Wrapper or Shared? | Duplicate Usage? | Notes / Caveats |
|---|---|---|---|---|---|
| **Groq** | `VITE_GROQ_API_KEY`, `VITE_GROQ_API_KEY_2` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js), [src/lib/aiProviders.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/aiProviders.js), [src/lib/gemini.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/gemini.js), [src/lib/groqClient.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/groqClient.js), [CoverLetterModal.jsx](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/components/CoverLetterModal.jsx), [ResumeMatcherModal.jsx](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/components/ResumeMatcherModal.jsx), [interviewAI.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/interviewAI.js), [learningAI.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/learningAI.js), [outreachAIService.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/services/outreachAIService.js), [freelancePlatformService.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/services/freelancePlatformService.js) | Both (Shared via `aiClient.js` + direct `fetch` in 6 files) | **YES** (Invoked directly in multiple UI components and services) | Primary Tier 1 provider. Models: `llama-3.1-8b-instant`, `llama-3.3-70b-versatile`. Two keys configured with rotation. |
| **Google Gemini** | `VITE_GEMINI_API_KEY`, `VITE_GEMINI_API_KEY_2` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js), [src/lib/aiProviders.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/aiProviders.js) | Shared (`aiClient.js` & `aiProviders.js`) | **YES** (`aiProviders.js` vs `aiClient.js`) | Model: `gemini-1.5-flash`. Uses Google Generative Language REST format. |
| **Cerebras** | `VITE_CEREBRAS_API_KEY`, `VITE_CEREBRAS_API_KEY_2` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js), [src/lib/aiProviders.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/aiProviders.js) | Shared | **YES** | Model: `llama3.1-8b`. Ultra-fast Tier 1 fallback. |
| **SambaNova** | `VITE_SAMBANOVA_API_KEY`, `VITE_SAMBANOVA_API_KEY_2` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js), [src/lib/aiProviders.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/aiProviders.js) | Shared | **YES** | Model: `Meta-Llama-3.1-8B-Instruct`. Tier 2 fallback. |
| **DeepSeek** | `VITE_DEEPSEEK_API_KEY`, `VITE_DEEPSEEK_API_KEY_2` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js), [src/lib/aiProviders.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/aiProviders.js) | Shared | **YES** | Model: `deepseek-chat`. Tier 4 tailoring quality fallback. |
| **Together AI** | `VITE_TOGETHER_API_KEY` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js) | Shared | NO | Model: `meta-llama/Llama-3.2-11B-Vision-Instruct-Turbo`. |
| **Cohere** | `VITE_COHERE_API_KEY`, `VITE_COHERE_API_KEY_2` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js), [src/lib/aiProviders.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/aiProviders.js) | Shared (`callCohere` in `aiClient.js`) | **YES** | Model: `command-r`. Custom payload format (chat_history + message). |
| **OpenRouter** | `VITE_OPENROUTER_API_KEY`, `VITE_OPENROUTER_API_KEY_2` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js), [src/lib/aiProviders.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/aiProviders.js) | Shared | **YES** | Model: `mistralai/mistral-7b-instruct:free`. Tier 2 fallback. |
| **Hugging Face**| `VITE_HUGGINGFACE_API_KEY` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js) | Shared | NO | Model: `mistralai/Mistral-7B-Instruct-v0.3`. |
| **Fireworks** | `VITE_FIREWORKS_API_KEY` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js) | Shared | NO | Model: `accounts/fireworks/models/llama-v3p1-8b-instruct`. |
| **Kimi (Moonshot)** | `VITE_KIMI_API_KEY` | [src/lib/ai/providers.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/ai/providers.js) | Shared | NO | Model: `moonshot-v1-8k`. |
| **GLM (Zhipu)**| `VITE_GLM_API_KEY` | Configured in `.env` | Not yet wired in router | NO | Key exists in environment, not yet referenced in code. |

---

## C. Findings & Red Flags

1. **Direct API calls with zero fallback:**
   - [src/components/CoverLetterModal.jsx](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/components/CoverLetterModal.jsx), [ResumeMatcherModal.jsx](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/components/ResumeMatcherModal.jsx), [interviewAI.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/interviewAI.js), [learningAI.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/lib/learningAI.js), [outreachAIService.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/services/outreachAIService.js), and [freelancePlatformService.js](file:///C:/Users/Lenovo/OneDrive/Desktop/Personally%20File/job-hunt-ai/src/services/freelancePlatformService.js) all make direct `fetch` calls to `https://api.groq.com/openai/v1/chat/completions`. If Groq is rate-limited (429), these features fail immediately without attempting any fallback.
2. **Duplicate AI Router:**
   - `src/lib/aiProviders.js` and `src/lib/ai/aiClient.js` + `src/lib/ai/providers.js` are two parallel implementations of multi-provider routing. Per rule 5, we do not delete or alter `aiProviders.js` now; we will route new blueprint features through `src/lib/ai/aiClient.js`.
3. **Misleading filename:**
   - `src/lib/gemini.js` actually connects to Groq API using `VITE_GROQ_API_KEY`. It does not call Google Gemini.
4. **PII and Secret Safety:**
   - Candidate personal data (names, email addresses, phone numbers) is passed unscrubbed into prompts in `CoverLetterModal.jsx` and `businessAnalyzerAI.js`. The new blueprint requires an explicit PII stripper before any LLM call.
   - All `.env*` files are strictly gitignored. No secret values are hardcoded or printed.

---

## D. Proposed Implementation Plan

We will build **only the PARTIAL and MISSING components**, strictly preserving existing features:

```
Step 1 (M1) ──► DB Migration (job_sources, job_scores, provider_usage, jobs.fingerprint)
                + Greenhouse & Lever Job Fetchers + Deduplication Engine
Step 2 (M2) ──► Hard-Filter Engine (pure code, zero LLM cost) + Unit Tests
Step 3 (M3) ──► PII Stripper + Provider Usage Budget Guard (~80% cap) in aiClient
Step 4 (M4) ──► Zod-Validated Scoring Pipeline + job_scores Caching
Step 5 (M5) ──► /matches Review Queue UI with Daily Cap & Score Breakdown
Step 6 (M6) ──► Tailoring Engine (Resume Variant JSON + Cover Note) + Honesty Guard Validator
Step 7 (M7) ──► Browser Extension Autofill Content Scripts (Greenhouse & Lever)
Step 8 (M8) ──► Automated Status Sync from Gmail into Applications/Jobs
Step 9 (M9) ──► 6-Hour Discovery Cron Scheduler + Funnel Analytics
Step 10 (M10)─► Additional Sources (Ashby, We Work Remotely RSS, Gmail Job Alerts)
```

### Estimated Effort by Milestone
- **M1:** ~2 hours (Schema migration + Greenhouse/Lever fetchers + dedupe)
- **M2:** ~1.5 hours (Hard filter rules + unit test suite)
- **M3:** ~1.5 hours (PII scrub + provider usage guard + 429 fallback test)
- **M4:** ~2 hours (Zod scoring prompt + cache layer)
- **M5:** ~2.5 hours (`/matches` UI + approve/skip flow + daily limit counter)
- **M6:** ~2.5 hours (Resume variant + cover note + honesty validator)
- **M7:** ~2 hours (Extension Greenhouse/Lever autofill adapters)
- **M8:** ~1.5 hours (Gmail auto-update hook + Day-7 follow-up scheduler)
- **M9:** ~1.5 hours (Cron endpoint + funnel analytics)
- **M10:** ~2 hours (Ashby + RSS + Gmail alerts)

---

> **Awaiting User Review & Approval:**  
> Please review this audit and status report. Per your instructions, no code has been committed and no feature code will be written until you approve the plan.
