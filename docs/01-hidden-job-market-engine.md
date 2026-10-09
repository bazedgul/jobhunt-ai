# Feature 1: Hidden Job Market Engine

## 1. Goal
Zyada tar achi jobs publicly post hone se pehle hi fill ya referral se band ho jati hain. Is feature ka maqsad:
1. Job post hone se **pehle** hiring signals pakadna (alert 1-3 hafte pehle).
2. Candidate ko target company mein **warm-intro path** dena (kis se baat karni hai).
3. **Hiring manager / engineering lead** identify karna taake outreach sahi insaan ko jaye.

Success metric: user ko "referral/warm-intro ke saath apply karo" wali opportunities milein, aur outreach ka reply rate generic recruiter email se behtar ho.

## 2. Maujooda base (reuse)
- #17 Intent Prediction (funding/expansion signals) → ab "signal source" ban jayega, alag nahi rahega
- #18 Map Discovery (OpenStreetMap se companies) → watchlist mein company add karne ka source
- #12 Recruiter Cold Outreach (contact directory + AI drafter) → intro message aur contacts yahin save honge
- Apollo connector (agar user ke paas ho) → contact lookup
- `aiClient.js`, `piiStripper.js`, `honestyGuard.js`, `budgetGuard.js`

## 3. Scope
**In scope:** watchlist, careers-page diff, GitHub signals, HN Who-is-hiring, news RSS, hiring-likelihood score, alerts, LinkedIn `Connections.csv` import, warm-intro ranking, intro message draft, hiring-manager identification.

**Out of scope (non-goals):** LinkedIn scraping ya auto-connect, Glassdoor/Blind scraping, auto-send messages, kisi ka private data kharidna.

## 4. System design

### 4.1 Architecture
```
Watchlist (target_companies)
   │
   ├─► Signal Collectors (cron, har source ka alag module)
   │      careersDiff · githubSignals · hnHiring · newsRss · fundingSignals(#17)
   │            │
   │            ▼
   │      company_signals (raw events, deduped)
   │            │
   │            ▼
   ├─► Scoring Engine (pure code + optional LLM summary)
   │            │
   │            ▼
   │      hiring_scores  ──► Alert Dispatcher (in-app + email digest)
   │
   ├─► Network Module: Connections.csv ─► network_connections ─► Matcher ─► warm_intros
   │
   └─► Hiring Manager Finder (JD/team page + Apollo) ─► hiring_manager_candidates
                                                           │
                                                           ▼
                                              Intro/Outreach Drafter (aiClient)
```

### 4.2 Suggested file structure (repo ke hisaab se adjust)
```
backend/services/hiddenMarket/
  index.js                  // orchestrator
  watchlistService.js
  collectors/
    careersDiff.js
    githubSignals.js
    hnHiring.js
    newsRss.js
    fundingBridge.js        // #17 ka data yahan map hota hai
  scoring/
    hiringScore.js          // pure function, heavily tested
    weights.js
  network/
    parseConnectionsCsv.js
    normalizeCompany.js
    introRanker.js
    introDrafter.js
  hiringManager/
    inferTeamFromJd.js
    teamPageScraper.js
    apolloLookup.js
  alerts/
    alertDispatcher.js
    digestBuilder.js
backend/routes/hiddenMarket.js
frontend/pages/HiddenMarket/   // Watchlist, Signals feed, Network, Intro drafts
```

### 4.3 Database schema
```sql
create table target_companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  name text not null,
  domain text,                  -- acme.com
  careers_url text,
  github_org text,
  source text,                  -- manual | map_discovery | job_board | import
  priority int default 3,       -- 1 high .. 5 low
  created_at timestamptz default now(),
  unique (user_id, domain)
);

create table company_signals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references target_companies on delete cascade,
  user_id uuid not null,
  type text not null,           -- careers_change | new_role_page | gh_new_repo | gh_contrib_growth | hn_mention | funding | news_expansion | exec_hire
  strength numeric not null,    -- 0..1 collector ka apna andaza
  summary text,
  evidence_url text,
  dedupe_key text not null,     -- hash(type + url + date bucket)
  detected_at timestamptz default now(),
  unique (company_id, dedupe_key)
);

create table hiring_scores (
  company_id uuid primary key references target_companies on delete cascade,
  user_id uuid not null,
  score numeric not null,       -- 0..100
  reasons jsonb not null,       -- [{signal_type, weight, note}]
  computed_at timestamptz default now()
);

create table network_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  full_name text not null,
  company_raw text,
  company_norm text,            -- normalized for matching
  position text,
  connected_on date,
  profile_url text,
  imported_at timestamptz default now()
);

create table warm_intros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  company_id uuid not null references target_companies on delete cascade,
  connection_id uuid references network_connections,
  relation_type text,           -- current_employee | ex_colleague | same_university | same_city | second_degree_guess
  rank_score numeric,
  status text default 'suggested', -- suggested | drafted | sent | replied | dismissed
  draft_message text,
  created_at timestamptz default now()
);

create table hiring_manager_candidates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  company_id uuid references target_companies on delete cascade,
  job_ref text,                 -- job id/url agar kisi JD se aya
  name text, title text,
  source text,                  -- team_page | apollo | manual
  confidence numeric,
  contact_id uuid               -- #12 contact directory link
);

create table job_runs (
  id uuid primary key default gen_random_uuid(),
  job_name text, started_at timestamptz, finished_at timestamptz,
  status text, error text, stats jsonb
);
-- har table par RLS: user_id = auth.uid()
```

### 4.4 API endpoints
| Method | Path | Kaam |
|---|---|---|
| GET/POST/PATCH/DELETE | `/api/hidden-market/companies` | Watchlist CRUD |
| POST | `/api/hidden-market/companies/bulk` | CSV ya Map Discovery se bulk add |
| GET | `/api/hidden-market/signals?company_id=&since=` | Signals feed |
| GET | `/api/hidden-market/scores` | Ranked companies |
| POST | `/api/hidden-market/network/import` | `Connections.csv` upload |
| GET | `/api/hidden-market/intros?company_id=` | Ranked intro paths |
| POST | `/api/hidden-market/intros/:id/draft` | AI intro message |
| POST | `/api/hidden-market/hiring-manager/infer` | JD ya company se manager guess |

## 5. Phases

### Phase 1: Foundation: Watchlist + schema
**Tasks**
- Migrations (4.3), RLS policies, `job_runs`.
- `watchlistService` + routes + basic UI (table, add/edit/delete).
- Company add karne ke 3 raaste: manual, #18 Map Discovery se "Add to watchlist", aur jobs jin par user ne save/apply kiya unki companies se one-click import.
- Domain normalize (`https://www.acme.com/` → `acme.com`).
- Careers URL auto-guess: `/careers`, `/jobs`, `/join-us` try karo (HEAD request, robots.txt respect).

**Acceptance criteria**
- User 3 tareeqon se company add kar sake; duplicate domain reject ho.
- RLS test: user A ko user B ka data na dikhe.
- Free tier: max 10 companies, Pro: 50, Master: 200 (config mein).

### Phase 2: Signal collectors (Layer A)
**Tasks**
1. `careersDiff.js`: roz ek baar careers page fetch → text clean → hash compare pichhle snapshot se. Naye job titles ya "we're growing/hiring" copy detect karo. Snapshot Supabase storage ya `careers_snapshots` table mein (sirf cleaned text, max ~50KB). Diff mein se naye role titles AI se nikalo (sasta model, ek call per changed page).
2. `githubSignals.js`: GitHub REST API (token env se), org repos list: naye repos (30 din), contributors ka growth, commit velocity trend. Rate limit header respect karo, ETag caching.
3. `hnHiring.js`: HN "Who is hiring" monthly thread (Algolia HN API) parse; watchlist companies ke mentions match karo.
4. `newsRss.js`: Google News RSS query `"<company>" (funding OR hiring OR expansion OR launch)`; dedupe by URL.
5. `fundingBridge.js`: #17 ke existing output ko `company_signals` format mein map karo.
6. Har collector ek `collect(company) → Signal[]` interface follow kare; failure ek company ko doosri se na roke; `job_runs` mein stats.
7. Scheduler: careersDiff + news daily, GitHub daily, HN monthly (aur har hafte re-check).

**Acceptance criteria**
- Fixture-based tests: ek HTML snapshot pair se diff sahi naya role nikalta hai.
- Same signal dobara na bane (dedupe_key).
- Ek collector fail ho to baqi chalen, error `job_runs` mein.
- Per-domain rate limiting verify (test mein timing assert).

### Phase 3: Hiring-likelihood score + alerts
**Tasks**
- `hiringScore.js` (pure function): signals ko weights se combine karo, recency decay (14-din half-life), diminishing returns (ek hi type ke 5 signals 5x nahi).
  ```
  score = 100 * (1 - Π(1 - w_type * strength * decay(age)))
  ```
  Starter weights: `new_role_page 0.5, careers_change 0.3, funding 0.35, gh_contrib_growth 0.2, gh_new_repo 0.1, hn_mention 0.3, news_expansion 0.2, exec_hire 0.25`. `weights.js` mein config, baad mein tune ho.
- `reasons` mein top 3 wajohat plain language mein (LLM optional; template bhi chalega).
- Alert rules: score threshold cross kare ya +20 jump ho → in-app notification + weekly email digest ("Is hafte ke top 5 companies jo hire karne wali hain").
- UI: "Signals feed" + ranked company cards with reasons.

**Acceptance criteria**
- Unit tests: recency decay, diminishing returns, empty signals = 0.
- Alert sirf threshold cross hone par aaye (spam nahi).
- Digest email Gmail draft/email service se generate ho, user ki opt-out setting respect ho.

### Phase 4: Network import + warm-intro finder (Layer C)
**Tasks**
- Upload UI + instructions ("LinkedIn → Settings → Data privacy → Get a copy of your data → Connections"). Sirf CSV parse; koi LinkedIn login nahi.
- `parseConnectionsCsv.js`: LinkedIn CSV mein shuru ke kuch lines notes hoti hain; header row detect karo; columns `First Name, Last Name, URL, Email Address, Company, Position, Connected On`.
- `normalizeCompany.js`: lowercase, suffix hatao (Inc, LLC, Ltd, Pvt, Technologies), alias map; fuzzy match (Jaro-Winkler/trigram) threshold 0.88.
- `introRanker.js` ranking: `current_employee` > `ex_colleague` (user ki purani companies resume se, #9) > `same_university` (resume education) > `same_city` > baqi. Seniority bonus agar position "Engineering Manager / Lead / Head" ho.
- Privacy: connections sirf user ko dikhein, PII stripper ke baghair LLM ko na jayein; "delete my network data" button.
- `introDrafter.js`: 3 variants (casual, professional, ask-for-advice-not-job). Honesty Guard lagao. Pehle "advice maango" approach default rakho, direct job maangna nahi.

**Acceptance criteria**
- Sample CSV (30 rows, notes header ke saath) sahi parse ho.
- "Acme Inc." aur "ACME" match hon; "Acme Corp" vs "Acne Labs" na hon.
- Har intro ke saath relation_type + reason dikhe.
- Draft mein sirf profile-verified claims hon.

### Phase 5: Hiring manager identification (Layer B)
**Tasks**
- `inferTeamFromJd.js`: JD se function/team/seniority extract (structured JSON). Prompt mein output schema fix.
- `teamPageScraper.js`: company ke `/about`, `/team`, `/leadership` pages se naam+title nikalo (public pages, rate limited).
- `apolloLookup.js`: Apollo connector se title-based search (e.g. "Engineering Manager", "Head of Engineering") company domain par. Credits ka khayal: sirf user explicit click par.
- Confidence: team page match + title match = high; sirf title guess = low. Manual override.
- Result #12 contact directory mein save ho sake.

**Acceptance criteria**
- Fixture JD → expected team/seniority.
- Low confidence result UI mein "guess" label ke saath.
- Apollo call sirf user click par; credit usage log ho.

### Phase 6: Integration + polish
**Tasks**
- Job card par badge: "Is company mein aapke 2 connections hain" / "Hiring signal: high".
- #17 ko is module mein merge (duplicate UI hatao).
- Outreach (#12) mein "Send via warm intro" flow.
- Analytics: kitne intros bheje, reply rate (Gmail #13 se).
- Docs: README section + env vars list.

**Acceptance criteria:** end-to-end demo: company add → signal detect → score alert → intro path → draft → contact save.

## 6. AI prompts (guidelines)
- Structured JSON output, schema validation (zod/ajv), invalid par ek retry.
- Sasta model (Groq/Cerebras) extraction ke liye; Gemini sirf long-text summarization ke liye.
- Prompt mein hamesha: "Sirf diye gaye text se jawab do. Agar info nahi hai to null likho."

## 7. Legal / risk
| Risk | Mitigation |
|---|---|
| LinkedIn ToS | Koi scraping nahi, sirf user ka apna export |
| Website scraping blocks | robots.txt, rate limit, caching, graceful failure |
| Wrong hiring manager | Confidence label + manual verify |
| Spammy outreach | Auto-send nahi; user approve; daily cap |
| Connection data privacy | RLS, delete button, LLM ko PII stripped data |

## 8. Done definition
Saare phases ke acceptance criteria pass, tests green, `.env.example` updated, feature flag + tier limits kaam kar rahe hon.
