# Changelog

All notable changes to JobHunt AI will be documented in this file.

## [1.2.0] - 2025-03-10

### Added

#### AI Job Finder - Major Update
- **Multi-Source Job Search**: Search jobs from 3 free sources simultaneously
  - RemoteOK (remote tech jobs)
  - Remotive (remote jobs with categories)
  - Jobicy (remote jobs with salary info)
- **AI Provider Selection**: Choose your AI provider on the AI Finder page
  - OpenRouter (Free - default) - LLaMA 3.1 70B
  - Gemini (Pro tier) - Google Gemini 1.5 Flash
  - Groq (Master tier) - LLaMA 3.3 70B
- **Job Count Filter**: Select how many jobs to find (10, 20, or 30)
- **Pagination**: 10 jobs per page with Prev/Next navigation
- **Search Caching**: Results persist on page refresh for quick access
- **Clear Cache Button**: Easy cache clearing from results header
- **Search History**: Quick access to recent searches with result counts
- **Save to Dashboard**: Jobs save directly to Supabase and sync instantly

#### Job Card Enhancements
- **Source Badges**: Visual indicators showing job origin
  - `LI` - LinkedIn (Blue badge)
  - `IN` - Indeed (Indigo badge)
  - `GD` - Glassdoor (Green badge)
  - `AI` - AI Finder (Purple badge with source name)
  - `EXT` - Extension (Cyan badge)
  - `MAN` - Manual (Gray badge)
- **Improved Action Buttons**: Larger icons (16px) with better spacing
- **Hover Tooltips**: Full source name on hover

#### Settings Updates
- **Clear AI Finder Cache**: New button in Settings → Data & Sync
  - Clears search results, history, and locally saved AI jobs
- **Removed AI Configuration Section**: Simplified settings
  - AI provider selection moved to AI Finder page

#### New Job Source APIs
- **Remotive API** (`remotiveAPI.js`): Free remote jobs
- **Jobicy API** (`jobicyAPI.js`): Free remote jobs with salary data
- **CORS Proxy Fallback**: 3 backup proxies for reliable API access
  - `api.allorigins.win` (primary)
  - `corsproxy.io` (backup)
  - `api.codetabs.com` (backup)

#### User Guidance
- **Cache Tip Box**: Reminder to clear cache when done job hunting
- **Source Tooltips**: Full platform name shown on hover

### Changed
- Default AI provider: OpenRouter (free LLaMA 3.1 70B model)
- Job aggregator now supports 6 sources (3 free, 2 pro, 1 master)
- Simplified Supabase job save (minimal required fields only)
- Source display uses abbreviations for cleaner UI

### Fixed
- Job save sync between AI Finder and Dashboard
- CORS issues with external job APIs
- Button alignment in job card footer
- Icon sizing consistency across action buttons
- Cache persistence on page refresh

### Environment Variables (New)
```env
# AI Providers (add to Vercel)
VITE_OPENROUTER_API_KEY=sk-or-v1-xxx
VITE_GEMINI_API_KEY=AIzaSyXxx
VITE_GROQ_API_KEY=gsk_xxx
```

---

## [1.1.0] - 2025-03-07

### Added

#### Phase 1: Job Deadline Tracker
- Added deadline field to job details modal with date picker
- Deadline badges on job cards with color-coded urgency (green/yellow/orange/red)
- "Upcoming Deadlines" widget on dashboard showing top 5 closest deadlines
- Browser notifications for deadlines due within 3 days

#### Phase 2: Unified Calendar
- Transformed Interview Calendar into Unified Calendar
- Display interviews, deadlines, and follow-ups together
- Color-coded event types (blue=interviews, red=deadlines, green=follow-ups)
- Event filter buttons (All, Interviews, Deadlines, Follow-ups)
- Today's events alert banner
- Quick stats for upcoming events
- "Next 7 Days" sidebar with all upcoming events

#### Phase 3: Google Calendar Sync
- Google Calendar API integration
- OAuth2 authentication with Google
- Sync interviews, deadlines, and follow-ups to Google Calendar
- Select which event types to sync
- One-click sync button on Calendar page

#### Phase 4: Company Research
- Company research modal with detailed company information
- Overview tab: company stats, tech stack, external links
- Culture & Benefits tab: ratings, perks
- Interview Process tab: steps and tips
- News tab: recent company news
- Quick access from job cards via purple building icon

#### Phase 5: Referral Network
- Contact management (add, edit, delete)
- Track contact info (name, email, phone, LinkedIn)
- Relationship types (friend, colleague, recruiter, alumni, etc.)
- Referral status tracking (not contacted, contacted, waiting, referred)
- Auto-link contacts to jobs at same company
- Search and filter functionality
- Referral stats dashboard

#### Extension Page
- Extension download page with installation guide
- Step-by-step Chrome installation instructions
- Link to GitHub repository for extension download
- Feature showcase

### Changed
- Moved Calendar from AI Tools to Jobs section in sidebar
- Improved job update handling with Supabase error logging
- Updated sidebar organization

### Database
- Added `deadline` column to jobs table
- Added `follow_up_date` column to jobs table
- Added `interview_date` column to jobs table
- Added `tags` column (TEXT array) to jobs table
- Added indexes for faster queries

---

## [1.0.0] - Initial Release

### Features
- Job tracking dashboard
- Chrome extension for LinkedIn, Indeed, Glassdoor
- Supabase authentication and data sync
- Job status management (saved, applied, interview, offer, rejected)
- AI-powered job analysis
- Cover letter generation
- Resume matcher
- Skill gap analysis
- Market insights
- Weekly reports
- Job comparison tool
- Company blacklist
- Email templates
- Application streak tracking
- Dark/Light theme
- Mobile responsive design

---

## Environment Variables Reference

### Required
```env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJxxx
```

### AI Providers
```env
VITE_GROQ_API_KEY=gsk_xxx
VITE_OPENROUTER_API_KEY=sk-or-v1-xxx
VITE_GEMINI_API_KEY=AIzaSyXxx
```

### Google OAuth (Calendar Sync)
```env
VITE_GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=AIzaSyXxx
```

### Payment (LemonSqueezy)
```env
VITE_LEMONSQUEEZY_STORE_ID=xxx
VITE_LEMONSQUEEZY_API_KEY=eyJxxx
VITE_CHECKOUT_PRO_MONTHLY=https://xxx.lemonsqueezy.com/checkout/buy/xxx
VITE_CHECKOUT_PRO_YEARLY=https://xxx.lemonsqueezy.com/checkout/buy/xxx
VITE_CHECKOUT_MASTER_MONTHLY=https://xxx.lemonsqueezy.com/checkout/buy/xxx
VITE_CHECKOUT_MASTER_YEARLY=https://xxx.lemonsqueezy.com/checkout/buy/xxx
```
