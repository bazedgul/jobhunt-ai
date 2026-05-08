# Chrome Extension Documentation

## Overview

The JobHunt AI Chrome Extension allows users to save jobs directly from job platforms with one click.

---

## Supported Platforms

| Platform | Domain | Features |
|----------|--------|----------|
| LinkedIn | linkedin.com/jobs | Save, Auto-detect apply |
| Indeed | indeed.com | Save, Auto-detect apply |
| Glassdoor | glassdoor.com | Save, Auto-detect apply |

---

## Installation

### Developer Mode (Local)

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `extension/` folder
5. Extension icon appears in toolbar

### Permissions Required

```json
{
  "permissions": [
    "storage",      // Save jobs locally
    "activeTab"     // Access current tab
  ],
  "host_permissions": [
    "https://www.linkedin.com/*",
    "https://www.indeed.com/*",
    "https://www.glassdoor.com/*",
    "http://localhost:*/*"  // Dashboard sync
  ]
}
```

---

## File Structure

```
extension/
├── manifest.json           # Extension configuration
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
│
├── popup/
│   ├── popup.html          # Popup UI
│   ├── popup.css           # Popup styles
│   └── popup.js            # Popup logic
│
├── content/
│   ├── linkedin.js         # LinkedIn content script
│   ├── indeed.js           # Indeed content script
│   ├── glassdoor.js        # Glassdoor content script
│   ├── dashboard-sync.js   # Dashboard sync script
│   └── styles.css          # Injected styles
│
└── background/
    └── service-worker.js   # Background tasks
```

---

## Content Scripts

### Common Pattern

All platform scripts follow this pattern:

```javascript
(function() {
  'use strict'

  // Prevent double injection
  if (window.jobHuntInjected) return
  window.jobHuntInjected = true

  // 1. Extract job data from page
  function extractJobData() {
    return {
      title: document.querySelector('.job-title')?.textContent,
      company: document.querySelector('.company')?.textContent,
      location: document.querySelector('.location')?.textContent,
      description: document.querySelector('.description')?.textContent,
      url: window.location.href,
      source: 'linkedin', // or 'indeed', 'glassdoor'
      // ... more fields
    }
  }

  // 2. Check if job already saved
  async function checkIfJobSaved(url) {
    const authUser = await getAuthUser()
    const storageKey = `savedJobs_${authUser.id}`
    const result = await chrome.storage.local.get(storageKey)
    return result[storageKey]?.some(j => j.url === url)
  }

  // 3. Save job to storage
  async function saveJob(jobData) {
    const authUser = await getAuthUser()
    const storageKey = `savedJobs_${authUser.id}`
    const result = await chrome.storage.local.get(storageKey)
    const jobs = result[storageKey] || []

    const newJob = {
      ...jobData,
      id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
      user_id: authUser.id,
      status: 'saved',
      created_at: new Date().toISOString()
    }

    jobs.unshift(newJob)
    await chrome.storage.local.set({ [storageKey]: jobs })
  }

  // 4. Inject floating save button
  function injectFloatingButton() {
    const button = document.createElement('button')
    button.className = 'jobhunt-floating-btn'
    button.innerHTML = '💾'
    button.onclick = () => saveJob(extractJobData())
    document.body.appendChild(button)
  }

  // 5. Detect apply button clicks
  function setupApplyDetection() {
    document.addEventListener('click', (e) => {
      if (e.target.textContent?.includes('Apply')) {
        markJobAsApplied(window.location.href)
      }
    })
  }

  // Initialize
  injectFloatingButton()
  setupApplyDetection()
})()
```

---

### LinkedIn Specific (linkedin.js)

**Selectors Used**:
```javascript
// Job Title
'.job-details-jobs-unified-top-card__job-title'
'.jobs-unified-top-card__job-title'

// Company
'.job-details-jobs-unified-top-card__company-name'
'.jobs-unified-top-card__company-name'

// Location
'.job-details-jobs-unified-top-card__bullet'

// Description
'.jobs-description__content'

// Job ID (from URL)
/\/jobs\/view\/(\d+)/
```

**Apply Detection**:
- Monitors clicks on "Easy Apply" button
- Detects "Application submitted" modal

---

### Indeed Specific (indeed.js)

**Selectors Used**:
```javascript
// Job Title
'[data-testid="jobsearch-JobInfoHeader-title"]'
'.jobsearch-JobInfoHeader-title'

// Company
'[data-testid="inlineHeader-companyName"]'

// Location
'[data-testid="job-location"]'
'[data-testid="inlineHeader-companyLocation"]'

// Salary
'#salaryInfoAndJobType'

// Description
'#jobDescriptionText'
```

---

### Glassdoor Specific (glassdoor.js)

**Selectors Used**:
```javascript
// Job Title
'[data-test="job-title"]'

// Company
'[data-test="employer-name"]'

// Location
'[data-test="location"]'

// Salary
'[data-test="detailSalary"]'

// Description
'.jobDescriptionContent'
```

---

## Dashboard Sync (dashboard-sync.js)

**Purpose**: Two-way sync between extension and dashboard

**How it works**:

```javascript
// Runs on localhost (dashboard)
async function syncJobs() {
  // 1. Get jobs from extension storage
  const extensionJobs = await chrome.storage.local.get(storageKey)

  // 2. Get jobs from localStorage
  const localJobs = JSON.parse(localStorage.getItem('jobhunt_jobs'))

  // 3. Merge new jobs from extension to dashboard
  const newFromExtension = extensionJobs.filter(
    j => !localJobs.some(lj => lj.url === j.url)
  )
  if (newFromExtension.length > 0) {
    localStorage.setItem('jobhunt_jobs', JSON.stringify([
      ...newFromExtension,
      ...localJobs
    ]))
  }

  // 4. Sync deletions from dashboard to extension
  const remainingJobs = extensionJobs.filter(
    j => localJobs.some(lj => lj.url === j.url)
  )
  await chrome.storage.local.set({ [storageKey]: remainingJobs })
}

// Run sync every 3 seconds
setInterval(syncJobs, 3000)
```

---

## Popup UI

### Structure

```html
<div class="popup-container">
  <!-- Header -->
  <div class="header">
    <h1>JobHunt AI</h1>
    <span class="status">Connected</span>
  </div>

  <!-- User Info -->
  <div class="user-section">
    <span class="email">user@example.com</span>
    <button class="logout">Logout</button>
  </div>

  <!-- Quick Stats -->
  <div class="stats">
    <div class="stat">Saved: 12</div>
    <div class="stat">Applied: 5</div>
  </div>

  <!-- Actions -->
  <div class="actions">
    <button class="save-btn">Save Current Job</button>
    <a href="http://localhost:5173" target="_blank">Open Dashboard</a>
  </div>
</div>
```

---

## Injected Styles

```css
/* Floating Button */
.jobhunt-floating-btn {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #00f5ff, #bf00ff);
  border: none;
  cursor: pointer;
  z-index: 999999;
  box-shadow: 0 4px 20px rgba(0, 245, 255, 0.4);
}

.jobhunt-floating-btn.saved {
  background: #00f5ff;
}

/* Toast Notification */
.jobhunt-toast {
  position: fixed;
  bottom: 90px;
  right: 20px;
  padding: 12px 20px;
  background: #1a1a2e;
  color: white;
  border-radius: 8px;
  z-index: 999999;
}
```

---

## Storage Schema

```javascript
// User-specific key pattern
const storageKey = `savedJobs_${userId}`

// Job object structure
{
  id: "1709234567890_abc123",
  user_id: "user-uuid",
  title: "Software Engineer",
  company: "TechCorp",
  location: "Remote",
  description: "Job description...",
  url: "https://linkedin.com/jobs/view/123",
  source: "linkedin",
  job_type: "remote",
  experience_level: "mid",
  salary_min: 100000,
  salary_max: 150000,
  match_score: 85,
  status: "saved",
  created_at: "2026-03-06T10:30:00Z"
}
```

---

## Debugging

### Check Extension Logs

1. Right-click extension icon → "Inspect popup"
2. Or go to `chrome://extensions/` → Details → "Inspect views"

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| Button not appearing | Script not loaded | Refresh page |
| "Please login" error | Not authenticated | Login via popup |
| Jobs not syncing | Dashboard not open | Open dashboard |
| Multiple buttons | Script injected twice | Refresh page |

---

**Last Updated:** March 2026
