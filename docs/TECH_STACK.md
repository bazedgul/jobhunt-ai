# Tech Stack

## Overview

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | React 18 + Vite | Dashboard UI |
| Styling | Tailwind CSS | Utility-first CSS |
| Animation | Framer Motion | Smooth transitions |
| Backend | Supabase | Auth + Database |
| AI | Groq (Llama 3.3 70B) | Job analysis |
| Extension | Chrome Manifest V3 | Browser integration |

---

## Frontend Stack

### React 18
- **Why**: Component-based, large ecosystem, hooks
- **Version**: 18.x
- **Key Features Used**:
  - `useState`, `useEffect`, `useMemo`
  - Context API for global state
  - Functional components only

### Vite
- **Why**: Fast HMR, modern build tool, ESM-native
- **Version**: 6.x
- **Configuration**:
  ```javascript
  // vite.config.js
  export default defineConfig({
    plugins: [react()],
    server: { port: 5173 }
  })
  ```

### Tailwind CSS
- **Why**: Rapid UI development, consistent design
- **Version**: 3.x
- **Custom Configuration**:
  ```javascript
  // tailwind.config.js
  theme: {
    extend: {
      colors: {
        'neon-cyan': '#00f5ff',
        'neon-purple': '#bf00ff',
        'neon-green': '#00ff88',
        'neon-orange': '#ff9500',
        'dark-900': '#0a0a0f',
        'dark-800': '#12121a',
        // ...
      }
    }
  }
  ```

### Framer Motion
- **Why**: Declarative animations, gesture support
- **Version**: 11.x
- **Usage Examples**:
  - Modal transitions
  - Card hover effects
  - Sidebar collapse animations
  - Button interactions

---

## Backend Stack

### Supabase
- **Why**: Open-source Firebase alternative, PostgreSQL
- **Services Used**:

  | Service | Purpose |
  |---------|---------|
  | Auth | User authentication |
  | Database | PostgreSQL for jobs |
  | RLS | Row-level security |
  | Realtime | (Future: live updates) |

- **Tables**:
  ```sql
  -- jobs table
  CREATE TABLE jobs (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    title TEXT,
    company TEXT,
    location TEXT,
    description TEXT,
    status TEXT,
    job_type TEXT,
    source TEXT,
    salary_min INTEGER,
    salary_max INTEGER,
    match_score INTEGER,
    notes TEXT,
    tags TEXT[],
    follow_up_date DATE,
    applied_date TIMESTAMP,
    created_at TIMESTAMP
  );

  -- user_roles table
  CREATE TABLE user_roles (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    email TEXT,
    role TEXT CHECK (role IN ('user', 'super_admin')),
    created_at TIMESTAMP
  );
  ```

---

## AI Integration

### Groq API
- **Why**: Free tier, fast inference, Llama 3.3 70B
- **Model**: `llama-3.3-70b-versatile`
- **Features**:

  | Feature | Prompt Type | Max Tokens |
  |---------|-------------|------------|
  | Job Match Analysis | Job description + skills | 1024 |
  | Risk Assessment | Job details analysis | 1024 |
  | Interview Prep | Company + role questions | 1024 |
  | Cover Letter | Job + user info | 1024 |

- **API Configuration**:
  ```javascript
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [...],
      max_tokens: 1024,
      temperature: 0.7
    })
  })
  ```

---

## Chrome Extension

### Manifest V3
- **Why**: Latest Chrome extension standard, more secure
- **Permissions**:
  ```json
  {
    "permissions": [
      "storage",
      "activeTab"
    ],
    "host_permissions": [
      "https://www.linkedin.com/*",
      "https://www.indeed.com/*",
      "https://www.glassdoor.com/*"
    ]
  }
  ```

### Content Scripts
| Script | Target | Purpose |
|--------|--------|---------|
| linkedin.js | linkedin.com | Extract & save jobs |
| indeed.js | indeed.com | Extract & save jobs |
| glassdoor.js | glassdoor.com | Extract & save jobs |
| dashboard-sync.js | localhost:5173 | Two-way sync |

### Storage
- **chrome.storage.local**: User-specific job storage
- **Key Pattern**: `savedJobs_{userId}`

---

## Development Tools

### Package Manager
- **npm** (Node Package Manager)

### Code Quality
| Tool | Purpose |
|------|---------|
| ESLint | JavaScript linting |
| Prettier | Code formatting |

### Build & Deploy
| Tool | Purpose |
|------|---------|
| Vite | Development server & build |
| Vercel/Netlify | Deployment (optional) |

---

## Dependencies

### Dashboard (package.json)

```json
{
  "dependencies": {
    "react": "^18.x",
    "react-dom": "^18.x",
    "framer-motion": "^11.x",
    "@supabase/supabase-js": "^2.x"
  },
  "devDependencies": {
    "vite": "^6.x",
    "@vitejs/plugin-react": "^4.x",
    "tailwindcss": "^3.x",
    "autoprefixer": "^10.x",
    "postcss": "^8.x"
  }
}
```

---

## Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 88+ | Full Support |
| Edge | 88+ | Full Support |
| Firefox | - | Dashboard Only |
| Safari | - | Dashboard Only |

---

## Environment Variables

```env
# Required
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_GROQ_API_KEY=gsk_xxx...
```

---

**Last Updated:** March 2026
