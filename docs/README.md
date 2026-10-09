# JobHunt AI - Documentation

> Smart Job Tracking System with AI-Powered Insights

## Quick Links

| Document | Description |
|----------|-------------|
| [System Architecture](./ARCHITECTURE.md) | Overall system design & data flow |
| [Tech Stack](./TECH_STACK.md) | Technologies & tools used |
| [Features](./FEATURES.md) | Complete feature list with status |
| [Components](./COMPONENTS.md) | UI component documentation |
| [API Reference](./API_REFERENCE.md) | API integrations & endpoints |
| [Database Schema](./DATABASE.md) | Supabase tables & relationships |
| [Extension Guide](./EXTENSION.md) | Chrome extension documentation |
| [Changelog](./CHANGELOG.md) | Version history & updates |

## Project Overview

JobHunt AI is a comprehensive job tracking system consisting of:

1. **React Dashboard** - Main web application for managing jobs
2. **Chrome Extension** - Save jobs from LinkedIn, Indeed, Glassdoor
3. **AI Integration** - Powered by Groq (Llama 3.3 70B)
4. **Supabase Backend** - Authentication & database

## Directory Structure

```
job-hunt-ai/
├── dashboard/                 # React + Vite application
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── context/          # React contexts (Auth, Theme)
│   │   ├── lib/              # Utilities (Supabase, AI)
│   │   └── App.jsx           # Main application
│   ├── public/
│   └── package.json
│
├── extension/                 # Chrome Extension (Manifest V3)
│   ├── manifest.json
│   ├── popup/                # Extension popup UI
│   ├── content/              # Content scripts
│   ├── background/           # Service worker
│   └── icons/
│
└── docs/                      # Documentation
    ├── README.md             # This file
    ├── ARCHITECTURE.md
    ├── TECH_STACK.md
    ├── FEATURES.md
    └── ...
```

## Getting Started

### Dashboard Setup

```bash
cd dashboard
npm install
npm run dev
```

### Extension Setup

1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select `extension/` folder

## Environment Variables

```env
# Dashboard (.env)
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_GROQ_API_KEY=your_groq_key
```

## Contributing

1. Read the documentation
2. Follow code style guidelines
3. Test before committing
4. Update documentation for new features

---

**Last Updated:** March 2026
# Hidden Job Market cron secrets

The daily Hidden Job Market workflow needs these GitHub Actions secrets:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only; never expose it to Vite/browser code)
- `GH_PAT` (optional GitHub personal access token; use this name because GitHub does not permit user-created secrets beginning with `GITHUB_`)
- `NEWS_API_KEY` (only if a configured news provider needs it)
- `GROQ_API_KEY` (only if AI role extraction is enabled)

The workflow also accepts repository variables or workflow inputs for `MAX_COMPANIES_PER_RUN`, `CRON_AI_RUN_CAP`, and `CRON_AI_DAY_CAP`; these are quotas, not secrets.
