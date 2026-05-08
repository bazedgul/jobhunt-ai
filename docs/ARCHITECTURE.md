# System Architecture

## High-Level Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              USER LAYER                                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│   ┌─────────────────┐          ┌─────────────────────────────────────┐  │
│   │ Chrome Extension│          │         React Dashboard             │  │
│   │   (Manifest V3) │          │        (Vite + React 18)            │  │
│   └────────┬────────┘          └──────────────────┬──────────────────┘  │
│            │                                       │                     │
│            │  ┌────────────────────────────────┐  │                     │
│            └──│    Chrome Storage (Local)      │──┘                     │
│               │    localStorage (Dashboard)    │                        │
│               └────────────────────────────────┘                        │
│                              │                                           │
└──────────────────────────────┼───────────────────────────────────────────┘
                               │
┌──────────────────────────────┼───────────────────────────────────────────┐
│                         SERVICE LAYER                                    │
├──────────────────────────────┼───────────────────────────────────────────┤
│                              │                                           │
│   ┌──────────────────────────┼──────────────────────────────────────┐   │
│   │                          ▼                                       │   │
│   │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │   │
│   │  │    Supabase     │  │    Groq AI      │  │  Job Platforms  │  │   │
│   │  │  (Auth + DB)    │  │  (Llama 3.3)    │  │ (LinkedIn etc.) │  │   │
│   │  └─────────────────┘  └─────────────────┘  └─────────────────┘  │   │
│   │                                                                  │   │
│   └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Job Saving Flow (Extension → Dashboard)

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   LinkedIn   │────▶│   Content    │────▶│   Chrome     │────▶│  Dashboard   │
│   Job Page   │     │   Script     │     │   Storage    │     │  (via sync)  │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
      │                     │                    │                    │
      │  User clicks       │  Extract job       │  Save job         │  Sync every
      │  "Save" button     │  data (title,      │  to user's        │  3 seconds
      │                    │  company, etc.)    │  storage key      │
```

### 2. AI Analysis Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   User       │────▶│   Dashboard  │────▶│   Groq API   │────▶│   Display    │
│   Request    │     │   (gemini.js)│     │  (Llama 3.3) │     │   Results    │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
      │                     │                    │                    │
      │  Click AI button   │  Build prompt      │  Process with     │  Parse JSON
      │                    │  with job data     │  AI model         │  & display
```

### 3. Authentication Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Login      │────▶│   Supabase   │────▶│   Session    │────▶│   Dashboard  │
│   Form       │     │   Auth       │     │   Created    │     │   Access     │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
      │                     │                    │                    │
      │  Email/Password    │  Validate          │  JWT token         │  User-specific
      │                    │  credentials       │  stored            │  data loaded
```

## Component Architecture

### Dashboard Components Hierarchy

```
App.jsx
├── AuthProvider (Context)
│   └── ThemeProvider (Context)
│       └── AuthWrapper
│           ├── Login / ForgotPassword (if not authenticated)
│           └── AppContent (if authenticated)
│               ├── Sidebar
│               │   ├── MenuSection (collapsible)
│               │   │   └── SubMenuItem
│               │   ├── MenuItem
│               │   └── UserProfile (collapsible)
│               │
│               ├── Main Content Area
│               │   ├── Dashboard View
│               │   │   ├── StatsCard (x4)
│               │   │   ├── Pipeline Overview
│               │   │   └── Recent Jobs (JobCard)
│               │   │
│               │   ├── Jobs View
│               │   │   ├── FilterBar
│               │   │   └── JobCard (grid)
│               │   │
│               │   ├── Analytics View
│               │   │   ├── Key Metrics
│               │   │   ├── Charts
│               │   │   └── Insights
│               │   │
│               │   ├── Extension View
│               │   └── Settings View
│               │
│               └── Modals
│                   ├── AddJobModal
│                   ├── DeleteConfirmModal
│                   ├── AIAnalysisModal
│                   ├── JobDetailModal
│                   └── CoverLetterModal
```

### Extension Components

```
Extension
├── manifest.json (Manifest V3)
├── background/
│   └── service-worker.js
│       └── Message handling between popup & content scripts
│
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
│       ├── Auth state display
│       ├── Quick stats
│       └── Manual save trigger
│
└── content/
    ├── linkedin.js
    │   ├── Job data extraction
    │   ├── Floating save button injection
    │   └── Auto-apply detection
    │
    ├── indeed.js
    │   └── (Same pattern as linkedin.js)
    │
    ├── glassdoor.js
    │   └── (Same pattern as linkedin.js)
    │
    ├── dashboard-sync.js
    │   └── Two-way sync between extension & dashboard
    │
    └── styles.css
        └── Shared styles for injected elements
```

## State Management

### React State Flow

```
┌─────────────────────────────────────────────────────────────┐
│                     Global State (Context)                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  AuthContext                    ThemeContext                 │
│  ├── user                       ├── isDark                   │
│  ├── loading                    └── toggleTheme()            │
│  ├── isSuperAdmin                                            │
│  └── signOut()                                               │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Component State (useState)                │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  AppContent                                                  │
│  ├── jobs[]              - All jobs data                     │
│  ├── activeTab           - Current view                      │
│  ├── filters             - Search & filter state             │
│  ├── isAddModalOpen      - Modal visibility                  │
│  ├── deleteConfirm       - Delete confirmation state         │
│  ├── aiAnalysis          - AI modal state                    │
│  ├── jobDetail           - Detail modal state                │
│  └── coverLetter         - Cover letter modal state          │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Data Persistence

```
┌─────────────────────────────────────────────────────────────┐
│                    Storage Strategy                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Primary (Offline-first):                                    │
│  └── localStorage (Dashboard)                                │
│      └── Key: 'jobhunt_jobs'                                 │
│                                                              │
│  Extension Storage:                                          │
│  └── chrome.storage.local                                    │
│      └── Key: 'savedJobs_{userId}'                           │
│                                                              │
│  Cloud Backup (Optional):                                    │
│  └── Supabase PostgreSQL                                     │
│      └── Table: 'jobs' with user_id                          │
│                                                              │
│  Sync Strategy:                                              │
│  └── Two-way sync every 3 seconds                            │
│      └── dashboard-sync.js handles merge logic               │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Security Architecture

### Authentication & Authorization

```
┌─────────────────────────────────────────────────────────────┐
│                    Security Layers                           │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Supabase Auth                                            │
│     ├── Email/Password authentication                        │
│     ├── JWT tokens (auto-refresh)                            │
│     └── Secure session management                            │
│                                                              │
│  2. Row Level Security (RLS)                                 │
│     ├── Users can only access own jobs                       │
│     ├── Super admins can access all                          │
│     └── Policies defined in Supabase                         │
│                                                              │
│  3. Role-Based Access Control                                │
│     ├── user_roles table                                     │
│     ├── Roles: 'user', 'super_admin'                         │
│     └── Admin panel protected                                │
│                                                              │
│  4. API Key Security                                         │
│     ├── Environment variables only                           │
│     ├── Never exposed in client                              │
│     └── Supabase anon key (safe for client)                  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Performance Considerations

1. **Lazy Loading**: Modals loaded on demand
2. **Memoization**: `useMemo` for filtered jobs & stats
3. **Debouncing**: Extension button injection debounced
4. **Polling Optimization**: 3-second sync interval
5. **Build Optimization**: Vite with tree-shaking

---

**Last Updated:** March 2026
