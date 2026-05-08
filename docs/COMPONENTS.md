# Components Documentation

## Component Directory Structure

```
src/components/
├── AddJobModal.jsx        # Manual job entry form
├── AdminPanel.jsx         # Super admin user management
├── AIAnalysisModal.jsx    # AI job analysis (3 tabs)
├── CoverLetterModal.jsx   # AI cover letter generator
├── DeleteConfirmModal.jsx # Delete confirmation dialog
├── FilterBar.jsx          # Search & filter controls
├── ForgotPassword.jsx     # Password reset form
├── JobCard.jsx            # Job display card
├── JobDetailModal.jsx     # Job details with notes/tags
├── Login.jsx              # Login form
├── ProtectedRoute.jsx     # Auth-gated wrapper
├── Sidebar.jsx            # Navigation sidebar
└── StatsCard.jsx          # Statistics display card
```

---

## Core Components

### Sidebar.jsx

**Purpose**: Main navigation with collapsible sections

**Props**:
| Prop | Type | Description |
|------|------|-------------|
| activeTab | string | Current active tab ID |
| setActiveTab | function | Tab change handler |
| stats | object | Job statistics |
| isMobile | boolean | Mobile layout flag |
| user | object | Current user data |
| isSuperAdmin | boolean | Admin access flag |
| onSignOut | function | Sign out handler |

**Structure**:
```
Sidebar
├── Logo
├── MenuSection (Dashboard)
│   ├── SubMenuItem (Overview)
│   └── SubMenuItem (Analytics)
├── MenuSection (Jobs)
│   ├── SubMenuItem (All Jobs)
│   ├── SubMenuItem (Saved)
│   ├── SubMenuItem (Applied)
│   ├── SubMenuItem (Interviews)
│   └── SubMenuItem (Offers)
├── Theme Toggle
├── MenuItem (Extension)
├── MenuItem (Settings)
└── User Profile (Collapsible)
    ├── Email display
    └── Sign Out button
```

**Design Decisions**:
- Collapsible sections for clean organization
- Badge counts for quick status view
- User menu collapses to save space

---

### JobCard.jsx

**Purpose**: Display individual job information

**Props**:
| Prop | Type | Description |
|------|------|-------------|
| job | object | Job data object |
| onStatusChange | function | Status update handler |
| onDelete | function | Delete handler |
| onView | function | View details handler |
| onAIAnalysis | function | AI analysis handler |
| onCoverLetter | function | Cover letter handler |

**Visual Layout**:
```
┌─────────────────────────────────────┐
│ [Logo] Title                   85%  │
│        Company                match │
├─────────────────────────────────────┤
│ 📍 Location │ 🏠 Remote │ 💰 $100k  │
│ [Priority] [Remote] +1              │
├─────────────────────────────────────┤
│ [source] [status]    [AI][📄][🔗][🗑]│
└─────────────────────────────────────┘
```

**Action Buttons**:
| Icon | Action | Color |
|------|--------|-------|
| ✨ | AI Analysis | Purple gradient |
| 📄 | Cover Letter | Green |
| ✈️ | Mark Applied | Cyan |
| 🔗 | Open Link | Gray |
| 🗑 | Delete | Red |

---

### JobDetailModal.jsx

**Purpose**: Full job details with editing capabilities

**Props**:
| Prop | Type | Description |
|------|------|-------------|
| isOpen | boolean | Modal visibility |
| job | object | Job data |
| onClose | function | Close handler |
| onUpdate | function | Save changes handler |

**Sections**:
1. **Header**: Title, company, location
2. **Quick Stats**: Days saved, days applied, salary, source
3. **Tags**: Predefined + custom tags
4. **Follow-up**: Date picker with status
5. **Notes**: Textarea for personal notes
6. **Job Link**: External link to job posting

---

### AIAnalysisModal.jsx

**Purpose**: AI-powered job analysis with 3 tabs

**Props**:
| Prop | Type | Description |
|------|------|-------------|
| isOpen | boolean | Modal visibility |
| job | object | Job data |
| onClose | function | Close handler |

**Tabs**:
| Tab | API Function | Output |
|-----|--------------|--------|
| Match Analysis | analyzeJobMatch() | Score, skills, pros/cons |
| Risk Assessment | assessJobRisk() | Red flags, legitimacy |
| Interview Prep | getInterviewPrep() | Questions, topics |

---

### CoverLetterModal.jsx

**Purpose**: Generate AI cover letters

**Props**:
| Prop | Type | Description |
|------|------|-------------|
| isOpen | boolean | Modal visibility |
| job | object | Job data |
| onClose | function | Close handler |

**User Inputs**:
- Name
- Key Skills
- Experience Summary
- Tone (Professional/Enthusiastic/Confident/Friendly)

**Actions**:
- Generate (AI call)
- Copy to clipboard
- Download as .txt
- Regenerate

---

### FilterBar.jsx

**Purpose**: Search and filter controls for job list

**Props**:
| Prop | Type | Description |
|------|------|-------------|
| filters | object | Current filter state |
| setFilters | function | Update filters |
| onAddJob | function | Open add modal |

**Filter Options**:
| Filter | Options |
|--------|---------|
| Search | Text (title, company, location) |
| Job Type | All, Remote, Hybrid, Onsite |
| Experience | All, Entry, Mid, Senior |
| Source | All, LinkedIn, Indeed, Glassdoor, Manual |
| Sort | Newest, Match Score, Salary |

---

### StatsCard.jsx

**Purpose**: Display single statistic with icon

**Props**:
| Prop | Type | Description |
|------|------|-------------|
| title | string | Stat label |
| value | string/number | Stat value |
| icon | string | Icon type |
| color | string | Theme color |
| trend | number | Change percentage |

---

## Modal Components Pattern

All modals follow consistent pattern:

```jsx
const Modal = ({ isOpen, onClose, ...props }) => {
  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="modal-content"
            >
              {/* Header */}
              {/* Content */}
              {/* Footer */}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}
```

---

## Context Providers

### AuthContext.jsx

**Provides**:
- `user` - Current user object
- `loading` - Auth loading state
- `isSuperAdmin` - Admin flag
- `signOut()` - Logout function

### ThemeContext.jsx

**Provides**:
- `isDark` - Dark mode flag
- `toggleTheme()` - Toggle function

---

## Design System

### Colors (Tailwind)

```
Dark Mode:
- Background: dark-900 (#0a0a0f)
- Surface: dark-800 (#12121a)
- Border: white/5, white/10
- Text: white, gray-400, gray-500

Light Mode:
- Background: light-100 (#f8f9fa)
- Surface: white
- Border: black/5, black/10
- Text: gray-900, gray-500

Accent Colors:
- neon-cyan: #00f5ff
- neon-purple: #bf00ff
- neon-green: #00ff88
- neon-orange: #ff9500
```

### Spacing

- Container padding: p-4 (mobile), p-6 (desktop)
- Card padding: p-4
- Modal padding: p-5
- Gap between elements: gap-2, gap-3, gap-4

### Border Radius

- Cards: rounded-xl (12px)
- Buttons: rounded-lg (8px)
- Badges: rounded-md (6px)

---

**Last Updated:** March 2026
