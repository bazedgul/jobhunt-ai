// JobHunt AI - Popup Script with Auth

// Views
const loadingView = document.getElementById('loadingView')
const loginView = document.getElementById('loginView')
const mainView = document.getElementById('mainView')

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

// Initialize main view
async function initMainView(authUser) {
  showView(mainView)

  // Update user info
  document.getElementById('userEmail').textContent = authUser.email
  document.getElementById('userAvatar').textContent = authUser.email.charAt(0).toUpperCase()
  document.getElementById('userRole').textContent = authUser.role === 'super_admin' ? 'Super Admin' : 'User'

  // Load user's organizations
  const organizations = await fetchOrganizations(authUser)
  await setupOrgSelector(organizations)

  // Load saved jobs for this user
  const storageKey = `savedJobs_${authUser.id}`
  const { [storageKey]: savedJobs = [] } = await chrome.storage.local.get(storageKey)

  // Also check old format and migrate
  const { savedJobs: oldJobs = [] } = await chrome.storage.local.get('savedJobs')
  let allJobs = savedJobs

  if (oldJobs.length > 0 && savedJobs.length === 0) {
    // Migrate old jobs to user-specific storage
    allJobs = oldJobs.map(job => ({ ...job, user_id: authUser.id }))
    await chrome.storage.local.set({ [storageKey]: allJobs })
    // Clear old storage
    await chrome.storage.local.remove('savedJobs')
  }

  // Update stats
  updateStats(allJobs)

  // Render jobs list
  renderJobsList(allJobs)

  // Event listeners
  document.getElementById('openDashboard').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: DASHBOARD_URL || 'https://jobhunt-ai-eight.vercel.app' })
    window.close()
  })

  document.getElementById('viewAllBtn').addEventListener('click', async () => {
    const { DASHBOARD_URL } = await getConfig()
    chrome.tabs.create({ url: DASHBOARD_URL || 'https://jobhunt-ai-eight.vercel.app' })
    window.close()
  })

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await chrome.storage.local.remove('authUser')
    showView(loginView)
    initLoginForm()
  })

  document.getElementById('saveCurrentJob').addEventListener('click', async () => {
    const btn = document.getElementById('saveCurrentJob')

    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })

    // Check if on supported site
    const url = tab.url || ''
    const isLinkedIn = url.includes('linkedin.com/jobs')
    const isIndeed = url.includes('indeed.com')
    const isGlassdoor = url.includes('glassdoor.com')
    const isSupported = isLinkedIn || isIndeed || isGlassdoor

    if (!isSupported) {
      showMessage(btn, 'Go to a job listing page', 'error')
      return
    }

    // Send message to content script to trigger save
    try {
      btn.disabled = true
      btn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
        Saving...
      `

      // Get selected organization
      const { selectedOrganization } = await chrome.storage.local.get('selectedOrganization')

      // Send user info to content script
      await chrome.tabs.sendMessage(tab.id, {
        action: 'triggerSave',
        userId: authUser.id,
        userEmail: authUser.email,
        organizationId: selectedOrganization || null
      })

      showMessage(btn, 'Job saved!', 'success')

      // Refresh jobs list
      setTimeout(async () => {
        const storageKey = `savedJobs_${authUser.id}`
        const { [storageKey]: jobs = [] } = await chrome.storage.local.get(storageKey)
        updateStats(jobs)
        renderJobsList(jobs)
      }, 500)

    } catch (error) {
      showMessage(btn, 'Refresh page & try again', 'error')
    }
  })

  // Sync button - fetch jobs from Supabase
  document.getElementById('syncBtn').addEventListener('click', async () => {
    const btn = document.getElementById('syncBtn')
    btn.disabled = true
    btn.classList.add('syncing')
    btn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
      </svg>
      Syncing...
    `

    try {
      const { SUPABASE_URL, SUPABASE_ANON_KEY } = await getConfig()

      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        throw new Error('Config missing')
      }

      // Fetch jobs from Supabase
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/jobs?user_id=eq.${authUser.id}&select=*&order=created_at.desc`,
        {
          headers: {
            'Authorization': `Bearer ${authUser.access_token}`,
            'apikey': SUPABASE_ANON_KEY
          }
        }
      )

      if (!response.ok) {
        throw new Error('Fetch failed')
      }

      const supabaseJobs = await response.json()

      // Get existing extension jobs
      const storageKey = `savedJobs_${authUser.id}`
      const { [storageKey]: extensionJobs = [] } = await chrome.storage.local.get(storageKey)

      // Merge: Supabase jobs + extension-only jobs
      const supabaseUrls = new Set(supabaseJobs.map(j => j.url))
      const extensionOnlyJobs = extensionJobs.filter(j => !supabaseUrls.has(j.url))
      const mergedJobs = [...supabaseJobs, ...extensionOnlyJobs]

      // Save merged jobs to extension storage
      await chrome.storage.local.set({ [storageKey]: mergedJobs })

      // Update UI
      updateStats(mergedJobs)
      renderJobsList(mergedJobs)

      btn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
        Synced ${mergedJobs.length} jobs!
      `

      setTimeout(() => {
        btn.disabled = false
        btn.classList.remove('syncing')
        btn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 2v6h-6"/>
            <path d="M3 12a9 9 0 0 1 15-6.7L21 8"/>
            <path d="M3 22v-6h6"/>
            <path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>
          </svg>
          Sync
        `
      }, 2000)

    } catch (error) {
      console.error('Sync error:', error)
      btn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        Sync failed
      `
      setTimeout(() => {
        btn.disabled = false
        btn.classList.remove('syncing')
        btn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 2v6h-6"/>
            <path d="M3 12a9 9 0 0 1 15-6.7L21 8"/>
            <path d="M3 22v-6h6"/>
            <path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>
          </svg>
          Sync
        `
      }, 2000)
    }
  })
}

function updateStats(jobs) {
  const saved = jobs.filter(j => j.status === 'saved').length
  const applied = jobs.filter(j => j.status === 'applied').length
  const interview = jobs.filter(j => j.status === 'interview').length

  document.getElementById('jobCount').textContent = `${jobs.length} jobs`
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
            <path d="M22 12h-6l-2 3h-4l-2-3H2"/>
            <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
          </svg>
        </span>
        <p>No jobs saved yet</p>
        <small>Visit LinkedIn, Indeed, or Glassdoor to save jobs</small>
      </div>
    `
    return
  }

  // Show recent 5 jobs
  const recentJobs = jobs.slice(0, 5)

  container.innerHTML = recentJobs.map(job => `
    <div class="job-item" data-url="${job.url}">
      <div class="job-logo">${job.company?.charAt(0) || '?'}</div>
      <div class="job-info">
        <div class="job-title">${escapeHtml(job.title)}</div>
        <div class="job-company">${escapeHtml(job.company)}</div>
      </div>
      <div class="job-match">${job.match_score || 0}%</div>
    </div>
  `).join('')

  // Add click handlers
  container.querySelectorAll('.job-item').forEach(item => {
    item.addEventListener('click', () => {
      chrome.tabs.create({ url: item.dataset.url })
    })
  })
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text || ''
  return div.innerHTML
}

function showMessage(btn, message, type) {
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
    btn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
        <polyline points="17 21 17 13 7 13 7 21"/>
        <polyline points="7 3 7 8 15 8"/>
      </svg>
      Save Job
    `
    btn.disabled = false
  }, 2000)
}
