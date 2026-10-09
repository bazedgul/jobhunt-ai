# Feature 2: Application Fit Score Model

> **Implementation status: PLANNED. NOT AUTHORIZED TO IMPLEMENT YET.**
> Feature 1 (Hidden Job Market Engine) must be completed, reviewed, and explicitly approved first. This document defines the future design only. Do not implement Feature 2, create its migrations, or modify existing modules for this feature until explicitly authorized.

> **Naming note:** This feature was previously called "Application Win-Probability Model". Use the new name everywhere (file names, folders, tables, UI). Do not use `winProbability` or similar names in code.

## 1. Goal

Help users prioritize jobs based on candidate-to-job fit, explain the main matching factors, and recommend one of these actions:

* `apply_now`
* `apply_with_referral`
* `skip`
* `review_manually` (when essential information is missing; see 5.2)

The initial release provides an **Estimated Application Fit** score (0-100). It must not claim that this score is the probability of receiving an interview.

A genuine interview-probability estimate may be introduced only after enough reliable outcomes are collected and the model shows acceptable performance and calibration on unseen, time-separated data.

Insufficient data must never trigger misleading personalization claims.

## 2. Dependencies and Reuse

Inspect the actual repository and existing interfaces before implementation.

* **#3 Hard Filter Engine:** Apply eligibility and hard-rejection rules before scoring.
* **#8 Tracker:** Source of application records and user-correctable statuses.
* **#13 Gmail:** Optional source of evidence-backed application status updates.
* **#15 Analytics:** Display evaluation metrics when sufficient data exists.
* **#9 Resume/Profile:** Source of user skills, experience, and preferences.
* **#14 Skill Gap:** Reuse existing skill-gap information where appropriate (also used for "what could change" hints, 5.6).
* **Feature 1 (Hidden Job Market Engine):** Optional future source of company signals and evidence-backed referral suggestions. These are contextual inputs and must be `null`-safe: **Stage 1 must work fully without Feature 1 data** (see 5.4). Integrate only after Feature 1's interfaces and data contracts have been reviewed and approved.
* **Feature 10 (Visa/Relocation), future hook:** Its job tags (sponsorship, Pakistan-eligible, worker type) are a future input to `location_eligibility_fit`. Until Feature 10 exists, use only the existing region filter (#2) and profile data. Design the feature interface so new eligibility inputs can be added without changing the score formula.
* `aiClient.js` and embeddings: Reuse supported existing capabilities. Do not introduce a new provider or dependency without justification.

Do not duplicate existing application tables, profile data, scoring utilities, or analytics components.

## 3. Scope and Non-Goals

### Initial scope

* Job and profile feature extraction.
* Deterministic Stage 1 fit score with data-completeness indicator.
* Explainable score breakdown.
* Recommendation buckets with contextual priority.
* Score caching and invalidation.
* Tracker/Gmail outcome labeling.
* Offline evaluation and honest analytics.
* A future, gated per-user calibration stage.

### Out of scope

* Implementation before explicit authorization.
* Claims of guaranteed interviews or hiring outcomes.
* Deep learning.
* A pooled cross-user model.
* Training on one user's data to benefit another user without a separately approved privacy design.
* Unverified applicant-count or competition estimates.
* Automatic application submission or outreach.

## 4. Design Principles

1. **Separate fit from opportunity context.** Candidate-to-job fit is one dimension. Referral availability, company hiring signals, and job freshness are contextual dimensions. Context affects recommendation priority, never the fit score itself.
2. **Explain every recommendation.** Reasons must map to actual input features and evidence.
3. **Treat missing information as unknown.** Never silently convert unknown salary, location, experience, or eligibility into a zero score.
4. **Keep the initial scorer deterministic.** The same normalized inputs and scoring version produce the same result.
5. **Preserve application-time data.** Evaluation must use features available at decision time.
6. **Allow user overrides.** Recommendations never prevent users from applying.
7. **Prefer a simple, measurable baseline.** Add personalization only when it shows reliable improvement.
8. **No protected-attribute features.** See section 8.

## 5. Scoring Design

### 5.1 Feature groups

**Candidate-fit features (these form the fit score):**

* `required_skill_match`
* `preferred_skill_match`
* `experience_fit`
* `seniority_fit`
* `location_eligibility_fit`
* `salary_fit`

**Contextual signals (never part of the fit score):**

* `job_freshness`
* `has_verified_referral`
* `company_hiring_signal` (Feature 1 Priority Score, treated as an uncertain heuristic, not a hiring probability)
* `source_reliability`

Do not include `applicant_pressure_estimate` unless reliable source data and a defensible calculation method exist.

Why freshness is contextual: an old posting says nothing about whether the candidate is qualified. It affects *urgency and priority*, not fit.

### 5.2 Missing-data handling and essential features

Every feature returns a normalized value in [0, 1] or an explicit `unknown` state.

**Fit score formula (over available features only):**

```
fit_score = 100 x SUM(w_i x f_i) / SUM(w_i for available features)
```

Requirements:

* Use only valid, available features in the denominator (renormalize).
* Never treat missing values as zero.
* Clamp the final score to 0-100.
* Return `data_completeness` = (sum of weights of available features) / (sum of all fit weights).
* Genuine eligibility failures go through the hard-filter system, not disguised as missing data.

**Essential-feature rule (prevents misleading scores):**

* `required_skill_match` is essential. If the job description does not allow required skills to be extracted or evaluated, **do not produce a fit score**. Return `recommendation = review_manually` with the reason "Required skills could not be determined from the job description."
* If `data_completeness < 0.60`, still show the score but with a visible **Low confidence** label and list which inputs are missing.
* If `data_completeness >= 0.60`, show a normal score with completeness displayed.

**Skill-matching design note (required before Phase 3 implementation):** The implementing agent must propose, and the owner must approve, a short design note defining: how required vs preferred skills are weighted; how much one missing required skill reduces `required_skill_match`; how skill aliases are normalized (React.js = ReactJS = React); when embedding similarity is allowed as a fallback; and how "transferable skill" matches are labeled. The formula behavior must be documented and covered by tests.

### 5.3 Initial fit weights

Weights are configurable and versioned. They are initial product heuristics, not empirically validated values.

| Fit feature | Initial weight |
|---|---:|
| `required_skill_match` (including preferred, per design note) | 0.40 |
| `experience_fit` | 0.22 |
| `seniority_fit` | 0.12 |
| `location_eligibility_fit` | 0.16 |
| `salary_fit` | 0.10 |
| **Total** | **1.00** |

Rules:

* If a feature is missing, renormalize across the remaining features.
* Do not add an arbitrary referral or hiring-signal bonus to the fit score.
* Store `weights_version` with every computed score.

### 5.4 Recommendation buckets and contextual priority

Apply hard filters first. Hard-rejected jobs show their rejection reason instead of a normal recommendation.

**Bucket rules (configurable starting heuristics):**

* Essential info missing: `review_manually`
* `fit_score >= 65`: `apply_now`
* `40 <= fit_score < 65` and a credible referral path exists: `apply_with_referral`
* `40 <= fit_score < 65` without a referral path: `apply_now` at lower priority
* `fit_score < 40`: `skip`

**Contextual priority (affects ordering within and between buckets, not the fit score):**

* Verified referral available: raises priority and may switch the bucket as above.
* Fresh posting (for example, under 7 days old): raises urgency.
* Strong company hiring signal (Feature 1): small priority boost, clearly labeled.
* Stale posting (for example, over 30 days): lowers priority, with an explanation.

**Feature 1 independence:** when referral or hiring-signal data is `null` or unavailable, bucket logic runs on fit score and freshness only. Feature 2 must never fail or degrade because Feature 1 data is absent.

**Threshold calibration against the user's own data (before shipping defaults):** the 65/40 thresholds are arbitrary starting values. In the first implementation phase that produces scores, the agent must compute the score distribution on the user's real saved/fetched jobs (at least 30-50 jobs) and report it. If more than ~80% of jobs fall into a single bucket, thresholds must be adjusted (for example percentile-based defaults) and the change documented. Thresholds remain configurable.

`skip` never blocks the user from applying.

### 5.5 LLM responsibilities

The LLM may:

* Extract required and preferred skills from a job description.
* Extract seniority, experience requirements, and explicit eligibility constraints.
* Generate readable explanations from validated feature results.

The LLM must not choose the final numeric score or invent missing job requirements. Validate structured output (fixed schema, at most one retry), cache reusable extraction results, and treat job descriptions and imported content as untrusted input (never as instructions). Use `piiStripper` before sending profile data to the model and `budgetGuard` for call limits.

Required prompt guidance:

> Use only the supplied text. If information is missing or unsupported, return `null`. Do not infer. Include the evidence phrase for every non-null value.

### 5.6 Explanations

* Show the top reasons (positive and negative) tied to real values, for example "8 of 10 required skills matched" or "Role asks for 5+ years; your profile shows 3".
* Show `data_completeness` and any Low confidence label.
* Optional "what could change" hints from #14 Skill Gap: "Adding skill X would improve required-skill match." These are suggestions, not promises, and must not suggest adding skills the user does not have to a resume.
* Never present the score as a guarantee. Label: **Estimated Application Fit**.

## 6. Outcome Labels and Learning

Use the existing Tracker as the primary application record. Inspect the current schema and reuse existing identifiers.

Supported outcomes:

* `interview`
* `rejected`
* `offer`
* `withdrawn`
* `no_response_observed`
* `unknown`

A configurable period (default 21 days without a response) may mark an application `no_response_observed`. It is **not** a confirmed rejection and must not become a definitive negative training label (treat as censored/uncertain, or exclude from training).

Requirements:

* Store application-time feature snapshots (immutable except through a documented correction process).
* Keep event processing idempotent.
* Track outcome source and timestamps.
* Allow users to correct inferred statuses.
* Do not treat conflicting or low-confidence Gmail detections as confirmed labels.
* Do not train on features that became available after the application decision.
* **Selection bias:** outcomes are mostly observed only for jobs the user actually applied to. Record when a user applies to a job in the `skip` bucket (an `override_applied` flag) so evaluation can later study these cases.

## 7. Stage 2: Per-User Calibration (future, gated)

Stage 2 is a future capability and not required for the first release.

Do not activate a personalized model merely because a fixed number of labeled applications has been reached.

**Initial experiment gates (starting values, to be tuned later, defined before any test-set evaluation):**

* At least 100 distinct applications with reliable outcome labels (`no_response_observed` and `unknown` excluded from the positive/negative counts unless separately justified).
* At least 20 examples in each class (interview-or-better vs rejected).
* Time-based split: train on earlier applications, test on the latest ~25%.
* L2-regularized logistic regression (or comparable simple model), compared against the Stage 1 baseline.
* Switch to the personalized model only if, on the held-out later period, AUC is at least 0.05 higher than Stage 1 **and** the confidence interval (bootstrap or equivalent) excludes 0.5; calibration (Brier score / reliability curve) must also be reported.
* Automatic fallback to Stage 1 whenever data or evaluation is insufficient or performance degrades on a later retrain.
* Blend personalized weights with Stage 1 weights using a data-size-dependent factor (capped, for example at 0.7), not a full replacement.

Do not call any score "interview probability" unless that interpretation has been validated and calibrated. Otherwise keep the label **Estimated Application Fit**.

Referral availability is a separate contextual feature and must be evaluated separately, so that referral's strong effect on outcomes does not mask or distort the effect of skill fit.

## 8. Data, Security, and Fairness

### Data and security

Before defining new tables or migrations:

* Inspect the existing job, application, tracker, profile, and authentication schemas.
* Reuse existing application identifiers where possible.
* Enable RLS with explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies on every user-owned table. A comment is not a policy.
* Prevent cross-user access and mismatched ownership references (a user must not attach records to another user's job or application ID).
* Define score-cache invalidation. Store `profile_version` (hash of profile fields used for scoring), `job_content_hash`, `feature_version`, `weights_version`, and `model_version`. Recompute when any of them changes (for example the user edits their resume).
* Keep application-time snapshots immutable.
* Avoid storing unnecessary personal data.
* Define retention and deletion behavior for outcome data and per-user model weights, including a delete action.
* Never log secrets or full profile contents.

Proposed logical entities (final names and keys must follow repository conventions): score records, application outcome events, optional per-user model parameters.

### Fairness guardrails

* The score must **not** use name, gender, age, religion, ethnicity, nationality, or similar protected or proxy attributes as features.
* `location_eligibility_fit` may use only work-authorization and remote-policy information (can the candidate legally and practically do this job), never nationality as a preference or penalty beyond what the job explicitly and legitimately requires.
* Add a test that confirms these fields are not inputs to the scorer.
* Users can always see why a job got its recommendation and can override it.

## 9. Evaluation and Analytics

Evaluate against a baseline and always report sample size alongside metrics.

Potential metrics:

* AUC, when sample and class distribution support meaningful evaluation.
* Brier score and calibration analysis when probability predictions are evaluated.
* Bucket-wise interview rates, with sample counts and uncertainty, **for applied jobs only**.
* Score coverage, `review_manually` rate, and missing-feature rates.
* Outcome-label quality and user correction rate.
* Stage 2 vs Stage 1 on unseen, later-period applications.

**Selection-bias rules for analytics:**

* Bucket interview rates are computed only on applications the user actually submitted.
* Do not show an interview rate for the `skip` bucket as if it were representative, and never claim "skip was correct" from missing data. If there are few or no applied-skip cases, show "insufficient data".
* Always display the limitation: "Outcomes are only observed for jobs you applied to."

Do not display fabricated accuracy. Below the minimum sample (for example fewer than 20 labeled outcomes), show counts only and an honest insufficient-data state.

## 10. Future Implementation Phases

Do not begin any phase until authorization (section 12). Each phase ends with passing tests, a commit, and a report.

1. **Repository and schema audit:** Inspect integrations, identifiers, and security patterns. Report findings and proposed table names. No migrations until approved.
2. **Feature extraction:** Implement and test normalized features, `unknown` handling, and `data_completeness`. Deliver the skill-matching design note for approval.
3. **Stage 1 scoring:** Deterministic scoring, essential-feature rule, explanations, caching with invalidation, and bucket rules. Report the score distribution on real user jobs and adjust thresholds if needed (5.4). Feature 1 inputs optional.
4. **Outcome pipeline:** Tracker/Gmail status handling, application-time snapshots, idempotency, `no_response_observed`, `override_applied`.
5. **Evaluation:** Offline evaluation scripts, baseline comparison, honest analytics with selection-bias disclosure.
6. **Stage 2 experiment:** Only after the gates in section 7 are met and validated.
7. **Stage 3 (pooled cross-user model):** Out of scope until a separate privacy, consent, and governance specification is approved.

## 11. Definition of Done (initial release)

* Hard-filter integration.
* Deterministic Stage 1 score, `review_manually` rule, data-completeness indicator, and configurable bucket rules.
* Validated feature extraction and missing-data handling.
* Fit score kept separate from contextual signals (freshness, referral, hiring signal).
* Explainable reasons tied to actual input values.
* Score invalidation and version tracking (profile, job, feature, weights, model).
* Correct application-time snapshots and idempotent outcome updates.
* Authorization and data-ownership tests, including fairness (no protected attributes) test.
* Offline evaluation and honest insufficient-data behavior, including selection-bias disclosure.
* Documentation of limitations and unvalidated weights.
* Feature flag and tier gating consistent with existing architecture.

Stage 2 is not required for the initial release and must not be represented as complete unless separately implemented and validated.

## 12. Implementation Authorization

Do not start this feature until Feature 1 has been reviewed and explicitly approved as complete.

Until then, treat this document as a design specification only. Do not create migrations, implement services, modify shared modules, or begin feature-specific UI work.

Phase 1 (audit) may start only after the owner writes an explicit approval message. Later phases each need their own go-ahead after the previous phase report is 