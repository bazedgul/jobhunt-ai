# Feature 10: Visa / Relocation Eligibility Intelligence

## 1. Goal
Pakistan jaise region ke candidates ke liye do cheezein:
1. **Job tagging**: har JD se extract karo: visa sponsorship, relocation support, remote-Pakistan eligibility, payment method (Wise/Payoneer/EOR/contractor).
2. **Pathway checker**: Germany Opportunity Card, UK Skilled Worker, Canada Express Entry, UAE etc. ke liye candidate ki eligibility estimate, official sources ke saath.

Yeh direct interview rate nahi badhata, lekin **galat jobs par apply karne se bachata hai** aur long-term options kholta hai.

## 2. Maujooda base (reuse)
- #2 Region Filter Engine (`jobUtils.js`): geo-restriction. Isay **extend/merge** karna hai, duplicate nahi.
- #1 Job aggregator (`jobAggregator.js`): jobs ka source
- #9 Resume / profile: education, experience, language, age (agar user ne diya)
- Feature 2 (Win-Probability): `visa_fit` / `region_fit` feature is module se aayega
- `aiClient.js`, `piiStripper.js`

## 3. Scope
**In:** JD tagging (LLM + regex fast-path), eligibility status per job, curated pathway dataset (JSON/DB) with `last_verified`, points/eligibility calculators, pathway recommendations, change-tracking reminders, disclaimer.
**Out:** legal advice, visa application filing, "guaranteed eligible" claims, LLM ki yaaddasht se rules.

> **Sab se important rule:** Visa rules LLM ki yaaddasht par nahi chhodne. Rules ek **curated dataset** mein hon (official link + last_verified date ke saath). LLM sirf JD text samajhne aur explanation likhne mein use ho.

## 4. System design

### 4.1 Do independent modules
```
A) JOB TAGGER
Job JD ─► fast regex pass ─► LLM structured extraction (sirf unclear cases) ─► job_visa_tags
                                                                              │
                                  Region Filter (#2) merge ◄──────────────────┘
                                         │
                                         ▼
                              eligibility_status for candidate

B) PATHWAY CHECKER
user_immigration_profile ─► Rule Engine (pure code) ◄─ visa_pathways (curated dataset)
                                    │
                                    ▼
                    eligibility result: eligible | likely | needs_more | not_eligible
                    + points breakdown + missing items + official links
```

### 4.2 Job tags schema
```json
{
  "sponsorship": "yes|no|unclear",
  "relocation_support": "yes|no|unclear",
  "remote_policy": "remote_global|remote_country_restricted|hybrid|onsite",
  "allowed_countries": ["US","UK"],
  "excluded_countries": ["PK"],
  "pakistan_eligible": "yes|no|unclear",
  "worker_type": "employee|contractor|eor|unclear",
  "payment_methods": ["wise","payoneer","bank_transfer","crypto","unclear"],
  "timezone_requirement": "UTC±X overlap hours",
  "evidence_snippets": ["JD ke exact phrases"],
  "confidence": 0.0
}
```
`evidence_snippets` zaroori: user ko dikhao kyun tag laga.

### 4.3 Candidate eligibility status (per job)
`eligible_remote` | `needs_sponsorship_available` | `needs_sponsorship_unavailable` | `region_blocked` | `unclear (verify karo)`. Unclear ko "OK" mat samjho; user ko "JD mein clear nahi, recruiter se poocho" dikhao aur suggested question draft karo.

### 4.4 Database
```sql
create table job_visa_tags (
  job_id text primary key,
  tags jsonb not null,
  confidence numeric,
  method text,                         -- regex | llm | hybrid
  tagged_at timestamptz default now()
);

create table visa_pathways (           -- curated reference (read-only for users)
  id text primary key,                 -- 'de_opportunity_card'
  country text, name text,
  category text,                       -- job_seeker | skilled_worker | points_based | remote_nomad
  rules jsonb not null,                -- thresholds, points table, requirements
  official_url text not null,
  last_verified date not null,
  verified_by text,
  notes text,
  version int
);

create table user_immigration_profile (
  user_id uuid primary key references auth.users,
  citizenship text default 'PK',
  age int,
  education jsonb,                     -- [{degree, field, country, year}]
  years_experience numeric,
  occupation_codes text[],
  languages jsonb,                     -- [{lang, level, test, score}]
  current_salary_usd numeric,          -- optional, sirf calculation ke liye
  funds_available_usd numeric,
  family_status text,
  updated_at timestamptz default now()
);

create table pathway_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  pathway_id text references visa_pathways,
  status text, score numeric,
  breakdown jsonb, missing jsonb,
  computed_at timestamptz default now(),
  pathway_version int
);
-- user tables par RLS; visa_pathways authenticated read-only
```
Dikhaat: `user_immigration_profile` sensitive hai. Zaroori fields hi maango, LLM ko bhejne se pehle PII strip, delete option.

### 4.5 Pathway rule format (example concept)
```json
{
  "id": "de_opportunity_card",
  "rules": {
    "type": "points",
    "min_points": 6,
    "mandatory": ["recognized_degree_or_vocational", "funds_proof"],
    "criteria": [
      {"key": "qualification_recognized", "points": 4},
      {"key": "experience_years_gte_2", "points": 3},
      {"key": "german_level_a1", "points": 1},
      {"key": "english_level_c1", "points": 1}
    ]
  },
  "official_url": "...",
  "last_verified": "YYYY-MM-DD"
}
```
**Agent ko:** actual points/thresholds official sources se verify karke bharo (BAMF/Make it in Germany, gov.uk, canada.ca, UAE government portals). Agar verify na ho sake to field `null` rakho aur `last_verified` mat bharo. Guess mat likhna.

### 4.6 File structure
```
backend/services/visaIntel/
  jobTagger/
    regexRules.js           // "visa sponsorship available", "no sponsorship", "US only"...
    llmExtractor.js
    tagMerger.js
    eligibility.js          // job_tags + user profile -> status
  pathways/
    ruleEngine.js           // pure, tested
    calculators/
      pointsBased.js
      thresholdBased.js
    dataLoader.js
    stalenessChecker.js
  data/pathways/*.json      // curated files (seed -> DB)
  explain.js
backend/routes/visaIntel.js
frontend/pages/Visa/  // Profile, Pathways, Job badges
scripts/verifyPathways.md  // manual verification checklist
```

## 5. Phases

### Phase 1: Job tagger
**Tasks**
- `regexRules.js`: common phrases (sponsorship yes/no, "must be authorized to work in", "remote (US only)", "EU timezone", "Wise/Payoneer", "contractor/B2B", "EOR/Deel/Remote.com").
- `llmExtractor.js` sirf ambiguous/unmatched JDs par; structured JSON schema (4.2) validate; evidence snippets zaroori.
- Aggregator mein jobs aate hi tagging; cache by job hash.
- #2 Region Filter ke saath merge: ek hi decision path. Purani logic ke tests pass rahen.
- UI: job card par chhote badges (Sponsorship ✔/✘, PK-eligible, Contractor/EOR) + "kyun" tooltip evidence se.

**Acceptance criteria**
- 40 labeled JD fixtures par accuracy report; regex-only high-precision cases ≥ 95% (sahi hai ya `unclear`).
- "unclear" ko kabhi "yes" nahi banata.
- LLM calls sirf unresolved JDs par (budget guard).

### Phase 2: Candidate eligibility per job
**Tasks**
- `eligibility.js`: tags + profile (citizenship PK, location) → status (4.3).
- Filter + sort: "Mere liye eligible jobs" toggle; blocked jobs ko hide ya dim.
- `unclear` par "recruiter se poochne ka sawal" draft (1 line).
- Feature 2 ke liye `visa_fit` / `region_fit` output API.

**Acceptance criteria**
- Matrix tests: (PK, "US only") → blocked; (PK, "remote global") → eligible; (needs sponsorship, "no sponsorship") → unavailable.
- Existing region filter behaviour regress na ho.

### Phase 3: Curated pathway dataset
**Tasks**
- Pehle 4-5 pathways: Germany Opportunity Card, UK Skilled Worker, Canada Express Entry (+ relevant stream), UAE (Golden/Remote/Employment), aur ek aur user-selected.
- Har pathway ke liye JSON (4.5) official sources se, `official_url` + `last_verified` + `verified_by`.
- DB seed script, versioning (`version` increment on change).
- `stalenessChecker.js`: `last_verified` 90 din se purana ho to UI mein "Verify karo" warning; admin ko reminder.
- `scripts/verifyPathways.md`: manual verification checklist (maintainer ke liye).

**Acceptance criteria**
- Har pathway mein official link aur date maujood; verify na hone wale fields `null`.
- Dataset schema validation test (CI).

### Phase 4: Rule engine + profile UI
**Tasks**
- `user_immigration_profile` form (step-by-step, optional fields, privacy note).
- `ruleEngine.js` + calculators: points total, mandatory requirements check, missing items list ("English test C1 chahiye: +1 point", "degree recognition pending").
- Result UI: status, points breakdown, "agle kadam", official link, last verified date.
- LLM sirf explanation ke liye, rules par override nahi.
- Hamesha disclaimer: "Guidance hai, legal advice nahi. Official source se confirm karein."

**Acceptance criteria**
- Known test profiles par expected points (manually verified examples).
- LLM output rule engine ke result se contradict na kare (post-check).
- Disclaimer har result par visible.

### Phase 5: Recommendations + job linking
**Tasks**
- "Aapke profile ke liye best pathways" ranking (eligibility + salary threshold + processing complexity).
- Jobs ko pathway se jodo: "Yeh job UK Skilled Worker ke salary threshold se upar hai" (salary data JD se, agar ho).
- Sponsorship-friendly companies ki watchlist (#1 Hidden Market mein tag "sponsors visas": JD history se).
- Change alerts: dataset version badle to affected users ko notification.

**Acceptance criteria:** salary threshold check sahi; dataset update par notification trigger.

### Phase 6: Remote-work practicalities (Pakistan)
- Guidance cards (curated, sourced): contractor vs EOR, payment options (Wise/Payoneer/bank), tax/registration basics ka overview, time zone overlap checklist.
- Yeh sirf informational; tax/legal advice nahi, official/professional source par bhejo.
- Offer-stage (Feature #6 future) ke saath integration ke liye hooks.

## 6. Risks
| Risk | Mitigation |
|---|---|
| Rules badal jaate hain | Curated dataset, last_verified, staleness warnings |
| LLM galat tag | Evidence snippets, `unclear` default, user override |
| Legal liability | Disclaimer, no guarantees, official links |
| Sensitive profile data | Minimal fields, RLS, delete option, PII strip |

## 7. Done definition
Phases 1-4 acceptance pass, tests green, har pathway par official link + date, tagging accuracy report documented, tier gating (Free: job tags, Pro: pathway checker for 2 countries, Master: all pathways + alerts).
