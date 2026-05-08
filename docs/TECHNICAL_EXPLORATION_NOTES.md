# Technical Exploration Notes - Recruiter Outreach Feature

## Existing Code Patterns to Reuse

### 1. LinkedIn Extension Job Saving Pattern

**File:** `extension/content/linkedin.js`

```javascript
// Button injection pattern
function injectSaveButton() {
  const btn = document.createElement('div')
  btn.id = 'jh-save-btn'
  btn.innerHTML = `<button>Save to JobHunt</button>`
  // Find target location and inject
  const targetEl = document.querySelector('.jobs-unified-top-card__content--two-pane')
  targetEl?.appendChild(btn)
}

// Data extraction pattern
function extractJobData() {
  const titleEl = document.querySelector('.job-details-jobs-unified-top-card__job-title h1')
  const companyEl = document.querySelector('.job-details-jobs-unified-top-card__company-name a')
  // Multiple fallback selectors for DOM stability
}

// Save to Supabase pattern
async function saveToSupabase(data, userId) {
  const config = await getSupabaseConfig()
  const response = await fetch(`${config.url}/rest/v1/jobs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.token}`,
      'apikey': config.key,
      'Prefer': 'return=representation'
    },
    body: JSON.stringify({ ...data, user_id: userId })
  })
  return response.ok ? await response.json() : null
}
```

### 2. Contacts Table Schema

**Current fields:**
```sql
contacts (
  id UUID,
  user_id UUID,
  name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  company TEXT,
  job_title TEXT,
  linkedin_url TEXT,
  relationship TEXT DEFAULT 'recruiter',  -- recruiter, hr, hiring_manager, referral
  is_favorite BOOLEAN DEFAULT FALSE,
  source TEXT DEFAULT 'manual',  -- 'email' or 'manual'
  notes TEXT,
  last_contacted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  UNIQUE(user_id, email)
)
```

### 3. Gmail Email Sending

**File:** `dashboard/src/lib/gmailApi.js`

```javascript
// Create MIME message
function createMimeMessage(to, subject, body, from = '') {
  const mimeMessage = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ].join('\r\n')

  // Base64 URL-safe encoding
  return btoa(unescape(encodeURIComponent(mimeMessage)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

// Send email
export async function sendEmail(accessToken, { to, subject, body, from }) {
  const rawMessage = createMimeMessage(to, subject, body, from)

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: rawMessage })
  })

  return response.ok
    ? { success: true, ...(await response.json()) }
    : { success: false, error: 'Failed to send' }
}
```

### 4. Email Template System

**File:** `dashboard/src/lib/emailTemplateService.js`

```javascript
// Variable extraction
export const extractVariables = (text) => {
  const regex = /\{\{(\w+)\}\}/g
  const variables = []
  let match
  while ((match = regex.exec(text)) !== null) {
    if (!variables.includes(match[1])) variables.push(match[1])
  }
  return variables
}

// Fill template
export const fillTemplate = (template, variables) => {
  let { subject, body } = template
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
    subject = subject.replace(regex, value || '')
    body = body.replace(regex, value || '')
  })
  return { subject, body }
}
```

### 5. Contact Saving API

**File:** `dashboard/src/lib/gmailApi.js`

```javascript
export async function saveContact(userId, contactData) {
  const { data, error } = await supabase
    .from('contacts')
    .upsert({
      user_id: userId,
      ...contactData,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id,email'
    })
    .select()
    .single()

  return { data, error }
}
```

---

## LinkedIn Profile Page DOM Structure

### Profile Name
```javascript
// Selectors for recruiter name
const nameSelectors = [
  'h1.text-heading-xlarge',
  '.pv-top-card--list li:first-child',
  'h1[class*="break-words"]',
]
```

### Headline (Title)
```javascript
// Selectors for headline
const headlineSelectors = [
  '.text-body-medium.break-words',
  '.pv-top-card--list-bullet',
  '[data-generated-suggestion-target]',
]
```

### Current Company
```javascript
// From experience section or headline
const companySelectors = [
  '.pv-top-card--experience-list-item',
  '.experience-group-header__company',
  '[aria-label*="Current company"]',
]
```

### Contact Info (requires clicking button)
```javascript
// Contact info button
const contactButton = document.querySelector('[data-control-name="contact_see_more"]')
  || document.querySelector('a[href*="/overlay/contact-info/"]')

// After modal opens:
const emailEl = document.querySelector('[href^="mailto:"]')
const phoneEl = document.querySelector('[href^="tel:"]')
const linkedinEl = document.querySelector('.pv-contact-info__ci-container a[href*="linkedin.com/in"]')
```

### Mutual Connections
```javascript
// Mutual connections section
const mutualSection = document.querySelector('[class*="mutual-connections"]')
const mutualNames = mutualSection?.querySelectorAll('.entity-result__title-text a')
```

---

## AI Integration Pattern

### Using Groq (existing in meet-assistant.js)

```javascript
async function callGroq(prompt, systemPrompt) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${settings.groqApiKey}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      max_tokens: 1024,
      temperature: 0.7
    })
  })

  const data = await response.json()
  return data.choices?.[0]?.message?.content
}
```

---

## Dashboard Routing Pattern

**File:** `dashboard/src/App.jsx`

```jsx
// Add new route
<Route path="/recruiter-outreach" element={
  <ProtectedRoute>
    <RecruiterOutreachPage />
  </ProtectedRoute>
} />
```

**File:** `dashboard/src/components/Sidebar.jsx`

```jsx
// Add nav item
{
  name: 'Recruiter Outreach',
  icon: UserGroupIcon,
  path: '/recruiter-outreach',
  badge: hotLeadsCount // optional
}
```

---

## Component Patterns

### Stats Cards (from existing pages)
```jsx
const stats = [
  { label: 'Total Recruiters', value: recruiters.length, icon: UsersIcon },
  { label: 'Hot Leads', value: hotLeads, icon: FireIcon, color: 'text-orange-500' },
  { label: 'Emails Sent', value: emailsSent, icon: EnvelopeIcon },
  { label: 'Response Rate', value: `${responseRate}%`, icon: ChartBarIcon },
]
```

### Filter Bar Pattern
```jsx
<div className="flex gap-4 mb-6">
  <input
    type="text"
    placeholder="Search recruiters..."
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
  />
  <select value={filterScore} onChange={(e) => setFilterScore(e.target.value)}>
    <option value="all">All Scores</option>
    <option value="hot">Hot (80+)</option>
    <option value="warm">Warm (60-79)</option>
    <option value="cold">Cold (< 60)</option>
  </select>
</div>
```

### Card Grid Pattern
```jsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {filteredRecruiters.map(recruiter => (
    <RecruiterCard
      key={recruiter.id}
      recruiter={recruiter}
      onStartOutreach={() => openOutreachModal(recruiter)}
    />
  ))}
</div>
```

---

## Environment Variables Needed

```env
# Already exist
VITE_GOOGLE_CLIENT_ID=xxx
VITE_GOOGLE_CLIENT_SECRET=xxx
VITE_SUPABASE_URL=xxx
VITE_SUPABASE_ANON_KEY=xxx

# For AI (already in extension)
GROQ_API_KEY=xxx
```

---

## Key Files Reference

| Purpose | File Path |
|---------|-----------|
| LinkedIn job scraper | `extension/content/linkedin.js` |
| Manifest | `extension/manifest.json` |
| Gmail API | `dashboard/src/lib/gmailApi.js` |
| Email templates | `dashboard/src/lib/emailTemplateService.js` |
| Contacts page | `dashboard/src/pages/ContactsPage.jsx` |
| Add contact modal | `dashboard/src/components/gmail/AddContactModal.jsx` |
| Gmail context | `dashboard/src/context/GmailContext.jsx` |
| Supabase config | `dashboard/src/lib/supabase.js` |
