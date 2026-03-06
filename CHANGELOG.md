# Changelog

All notable changes to JobHunt AI will be documented in this file.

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
