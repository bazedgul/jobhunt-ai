# JobHunt AI — Codebase Audit (Phase 0)

> Generated as part of the Auto Discovery, Scoring & Semi-Auto Apply Module blueprint.  
> Purpose: Map existing capabilities, identify reusable code, and prevent redundant implementations.

---

## 1. Project Overview & Architecture

- **Frontend Framework:** React 18.3.1 with Vite 6.0.5 (ES modules).
- **Styling & UI:** Tailwind CSS 3.4.17, Framer Motion 11.15.0, `react-hot-toast`, `react-icons`.
- **Database & Backend:** Supabase (PostgreSQL with Row Level Security, Auth, Edge Functions). Client: `@supabase/supabase-js` v2.98.0.
- **ORM / Query Layer:** Direct Supabase JavaScript client (`supabase.from(...)`), RPC calls, and raw SQL migrations in `database/` and `supabase/migrations/`.
- **Authentication Method:** Supabase Auth (Email/Password, OAuth, Session persistence in `src/context/AuthContext.jsx`).
- **Deployment Target:** Vercel (`vercel.json`, `jobhunt-ai-eight.vercel.app`), Supabase Edge Functions (`supabase/functions/`).
- **Browser Extension:** Chrome Extension Manifest V3 located in `extension/`.

### Directory Layout
```
job-hunt-ai/
├── database/                # Master schemas, fixes, SQL migrations
├── docs/                    # Architecture, features, and blueprint documentation
├── extension/               # Chrome Extension Manifest V3 (content scripts, service worker, popup)
│   ├── background/          # service-worker.js, auto-scraper.js
│   ├── content/             # ATS/job board scrapers + dashboard-sync.js
│   └── popup/               # Extension popup UI
├── src/
│   ├── components/          # Reusable UI components & modals
│   ├── context/             # React context providers (Auth, Gmail, Freelancing, Outreach, etc.)
│   ├── hooks/               # Custom React hooks (useJobs, useSubscription, useActivePlan, etc.)
│   ├── lib/                 # Core utilities and business logic
│   │   ├── ai/              # Universal AI client (aiClient.js, providers.js)
│   │   ├── jobs/            # Job fetchers (remoteOkAPI, remotiveAPI, adzunaAPI, jobMatchingAI)
│   │   ├── mapDiscovery/    # Map-based local business discovery engine
│   │   ├── gmailApi.js      # Comprehensive Gmail OAuth, parsing, syncing, sending
│   │   ├── jobMatcher.js    # Email-to-job matching algorithms
│   │   └── supabase.js      # Supabase client singleton
│   ├── pages/               # Application view pages
│   └── services/            # Specialized domain services
└── supabase/
    ├── functions/           # Edge functions (lemon-webhook, send-invite-email)
    └── migrations/          # Versioned Supabase SQL migration files
```

---

## 2. Capability Reuse Map (Existing vs Required)

| New Blueprint Need | Where it Lives Today | Status & Reusability |
|---|---|---|
| **Cover note & Tailoring** | `src/components/CoverLetterModal.jsx`, `src/lib/gemini.js` | **PARTIAL**: Has cover letter generation prompting Groq directly. Needs JD-aware tailoring, resume variant JSON generator, and strict honesty guard. |
| **Email-to-Job Status Updates** | `src/lib/gmailApi.js`, `src/lib/jobMatcher.js`, `src/context/GmailContext.jsx` | **DONE / PARTIAL**: Rich parsing & classification (confirmation, invite, rejection, offer) and company similarity matcher already built in `jobMatcher.js`. Needs auto-flip trigger to update job status on sync. |
| **ATS Form Autofill** | `extension/manifest.json`, `extension/content/` | **PARTIAL**: Extension Manifest V3 exists with `dashboard-sync.js` (two-way window/storage messaging). Currently scrapes jobs. Missing Greenhouse & Lever form fill scripts. |
| **Recruiter Outreach** | `src/pages/ContactsPage.jsx`, `src/pages/RecruiterOutreachPage.jsx`, `src/services/outreachAIService.js`, `src/services/contactFinderService.js` | **DONE**: Full contact management, lead scoring, and outreach email generation already in place. |
| **Interview Prep** | `src/pages/InterviewPrepPage.jsx`, `src/lib/interviewAI.js`, `src/lib/gemini.js` | **DONE**: Question generation, coaching, and answers tables already functional. |
| **Job Fetchers (RemoteOK, etc.)** | `src/lib/jobs/remoteOkAPI.js`, `remotiveAPI.js`, `jobicyAPI.js`, `arbeitnowAPI.js`, `theMuseAPI.js`, `adzunaAPI.js`, `jobAggregator.js` | **DONE for secondary sources**: Needs Greenhouse, Lever, and Ashby fetchers added with unified `JobFetcher` interface. |
| **Job Scoring** | `src/lib/jobs/jobMatchingAI.js` | **PARTIAL**: `scoreJob()` uses `aiJSON` to compute matchScore, matchLevel, skillMatch. Needs Zod schema alignment (stack, location/visa, experience, language breakdown) + hard filter pre-pass. |

---

## 3. Existing Models & Schema Overlap

### 3.1 `jobs`
- **Existing Table:** `public.jobs` (defined in `database/MASTER_SETUP.sql`).
- **Fields:** `id` (UUID), `user_id`, `title`, `company`, `location`, `description`, `url`, `status` (`'saved' | 'applied' | 'interview' | 'offer' | 'rejected'`), `job_type`, `experience_level`, `source`, `salary_min`, `salary_max`, `match_score`, `notes`, `tags`, `follow_up_date`, `deadline`, `applied_date`, `last_email_update`, `email_thread_id`, `company_email_domain`, `created_at`, `updated_at`.
- **Overlap Analysis:** Covers most `jobs` fields. Missing: `external_id`, `remote_type`, `fingerprint` (unique constraint for deduplication), and `source_id`.
- **Action:** Extend `public.jobs` via an additive migration rather than creating a duplicate table.

### 3.2 `applications`
- **Existing Tables:** `public.jobs` (stores application status) and `public.job_application_history` (in `database/APPLICATION_TRACKER_SCHEMA.sql`).
- **Fields in History:** `id`, `user_id`, `job_id`, `stage`, `previous_stage`, `source` (`'email' | 'manual' | 'extension' | 'ai'`), `email_id`, `notes`, `metadata`, `created_at`.
- **Overlap Analysis:** Lifecycle stages are already tracked. Missing: dedicated storage for `tailored_note` and `resume_variant` JSON.
- **Action:** Add `tailored_note TEXT` and `resume_variant JSONB` columns to `public.jobs` (or create a lightweight view/table linked to `job_id`).

### 3.3 `profiles` (Master Profile)
- **Existing Tables:** `public.user_profiles` (in `supabase/migrations/002_user_profiles.sql`) and `public.user_resumes` / `resume_versions` (in `supabase/migrations/20240606_user_resumes.sql`).
- **Fields in `user_profiles`:**
  - `parsed_skills` (JSONB)
  - `parsed_experience` (JSONB)
  - `parsed_projects` (JSONB)
  - `parsed_education` (JSONB)
  - `parsed_summary` (TEXT)
  - `location`, `phone`
  - `target_roles`, `target_locations`, `work_type`, `experience_level`, `salary_min`, `salary_max`, `notice_period`.
- **Overlap Analysis:** `user_profiles` already acts as the master profile!
- **Action:** Use `user_profiles` as `profile_master`. Add any missing honesty guard fields (`languages`, `visa_notes`) to `user_profiles`.

### 3.4 New Tables Required by Blueprint
- `job_sources`: To store enabled sources (Greenhouse board tokens, Lever companies, Ashby boards, RSS feeds).
- `job_scores`: To store detailed score breakdowns and reasoning, ensuring jobs are never scored twice.
- `provider_usage`: To record daily provider request counts and token counts to safeguard free-tier limits.

---

## 4. Existing LLM Client Architecture & Keys

### 4.1 Clients Found
1. **`src/lib/ai/aiClient.js` & `src/lib/ai/providers.js` (Universal Router):**
   - Supports multi-provider fallback (`groq`, `cerebras`, `sambanova`, `deepseek`, `together`, `fireworks`, `cohere`, `openrouter`, `huggingface`, `kimi`, `gemini`).
   - Supports key rotation between primary (`KEY`) and secondary (`KEY_2`).
   - Supports JSON parsing and fallback.
2. **`src/lib/aiProviders.js` (Duplicate Router):**
   - Redundant parallel multi-provider implementation.
3. **`src/lib/groqClient.js`:**
   - Thin wrapper on top of `src/lib/ai/aiClient.js`.
4. **`src/lib/gemini.js`:**
   - Named `gemini.js` but actually directly invokes Groq's endpoint with `VITE_GROQ_API_KEY`.
5. **Direct API calls:**
   - `CoverLetterModal.jsx`, `ResumeMatcherModal.jsx`, `interviewAI.js`, `learningAI.js`, `outreachAIService.js`, `freelancePlatformService.js` invoke Groq directly via `fetch`.

### 4.2 Environment Variables Audit
All environment variables in the Vite app are prefixed with `VITE_`.
Confirmed in `.gitignore`: `.env` and `.env*.local` are ignored. No secrets are logged or exposed.
Key names present in the project:
- `VITE_GROQ_API_KEY`, `VITE_GROQ_API_KEY_2`
- `VITE_GEMINI_API_KEY`, `VITE_GEMINI_API_KEY_2`
- `VITE_CEREBRAS_API_KEY`, `VITE_CEREBRAS_API_KEY_2`
- `VITE_OPENROUTER_API_KEY`, `VITE_OPENROUTER_API_KEY_2`
- `VITE_SAMBANOVA_API_KEY`, `VITE_SAMBANOVA_API_KEY_2`
- `VITE_COHERE_API_KEY`, `VITE_COHERE_API_KEY_2`
- `VITE_DEEPSEEK_API_KEY`, `VITE_DEEPSEEK_API_KEY_2`
- `VITE_TOGETHER_API_KEY`
- `VITE_FIREWORKS_API_KEY`
- `VITE_KIMI_API_KEY`
- `VITE_HUGGINGFACE_API_KEY`
- `VITE_GLM_API_KEY`
- `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_SECRET`, `VITE_GOOGLE_API_KEY`

---

## 5. Reuse Plan & Architecture Decision

1. **Database:** Do NOT create duplicate `profile_master` or `applications` tables. Extend `user_profiles` with `visa_notes` / `languages` and add `job_sources`, `job_scores`, `provider_usage`. Add `fingerprint` and dedupe index to `public.jobs`.
2. **LLM Calls:** Build the auto-discovery module on top of the established `src/lib/ai/aiClient.js` and `src/lib/ai/providers.js`, adding a PII-scrubber and `provider_usage` budget guard.
3. **Extension:** Keep `manifest.json` V3 and `extension/content/dashboard-sync.js`, add dedicated Greenhouse and Lever content scripts for autofill assist.
4. **Email Sync:** Hook into the existing `src/lib/gmailApi.js` and `src/lib/jobMatcher.js` to execute automatic application status transitions.
