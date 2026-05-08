# JobHunt AI - Project Plan

## 🎯 Goal
Create a smart job hunting system with Chrome Extension + Dashboard that helps aggregate, filter, and track job applications.

---

## 📁 Project Structure

```
job-hunt-ai/
├── extension/                 # Chrome Extension
│   ├── manifest.json
│   ├── popup/                 # Extension popup UI
│   │   ├── popup.html
│   │   ├── popup.css
│   │   └── popup.js
│   ├── content/               # Content scripts (inject into pages)
│   │   ├── linkedin.js
│   │   ├── indeed.js
│   │   └── glassdoor.js
│   ├── background/            # Service worker
│   │   └── service-worker.js
│   └── icons/
│
├── dashboard/                 # React Dashboard
│   ├── src/
│   │   ├── components/
│   │   │   ├── JobCard.jsx
│   │   │   ├── JobPipeline.jsx
│   │   │   ├── AIMatchScore.jsx
│   │   │   ├── ResumeUpload.jsx
│   │   │   └── EmailTemplates.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Jobs.jsx
│   │   │   ├── Applications.jsx
│   │   │   └── Settings.jsx
│   │   ├── lib/
│   │   │   ├── supabase.js
│   │   │   └── ai.js
│   │   └── App.jsx
│   └── package.json
│
└── README.md
```

---

## 🔧 Phase 1: Core Dashboard (This Session)

### Features:
1. ✅ Job listing with Kanban pipeline (Saved → Applied → Interview → Offer)
2. ✅ Manual job add form
3. ✅ Job card with company, title, salary, location
4. ✅ AI match score display
5. ✅ Filter by: Remote, Experience, Salary range
6. ✅ Search functionality
7. ✅ Dark theme (matching portfolio)

### Database Schema (Supabase):
```sql
-- Jobs table
CREATE TABLE jobs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  location TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  job_type TEXT, -- remote, hybrid, onsite
  experience_level TEXT, -- entry, mid, senior
  description TEXT,
  url TEXT,
  source TEXT, -- linkedin, indeed, glassdoor, manual
  status TEXT DEFAULT 'saved', -- saved, applied, interview, offer, rejected
  match_score INTEGER, -- AI calculated 0-100
  applied_date TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  user_id UUID
);

-- Applications tracking
CREATE TABLE applications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  job_id UUID REFERENCES jobs(id),
  resume_version TEXT,
  cover_letter TEXT,
  status TEXT,
  follow_up_date TIMESTAMP,
  response TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🔧 Phase 2: Chrome Extension

### Features:
1. Detect job pages (LinkedIn, Indeed, Glassdoor)
2. "Save to JobHunt" button inject
3. Auto-extract: Title, Company, Salary, Location, Description
4. Send to dashboard via API

---

## 🔧 Phase 3: AI Integration

### Features:
1. Resume parsing
2. Job-Resume match scoring
3. Cover letter generation
4. Smart filters based on skills

---

## 🔧 Phase 4: Gmail Integration

### Features (7 Total):

| # | Feature | Status | Priority |
|---|---------|--------|----------|
| 1 | Gmail OAuth & Connection | ✅ Done | P0 |
| 2 | Email Sync & Categorization | ✅ Done | P0 |
| 3 | Contact Extraction (Recruiters) | ✅ Done | P0 |
| 4 | Email Templates | ⚠️ Partial | P1 |
| 5 | Send Follow-up Emails | ❌ TODO | P1 |
| 6 | Follow-up Reminders | ❌ TODO | P2 |
| 7 | Email Analytics | ❌ TODO | P2 |

### Database Tables (7):
- `contacts` - Recruiter/HR contact management
- `gmail_sync_status` - OAuth tokens & sync state
- `email_sync` - Synced emails with categorization
- `email_templates` - Pre-built email templates
- `follow_up_reminders` - Auto follow-up scheduling
- `email_analytics` - Response rates & stats
- `job_email_threads` - Link emails to jobs

### Setup Required:
1. Google Cloud Console - Enable Gmail API
2. Create OAuth 2.0 credentials
3. Add env vars: `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_SECRET`
4. Run `GMAIL_INTEGRATION_TABLES.sql` in Supabase

**See:** `GMAIL_FEATURES.md` for detailed documentation

---

## 🚀 Tech Stack

| Component | Technology |
|-----------|------------|
| Dashboard | React + Vite + Tailwind |
| Extension | Chrome Manifest V3 |
| Database | Supabase |
| AI | Groq API (Free) |
| Auth | Supabase Auth |
| Hosting | Vercel |

---

## 📅 Today's Tasks

1. [ ] Setup React dashboard project
2. [ ] Create Supabase tables
3. [ ] Build job pipeline UI (Kanban)
4. [ ] Add job form
5. [ ] Job cards with filters
6. [ ] Basic Chrome extension structure
