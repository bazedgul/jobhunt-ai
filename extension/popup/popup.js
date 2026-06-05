// JobHunt AI - Popup Script with Tabs and Auth

// Views
const loadingView = document.getElementById('loadingView')
const loginView = document.getElementById('loginView')
const mainView = document.getElementById('mainView')

// Current user
let currentUser = null

// Show a specific view
function showView(view) {
  loadingView.classList.add('hidden')
  loginView.classList.add('hidden')
  mainView.classList.add('hidden')
  view.classList.remove('hidden')
}

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
  showView(loadingView)

  // Check if user is logged in
  const { authUser } = await chrome.storage.local.get('authUser')

  if (authUser && authUser.access_token) {
    // Verify token is still valid
    const isValid = await verifySession(authUser)
    if (isValid) {
      currentUser = authUser
      await initMainView(authUser)
      return
    }
  }

  // Show login
  showView(loginView)
  initLoginForm()
})

// Verify session is still valid
async function verifySession(authUser) {
  try {
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = await getConfig()
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false

    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        'Authorization': `Bearer ${authUser.access_token}`,
        'apikey': SUPABASE_ANON_KEY
      }
    })

    return response.ok
  } catch (e) {
    return false
  }
}

// Get config from config.js (loaded via script tag)
async function getConfig() {
  // First check if config is loaded via script tag
  if (window.JOBHUNT_CONFIG && window.JOBHUNT_CONFIG.SUPABASE_URL) {
    return window.JOBHUNT_CONFIG
  }

  // Fallback to chrome storage
  try {
    const stored = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey'])
    if (stored.supabaseUrl && stored.supabaseAnonKey) {
      return {
        SUPABASE_URL: stored.supabaseUrl,
        SUPABASE_ANON_KEY: stored.supabaseAnonKey,
        DASHBOARD_URL: 'https://jobhunt-ai-eight.vercel.app'
      }
    }
  } catch (e) {
    console.error('Error getting config:', e)
  }

  return {
    SUPABASE_URL: '',
    SUPABASE_ANON_KEY: '',
    DASHBOARD_URL: 'https://jobhunt-ai-eight.vercel.app'
  }
}

// Initialize login form
function initLoginForm() {
  const form = document.getElementById('loginForm')
  const errorDiv = document.getElementById('loginError')
  const loginBtn = document.getElementById('loginBtn')

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    errorDiv.classList.add('hidden')

    const email = document.getElementById('loginEmail').value.trim()
    const password = document.getElementById('loginPassword').value

    if (!email || !password) {
      showError('Please fill in all fields')
      return
    }

    loginBtn.disabled = true
    loginBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Signing in...'

    try {
      const { SUPABASE_URL, SUPABASE_ANON_KEY } = await getConfig()

      if (!SUPABASE_URL || SUPABASE_URL === 'YOUR_SUPABASE_URL') {
        showError('Extension not configured. Please add Supabase credentials to config.js')
        resetLoginBtn()
        return
      }

      // Sign in with Supabase
      const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        showError(data.error_description || data.msg || 'Invalid credentials')
        resetLoginBtn()
        return
      }

      // Get user role
      const roleResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/user_roles?user_id=eq.${data.user.id}&select=role`,
        {
          headers: {
            'Authorization': `Bearer ${data.access_token}`,
            'apikey': SUPABASE_ANON_KEY
          }
        }
      )

      let role = 'user'
      if (roleResponse.ok) {
        const roleData = await roleResponse.json()
        role = roleData[0]?.role || 'user'
      }

      // Store auth data
      const authUser = {
        id: data.user.id,
        email: data.user.email,
        role: role,
        access_token: data.access_token,
        refresh_token: data.refresh_token
      }

      await chrome.storage.local.set({ authUser })
      currentUser = authUser

      // Show main view
      await initMainView(authUser)

    } catch (error) {
      console.error('Login error:', error)
      showError('Connection error. Please try again.')
      resetLoginBtn()
    }
  })

  function showError(msg) {
    errorDiv.textContent = msg
    errorDiv.classList.remove('hidden')
  }

  function resetLoginBtn() {
    loginBtn.disabled = false
    loginBtn.innerHTML = 'Sign In'
  }
}

// Setup organization selector
async function setupOrgSelector(organizations) {
  const selectorContainer = document.getElementById('orgSelector')
  const selectEl = document.getElementById('orgSelect')

  // Show selector only if user has organizations
  if (organizations.length === 0) {
    selectorContainer.style.display = 'none'
    return
  }

  selectorContainer.style.display = 'flex'

  // Clear existing options (except default)
  selectEl.innerHTML = '<option value="">Personal (default)</option>'

  // Add org options
  organizations.forEach(org => {
    const option = document.createElement('option')
    option.value = org.id
    option.textContent = `${org.name} (${org.role})`
    selectEl.appendChild(option)
  })

  // Load saved selection
  const { selectedOrganization } = await chrome.storage.local.get('selectedOrganization')
  if (selectedOrganization && organizations.some(o => o.id === selectedOrganization)) {
    selectEl.value = selectedOrganization
  }

  // Save selection on change
  selectEl.addEventListener('change', async () => {
    const selectedOrg = selectEl.value
    await chrome.storage.local.set({ selectedOrganization: selectedOrg || null })

    // Notify content scripts about org change
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, {
          action: 'orgChanged',
          organizationId: selectedOrg || null
        }).catch(() => {})
      }
    } catch (e) {}
  })
}

// Fetch user's organizations from Supabase
async function fetchOrganizations(authUser) {
  try {
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = await getConfig()
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return []

    // First get organization memberships
    const membersResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/organization_members?user_id=eq.${authUser.id}&select=organization_id,role,organizations(id,name)`,
      {
        headers: {
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': SUPABASE_ANON_KEY
        }
      }
    )

    if (!membersResponse.ok) return []

    const memberships = await membersResponse.json()

    // Transform to org list
    return memberships
      .filter(m => m.organizations)
      .map(m => ({
        id: m.organizations.id,
        name: m.organizations.name,
        role: m.role
      }))
  } catch (e) {
    console.error('Error fetching organizations:', e)
    return []
  }
}

// ============================================
// TAB SWITCHING LOGIC
// ============================================
function initTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn')
  const tabContents = document.querySelectorAll('.tab-content')

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.tab

      // Update active button
      tabBtns.forEach(b => b.classList.remove('active'))
      btn.classList.add('active')

      // Update active content
      tabContents.forEach(content => {
        content.classList.remove('active')
        if (content.id === `${targetTab}Tab`) {
          content.classList.add('active')
        }
      })

      // Load data for the tab
      loadTabData(targetTab)
    })
  })
}

async function loadTabData(tabName) {
  if (!currentUser) return

  switch (tabName) {
    case 'jobs':
      await loadJobsData()
      break
    case 'recruiters':
      await loadRecruitersData()
      break
    case 'intent':
      await loadIntentData()
      break
    case 'platforms':
      await loadPlatformJobsData()
      break
  }
}

// ============================================
// JOBS TAB
// ============================================
async function loadJobsData() {
  if (!currentUser) return

  const storageKey = `savedJobs_${currentUser.id}`
  const { [storageKey]: savedJobs = [] } = await chrome.storage.local.get(storageKey)

  // Also check old format and migrate
  const { savedJobs: oldJobs = [] } = await chrome.storage.local.get('savedJobs')
  let allJobs = savedJobs

  if (oldJobs.length > 0 && savedJobs.length === 0) {
    // Migrate old jobs to user-specific storage
    allJobs = oldJobs.map(job => ({ ...job, user_id: currentUser.id }))
    await chrome.storage.local.set({ [storageKey]: allJobs })
    // Clear old storage
    await chrome.storage.local.remove('savedJobs')
  }

  // Update stats and render
  updateJobStats(allJobs)
  renderJobsList(allJobs)
  updateTabBadge('jobs', allJobs.length)
}

function updateJobStats(jobs) {
  const saved = jobs.filter(j => j.status === 'saved').length
  const applied = jobs.filter(j => j.status === 'applied').length
  const interview = jobs.filter(j => j.status === 'interview').length

  document.getElementById('savedCount').textContent = saved
  document.getElementById('appliedCount').textContent = applied
  document.getElementById('interviewCount').textContent = interview
}

function renderJobsList(jobs) {
  const container = document.getElementById('jobsList')

  if (jobs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="2" y="7" width="20" height="14" rx="2"/>
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
          </svg>
        </span>
        <p>No jobs saved yet</p>
        <small>Visit LinkedIn, Indeed, or Glassdoor</small>
      </div>
    `
    return
  }

  // Show recent 5 jobs
  const recentJobs = jobs.slice(0, 5)

  container.innerHTML = recentJobs.map(job => `
    <div class="list-item" data-url="${job.url}">
      <div class="item-logo">${job.company?.charAt(0) || '?'}</div>
      <div class="item-info">
        <div class="item-title">${escapeHtml(job.title)}</div>
        <div class="item-subtitle">${escapeHtml(job.company)}</div>
      </div>
      <div class="item-badge">${job.match_score || 0}%</div>
    </div>
  `).join('')

  // Add click handlers
  container.querySelectorAll('.list-item').forEach(item => {
    item.addEventListener('click', () => {
      chrome.tabs.create({ url: item.dataset.url })
    })
  })
}

// ============================================
// RECRUITERS TAB
// ============================================
async function loadRecruitersData() {
  if (!currentUser) return

  const storageKey = `savedRecruiters_${currentUser.id}`
  const { [storageKey]: recruiters = [] } = await chrome.storage.local.get(storageKey)

  renderRecruitersList(recruiters)
  updateTabBadge('recruiters', recruiters.length)
}

function renderRecruitersList(recruiters) {
  const container = document.getElementById('recruitersList')

  if (recruiters.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
          </svg>
        </span>
        <p>No recruiters saved</p>
        <small>Visit LinkedIn profiles to save recruiters</small>
      </div>
    `
    return
  }

  // Show recent 5 recruiters
  const recentRecruiters = recruiters.slice(0, 5)

  container.innerHTML = recentRecruiters.map(recruiter => `
    <div class="list-item" data-url="${recruiter.profile_url || recruiter.url || '#'}">
      <div class="item-logo recruiter">${recruiter.name?.charAt(0) || '?'}</div>
      <div class="item-info">
        <div class="item-title">${escapeHtml(recruiter.name)}</div>
        <div class="item-subtitle">${escapeHtml(recruiter.company || recruiter.title || '')}</div>
      </div>
      <span class="item-status ${recruiter.status || 'saved'}">${recruiter.status || 'saved'}</span>
    </div>
  `).join('')

  // Add click handlers
  container.querySelectorAll('.list-item').forEach(item => {
    item.addEventListener('click', () => {
      const url = item.dataset.url
      if (url && url !== '#') {
        chrome.tabs.create({ url })
      }
    })
  })
}

// ============================================
// INTENT TAB
// ============================================
async function loadIntentData() {
  if (!currentUser) return

  const storageKey = `savedCompanies_${currentUser.id}`
  const { [storageKey]: companies = [] } = await chrome.storage.local.get(storageKey)

  renderIntentList(companies)
  updateTabBadge('intent', companies.length)
}

function renderIntentList(companies) {
  const container = document.getElementById('intentList')

  if (companies.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"/>
            <circle cx="12" cy="12" r="6"/>
            <circle cx="12" cy="12" r="2"/>
          </svg>
        </span>
        <p>No companies tracked</p>
        <small>Save companies showing buying signals</small>
      </div>
    `
    return
  }

  // Show recent 5 companies
  const recentCompanies = companies.slice(0, 5)

  container.innerHTML = recentCompanies.map(company => {
    const score = company.intent_score || company.score || 0
    const scoreClass = score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low'

    return `
      <div class="list-item" data-url="${company.website || company.url || '#'}">
        <div class="item-logo company">${company.name?.charAt(0) || '?'}</div>
        <div class="item-info">
          <div class="item-title">${escapeHtml(company.name)}</div>
          <div class="item-subtitle">${escapeHtml(company.industry || company.location || '')}</div>
        </div>
        <div class="intent-score ${scoreClass}">${score}</div>
      </div>
    `
  }).join('')

  // Add click handlers
  container.querySelectorAll('.list-item').forEach(item => {
    item.addEventListener('click', () => {
      const url = item.dataset.url
      if (url && url !== '#') {
        chrome.tabs.create({ url })
      }
    })
  })
}

// ============================================
// PLATFORMS TAB
// ============================================
async function loadPlatformJobsData() {
  if (!currentUser) return

  // Get all saved jobs and filter for freelance platforms
  const storageKey = `savedJobs_${currentUser.id}`
  const { [storageKey]: allJobs = [] } = await chrome.storage.local.get(storageKey)

  // Filter jobs from freelance platforms
  const freelanceSources = ['freelancer', 'remoteok', 'weworkremotely', 'upwork', 'fiverr', 'flexjobs', 'toptal']
  const platformJobs = allJobs.filter(job => {
    const source = (job.source || '').toLowerCase()
    return freelanceSources.includes(source)
  })

  renderPlatformJobsList(platformJobs)
  updateTabBadge('platforms', platformJobs.length > 0 ? platformJobs.length : 'NEW')
}

function renderPlatformJobsList(jobs) {
  const container = document.getElementById('platformJobsList')

  if (jobs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="11" width="18" height="10" rx="2"/>
            <circle cx="12" cy="5" r="2"/>
            <path d="M12 7v4"/>
          </svg>
        </span>
        <p>No freelance jobs yet</p>
        <small>Visit Freelancer, RemoteOK or WWR</small>
      </div>
    `
    return
  }

  // Show recent 5 jobs
  const recentJobs = jobs.slice(0, 5)

  container.innerHTML = recentJobs.map(job => {
    const platform = job.source || job.platform || 'other'
    const platformClass = platform.toLowerCase()
    const score = job.match_score || job.ai_score || 0
    const budget = job.salary_max ? `$${job.salary_max.toLocaleString()}` : (job.budget ? `$${job.budget}` : '')

    return `
      <div class="list-item" data-url="${job.url || '#'}">
        <div class="item-logo platform ${platformClass}">${platform.charAt(0).toUpperCase()}</div>
        <div class="item-info">
          <div class="item-title">${escapeHtml(job.title)}</div>
          <div class="item-subtitle">
            <span class="platform-mini ${platformClass}">${escapeHtml(platform)}</span>
            ${budget ? ` • ${budget}` : ''} ${job.company ? ` • ${escapeHtml(job.company)}` : ''}
          </div>
        </div>
        <div class="item-badge">${score}%</div>
      </div>
    `
  }).join('')

  // Add click handlers
  container.querySelectorAll('.list-item').forEach(item => {
    item.addEventListener('click', () => {
      const url = item.dataset.url
      if (url && url !== '#') {
        chrome.tabs.create({ url })
      }
    })
  })
}

// ============================================
// HELPER FUNCTIONS
// ============================================
function updateTabBadge(tabName, count) {
  const badge = document.getElementById(`${tabName}TabBadge`)
  if (badge) {
    if (typeof count === 'string') {
      badge.textContent = count
      badge.classList.add('new')
    } else {
      badge.textContent = count
      badge.classList.remove('new')
    }
  }
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text || ''
  return div.innerHTML
}

function showButtonMessage(btn, message, type, originalHtml) {
  const icon = type === 'success'
    ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
        <polyline points="22 4 12 14.01 9 11.01"/>
       </svg>`
    : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
       </svg>`

  btn.innerHTML = `${icon} ${message}`
  btn.disabled = true

  setTimeout(() => {
    btn.innerHTML = originalHtml
    btn.disabled = false
  }, 2000)
}

// ============================================
// INITIALIZE MAIN VIEW
// ============================================
async function initMainView(authUser) {
  showView(mainView)

  // Update user info
  document.getElementById('userEmail').textContent = authUser.email
  document.getElementById('userAvatar').textContent = authUser.email.charAt(0).toUpperCase()
  document.getElementById('userRole').textContent = authUser.role === 'super_admin' ? 'Super Admin' : 'User'

  // Load user's organizations
  const organizations = await fetchOrganizations(authUser)
  await setupOrgSelector(organizations)

  // Initialize tabs
  initTabs()

  // Load initial tab data (jobs)
  await loadJobsData()

  // Also load other tab counts
  loadRecruitersData()
  loadIntentData()
  loadPlatformJobsData()

  // Setup event listeners
  setupEventListeners(authUser)
}

function setupEventListeners(authUser) {
  // Dashboard buttons
  document.getElementById('openDashboard').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: DASHBOARD_URL || 'https://jobhunt-ai-eight.vercel.app' })
    window.close()
  })

  document.getElementById('viewAllJobsBtn').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: `${DASHBOARD_URL}/jobs` || 'https://jobhunt-ai-eight.vercel.app/jobs' })
    window.close()
  })

  document.getElementById('viewAllRecruitersBtn').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: `${DASHBOARD_URL}/outreach` || 'https://jobhunt-ai-eight.vercel.app/outreach' })
    window.close()
  })

  document.getElementById('viewAllIntentBtn').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: `${DASHBOARD_URL}/intent` || 'https://jobhunt-ai-eight.vercel.app/intent' })
    window.close()
  })

  document.getElementById('viewAllPlatformsBtn').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: `${DASHBOARD_URL}/freelancePlatformAgent` || 'https://jobhunt-ai-eight.vercel.app/freelancePlatformAgent' })
    window.close()
  })

  // Recruiters tab buttons
  document.getElementById('openRecruitersPage').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: `${DASHBOARD_URL}/outreach` || 'https://jobhunt-ai-eight.vercel.app/outreach' })
    window.close()
  })

  // Intent tab buttons
  document.getElementById('openIntentPage').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: `${DASHBOARD_URL}/intent` || 'https://jobhunt-ai-eight.vercel.app/intent' })
    window.close()
  })

  // Platform Agent tab buttons
  document.getElementById('openPlatformAgent').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: `${DASHBOARD_URL}/freelancePlatformAgent` || 'https://jobhunt-ai-eight.vercel.app/freelancePlatformAgent' })
    window.close()
  })

  // Logout button
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await chrome.storage.local.remove('authUser')
    currentUser = null
    showView(loginView)
    initLoginForm()
  })

  // Save Current Job (Jobs Tab)
  document.getElementById('saveCurrentJob').addEventListener('click', async () => {
    const btn = document.getElementById('saveCurrentJob')
    const originalHtml = btn.innerHTML

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const url = tab.url || ''
    const isLinkedIn = url.includes('linkedin.com/jobs')
    const isIndeed = url.includes('indeed.com')
    const isGlassdoor = url.includes('glassdoor.com')
    const isSupported = isLinkedIn || isIndeed || isGlassdoor

    if (!isSupported) {
      showButtonMessage(btn, 'Go to a job listing', 'error', originalHtml)
      return
    }

    try {
      btn.disabled = true
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Saving...`

      const { selectedOrganization } = await chrome.storage.local.get('selectedOrganization')

      await chrome.tabs.sendMessage(tab.id, {
        action: 'triggerSave',
        userId: authUser.id,
        userEmail: authUser.email,
        organizationId: selectedOrganization || null
      })

      showButtonMessage(btn, 'Job saved!', 'success', originalHtml)

      // Refresh jobs list
      setTimeout(loadJobsData, 500)
    } catch (error) {
      showButtonMessage(btn, 'Refresh page & try again', 'error', originalHtml)
    }
  })

  // Save Current Recruiter (Recruiters Tab)
  document.getElementById('saveCurrentRecruiter').addEventListener('click', async () => {
    const btn = document.getElementById('saveCurrentRecruiter')
    const originalHtml = btn.innerHTML

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const url = tab.url || ''
    const isLinkedInProfile = url.includes('linkedin.com/in/')

    if (!isLinkedInProfile) {
      showButtonMessage(btn, 'Go to LinkedIn profile', 'error', originalHtml)
      return
    }

    try {
      btn.disabled = true
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Saving...`

      await chrome.tabs.sendMessage(tab.id, {
        action: 'saveRecruiter',
        userId: authUser.id,
        userEmail: authUser.email
      })

      showButtonMessage(btn, 'Recruiter saved!', 'success', originalHtml)

      // Refresh recruiters list
      setTimeout(loadRecruitersData, 500)
    } catch (error) {
      showButtonMessage(btn, 'Refresh page & try again', 'error', originalHtml)
    }
  })

  // Save Current Company (Intent Tab)
  document.getElementById('saveCurrentCompany').addEventListener('click', async () => {
    const btn = document.getElementById('saveCurrentCompany')
    const originalHtml = btn.innerHTML

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const url = tab.url || ''
    const isLinkedIn = url.includes('linkedin.com/company')
    const isGoogleMaps = url.includes('google.com/maps')
    const isSupported = isLinkedIn || isGoogleMaps

    if (!isSupported) {
      showButtonMessage(btn, 'Go to company page', 'error', originalHtml)
      return
    }

    try {
      btn.disabled = true
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Saving...`

      await chrome.tabs.sendMessage(tab.id, {
        action: 'saveCompany',
        userId: authUser.id,
        userEmail: authUser.email
      })

      showButtonMessage(btn, 'Company saved!', 'success', originalHtml)

      // Refresh intent list
      setTimeout(loadIntentData, 500)
    } catch (error) {
      showButtonMessage(btn, 'Refresh page & try again', 'error', originalHtml)
    }
  })

  // Save Current Platform Job (Platforms Tab)
  document.getElementById('saveCurrentPlatformJob').addEventListener('click', async () => {
    const btn = document.getElementById('saveCurrentPlatformJob')
    const originalHtml = btn.innerHTML

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const url = tab.url || ''
    const isUpwork = url.includes('upwork.com')
    const isFiverr = url.includes('fiverr.com')
    const isFreelancer = url.includes('freelancer.com')
    const isToptal = url.includes('toptal.com')
    const isRemoteOK = url.includes('remoteok.com')
    const isWWR = url.includes('weworkremotely.com')
    const isSupported = isUpwork || isFiverr || isFreelancer || isToptal || isRemoteOK || isWWR

    if (!isSupported) {
      showButtonMessage(btn, 'Go to freelance platform', 'error', originalHtml)
      return
    }

    try {
      btn.disabled = true
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Saving...`

      await chrome.tabs.sendMessage(tab.id, {
        action: 'savePlatformJob',
        userId: authUser.id,
        userEmail: authUser.email
      })

      showButtonMessage(btn, 'Job saved!', 'success', originalHtml)

      // Refresh platform jobs list
      setTimeout(loadPlatformJobsData, 500)
    } catch (error) {
      showButtonMessage(btn, 'Refresh page & try again', 'error', originalHtml)
    }
  })

  // Settings button - Open modal
  document.getElementById('settingsBtn').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.remove('hidden')
  })

  // Close settings modal
  document.getElementById('closeSettingsModal').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.add('hidden')
    resetPasswordForm()
  })

  // Close modal when clicking backdrop
  document.querySelector('.modal-backdrop').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.add('hidden')
    resetPasswordForm()
  })

  // Change password form
  document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
    e.preventDefault()

    const currentPassword = document.getElementById('currentPassword').value
    const newPassword = document.getElementById('newPassword').value
    const confirmPassword = document.getElementById('confirmPassword').value
    const errorDiv = document.getElementById('passwordError')
    const successDiv = document.getElementById('passwordSuccess')
    const btn = document.getElementById('changePasswordBtn')

    errorDiv.classList.add('hidden')
    successDiv.classList.add('hidden')

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      errorDiv.textContent = 'New passwords do not match'
      errorDiv.classList.remove('hidden')
      return
    }

    // Validate password length
    if (newPassword.length < 6) {
      errorDiv.textContent = 'Password must be at least 6 characters'
      errorDiv.classList.remove('hidden')
      return
    }

    btn.disabled = true
    btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Updating...'

    try {
      const { SUPABASE_URL, SUPABASE_ANON_KEY } = await getConfig()

      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        throw new Error('Config missing')
      }

      // First verify current password by re-authenticating
      const verifyResponse = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          email: authUser.email,
          password: currentPassword
        })
      })

      if (!verifyResponse.ok) {
        errorDiv.textContent = 'Current password is incorrect'
        errorDiv.classList.remove('hidden')
        resetPasswordBtn()
        return
      }

      // Update password using the user's access token
      const updateResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          password: newPassword
        })
      })

      if (!updateResponse.ok) {
        const errorData = await updateResponse.json()
        throw new Error(errorData.error_description || errorData.msg || 'Failed to update password')
      }

      // Success
      successDiv.textContent = 'Password updated successfully!'
      successDiv.classList.remove('hidden')
      document.getElementById('currentPassword').value = ''
      document.getElementById('newPassword').value = ''
      document.getElementById('confirmPassword').value = ''

      resetPasswordBtn()

      // Close modal after 2 seconds
      setTimeout(() => {
        document.getElementById('settingsModal').classList.add('hidden')
        resetPasswordForm()
      }, 2000)

    } catch (error) {
      console.error('Password update error:', error)
      errorDiv.textContent = error.message || 'Failed to update password. Please try again.'
      errorDiv.classList.remove('hidden')
      resetPasswordBtn()
    }

    function resetPasswordBtn() {
      btn.disabled = false
      btn.innerHTML = 'Update Password'
    }
  })

  function resetPasswordForm() {
    document.getElementById('currentPassword').value = ''
    document.getElementById('newPassword').value = ''
    document.getElementById('confirmPassword').value = ''
    document.getElementById('passwordError').classList.add('hidden')
    document.getElementById('passwordSuccess').classList.add('hidden')
    document.getElementById('changePasswordBtn').disabled = false
    document.getElementById('changePasswordBtn').innerHTML = 'Update Password'
  }

  // Sync button
  document.getElementById('syncBtn').addEventListener('click', async () => {
    const btn = document.getElementById('syncBtn')
    btn.disabled = true
    btn.classList.add('syncing')
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`

    try {
      const { SUPABASE_URL, SUPABASE_ANON_KEY } = await getConfig()

      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        throw new Error('Config missing')
      }

      // Sync jobs from Supabase
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/jobs?user_id=eq.${authUser.id}&select=*&order=created_at.desc`,
        {
          headers: {
            'Authorization': `Bearer ${authUser.access_token}`,
            'apikey': SUPABASE_ANON_KEY
          }
        }
      )

      if (response.ok) {
        const supabaseJobs = await response.json()
        const storageKey = `savedJobs_${authUser.id}`
        const { [storageKey]: extensionJobs = [] } = await chrome.storage.local.get(storageKey)

        // Merge jobs
        const supabaseUrls = new Set(supabaseJobs.map(j => j.url))
        const extensionOnlyJobs = extensionJobs.filter(j => !supabaseUrls.has(j.url))
        const mergedJobs = [...supabaseJobs, ...extensionOnlyJobs]

        await chrome.storage.local.set({ [storageKey]: mergedJobs })
      }

      // Sync recruiters
      const recruitersRes = await fetch(
        `${SUPABASE_URL}/rest/v1/recruiters?user_id=eq.${authUser.id}&select=*&order=created_at.desc`,
        {
          headers: {
            'Authorization': `Bearer ${authUser.access_token}`,
            'apikey': SUPABASE_ANON_KEY
          }
        }
      )

      if (recruitersRes.ok) {
        const recruiters = await recruitersRes.json()
        await chrome.storage.local.set({ [`savedRecruiters_${authUser.id}`]: recruiters })
      }

      // Sync intent companies
      const intentRes = await fetch(
        `${SUPABASE_URL}/rest/v1/intent_companies?user_id=eq.${authUser.id}&select=*&order=created_at.desc`,
        {
          headers: {
            'Authorization': `Bearer ${authUser.access_token}`,
            'apikey': SUPABASE_ANON_KEY
          }
        }
      )

      if (intentRes.ok) {
        const companies = await intentRes.json()
        await chrome.storage.local.set({ [`savedCompanies_${authUser.id}`]: companies })
      }

      // Sync freelance jobs
      const freelanceRes = await fetch(
        `${SUPABASE_URL}/rest/v1/freelance_jobs?user_id=eq.${authUser.id}&select=*&order=created_at.desc`,
        {
          headers: {
            'Authorization': `Bearer ${authUser.access_token}`,
            'apikey': SUPABASE_ANON_KEY
          }
        }
      )

      if (freelanceRes.ok) {
        const freelanceJobs = await freelanceRes.json()
        await chrome.storage.local.set({ [`freelanceJobs_${authUser.id}`]: freelanceJobs })
      }

      // Reload all tabs data
      await loadJobsData()
      await loadRecruitersData()
      await loadIntentData()
      await loadPlatformJobsData()

      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`

      setTimeout(() => {
        btn.disabled = false
        btn.classList.remove('syncing')
        btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>`
      }, 1500)

    } catch (error) {
      console.error('Sync error:', error)
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`

      setTimeout(() => {
        btn.disabled = false
        btn.classList.remove('syncing')
        btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>`
      }, 2000)
    }
  })
}
