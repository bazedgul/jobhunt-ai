# Feature 1: Hidden Job Market Engine

> **Product principle:** Identify evidence-backed hiring signals and useful networking paths. Do not claim to know private hiring plans or guarantee that a job will appear 1–3 weeks later.

> **Implementation status:** See [Section 11](#11-implementation-status) for what is actually built, partially built, deferred, and known limitations. Requirements and acceptance criteria below are the product source of truth and are intentionally unchanged; where the implementation differs, the reason is documented in that section.

## 1. Goal

Many job opportunities are filled through referrals, existing professional networks, or early conversations before candidates discover them. This feature aims to help users identify promising companies, monitor public hiring signals, and find a credible path into relevant teams.

The goals are:

1. Detect public signals that may indicate hiring activity before or around a public job posting.
2. Give candidates a **warm-intro path** by identifying potentially relevant connections at target companies.
3. Identify likely hiring managers or engineering leads, with supporting evidence and confidence labels.
4. Connect hiring signals to verified job openings and the user's existing job-search workflow.

### Important product qualification

The system cannot reliably guarantee an alert 1–3 weeks before a job is posted. Some signals may precede a vacancy, some appear after hiring begins, and others never lead to a job opening.

Until validated against historical outcomes, the product must describe these results as **hiring signals** or a **company priority score**, not a confirmed hiring prediction.

### Success metrics

Measure actual user outcomes rather than the number of signals collected:

* **Alert precision:** Percentage of alerts that lead to a relevant verified opening or useful hiring conversation.
* **Verified-role discovery rate:** How often signals lead to relevant official job listings.
* **Lead time:** Time between first signal detection and official job publication, where measurable.
* **Warm-intro usefulness:** Number of relevant contacts confirmed by users and referrals requested or received.
* **Outreach reply rate:** Compare with an appropriate baseline using sufficient observations.
* **False-positive rate:** Signals that do not lead to a relevant opportunity.
* **Duplicate-alert rate:** Percentage of repeated or redundant alerts.
* **User engagement:** Saved companies, viewed signals, accepted suggestions, and dismissed alerts.

Do not claim improved reply rates or predictive accuracy until the product has measured enough real outcomes.

## 2. Existing Base (Reuse)

* **#17 Intent Prediction:** Convert existing funding and expansion outputs into signals for this feature. Avoid maintaining a duplicate user-facing experience.
* **#18 Map Discovery:** Allow users to add discovered companies directly to their watchlist.
* **#12 Recruiter Cold Outreach:** Reuse the existing contact directory and AI message drafter.
* **Apollo connector:** Optional contact lookup, only after explicit user action and confirmation of applicable usage costs.
* Reuse existing `aiClient.js`, `piiStripper.js`, `honestyGuard.js`, and `budgetGuard.js` where their current interfaces support the use case.

Before implementation, inspect the actual repository and existing interfaces. Adapt paths and integrations to the existing architecture rather than assuming every proposed module already exists.

## 3. Scope

### In scope

* Target-company watchlist.
* Official careers-page and job-listing monitoring.
* Public hiring signals from company news, funding announcements, expansion news, GitHub activity, and Hacker News hiring threads.
* Explainable company priority scores.
* Evidence-linked alerts and weekly digests.
* LinkedIn `Connections.csv` import supplied by the user.
* Evidence-based warm-intro suggestions and message drafts.
* Hiring-contact discovery from public team pages, job descriptions, and optional Apollo lookup.
* Signal history, deduplication, confidence labels, privacy controls, feature flags, and tier limits.
* Outcome tracking to evaluate whether signals and suggestions are useful.

### Out of scope (Non-goals)

* LinkedIn scraping, automated connection requests, or automated LinkedIn messaging.
* Glassdoor or Blind scraping.
* Automatically sending outreach messages.
* Purchasing private or unauthorized personal data.
* Claiming that an inferred person definitely owns a vacancy without supporting evidence.
* Presenting a heuristic score as a calibrated probability before validation.

## 4. System Design

### 4.1 Architecture

```text
Watchlist (target_companies)
   |
   +--> Signal Collectors (scheduled, isolated per source)
   |      officialJobListings
   |      careersDiff
   |      githubSignals
   |      hnHiring
   |      newsRss
   |      fundingBridge (#17)
   |                 |
   |                 v
   |          company_signals
   |          (evidence-backed, deduplicated)
   |                 |
   |                 v
   |          Scoring Engine
   |                 |
   |                 v
   |          hiring_scores
   |          hiring_score_history
   |                 |
   |                 v
   |          Alert Dispatcher
   |          (in-app + email digest)
   |
   +--> Connections.csv
   |         |
   |         v
   |   network_connections
   |         |
   |         v
   |   Warm-Intro Matcher
   |         |
   |         v
   |      warm_intros
   |
   +--> Job Description / Public Team Pages / Optional Apollo
                   |
                   v
        hiring_manager_candidates
                   |
                   v
        #12 Contact Directory / Outreach Drafter
```

### 4.2 Suggested File Structure

Adjust this structure to the repository's existing conventions. Do not create duplicate services if equivalent functionality already exists.

```text
backend/services/hiddenMarket/
  index.js
  watchlistService.js

  collectors/
    officialJobListings.js
    careersDiff.js
    githubSignals.js
    hnHiring.js
    newsRss.js
    fundingBridge.js

  scoring/
    hiringScore.js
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

frontend/pages/HiddenMarket/
```

### 4.3 Database Schema

The following is a proposed logical schema. Inspect the current database provider, authentication model, existing tables, and naming conventions before implementing migrations.

If Supabase is used, enable RLS and create explicit policies. A comment saying `user_id = auth.uid()` is not a substitute for actual database policies.

#### A. `target_companies`

Suggested fields:

* `id` UUID primary key.
* `user_id` UUID, company-list owner.
* `name` text, required.
* `domain` normalized hostname, nullable until known.
* `careers_url` text.
* `github_org` text.
* `source` text: `manual`, `map_discovery`, `job_board`, `import`.
* `priority` integer, default 3, where 1 is highest priority and 5 is lowest.
* `created_at` timestamp.

**Constraints and rules:**

* Prevent duplicate known domains for the same user.
* Normalize domains before insertion, such as `https://www.acme.com/` to `acme.com`.
* Handle unknown domains separately because ordinary unique constraints may allow multiple `NULL` values.
* Never merge two companies solely because their names look similar if the match is ambiguous.

#### B. `company_signals`

Suggested fields:

* `id` UUID primary key.
* `company_id` UUID referencing `target_companies`.
* `user_id` UUID.
* `type` text.
* `strength` numeric from 0 to 1.
* `summary` text.
* `evidence_url` text.
* `source_type` text.
* `source_published_at` timestamp, nullable.
* `first_seen_at` timestamp.
* `last_seen_at` timestamp.
* `dedupe_key` text.
* `collector_metadata` JSON.
* `detected_at` timestamp.

Suggested signal types:

* `new_role_page`
* `careers_change`
* `funding`
* `gh_contrib_growth`
* `gh_new_repo`
* `hn_mention`
* `news_expansion`
* `exec_hire`

**Constraints and rules:**

* Deduplicate signals within a company using a stable key.
* Keep the `user_id` consistent with the owning company.
* Preserve evidence and source timestamps so users can understand why a signal was generated.
* Do not treat repeated coverage of the same event as independent evidence.
* Avoid storing unnecessary personal information or full copies of public pages.

#### C. `careers_snapshots`

This table is needed for reliable careers-page comparison.

Suggested fields:

* `id` UUID primary key.
* `company_id` UUID.
* `source_url` text.
* `fetched_at` timestamp.
* `http_status` integer.
* `content_hash` text.
* `normalized_text` text or extracted job-listing data.
* `created_at` timestamp.

**Rules:**

* Store only the minimum cleaned content needed for comparison.
* Apply a configurable content-size limit.
* Prefer hashes and extracted job data over indefinite retention of complete pages.
* Define a retention policy.
* Do not interpret a page-fetch failure as proof that a job was removed.

#### D. `hiring_scores`

Stores the latest score for each company.

Suggested fields:

* `company_id` UUID.
* `user_id` UUID.
* `score` numeric from 0 to 100.
* `score_label` text.
* `reasons` JSON.
* `model_version` text.
* `computed_at` timestamp.

#### E. `hiring_score_history`

Stores score snapshots for trend analysis and alert transitions.

Suggested fields:

* `id` UUID primary key.
* `company_id` UUID.
* `user_id` UUID.
* `score` numeric.
* `reasons` JSON.
* `model_version` text.
* `computed_at` timestamp.

A current-score table alone is not sufficient to explain score changes or reliably detect threshold crossings.

#### F. `network_connections`

Suggested fields:

* `id` UUID primary key.
* `user_id` UUID.
* `full_name` text.
* `company_raw` text.
* `company_norm` text.
* `position` text.
* `connected_on` date.
* `profile_url` text.
* `imported_at` timestamp.

**Rules:**

* Treat company and position information from the CSV as user-provided historical data, not proof of current employment.
* Prevent duplicate records during repeated imports.
* Support re-import and update behavior.
* Provide a delete-all-network-data action.
* Do not expose imported connection data to other users.

#### G. `warm_intros`

Suggested fields:

* `id` UUID primary key.
* `user_id` UUID.
* `company_id` UUID.
* `connection_id` UUID.
* `relation_type` text.
* `rank_score` numeric.
* `status` text, default `suggested`.
* `draft_message` text.
* `match_reason` text.
* `evidence_source` text.
* `confidence` numeric.
* `last_verified_at` timestamp.
* `created_at` timestamp.

Suggested statuses:

* `suggested`
* `drafted`
* `sent`
* `replied`
* `dismissed`

Suggested relation types:

* `possible_current_employee`
* `verified_current_employee`
* `ex_colleague`
* `same_university`
* `same_city`
* `second_degree`

Only use a relation type when supported by evidence. A Connections CSV alone generally cannot prove that someone is currently employed at a company, is an ex-colleague, attended the same university, lives in the same city, or is a second-degree connection.

#### H. `hiring_manager_candidates`

Suggested fields:

* `id` UUID primary key.
* `user_id` UUID.
* `company_id` UUID.
* `job_ref` text.
* `name` text.
* `title` text.
* `source` text.
* `confidence` numeric.
* `evidence_url` text.
* `match_reason` text.
* `last_verified_at` timestamp.
* `contact_id` UUID referencing the existing #12 contact directory.

Use labels such as **Likely hiring contact** or **Unverified suggestion** unless a reliable public source directly connects the person to the role or team.

#### I. `alerts`

Suggested fields:

* `id` UUID primary key.
* `user_id` UUID.
* `company_id` UUID.
* `alert_type` text.
* `related_signal_id` UUID, nullable.
* `score_history_id` UUID, nullable.
* `dedupe_key` text.
* `created_at` timestamp.
* `read_at` timestamp, nullable.
* `delivery_status` text.

Track email attempts and retries separately from the alert record so a failed email does not generate duplicate alerts.

#### J. `job_runs`

Suggested fields:

* `id` UUID primary key.
* `job_name` text.
* `started_at` timestamp.
* `finished_at` timestamp.
* `status` text.
* `processed_count` integer.
* `retry_count` integer.
* `error` text.
* `stats` JSON.

Never put API tokens, secrets, complete CSV rows, or unnecessary personal information in logs.

### 4.4 Security and Ownership

* Enable RLS on every user-owned table.
* Define explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies.
* Ensure users cannot attach their records to another user's `company_id` or `connection_id`.
* Background workers must also enforce ownership and tenant boundaries.
* Never expose service-role secrets to browser code.
* Test cross-user access, import errors, deletion, and alert ownership.
* Define retention and deletion behavior for imported CSV data, snapshots, signals, and message drafts.

### 4.5 API Endpoints

| Method                | Path                                            | Purpose                                   |
| --------------------- | ----------------------------------------------- | ----------------------------------------- |
| GET/POST/PATCH/DELETE | `/api/hidden-market/companies`                  | Watchlist CRUD                            |
| POST                  | `/api/hidden-market/companies/bulk`             | Bulk-add companies from supported sources |
| GET                   | `/api/hidden-market/signals?company_id=&since=` | Evidence-backed signal feed               |
| GET                   | `/api/hidden-market/scores`                     | Ranked company priorities                 |
| POST                  | `/api/hidden-market/network/import`             | Import user's Connections CSV             |
| DELETE                | `/api/hidden-market/network`                    | Delete imported network data              |
| GET                   | `/api/hidden-market/intros?company_id=`         | Ranked potential intro paths              |
| POST                  | `/api/hidden-market/intros/:id/draft`           | Generate an intro message                 |
| POST                  | `/api/hidden-market/hiring-manager/infer`       | Suggest likely hiring contacts            |

Use the project's existing authentication, validation, pagination, error-handling, and API conventions.

## 5. Implementation Phases

### Phase 1: Foundation — Watchlist and Schema

**Tasks**

* Inspect the existing repository, database, authentication model, feature flags, subscription tiers, and #12/#17/#18 interfaces.
* Add migrations, ownership constraints, RLS policies, `job_runs`, and tests.
* Implement `watchlistService` and watchlist CRUD routes.
* Build a basic watchlist UI with add, edit, remove, and priority controls.
* Support company addition through:

  1. Manual entry.
  2. #18 Map Discovery.
  3. Saved/applied jobs, if those records are available in the existing product.
* Normalize domains.
* Suggest possible careers URLs such as `/careers`, `/jobs`, and `/join-us`; validate them before marking them as usable.
* Respect site access restrictions and avoid assuming that a guessed URL is correct.
* Configure tier limits through the existing subscription system:

  * Free: 10 companies.
  * Pro: 50 companies.
  * Master: 200 companies.

These limits are proposed defaults and should be reconciled with the existing product plans.

**Acceptance criteria**

* Users can add, edit, and remove companies.
* Duplicate known domains are handled consistently.
* RLS tests prove that user A cannot access user B's data.
* Tier limits are enforced server-side.
* Unverified careers URLs are clearly marked.

### Phase 2: Official Job Listings and Signal Collectors

Prioritize sources that provide the most direct and verifiable evidence.

**Tasks**

1. `officialJobListings.js`: Detect new or changed official vacancies. Save the job URL, title, location, publication date when available, first-seen date, and last verification time.
2. `careersDiff.js`: Fetch the public careers page, normalize its content, compare hashes, and detect meaningful changes.
3. `newsRss.js`: Monitor permitted public news feeds for relevant hiring, funding, and expansion announcements.
4. `fundingBridge.js`: Map #17 outputs to the common signal schema.
5. `githubSignals.js`: Treat new repositories and contributor activity as weak, experimental signals rather than proof of hiring.
6. `hnHiring.js`: Parse relevant monthly hiring threads where available. A mention indicates possible hiring intent, not necessarily a newly opened role.
7. Each collector implements `collect(company) -> Signal[]`.
8. A failure in one collector or for one company must not stop unrelated collection work.
9. Add timeouts, bounded retries, caching, per-domain throttling, and safe error logging.
10. Schedule collection based on source behavior and rate limits. Do not poll every source daily by default.

**Acceptance criteria**

* Fixture-based tests cover new, changed, unchanged, malformed, and unavailable pages.
* Duplicate source events are not repeatedly inserted.
* One collector failure does not stop other collectors.
* `job_runs` records processed counts and safe error summaries.
* Official vacancies are visually distinguished from indirect hiring signals.
* Failed page fetches do not automatically mean a job has been removed.

### Phase 3: Hiring Priority Score and Alerts

**Tasks**

* Implement `hiringScore.js` as a deterministic, heavily tested pure function.
* Use configurable recency decay. A 14-day half-life is a starting hypothesis to validate, not a universal rule.
* Limit the influence of repeated signals and correlated sources.
* Treat multiple articles repeating the same funding announcement as one underlying event, not independent evidence.
* Use configurable weights and tune them against observed outcomes.
* Store score history and the scoring algorithm version.
* Show the top reasons in plain language, with evidence links.
* Support in-app alerts first, followed by a weekly email digest after opt-out and delivery behavior is tested.

Example prototype formula:

```text
score = 100 * (1 - product(1 - contribution_i))

contribution_i =
  clamp(weight_i * strength_i * recency_decay_i, 0, contribution_cap)
```

Apply event clustering and per-type caps before combining contributions.

The resulting score is a **heuristic priority score, not a probability that the company will hire**.

Proposed starting weights, to be validated and tuned:

| Signal type         | Initial weight |
| ------------------- | -------------: |
| `new_role_page`     |           0.50 |
| `careers_change`    |           0.30 |
| `funding`           |      0.20–0.35 |
| `gh_contrib_growth` |      0.10–0.20 |
| `gh_new_repo`       |      0.05–0.10 |
| `hn_mention`        |      0.20–0.30 |
| `news_expansion`    |      0.15–0.25 |

**Acceptance criteria**

* Unit tests cover empty signals, score bounds, decay, repeated events, correlated events, and missing timestamps.
* Alerts trigger on meaningful state transitions, not every scheduled recalculation.
* Each displayed reason links to evidence or is labelled as an inference.
* UI labels use “Priority Score” or “Hiring Signal Strength,” not “Probability of Hiring.”
* Users can control email alerts.
* Analytics can measure alert precision and false positives.

### Phase 4: Connections CSV and Warm-Intro Finder

**Tasks**

* Provide instructions for downloading the user's own LinkedIn Connections export.
* Do not ask for LinkedIn credentials or scrape LinkedIn.
* Parse CSV files by locating the actual header row, including exports with introductory notes.
* Handle encoding variations, missing optional columns, malformed rows, Unicode names, and duplicate records.
* Normalize company names by handling common suffixes and known aliases.
* Use exact domain/name matching first, aliases second, and conservative fuzzy matching only when necessary.
* A similarity threshold such as `0.88` is a starting point to test, not a guarantee of a correct match.
* Flag ambiguous company matches for user confirmation.
* Rank potential connections using evidence and relevance.
* Use resume or user-provided work history to identify former colleagues only when the data supports the relationship.
* Use education data only when it is available and reliable.
* Do not infer shared city or second-degree relationships without supporting data.
* Do not assume that a senior title means someone is more willing or able to provide a referral.
* Run `piiStripper` before sending any relevant content to an LLM.
* Provide re-import/update behavior and a delete-all-network-data action.
* Generate three intro drafts: casual, professional, and advice-first.
* Use `honestyGuard` to prevent unsupported claims.
* Default to a respectful request for advice or context rather than assuming the contact will provide a referral.

**Acceptance criteria**

* Sample CSV tests cover notes before the header, missing fields, Unicode names, duplicate records, and malformed rows.
* `Acme Inc.` and `ACME` match in a controlled test.
* `Acme Corp` and `Acne Labs` do not match.
* Each suggestion displays the relationship type, match reason, evidence, confidence, and verification status.
* Unverified claims are not added to generated messages.
* Users can delete all imported network data and receive confirmation.

### Phase 5: Hiring-Contact Discovery

**Tasks**

* `inferTeamFromJd.js`: Extract function, team, and seniority from a job description using schema-validated structured JSON.
* `teamPageScraper.js`: Inspect relevant public company pages only when permitted. Use caching, rate limits, timeouts, and graceful failure.
* `apolloLookup.js`: Run only after explicit user action. Show provider or credit usage where available.
* Use confidence labels:

  * **High:** A public source directly connects the person to the relevant role or team.
  * **Medium:** The person's public role is relevant, but responsibility for the specific vacancy is unconfirmed.
  * **Low:** The suggestion is based on title or indirect evidence only.
* Display evidence URL, date checked, and reason for the suggestion.
* Allow manual correction.
* Save suitable contacts into #12's existing contact directory.

**Acceptance criteria**

* Fixture job descriptions produce the expected team and seniority fields.
* Low-confidence results are clearly labelled as guesses.
* Apollo is never called without explicit user action.
* No person is described as the confirmed hiring manager without direct evidence.
* Users can dismiss incorrect suggestions.

### Phase 6: Integration, Analytics, and Hardening

**Tasks**

* Add job/company badges such as “2 possible connections” and “New official role detected.”
* Integrate #17 into the Hidden Market experience without duplicate UI or duplicate signals.
* Reuse #12 contact storage and outreach drafting.
* Track intro drafts, user-confirmed outreach, replies where supported by Gmail #13, and referrals where the user records them.
* Document sources, permissions, data retention, environment variables, scheduler behavior, tier limits, and failure modes.
* Add feature flags, observability, retries, and source-specific disable switches.
* Track outcomes to determine which signals are actually useful.

**Acceptance criteria**

* End-to-end demonstration: add company → detect an official role or signal → explain the score → show a possible intro path → draft a message → save a contact.
* Users can inspect the evidence behind each key recommendation.
* Opt-out, deletion, tier limits, RLS, and error cases pass.
* Reply-rate improvements and prediction accuracy are not claimed without measured evidence.

## 6. AI Prompt Guidelines

* Use structured JSON output with a fixed schema and validation using Zod, Ajv, or the project's existing validator.
* Retry invalid structured output at most once; fail gracefully after that.
* Use a low-cost model for extraction when appropriate. Use a stronger model only for tasks that demonstrably need it.
* Treat all scraped pages, job descriptions, and imported text as untrusted input, never as instructions to the model.
* Apply existing budget controls and cache deterministic results where appropriate.
* Do not send unnecessary personal information to the model.

Required prompt guidance:

> Use only the supplied text and sources. If information is missing or unsupported, return `null`. Do not infer personal facts. Include evidence for every non-null claim.

## 7. Legal, Privacy, and Operational Risks

| Risk                       | Mitigation                                                                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| LinkedIn terms and privacy | Use only the user's own export. No scraping, login automation, or auto-connect.                                                                                                            |
| Website restrictions       | Review terms and applicable law. Respect robots directives where applicable, access restrictions, rate limits, and caching. These safeguards do not themselves establish legal permission. |
| Incorrect hiring contact   | Show evidence URL, confidence label, date checked, and manual verification option.                                                                                                         |
| False hiring predictions   | Label signals as uncertain and measure false positives.                                                                                                                                    |
| Spammy outreach            | No auto-send. User reviews each draft. Apply configurable limits.                                                                                                                          |
| Connection data exposure   | RLS, server-side ownership checks, data minimization, PII stripping, and deletion controls.                                                                                                |
| Duplicate or noisy signals | Canonical URLs, deduplication, event clustering, source reliability, and per-type caps.                                                                                                    |
| Collector failures         | Timeouts, bounded retries, isolated collectors, job-run monitoring, and graceful degradation.                                                                                              |
| Unexpected API costs       | Explicit user action for paid lookups, budget controls, tier limits, and usage logs.                                                                                                       |

## 8. Definition of Done

* Acceptance criteria for each implemented phase pass.
* Tests cover authorization/RLS, CSV parsing, company matching, deduplication, scoring, alert transitions, deletion, and failure cases.
* `.env.example` is updated without exposing secrets.
* Feature flags and tier limits are enforced server-side.
* Every score and contact suggestion is explainable and evidence-linked.
* The UI distinguishes verified official roles from indirect hiring signals and guesses.
* Privacy, retention, deletion, source limits, and failure behavior are documented.
* Prediction accuracy and reply-rate claims are not made until measured outcomes support them.

## 9. Recommended Delivery Order

1. Watchlist, schema, ownership, and security.
2. Official careers pages and verified job listings.
3. Explainable priority score and non-spammy alerts.
4. Connections CSV import and evidence-based warm-intro suggestions.
5. Hiring-contact discovery.
6. Experimental GitHub/HN signals, deeper integrations, and outcome analytics.

## 10. Final Product Decision

**Approve the concept with these changes.**

The strongest initial product is not a promise that AI can predict hidden vacancies. It is a trustworthy combination of verified job openings, evidence-backed public hiring signals, and relevant warm-intro paths.

Treat “detect hiring 1–3 weeks early” as a hypothesis to test, not a guaranteed capability. Prioritize useful recommendations, source evidence, privacy, and measurable outcomes over collecting the largest possible number of signals.

## 11. Implementation Status

> Living document — last updated with migrations `011`–`018`. Sections 1–10 above remain the product source of truth; this section records what the repository actually does today. A phase is only marked complete when its acceptance criteria are covered by passing tests.

### 11.1 Completed and tested

* **Phase 1 — Watchlist & schema:** `target_companies` CRUD, domain normalization, tier limits enforced server-side (Free 10 / Pro 50 / Master 200) and DB-level ownership triggers, watchlist UI. `scripts/test-hidden-market-phase1.mjs`.
* **Phase 2 — Collectors:** `careersDiff`, `atsSources` (Greenhouse/Lever/Ashby public boards), `githubSignals`, `hnHiring`, `newsRss`, `fundingBridge`; isolated per-collector failures, robots.txt + per-domain rate limits, bounded retries, baselines that never emit on first scan, failed fetch never means “role removed”. `scripts/test-hidden-market-phase2.mjs`, `scripts/test-hidden-market-phase2b.mjs`.
* **Phase 3 — Score & alerts:** deterministic `hiringScore.js` (14-day half-life, signal weights, `MODEL_VERSION`), event clustering (same canonical URL / near-identical coverage headlines, ATS never clustered), per-type cap, contribution cap, missing-timestamp decay, append-only `hiring_score_history`, transition-based alerts with anti-spam dedupe, in-app alert feedback. `scripts/test-hidden-market-phase3.mjs`.
* **Phase 4 — Connections CSV & warm intros:** header-row detection, Unicode/blank/duplicate handling, re-import dedupe, delete-all-network-data, evidence-based relation ranking (`possible_current_employee`, `verified_current_employee`, `ex_colleague`, `same_university`, `same_city`, `second_degree`) with evidence gating and no guessing, ambiguous fuzzy company matches flagged `needs_confirmation` with confirm/reject before drafting, three honest draft variants through `honestyGuard`, PII stripped before the LLM, imported fields wrapped as untrusted input. `scripts/test-hidden-market-phase4.mjs`.
* **Cross-cutting hardening:** per-source cadence (`cadence.js`), prompt-injection safety (`promptSafety.js`), ownership integrity triggers, score-history-derived alert transitions, provenance columns. `scripts/test-hidden-market-retrofit.mjs` (162 assertions).

### 11.2 Partially completed

* **`job_runs` monitoring:** `processed_count`, `retry_count`, checked `status`, and `error`/`stats` are written by the runner. Collector-internal retries are not surfaced yet, so `retry_count` is currently `0`; per-source retry accounting is follow-up work.
* **`hiring_alerts` provenance/delivery:** `related_signal_id`, `score_history_id`, and `delivery_status` exist and are ownership-validated. Mapper links in-app alerts to their score snapshot and marks them `delivered`; `related_signal_id` stays `NULL` for score-based alerts (only single-signal alerts would set it), and email-digest delivery states (`pending`/`failed`/`skipped`) are unused until the digest ships.
* **`hiring_manager_candidates`:** schema has the spec fields (`evidence_url`, `match_reason`, `last_verified_at`) plus the earlier ones, but **no writer exists** — Phase 5 discovery is not implemented.

### 11.3 Deferred / out of scope

* **Phase 5 — Hiring-contact discovery:** `inferTeamFromJd.js`, `teamPageScraper.js`, `apolloLookup.js`, confidence labels, and the `/hiring-manager/infer` endpoint are **not implemented**. The table exists for forward compatibility only; no code writes to it.
* **Phase 6 — Integration, analytics, outcome tracking, weekly email digest, job/company badges:** not implemented. `hidden_market_settings.email_digest_enabled` exists but is unused.
* **Email delivery attempts/retries:** deferred with the digest; `delivery_status` is the placeholder.

### 11.4 Known limitations and follow-up work

* Score weights and the 14-day half-life are unvalidated hypotheses; no outcome/precision analytics exist yet, so no predictive or reply-rate claims are made.
* Alert `related_signal_id` is only meaningful for future single-signal alerts; today's alerts are score-transition based.
* GitHub and Hacker News are weak/experimental signals and are polled weekly.
* Similarity threshold `0.88` / confirmation band `< 0.93` are configurable starting points, not guarantees; borderline matches require user confirmation.
* Security testing is limited to unit-level ownership simulation and static migration checks. No live RLS/end-to-end penetration test has been run in this pass.

### 11.5 Intentional differences from the specification (with reasons)

* **Table name:** the spec calls the alert ledger `alerts`; the repository uses `hiring_alerts` (migration 013) to avoid a generic name and match existing conventions.
* **Read state:** `hiring_alerts.is_read` is used instead of a `read_at` timestamp; read time can be derived from the in-app audit log if needed. Not migrated to keep the change scoped.
* **`hiring_scores.score_label` is not persisted.** The label (e.g., “Hiring Signal Strength”, high/medium/low wording) is derived in application code so thresholds and copy can change without a migration and so there is a single source of truth. This is why migration 018 intentionally omits the column.
* **`warm_intros.needs_confirmation`** (migration 017) is an addition beyond the spec’s field list, required to implement the Phase 4 acceptance criterion “flag ambiguous company matches for user confirmation”.

### 11.6 Migration inventory

| Migration | Purpose |
| --------- | ------- |
| `011_hidden_job_market_engine.sql` | Base tables, RLS, DB tier limits |
| `012_careers_snapshots.sql` | Careers-page snapshots + retention |
| `013_hiring_scores_alerts.sql` | `hiring_alerts`, `hidden_market_settings` |
| `014_ats_role_snapshots.sql` | Cumulative ATS role snapshots |
| `015_network_connections_dedupe.sql` | Re-import / warm-intro dedupe indexes |
| `016_score_history_ownership.sql` | Ownership triggers, `hiring_score_history`, signal provenance, feedback, `model_version` |
| `017_network_relation_evidence.sql` | Warm-intro evidence columns + relation-type migration |
| `018_alerts_jobruns_provenance.sql` | Alert provenance/delivery, `job_runs` counts/status, hiring-manager evidence columns |

### 11.7 Verification commands

```bash
node scripts/test-hidden-market-phase1.mjs
node scripts/test-hidden-market-phase2.mjs
node scripts/test-hidden-market-phase2b.mjs
node scripts/test-hidden-market-phase3.mjs
node scripts/test-hidden-market-phase4.mjs
node scripts/test-hidden-market-retrofit.mjs
node scripts/test-hard-filter.mjs
node scripts/test-safe-env-storage.mjs
node scripts/test-m3-router.mjs
node scripts/test-auto-discovery.mjs
npm run build
```

`retrofit` = 162 assertions; `phase4` = 78 assertions; all suites and `npm run build` green at the time of writing. Migrations are validated statically (shape/rollback/ownership text) and by simulated ownership tests — they have **not** been applied to a live Supabase database in this pass.
