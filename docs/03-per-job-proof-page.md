# Feature 3: Per-Job Tailored Portfolio / Proof Page

## 1. Goal
Har target job/company ke liye ek auto-generated mini page: **"Why I'm the fit for [Company]"**. Isme unke stack se match karte projects, links, aur chhota impact summary hota hai. Optional bonus: company ki website ka quick audit (3 concrete improvements).

Use case: cold outreach, referral message, ya recruiter ko email mein link. Direct ATS apply mein itna kaam nahi aata, isliye iska focus outreach/referral flow hai.

Success metric: page views, click-through from outreach, aur reply rate vs bina-page outreach.

## 2. Maujooda base (reuse)
- #9 Resume Builder (structured profile data), #10 Cover Letter (JD analysis logic)
- #7 Honesty Guard (verified claims only)
- #12 Cold Outreach (link email mein insert)
- #1 Hidden Market (hiring manager/intro context)
- GitHub profile (user ka `bazedgul`-type handle, user profile mein)
- `aiClient.js`, `piiStripper.js`

## 3. Scope
**In:** project library, JD→stack extraction, project selection, page generation (template), hosting under app route, view tracking (privacy-friendly), company audit (optional phase), expiry/unpublish.
**Out:** custom domain per page (baad mein), video/demo recording, auto-send.

## 4. System design

### 4.1 Flow
```
User: "Create proof page" on a job/company
   │
   ▼
Inputs: JD + company info + user's project_library + profile
   │
   ▼
JD Analyzer (LLM, JSON) ─► {stack[], domain, seniority, key_needs[]}
   │
   ▼
Project Matcher (embedding + keyword score) ─► top 2-3 projects
   │
   ▼
Copy Generator (LLM) ─► headline, 3 bullets, per-project "why relevant"
   │                       ▲
   ▼                       │ Honesty Guard: har claim project_library se verify
Page Builder (JSON "page_spec" → HTML template)
   │
   ▼
Preview → user edit → Publish ─► /p/:slug (public, noindex)
   │
   ▼
View Tracker (page_views) ─► notification "Acme se kisi ne page dekha"
```

### 4.2 Approach: page_spec ko DB mein JSON ki tarah rakho
HTML generate runtime par template se render ho. Fayda: edit aasaan, Vercel deploy pipeline ki zarurat nahi, aur app ke apne route `/p/:slug` se serve ho (SSR ya server-rendered HTML). Custom subdomain baad ka phase.

### 4.3 File structure
```
backend/services/proofPage/
  index.js
  projectLibrary.js        // import from GitHub + manual
  githubImporter.js
  jdAnalyzer.js
  projectMatcher.js
  copyGenerator.js
  honestyCheck.js          // honestyGuard.js wrapper + project facts
  pageSpec.schema.js       // zod
  renderer/
    templates/ (minimal.html, technical.html)
    renderPage.js
  tracking/
    recordView.js
    botFilter.js
  siteAudit/               // Phase 5
    fetchPage.js
    pageSpeed.js
    auditSummarizer.js
backend/routes/proofPage.js   // authenticated CRUD
backend/routes/publicProof.js // GET /p/:slug (no auth)
frontend/pages/ProofPage/     // Library, Builder, Preview, Analytics
```

### 4.4 Database
```sql
create table project_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  title text not null,
  summary text not null,               -- user-verified description
  tech_stack text[] not null,
  repo_url text, live_url text,
  impact_points text[],                -- sirf wo jo user ne confirm kiye
  screenshots text[],                  -- storage urls
  source text,                         -- github | manual
  verified boolean default false,      -- user ne confirm kiya
  embedding vector(768)                -- pgvector, ya jsonb
);

create table proof_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  job_id text, company_name text,
  slug text unique not null,           -- random 10-char, guessable nahi
  page_spec jsonb not null,
  template text default 'minimal',
  status text default 'draft',         -- draft | published | unpublished
  expires_at timestamptz,
  created_at timestamptz default now(),
  published_at timestamptz
);

create table page_views (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references proof_pages on delete cascade,
  viewed_at timestamptz default now(),
  ref_token text,                      -- outreach link ka unique token
  country text,                        -- coarse only
  device text,
  is_bot boolean default false
);
-- raw IP store mat karo.
```

### 4.5 Routes
- `GET /p/:slug?t=<ref_token>`: public, `noindex`, cached HTML
- `POST /api/proof/generate` {job_id | jd_text, company_name}
- `PATCH /api/proof/:id` edit spec
- `POST /api/proof/:id/publish` / `unpublish`
- `GET /api/proof/:id/analytics`
- Project library CRUD + `POST /api/proof/library/import-github`

## 5. Phases

### Phase 1: Project library
**Tasks**
- Table + CRUD UI.
- GitHub importer: public repos (name, description, languages, topics, stars, README summary). README ko AI se short summary karo, lekin **user ko review karna parega**: `verified=false` jab tak confirm na ho.
- Har project par user "impact points" khud likhe/confirm kare (numbers sirf user ke).
- Embedding generate karo (title+summary+stack).

**Acceptance criteria**
- Kam az kam 5 repos import hon; unverified projects page generation mein use na hon (ya warning ke saath).
- Impact points sirf user input se.

### Phase 2: Matching + copy generation
**Tasks**
- `jdAnalyzer.js` (structured JSON, cache).
- `projectMatcher.js`: score = 0.6·stack_overlap + 0.3·embedding_sim + 0.1·domain_match; top 3.
- `copyGenerator.js`: headline, intro (2 lines), per-project "kyun relevant", closing CTA. Prompt mein sirf diye gaye project facts. Output schema `pageSpec.schema.js`.
- `honestyCheck.js`: har noun/tech/claim ko project_library aur profile se cross-check; fail par regenerate (max 2) phir flag karke user ko dikhao.

**Acceptance criteria**
- Fixture JD par expected projects select hon.
- Test: AI jaan-boojh kar jhooti skill daale to guard pakde.
- Output schema validate ho.

### Phase 3: Renderer + hosting + editor
**Tasks**
- 2 templates (minimal, technical): responsive, light, fast (<100KB, no heavy JS), dark-mode support.
- `/p/:slug` public route, `X-Robots-Tag: noindex`, cache headers.
- Editor: section-wise edit, reorder projects, template switch, live preview.
- Publish/unpublish, optional expiry (default 60 din).
- PII: page par phone/personal email default off; sirf user ki chosen contact link.

**Acceptance criteria**
- Publish ke baad public URL bina login khule; unpublish par 404/410.
- Lighthouse performance ≥ 90 sample page par.
- Slug unguessable.

### Phase 4: View tracking + outreach integration
**Tasks**
- Har outreach link mein unique `?t=` token. `recordView`: bot filter (user-agent + link-preview crawlers like Slack/LinkedIn/Gmail proxy), 30-minute dedupe, coarse country only.
- Notification "kisi ne aapka page dekha" (digest, har view par spam nahi).
- #12 mein "Insert proof page link" button; #8 tracker card par views dikhein.
- Privacy line page footer mein: "Basic view analytics collected".

**Acceptance criteria**
- Bot hits count na hon; same viewer 30 min mein dobara count na ho.
- Analytics UI: views, unique, last viewed.

### Phase 5: Company site audit (optional bonus)
**Tasks**
- Company homepage fetch (robots respect) + Google PageSpeed Insights API (free) se performance/accessibility/SEO metrics.
- AI summarizer: 3 concrete, **verifiable** improvements (e.g. "hero image 2.4MB, LCP 4.1s"). Sirf measured data se, andaza nahi.
- Tone: helpful, critical nahi. Section default **off**; user review karke include kare.
- Disclaimer: "Public data par based quick observations."

**Acceptance criteria**
- Har suggestion ke saath metric/evidence ho; bina evidence ke suggestion drop.
- Site fetch fail par section gracefully skip.

### Phase 6: Polish
Template packs, PDF export of page, A/B (#9 of original list) ke liye variant support (do headline versions).

## 6. Risks
| Risk | Mitigation |
|---|---|
| AI jhoot likhe | Honesty Guard + verified projects only + user review before publish |
| Private repo leak | Sirf public repos import, publish se pehle preview |
| Company audit offend kare | Default off, polite tone, evidence-based |
| Page spam/abuse | Rate limit generation (Free 3/month, Pro 30, Master unlimited) |

## 7. Done definition
Phases 1-4 acceptance pass (Phase 5 optional), tests green, noindex verified, analytics privacy-compliant, tier gating configured.
