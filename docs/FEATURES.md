# Features Documentation

## Feature Status Legend

| Status | Meaning |
|--------|---------|
| ✅ | Completed |
| 🚧 | In Progress |
| 📋 | Planned |
| ❌ | Cancelled |

---

## Core Features

### Authentication & Authorization

| Feature | Status | Description | File(s) |
|---------|--------|-------------|---------|
| Email/Password Login | ✅ | Supabase auth integration | `Login.jsx`, `AuthContext.jsx` |
| Password Reset | ✅ | Email-based recovery | `ForgotPassword.jsx` |
| Role-Based Access | ✅ | User/Super Admin roles | `supabase.js` |
| Admin Panel | ✅ | User management for admins | `AdminPanel.jsx` |
| Protected Routes | ✅ | Auth-gated components | `ProtectedRoute.jsx` |

### Job Management

| Feature | Status | Description | File(s) |
|---------|--------|-------------|---------|
| Add Job Manually | ✅ | Form to add jobs | `AddJobModal.jsx` |
| Save from LinkedIn | ✅ | Extension content script | `linkedin.js` |
| Save from Indeed | ✅ | Extension content script | `indeed.js` |
| Save from Glassdoor | ✅ | Extension content script | `glassdoor.js` |
| Delete Job | ✅ | With confirmation modal | `DeleteConfirmModal.jsx` |
| Update Status | ✅ | Saved → Applied → Interview | `App.jsx` |
| Job Notes | ✅ | Personal notes per job | `JobDetailModal.jsx` |
| Custom Tags | ✅ | Labels for organization | `JobDetailModal.jsx` |
| Follow-up Reminders | ✅ | Date-based reminders | `JobDetailModal.jsx` |
| Duplicate Detection | ✅ | URL-based checking | `linkedin.js`, etc. |

### AI Features

| Feature | Status | Description | File(s) |
|---------|--------|-------------|---------|
| Job Match Analysis | ✅ | Skills match scoring | `AIAnalysisModal.jsx` |
| Risk Assessment | ✅ | Red flag detection | `AIAnalysisModal.jsx` |
| Interview Prep | ✅ | Questions & tips | `AIAnalysisModal.jsx` |
| Cover Letter Generator | ✅ | AI-written letters | `CoverLetterModal.jsx` |
| Resume Matcher | ✅ | Compare resume to JD | `ResumeMatcherModal.jsx` |
| Skill Gap Analysis | ✅ | Missing skills from jobs | `SkillGapPage.jsx` |
| Market Insights | ✅ | Job market trends | `MarketInsightsPage.jsx` |
| AI Resume Builder | ✅ | Generate resume sections | `ResumeBuilderPage.jsx` |
| Salary Negotiation | 📋 | AI negotiation tips | - |

### Dashboard & Analytics

| Feature | Status | Description | File(s) |
|---------|--------|-------------|---------|
| Overview Dashboard | ✅ | Stats & recent jobs | `App.jsx` |
| Application Pipeline | ✅ | Visual funnel | `App.jsx` |
| Analytics Dashboard | ✅ | Charts & insights | `App.jsx` (AnalyticsPage) |
| Export to CSV | ✅ | Download all jobs | `App.jsx` |
| Job Filters | ✅ | Search, type, source | `FilterBar.jsx` |
| Job Sorting | ✅ | Date, match, salary | `FilterBar.jsx` |

### UI/UX

| Feature | Status | Description | File(s) |
|---------|--------|-------------|---------|
| Dark Mode | ✅ | Full dark theme | `ThemeContext.jsx` |
| Light Mode | ✅ | Soft light theme | `ThemeContext.jsx` |
| Responsive Design | ✅ | Mobile-friendly | All components |
| Collapsible Sidebar | ✅ | Organized navigation | `Sidebar.jsx` |
| Animated Modals | ✅ | Smooth transitions | All modals |
| Toast Notifications | ✅ | Action feedback | Extension scripts |

### Extension Features

| Feature | Status | Description | File(s) |
|---------|--------|-------------|---------|
| Floating Save Button | ✅ | One-click save | Content scripts |
| Auto-Apply Detection | ✅ | Detect "Apply" clicks | Content scripts |
| Two-Way Sync | ✅ | Extension ↔ Dashboard | `dashboard-sync.js` |
| Saved Status Display | ✅ | Show if already saved | Content scripts |

---

## Planned Features

### Easy to Implement (Priority 1)

| Feature | Description | Status |
|---------|-------------|--------|
| Salary Comparison | Chart comparing saved jobs | ✅ Done |
| Job Deadline Tracker | Application deadline reminders | 📋 Planned |
| Email Templates | Pre-made follow-up templates | ✅ Done |
| Quick Filters | One-click filter buttons | ✅ Done |
| Job Duplicate Alert | Warning on duplicate save | ✅ Done (Extension) |
| Auto Theme Schedule | Time-based dark/light | 📋 Planned |

### Medium Effort (Priority 2)

| Feature | Description | Status |
|---------|-------------|--------|
| Resume Matcher | AI resume vs JD analysis | ✅ Done |
| Company Blacklist | Block unwanted companies | ✅ Done |
| Job Comparison Table | Side-by-side compare | ✅ Done |
| Application Streak | Gamification element | ✅ Done |
| Weekly Report | Progress summary (downloadable) | ✅ Done |

### Advanced Features (Priority 3)

| Feature | Description | Status |
|---------|-------------|--------|
| AI Resume Builder | Generate tailored resumes | ✅ Done |
| Interview Calendar | Track & schedule interviews | ✅ Done |
| Skill Gap Analysis | Missing skills detection | ✅ Done |
| Market Insights | Job market trends | ✅ Done |
| PWA Mobile App | Installable mobile app | ✅ Done |
| Notification System | Browser notifications | ✅ Done |
| Auto Theme Scheduling | Time-based dark/light | ✅ Done |
| Salary Negotiation AI | AI negotiation strategies | ✅ Done |
| Google Calendar Sync | External calendar integration | 📋 Planned |

### Gmail Integration (NEW)

| Feature | Description | Status |
|---------|-------------|--------|
| Gmail OAuth Connection | Connect Gmail account | ✅ Done |
| Email Sync (Background) | Sync job emails automatically | ✅ Done |
| Email Categorization | Detect email type (interview, offer, rejection) | ✅ Done |
| Contacts (People Only) | Extract recruiter contacts | ✅ Done |
| Application Tracker | Track all applications with timeline | 🚧 In Progress |
| Auto Pipeline Update | Update job stages from emails | 📋 Planned |
| Interview → Calendar | Auto-add interviews to calendar | 📋 Planned |
| Email Templates | Pre-written follow-up templates | 📋 Planned |
| Follow-up Reminders | Smart follow-up suggestions | 📋 Planned |
| Email Analytics | Response rates & insights | 📋 Planned |

---

## Feature Details

### Completed Features

#### 1. Job Notes (✅)
- **Location**: Job Detail Modal
- **How to Use**: Click any job card → Add notes
- **Storage**: localStorage + Supabase

#### 2. Custom Tags (✅)
- **Predefined Tags**: Priority, Remote, Referral, Dream Job, Easy Apply, Follow Up
- **Custom Tags**: User can add any tag
- **Display**: Shows on job card (max 2 + count)

#### 3. Follow-up Reminders (✅)
- **Date Picker**: Select follow-up date
- **Status Display**: "Overdue", "Today!", "In X days"
- **Analytics**: Shows overdue count

#### 4. Cover Letter Generator (✅)
- **Inputs**: Name, skills, experience, tone
- **Tones**: Professional, Enthusiastic, Confident, Friendly
- **Output**: Copy or download as .txt

#### 5. Analytics Dashboard (✅)
- **Metrics**: Response rate, avg days since apply
- **Charts**: Jobs by source, jobs by type, funnel
- **Insights**: Smart tips based on data

#### 6. Collapsible Sidebar (✅)
- **Sections**: Dashboard (Overview, Analytics), Jobs (All, Saved, Applied, etc.)
- **User Menu**: Click profile to expand email/sign out

#### 7. Skill Gap Analysis (✅)
- **Location**: AI Tools → Skill Gap
- **Features**:
  - Extracts skills from all saved job descriptions
  - Ranks skills by demand frequency with percentages
  - Groups skills by category (Frontend, Backend, DevOps, etc.)
  - Mark skills you already have
  - AI-powered learning recommendations
- **How to Use**: Navigate to AI Tools → Skill Gap → Click skills to mark as known

#### 8. Market Insights (✅)
- **Location**: AI Tools → Market Insights
- **Features**:
  - Salary analysis (average, min, max)
  - Job type distribution (remote/hybrid/onsite)
  - Experience level breakdown
  - Top 10 locations and employers
  - 30-day activity chart
  - Match score distribution
  - AI-powered market analysis
- **Time Filters**: All Time, Last 7 Days, Last 30 Days, Last 3 Months

#### 9. AI Resume Builder (✅)
- **Location**: AI Tools → Resume Builder
- **Sections Generated**:
  - Professional Summary (3-4 sentences)
  - Work Experience (bullet points with metrics)
  - Technical Skills (categorized)
  - Key Achievements (STAR method)
  - Education
  - Projects
- **Features**: Tailor to specific job, copy individual sections, export all

#### 10. Interview Calendar (✅)
- **Location**: AI Tools → Interview Calendar
- **Features**:
  - Monthly calendar view
  - Color-coded interview types (video/phone/onsite/technical)
  - Upcoming and past interviews lists
  - Add new interviews with date, time, type, notes
  - Click calendar dates to view details
  - Interview statistics

#### 11. PWA Mobile App (✅)
- **Features**:
  - Installable on mobile and desktop
  - Works offline with cached data
  - Service worker for caching
  - Splash screen on app load
  - App manifest with icons
- **How to Install**: Click browser "Install" button or "Add to Home Screen"

#### 12. Notification System (✅)
- **Location**: Bell icon in header
- **Features**:
  - Browser push notifications
  - Interview reminders (configurable hours before)
  - Follow-up reminders when due
  - In-app notification panel
  - Mark as read/clear all
  - Toggle notification types in settings
- **Settings**: Click gear icon in notification panel

#### 13. Auto Theme Scheduling (✅)
- **Location**: Settings → Appearance
- **Features**:
  - Enable/disable auto switching
  - Set light mode start time (default 6 AM)
  - Set dark mode start time (default 6 PM)
  - Manual toggle overrides schedule

#### 14. Salary Negotiation AI (✅)
- **Location**: Job card actions → 💰 icon (for jobs with offers)
- **Features**:
  - Enter current and target salary
  - Add years of experience
  - List unique skills/achievements
  - Indicate competing offers
  - Get detailed negotiation strategies
  - Opening tactics and scripts
  - Counter-offer advice
  - Backup items (WFH, bonus, vacation)

---

---

## Gmail Integration Features

### 15. Gmail OAuth Connection (✅)
- **Location**: Settings → Gmail Integration
- **Features**:
  - One-click Google OAuth connection
  - Secure token storage in Supabase
  - Connect/disconnect anytime
  - Sync status display

### 16. Email Sync (✅)
- **Location**: Settings → Gmail Integration → Sync Now
- **Features**:
  - Background sync (non-blocking)
  - Last 30 days of emails
  - Job board domain detection (LinkedIn, Indeed, Greenhouse, etc.)
  - Subject keyword filtering
  - Batch processing for speed
  - Toast notifications on completion

### 17. Email Categorization (✅)
- **Categories Detected**:
  - Application Confirmation ("thank you for applying")
  - Interview Invite ("interview scheduled")
  - Rejection ("unfortunately", "other candidates")
  - Offer ("pleased to offer")
  - Recruiter Outreach ("exciting opportunity")
  - Move Forward ("next steps")

### 18. Contacts Management (✅)
- **Location**: Sidebar → General → Contacts
- **Features**:
  - Auto-extract contacts from emails
  - Person vs Auto-Reply filter
  - Only save real people (HR, recruiters, managers)
  - Skip company/noreply emails
  - Contact detail modal
  - Edit/delete contacts
  - Pagination

### 19. Application Tracker (🚧 In Progress)
- **Location**: Sidebar → Jobs → Application Tracker
- **Features**:
  - List all applications with current status
  - Timeline/history per job
  - All stages tracked:
    - Saved → Applied → Screen → Interview rounds → Technical → Final → Offer/Rejected
  - Auto-update from emails
  - Filter by status
  - Search by company/position

### 20. Auto Pipeline Update (📋 Planned)
- **How It Works**:
  1. Gmail syncs job-related emails
  2. Email matched to saved job (by company/position)
  3. Stage detected from email content
  4. Job pipeline automatically updated
  5. History entry created
  6. Dashboard stats refreshed
- **Email → Stage Mapping**:
  - "Thank you for applying" → Applied
  - "Phone screen scheduled" → Screen
  - "Interview scheduled" → Interview
  - "Technical round" → Technical
  - "Unfortunately" → Rejected
  - "Pleased to offer" → Offer

---

## Feature Requests

To request a new feature:
1. Check if already planned above
2. Consider effort vs. value
3. Document use case clearly

---

**Last Updated:** April 2026
