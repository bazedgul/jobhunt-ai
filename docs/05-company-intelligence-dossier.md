# Feature 5: Company Intelligence Dossier

## 1. Goal
Interview (ya outreach) se pehle ek 1-page auto-brief: company kya karti hai, recent news, tech stack, interview process (agar public ho), smart questions, red/green flags, aur interviewer ke liye talking points.

Yeh alag feature nahi, **#11 AI Interview Prep ka company-aware layer** hai. Dossier interview prep ke andar integrate hoga.

Success metric: interview-to-offer conversion (preparation ka asar) aur user ka "dossier useful tha" feedback. Yeh interview *milne* ke chances nahi badhata, interview *convert* karne ke chances badhata hai.

## 2. Maujooda base (reuse)
- #11 Interview Prep (role-based Q&A, STAR), mobile companion screen
- #17 / #15: company data ke thore hisse
- #1 Hidden Market: signals, news RSS collector, GitHub signals (reuse, dobara na banao)
- #8 Tracker: interview date/stage
- #13 Gmail: interview invite detect (interviewer ka naam email se)
- `aiClient.js`, `piiStripper.js`, `budgetGuard.js`

## 3. Scope
**In:** source collectors (public/legal), tech stack inference, structured dossier generation, manual paste inputs (Glassdoor/Blind text), interviewer notes, auto-trigger 24h pehle, notification, freshness/versioning.
**Out:** Glassdoor/Blind/LinkedIn scraping, interviewer ka private data, salary ka guarantee.

## 4. System design

### 4.1 Flow
```
Trigger: (a) user "Generate dossier"  (b) tracker mein Interview stage + date set  (c) Gmail se interview invite
   │
   ▼
Source Collectors (parallel, timeout 15s each, failure tolerated)
   ├ website: homepage, about, product, blog, careers  (cleaned text)
   ├ news: Google News RSS (last 90 days)
   ├ community: HN Algolia search, Reddit search API/RSS mentions
   ├ tech: job posts se stack + GitHub org languages + StackShare-type public pages (agar mile)
   ├ funding: #17 data / public sources
   └ user_pasted: Glassdoor/Blind/other text (user manually paste kare)
   │
   ▼
Evidence Store (company_sources: url, fetched_at, text_chunk, source_type)
   │
   ▼
Synthesizer (LLM, JSON schema, evidence-only)
   │      har claim ke saath source_ids
   ▼
Dossier (versioned) ─► UI (1-page + expandable sections) ─► mobile companion + email/notification
```

### 4.2 Dossier schema (output JSON)
```json
{
  "company": {"one_liner": "", "product": "", "customers": "", "business_model": "", "size_estimate": "", "stage": ""},
  "recent_news": [{"date": "", "headline": "", "why_it_matters": "", "source_id": ""}],
  "tech_stack": [{"item": "", "confidence": "high|med|low", "evidence_ids": []}],
  "interview_process": {"stages": [], "typical_questions": [], "source_type": "public|user_pasted|unknown"},
  "culture_signals": {"green_flags": [], "red_flags": [], "source_ids": []},
  "questions_to_ask": [{"question": "", "why": ""}],
  "talking_points": [{"point": "", "links_to_my_experience": ""}],
  "interviewers": [{"name": "", "title": "", "public_background": "", "talking_points": []}],
  "unknowns": ["jo info nahi mili"]
}
```
**Rule:** koi field evidence ke baghair fill na ho; `unknowns` mein likho. Sources har claim ke saath.

### 4.3 File structure
```
backend/services/dossier/
  index.js
  collectors/ website.js news.js community.js techStack.js funding.js
  evidenceStore.js
  synthesizer.js
  dossier.schema.js
  interviewerProfile.js
  matchToCandidate.js      // talking_points ko resume se jodta hai
  scheduler.js             // 24h pehle trigger
  freshness.js
backend/routes/dossier.js
frontend/pages/Interview/Dossier/  // + mobile companion view
```

### 4.4 Database
```sql
create table company_dossiers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  company_name text not null, domain text,
  application_id uuid,                 -- tracker link
  version int default 1,
  content jsonb not null,
  generated_at timestamptz default now(),
  status text default 'ready'          -- generating | ready | partial | failed
);

create table company_sources (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid references company_dossiers on delete cascade,
  user_id uuid not null,
  source_type text,                    -- website | news | hn | reddit | github | user_pasted
  url text, title text,
  text_excerpt text,                   -- limited length
  fetched_at timestamptz default now()
);

create table interview_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  application_id uuid,
  scheduled_at timestamptz,
  interviewer_names text[],
  round_type text,                     -- screening | technical | system_design | behavioral | final
  dossier_id uuid references company_dossiers
);
-- RLS har table par
```

## 5. Phases

### Phase 1: Collectors + evidence store
**Tasks**
- Website collector (about/product/blog/careers; robots.txt, rate limit, boilerplate removal, max 20KB/page).
- News RSS (90 din), HN Algolia, Reddit search (public JSON/RSS) mentions.
- Tech stack inference: job posts ke text mein keywords (React, Postgres, K8s...) + GitHub org languages; confidence rules (2+ sources = high).
- Evidence store; har collector independent aur timeout-safe.
- #1 ke collectors reuse (shared lib, copy mat karo).

**Acceptance criteria**
- Ek test company par kam az kam 3 source types se evidence aaye.
- Ek collector fail ho to baqi ka result mile, `status=partial`.
- Total collection time ≤ 30s.

### Phase 2: Synthesizer + dossier UI
**Tasks**
- `synthesizer.js`: evidence chunks + schema → structured JSON. Prompt: "Sirf evidence se jawab do; na mile to unknowns mein likho; har claim ka source_id do." Schema validate + ek retry.
- Long evidence ke liye pehle chunk-level summarization (sasta model), phir final synthesis (behtar model).
- UI: 1-page view, sections collapsible, har claim par source link, "Unknowns" section visible.
- "Regenerate" button (cooldown 1 hour, budgetGuard).
- Manual paste box: "Glassdoor/Blind/anything se text paste karo" → source_type `user_pasted`, PII stripped, interview_process section mein use.

**Acceptance criteria**
- Fixture evidence se schema-valid output; fabricated source_id na ho (test: har source_id evidence mein exist kare).
- Paste kiya text interview_process mein reflect ho, label "user-provided".
- Evidence na ho to hallucinate karne ke bajaye unknowns bhare.

### Phase 3: Candidate-aware personalization
**Tasks**
- `matchToCandidate.js`: resume (#9) + project library se `talking_points` ("Unka stack Postgres+Next.js hai, aapka project X isse match karta hai").
- Round type ke hisaab se prep: technical round → stack-specific question topics, behavioral → company values se STAR prompts.
- #11 se link: dossier ke andar "Practice questions for this company" button → #11 ko company context ke saath call.
- Honesty Guard: talking points mein sirf verified experience.

**Acceptance criteria**
- Talking points resume ke andar maujood cheezon se hi bane.
- #11 company-specific questions de (generic nahi).

### Phase 4: Interviewer insights
**Tasks**
- Interviewer ka naam user dale (ya Gmail invite se detect).
- Public info: personal blog, GitHub profile, conference talks (web search se, sirf professional public info).
- Privacy rules: koi personal/family/address info nahi; sirf professional background. Source link har point par.
- Clear label: "Public professional info", confidence low ho to dikhao mat.

**Acceptance criteria**
- Naam ambiguous ho to guess na kare, user se confirm maange.
- Personal info filter test pass.

### Phase 5: Auto-trigger + delivery
**Tasks**
- `scheduler.js`: interview_events.scheduled_at se 24h aur 2h pehle (2h pe sirf "refresh/quick view").
- Delivery: in-app notification + email (Gmail draft ya system email) + mobile companion screen mein 1-tap access.
- Tracker stage "Interview" move hone par dossier offer ho (auto-generate sirf Pro+).
- Freshness: dossier 7 din se purana ho to "Refresh?" suggest.

**Acceptance criteria**
- Interview event banane par job schedule ho; reschedule/cancel par update/cancel.
- Duplicate generation na ho.

### Phase 6: Post-interview loop
- Interview ke baad quick form: kya poocha gaya, kaisa gaya. Yeh data `interview_events` + future dossier (user ka apna notes section) mein jaye.
- Optional: Win-Probability (#2) ko outcome labels dene mein help.

## 6. Risks
| Risk | Mitigation |
|---|---|
| Hallucinated facts | Evidence-only prompt, source_ids, unknowns section |
| Scraping/ToS | Sirf public pages, RSS/APIs, Glassdoor/Blind manual paste |
| Interviewer privacy | Professional public info only, naam confirm |
| Cost | Chunk summaries sasti model, cache, regenerate cooldown |

## 7. Done definition
Phases 1-5 acceptance pass, tests green, dossier 30s mein ya kam, source-linked claims, tier gating (Free: 1 dossier/month basic, Pro: unlimited + auto-trigger, Master: interviewer insights).
