# Feature 2: Application Win-Probability Model

## 1. Goal
Har job ke liye "interview milne ka chance" score aur 3 buckets dena: **Apply now**, **Apply with referral**, **Skip**. Isse user ka time zyada achi jobs par lagta hai. Model data ke saath seekhta jaye (learning loop).

Honest note: ek user ki 50-100 applications par ML model kamzor hoga. Isliye 3 stages hain; **Stage 1 (rule + LLM + embeddings) se shuru karo**, baqi data aane par.

## 2. Maujooda base (reuse)
- #3 Hard Filter Engine (`hardFilterEngine.js`): hard rejects. Score uske **baad** chalega.
- #8 Tracker, #13 Gmail (status auto-update), #15 Analytics: outcome labels ka source
- #9 Resume / profile data: candidate skills, experience
- #14 Skill Gap: missing skills ka data
- #1 (Hidden Market): referral/warm-intro availability signal
- `aiClient.js` (+ embeddings agar provider support kare, warna Gemini embeddings)

## 3. Scope
**In:** feature extraction, Stage 1 score + explanation, bucket logic, UI badges/sorting, outcome label pipeline, Stage 2 calibration, offline evaluation.
**Out (abhi):** Stage 3 pooled cross-user model (SaaS data privacy review ke baad alag spec), deep learning.

## 4. System design

### 4.1 Flow
```
Job (from aggregator / extension / manual)
   │  hardFilterEngine → reject? ──► stop (reason dikhao)
   ▼
Feature Extractor ─► features (jsonb)
   │      - skill_match (embedding + keyword)
   │      - experience_gap, seniority_match
   │      - salary_fit, location/region_fit
   │      - job_age_days, source_quality
   │      - company_size, company_hiring_score (#1)
   │      - has_referral (#1 warm intro)
   │      - applicant_pressure_estimate
   ▼
Scorer
   Stage 1: weighted formula  (+ LLM "reasons" generation)
   Stage 2: logistic regression weights (per user, jab data kaafi ho)
   ▼
Bucket Engine ─► apply_now | apply_with_referral | skip
   ▼
application_scores (cache) ──► UI badge + sort + "why" panel
   ▲
Outcome Labeler (Tracker/Gmail events) ──► application_outcomes ──► Calibrator
```

### 4.2 File structure
```
backend/services/winProbability/
  index.js
  featureExtractor.js
  features/
    skillMatch.js        // embedding cosine + keyword overlap
    experienceFit.js
    seniorityFit.js
    salaryFit.js
    regionFit.js         // jobUtils.js reuse
    freshness.js
    companySignals.js    // #1 se
    referralSignal.js
  scorers/
    stage1Weighted.js
    stage2Logistic.js
  bucketEngine.js
  explain.js             // top reasons (template pehle, LLM optional)
  outcomeLabeler.js
  calibrator.js
  config/weights.stage1.json
backend/routes/winProbability.js
frontend/components/ScoreBadge, ScoreBreakdown, BucketFilter
```

### 4.3 Database
```sql
create table application_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  job_id text not null,                 -- jobs table / external id
  score numeric not null,               -- 0..100
  bucket text not null,                 -- apply_now | apply_with_referral | skip
  features jsonb not null,
  reasons jsonb not null,               -- [{factor, impact:+/-, text}]
  model_version text not null,          -- 'stage1_v1', 'stage2_user_v3'
  computed_at timestamptz default now(),
  unique (user_id, job_id, model_version)
);

create table application_outcomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  job_id text not null,
  applied_at timestamptz,
  outcome text,                         -- interview | rejected | ghosted | offer | withdrawn
  outcome_source text,                  -- gmail | manual | tracker_move
  days_to_outcome int,
  features_snapshot jsonb,              -- apply ke waqt ke features (leakage se bachne ke liye)
  labeled_at timestamptz default now()
);

create table user_model_weights (
  user_id uuid primary key,
  model_version text,
  weights jsonb,
  n_samples int,
  metrics jsonb,                        -- auc, brier, etc.
  trained_at timestamptz
);
-- RLS har table par
```

### 4.4 Stage 1 formula
Normalized features 0..1, phir:
```
score = 100 * clamp( Σ(w_i * f_i) )
```
Starter weights (`weights.stage1.json`, tunable):
| Feature | Weight | Note |
|---|---|---|
| skill_match | 0.30 | required skills ka coverage zyada weight, nice-to-have kam |
| experience_fit | 0.15 | gap bara ho to sharply girta hai |
| seniority_fit | 0.10 | overqualified aur underqualified dono penalty |
| freshness | 0.10 | 0-3 din = 1.0, 14+ din = 0.3, 30+ = 0.1 |
| company_hiring_score | 0.10 | #1 se |
| region_fit / visa_fit | 0.10 | #10 ke baad visa add |
| salary_fit | 0.05 | |
| referral_bonus | +0.10 | alag se add hota hai, bucket logic ko bhi drive karta hai |
| applicant_pressure | -0.05 | "Easy apply" + popular company + purani post |

**Bucket rules**
- `score >= 65` → apply_now
- `40 <= score < 65` aur `has_referral_possible` → apply_with_referral
- `40 <= score < 65` aur referral nahi → apply_now (low priority) ya user setting
- `< 40` → skip (lekin user override kar sake)
- Thresholds config mein; Stage 2 mein calibrate.

**LLM ka role:** score nahi deta, sirf (a) JD se required vs nice-to-have skills aur seniority extract karta hai (structured JSON), (b) reasons ko readable text banata hai. Score deterministic rahe taake explain ho sake.

## 5. Phases

### Phase 1: Feature extraction layer
**Tasks**
- `featureExtractor.js` + har feature module pure function. JD parsing ke liye LLM structured extraction (cache per job, taake dobara call na ho).
- `skillMatch`: user skills ko normalize (React.js = ReactJS = React), required vs nice-to-have, embedding similarity fallback.
- Profile ka single source: resume (#9) se skills/experience/years.
- Unit tests har feature ke liye (edge cases: skills missing, salary missing → feature `null` aur weight redistribute).

**Acceptance criteria**
- 20 sample jobs + 1 profile ka fixture; features expected range mein.
- Missing data crash nahi karta; `null` features ka weight baqi par distribute.
- LLM extraction cached; same job par dobara call nahi.

### Phase 2: Stage 1 scorer + buckets + explanation
**Tasks**
- `stage1Weighted.js`, `bucketEngine.js`, `explain.js` (template: "Skills 8/10 match (+), experience 2 saal kam (−), post 21 din purani (−)").
- API: `POST /api/win/score` (single job), `POST /api/win/score/batch` (jobs list), caching in `application_scores`.
- Job Finder (#1 feature list wali) ke results par auto-score; Hard Filter pass hone ke baad hi.
- UI: badge (colored), sort by score, filter by bucket, "Why this score?" panel.

**Acceptance criteria**
- Same input → same score (deterministic).
- Batch 50 jobs par LLM calls ≤ 50 (ek per uncached job) aur budgetGuard respect.
- UI mein reasons top 3 dikhein.
- Hard-filtered jobs par score nahi, reject reason dikhe.

### Phase 3: Outcome labeling pipeline
**Tasks**
- Tracker events (#8): Saved→Applied par `applied_at` + `features_snapshot` save. Applied→Interview/Rejected par outcome.
- Gmail (#13) detected status se outcome auto-set.
- **Ghosted rule:** applied ke 21 din baad koi outcome nahi → `ghosted` (config), lekin training mein "uncertain" mark.
- Manual correction UI (user outcome badal sake).

**Acceptance criteria**
- Naye application par snapshot bane; baad mein job change ho to snapshot same rahe.
- Gmail event se outcome update; duplicate events idempotent.

### Phase 4: Evaluation + feedback in UI
**Tasks**
- Dashboard (#15 mein section): bucket-wise interview rate ("apply_now: 18%, skip: 3%"). Jab tak 20+ labeled outcomes na hon, "Abhi data kam hai" dikhao, fake accuracy nahi.
- Offline eval script: AUC, Brier score, calibration plot.

**Acceptance criteria:** metrics script sample data par chale; kam data par honest message.

### Phase 5: Stage 2 calibration (per-user)
**Tasks**
- Condition: user ke paas ≥ 40 labeled outcomes aur dono classes (interview aur non-interview) mein ≥ 8.
- Logistic regression (L2 regularized) features par; Stage 1 weights prior ki tarah blend: `w_final = α·w_user + (1-α)·w_stage1`, α data size ke saath badhe (max 0.7).
- Implementation: chhota JS implementation ya Python micro-script; models `user_model_weights` mein.
- Time-based train/test split (random nahi), AUC Stage 1 se behtar na ho to Stage 1 par rehna.
- Weekly retrain job.

**Acceptance criteria**
- Chhote data par Stage 2 activate nahi hota.
- Retrain AUC compare karke hi model switch ho; `model_version` badle.
- Fallback hamesha Stage 1.

### Phase 6 (future spec): Stage 3 pooled model
Sirf design note: anonymized, aggregated features + outcomes, explicit user consent, k-anonymity, privacy policy update. Alag spec likho; ab implement mat karo.

## 6. Guardrails
- Score ko "guarantee" mat dikhao; label: "Estimated fit".
- Skip bucket mein bhi user apply kar sake.
- Bias check: score mein naam, gender, nationality jaisi cheezein feature **nahi**. Region sirf eligibility (work authorization/remote policy) ke liye.
- Data leakage: training mein sirf apply-time snapshot use ho.

## 7. Done definition
Phases 1-5 acceptance pass, tests green, weights config documented, feature flag aur tier gating (Free: score badge, Pro: reasons + buckets, Master: Stage 2 personalization).
