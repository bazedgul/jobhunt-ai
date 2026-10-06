// JobHunt AI - Background Service Worker

console.log('JobHunt AI: Service worker started')

// Import auto-scraper
importScripts('auto-scraper.js')

// Supabase Config (MUST match dashboard .env)
const CONFIG = {
  SUPABASE_URL: 'https://xcyyyowmsyaljrywacra.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjeXl5b3dtc3lhbGpyeXdhY3JhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI2OTU4NTMsImV4cCI6MjA4ODI3MTg1M30.-DnJlRAgZiEr23yenMOn4Vl111FsiD6ygr8RpBLm40Q',
  DASHBOARD_URL: 'https://jobhunt-ai-eight.vercel.app'
}

// Store config in chrome.storage.local immediately
chrome.storage.local.set({
  supabaseUrl: CONFIG.SUPABASE_URL,
  supabaseAnonKey: CONFIG.SUPABASE_ANON_KEY
})

const DEFAULT_CONFIG = CONFIG

// Refresh expired access token using refresh_token
async function refreshAccessToken() {
  console.log('JobHunt AI: Attempting to refresh access token...')

  const config = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey'])
  const { authUser } = await chrome.storage.local.get('authUser')

  if (!authUser?.refresh_token) {
    console.log('JobHunt AI: No refresh token available')
    return null
  }

  try {
    const response = await fetch(`${config.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': config.supabaseAnonKey
      },
      body: JSON.stringify({
        refresh_token: authUser.refresh_token
      })
    })

    if (!response.ok) {
      console.log('JobHunt AI: Token refresh failed:', response.status)
      // Clear auth if refresh fails
      await chrome.storage.local.remove('authUser')
      return null
    }

    const data = await response.json()
    console.log('JobHunt AI: Token refreshed successfully')

    // Update stored auth user with new tokens
    const updatedAuthUser = {
      ...authUser,
      access_token: data.access_token,
      refresh_token: data.refresh_token
    }

    await chrome.storage.local.set({ authUser: updatedAuthUser })
    return updatedAuthUser
  } catch (e) {
    console.error('JobHunt AI: Token refresh error:', e)
    return null
  }
}

// Get valid auth user (refresh token if needed)
async function getValidAuthUser() {
  const { authUser } = await chrome.storage.local.get('authUser')

  if (!authUser?.access_token) {
    return null
  }

  // Check if token is expired by decoding JWT
  try {
    const payload = JSON.parse(atob(authUser.access_token.split('.')[1]))
    const expiry = payload.exp * 1000 // Convert to milliseconds
    const now = Date.now()

    // If token expires in less than 5 minutes, refresh it
    if (expiry - now < 5 * 60 * 1000) {
      console.log('JobHunt AI: Token expired or expiring soon, refreshing...')
      return await refreshAccessToken()
    }

    return authUser
  } catch (e) {
    console.log('JobHunt AI: Could not decode token, trying refresh...')
    return await refreshAccessToken()
  }
}

// Listen for messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Get config
  if (message.action === 'getConfig') {
    chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey'], (result) => {
      sendResponse({
        SUPABASE_URL: result.supabaseUrl || DEFAULT_CONFIG.SUPABASE_URL,
        SUPABASE_ANON_KEY: result.supabaseAnonKey || DEFAULT_CONFIG.SUPABASE_ANON_KEY,
        DASHBOARD_URL: DEFAULT_CONFIG.DASHBOARD_URL
      })
    })
    return true
  }

  // Save config
  if (message.action === 'setConfig') {
    chrome.storage.local.set({
      supabaseUrl: message.supabaseUrl,
      supabaseAnonKey: message.supabaseAnonKey
    }, () => {
      sendResponse({ success: true })
    })
    return true
  }

  // Get current user
  if (message.action === 'getAuthUser') {
    chrome.storage.local.get('authUser', (result) => {
      sendResponse({ authUser: result.authUser || null })
    })
    return true
  }

  // Lightweight content scripts, such as Hiring Cafe, delegate persistence to
  // the service worker so that credentials never need to be exposed in-page.
  if (message.type === 'SAVE_JOB') {
    saveContentScriptJob(message.job)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }))
    return true
  }

  // Job saved notification
  if (message.action === 'jobSaved') {
    console.log('Job saved:', message.job)

    // Update badge
    updateBadge(message.userId)

    // Try to notify dashboard tab
    notifyDashboard(message.job)

    // Show notification
    try {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: '../icons/icon128.png',
        title: 'Job Saved',
        message: `${message.job.title} at ${message.job.company}`
      })
    } catch (e) {
      console.log('Notification error:', e)
    }

    sendResponse({ success: true })
  }

  // Job applied notification (Auto-Apply Detection)
  if (message.action === 'jobApplied') {
    console.log('Job applied:', message.job)

    // Update badge
    updateBadge(message.userId)

    // Notify dashboard
    notifyDashboard(message.job, 'applied')

    // Show notification
    try {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: '../icons/icon128.png',
        title: '✅ Application Tracked!',
        message: `Applied to ${message.job.title} at ${message.job.company}`
      })
    } catch (e) {
      console.log('Notification error:', e)
    }

    sendResponse({ success: true })
  }

  // Get jobs for user
  if (message.action === 'getJobs') {
    chrome.storage.local.get('authUser', async (result) => {
      const userId = result.authUser?.id
      if (!userId) {
        sendResponse({ jobs: [] })
        return
      }

      const storageKey = `savedJobs_${userId}`
      chrome.storage.local.get(storageKey, (data) => {
        sendResponse({ jobs: data[storageKey] || [] })
      })
    })
    return true
  }

  // Open dashboard
  if (message.action === 'openDashboard') {
    chrome.tabs.create({ url: DEFAULT_CONFIG.DASHBOARD_URL })
  }

  // Sync jobs to Supabase
  if (message.action === 'syncToSupabase') {
    syncJobsToSupabase(message.userId, message.jobs)
      .then(() => sendResponse({ success: true }))
      .catch(e => sendResponse({ success: false, error: e.message }))
    return true
  }

  // Save client from LinkedIn/Google Maps scraper (Freelancing feature)
  if (message.type === 'SAVE_CLIENT') {
    saveClientToSupabase(message.data)
      .then(result => sendResponse(result))
      .catch(e => sendResponse({ success: false, error: e.message }))
    return true
  }

  // Save company to Intent Watchlist (Intent Prediction feature)
  if (message.type === 'SAVE_INTENT_COMPANY') {
    saveIntentCompanyToSupabase(message.data)
      .then(result => sendResponse(result))
      .catch(e => sendResponse({ success: false, error: e.message }))
    return true
  }

  // AUTO-SCRAPER COMMANDS
  // Trigger manual auto-scrape
  if (message.action === 'triggerAutoScrape') {
    console.log('JobHunt AI: Manual auto-scrape triggered')
    if (typeof autoScrapeJobs === 'function') {
      autoScrapeJobs()
        .then(jobs => sendResponse({ success: true, jobs }))
        .catch(e => sendResponse({ success: false, error: e.message }))
    } else {
      sendResponse({ success: false, error: 'Auto-scraper not available' })
    }
    return true
  }

  // Update auto-scrape settings
  if (message.action === 'updateAutoScrapeSettings') {
    chrome.storage.local.set({
      autoScrapeEnabled: message.enabled,
      autoScrapeSkills: message.skills,
      autoScrapeKeywords: message.keywords,
      autoScrapeExclude: message.exclude,
      autoScrapeMinScore: message.minScore
    }, () => {
      console.log('JobHunt AI: Auto-scrape settings updated')
      sendResponse({ success: true })
    })
    return true
  }

  // Get auto-scrape settings
  if (message.action === 'getAutoScrapeSettings') {
    chrome.storage.local.get([
      'autoScrapeEnabled',
      'autoScrapeSkills',
      'autoScrapeKeywords',
      'autoScrapeExclude',
      'autoScrapeMinScore',
      'lastAutoScrape',
      'lastAutoScrapeCount'
    ], (result) => {
      sendResponse({
        enabled: result.autoScrapeEnabled !== false, // Default true
        skills: result.autoScrapeSkills || ['javascript', 'react', 'node', 'python', 'typescript'],
        keywords: result.autoScrapeKeywords || [],
        exclude: result.autoScrapeExclude || [],
        minScore: result.autoScrapeMinScore || 60,
        lastScrape: result.lastAutoScrape,
        lastCount: result.lastAutoScrapeCount
      })
    })
    return true
  }
})

async function saveContentScriptJob(job) {
  const authUser = await getValidAuthUser()
  if (!authUser?.id) return { success: false, error: 'Please log in to the extension first.' }

  const normalizedJob = {
    title: String(job?.title || 'Untitled').slice(0, 255),
    company: String(job?.company || 'Unknown').slice(0, 255),
    location: String(job?.location || 'Remote').slice(0, 255),
    description: String(job?.description || '').slice(0, 8000),
    url: String(job?.url || '').slice(0, 500),
    source: String(job?.source || 'hiringcafe').slice(0, 100),
    status: 'saved',
    user_id: authUser.id,
    created_at: new Date().toISOString()
  }
  if (!normalizedJob.url) return { success: false, error: 'This job listing has no URL to save.' }

  const storageKey = `savedJobs_${authUser.id}`
  const stored = await chrome.storage.local.get(storageKey)
  const savedJobs = stored[storageKey] || []
  if (savedJobs.some(savedJob => savedJob.url === normalizedJob.url)) {
    return { success: true, duplicate: true }
  }

  let savedJob = null
  const config = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey'])
  if (config.supabaseUrl && config.supabaseAnonKey && authUser.access_token) {
    try {
      const response = await fetch(`${config.supabaseUrl}/rest/v1/jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': config.supabaseAnonKey,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(normalizedJob)
      })
      if (response.ok) savedJob = (await response.json())[0] || null
      else console.warn('JobHunt AI: content-script job sync failed:', response.status)
    } catch (error) {
      console.warn('JobHunt AI: content-script job sync unavailable:', error.message)
    }
  }

  const finalJob = savedJob || {
    ...normalizedJob,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
  }
  savedJobs.unshift(finalJob)
  await chrome.storage.local.set({ [storageKey]: savedJobs })

  const universalKey = 'jobHuntAI_savedJobs'
  const universalStored = await chrome.storage.local.get(universalKey)
  const universalJobs = universalStored[universalKey] || []
  universalJobs.unshift({ ...finalJob, savedAt: new Date().toISOString() })
  await chrome.storage.local.set({ [universalKey]: universalJobs })

  await updateBadge(authUser.id)
  await notifyDashboard(finalJob)
  return { success: true, synced: !!savedJob }
}

// Update extension badge with job count
async function updateBadge(userId) {
  try {
    let count = 0

    if (userId) {
      const storageKey = `savedJobs_${userId}`
      const result = await chrome.storage.local.get(storageKey)
      count = result[storageKey]?.length || 0
    } else {
      // Try to get from authUser
      const { authUser } = await chrome.storage.local.get('authUser')
      if (authUser?.id) {
        const storageKey = `savedJobs_${authUser.id}`
        const result = await chrome.storage.local.get(storageKey)
        count = result[storageKey]?.length || 0
      }
    }

    chrome.action.setBadgeText({ text: count > 0 ? count.toString() : '' })
    chrome.action.setBadgeBackgroundColor({ color: '#00f5ff' })
  } catch (e) {
    console.log('Badge update error:', e)
  }
}

// Notify dashboard tab about new job or status update
async function notifyDashboard(job, status = 'saved') {
  try {
    const tabs = await chrome.tabs.query({ url: ['http://localhost:*/*', 'https://jobhunt-ai-eight.vercel.app/*'] })
    for (const tab of tabs) {
      try {
        await chrome.tabs.sendMessage(tab.id, {
          action: status === 'applied' ? 'jobApplied' : 'jobSaved',
          job
        })
      } catch (e) {
        // Tab might not have content script, ignore
      }
    }
  } catch (e) {
    console.log('Dashboard notification error:', e)
  }
}

// Sync jobs to Supabase
async function syncJobsToSupabase(userId, jobs) {
  const config = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey'])
  const { authUser } = await chrome.storage.local.get('authUser')

  if (!config.supabaseUrl || !authUser?.access_token) {
    console.log('Cannot sync: missing config or auth')
    return
  }

  try {
    // Get existing jobs from Supabase
    const existingResponse = await fetch(
      `${config.supabaseUrl}/rest/v1/jobs?user_id=eq.${userId}&select=id,url,status,applied_date`,
      {
        headers: {
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': config.supabaseAnonKey
        }
      }
    )

    const existingJobs = await existingResponse.json()
    const existingByUrl = new Map(existingJobs.map(j => [j.url, j]))

    // Update existing jobs whose pipeline status changed locally
    const existingUpdates = jobs
      .map(job => ({ local: job, remote: existingByUrl.get(job.url) }))
      .filter(({ local, remote }) => remote && (local.status !== remote.status || local.applied_date !== remote.applied_date))

    await Promise.all(existingUpdates.map(({ local, remote }) => fetch(
      `${config.supabaseUrl}/rest/v1/jobs?id=eq.${remote.id}&user_id=eq.${userId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': config.supabaseAnonKey,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          status: local.status || remote.status,
          applied_date: local.status === 'applied' ? (local.applied_date || new Date().toISOString()) : remote.applied_date,
          updated_at: new Date().toISOString()
        })
      }
    )))

    // Filter new jobs
    const newJobs = jobs.filter(j => !existingByUrl.has(j.url))

    if (newJobs.length === 0) {
      console.log(`Synced ${existingUpdates.length} existing job updates`)
      return
    }

    // Insert new jobs
    const response = await fetch(
      `${config.supabaseUrl}/rest/v1/jobs`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': config.supabaseAnonKey,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(newJobs.map(job => ({
          ...job,
          user_id: userId
        })))
      }
    )

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.status}`)
    }

    console.log(`Synced ${newJobs.length} new jobs and ${existingUpdates.length} existing updates to Supabase`)
  } catch (e) {
    console.error('Sync error:', e)
    throw e
  }
}

// Save client to Supabase (Freelancing feature)
async function saveClientToSupabase(clientData) {
  const config = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey'])
  const { authUser } = await chrome.storage.local.get('authUser')

  if (!config.supabaseUrl || !authUser?.access_token) {
    console.log('Cannot save client: missing config or auth')
    return { success: false, error: 'Please log in to save clients' }
  }

  try {
    // Generate unique ID (same format as dashboard uses)
    const uniqueId = Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9)

    // Prepare the client data for Supabase (matching schema exactly)
    const clientPayload = {
      id: uniqueId,
      company_name: clientData.company_name || '',
      owner_name: clientData.owner_name || null,
      email: clientData.email || null,
      phone: clientData.phone || null,
      website: clientData.website || null,
      linkedin_url: clientData.linkedin_url || null,
      google_maps_url: clientData.google_maps_url || null,
      industry: clientData.industry || null,
      business_size: clientData.business_size || null,
      location: clientData.location || null,
      source: clientData.source || 'manual',
      status: clientData.status || 'lead',
      notes: clientData.notes || null,
      tags: clientData.tags || [],
      created_by: authUser.id
    }

    // Check if client already exists (by company name + created_by)
    const checkResponse = await fetch(
      `${config.supabaseUrl}/rest/v1/freelancing_clients?created_by=eq.${authUser.id}&company_name=eq.${encodeURIComponent(clientData.company_name)}&select=id`,
      {
        headers: {
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': config.supabaseAnonKey
        }
      }
    )

    const existing = await checkResponse.json()

    if (existing && existing.length > 0) {
      return { success: false, error: 'Client already exists in your pipeline' }
    }

    // Insert new client
    const response = await fetch(
      `${config.supabaseUrl}/rest/v1/freelancing_clients`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': config.supabaseAnonKey,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(clientPayload)
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Save client error response:', errorText)
      console.error('Client payload sent:', JSON.stringify(clientPayload, null, 2))
      throw new Error(`Failed to save: ${response.status} - ${errorText}`)
    }

    const savedClient = await response.json()
    console.log('Client saved:', savedClient)

    // Show notification
    try {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: '../icons/icon128.png',
        title: '✅ Client Saved!',
        message: `${clientData.company_name} added to your pipeline`
      })
    } catch (e) {
      console.log('Notification error:', e)
    }

    // Notify dashboard tabs to refresh
    notifyDashboardClientSaved(savedClient[0] || savedClient)

    return { success: true, client: savedClient[0] || savedClient }
  } catch (e) {
    console.error('Save client error:', e)
    return { success: false, error: e.message }
  }
}

// Notify dashboard about new client
async function notifyDashboardClientSaved(client) {
  try {
    const tabs = await chrome.tabs.query({ url: ['http://localhost:*/*', 'https://jobhunt-ai-eight.vercel.app/*'] })
    for (const tab of tabs) {
      try {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'clientSaved',
          client
        })
      } catch (e) {
        // Tab might not have content script, ignore
      }
    }
  } catch (e) {
    console.log('Dashboard notification error:', e)
  }
}

// Save company to Intent Watchlist (Intent Prediction feature)
async function saveIntentCompanyToSupabase(companyData) {
  console.log('JobHunt AI: Saving intent company...', companyData?.company_name)

  const config = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey'])

  // Get valid auth user (will refresh token if expired)
  const authUser = await getValidAuthUser()

  console.log('JobHunt AI: Auth user:', authUser?.email || 'NOT LOGGED IN')

  if (!config.supabaseUrl || !authUser?.access_token) {
    console.log('Cannot save intent company: missing config or auth')
    console.log('  - supabaseUrl:', !!config.supabaseUrl)
    console.log('  - access_token:', !!authUser?.access_token)
    return { success: false, error: 'Please log in to save companies. Open extension popup and login.' }
  }

  try {
    console.log('JobHunt AI: Starting save process...')
    console.log('JobHunt AI: User ID:', authUser.id)
    console.log('JobHunt AI: Supabase URL:', config.supabaseUrl)

    // Extract domain from website or linkedin_url
    let domain = companyData.domain || null
    if (!domain && companyData.website) {
      try {
        const url = new URL(companyData.website.startsWith('http') ? companyData.website : `https://${companyData.website}`)
        domain = url.hostname.replace('www.', '')
      } catch (e) {
        console.log('JobHunt AI: Could not extract domain from website')
      }
    }
    if (!domain && companyData.linkedin_url) {
      // Extract from linkedin URL like linkedin.com/company/google -> google
      const match = companyData.linkedin_url.match(/\/company\/([^\/\?]+)/)
      if (match) {
        domain = match[1] + '.com' // Fallback domain
      }
    }

    // Prepare the company data for intent_companies table
    const companyPayload = {
      company_name: companyData.company_name || '',
      domain: domain,
      industry: companyData.industry || null,
      company_size: companyData.company_size || null,
      headquarters_location: companyData.headquarters_location || null,
      website: companyData.website || null,
      linkedin_url: companyData.linkedin_url || null,
      added_via: companyData.added_via || 'extension',
      status: companyData.status || 'watching',
      current_score: 0,
      previous_score: 0,
      score_trend: 'stable',
      notes: companyData.notes || null,
      user_id: authUser.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    console.log('JobHunt AI: Company payload:', JSON.stringify(companyPayload, null, 2))

    // Check if company already exists (by company name + user_id)
    const checkUrl = `${config.supabaseUrl}/rest/v1/intent_companies?user_id=eq.${authUser.id}&company_name=eq.${encodeURIComponent(companyData.company_name)}&select=id`
    console.log('JobHunt AI: Check URL:', checkUrl)

    const checkResponse = await fetch(checkUrl, {
      headers: {
        'Authorization': `Bearer ${authUser.access_token}`,
        'apikey': config.supabaseAnonKey
      }
    })

    console.log('JobHunt AI: Check response status:', checkResponse.status)

    if (!checkResponse.ok) {
      const checkErrorText = await checkResponse.text()
      console.error('JobHunt AI: Check query failed:', checkResponse.status, checkErrorText)
      // Table might not exist - try to create anyway
      if (checkResponse.status === 404) {
        console.log('JobHunt AI: Table might not exist, will try to insert anyway')
      } else if (checkResponse.status === 401) {
        return { success: false, error: 'Session expired. Please re-login to extension.' }
      }
    } else {
      const existing = await checkResponse.json()
      console.log('JobHunt AI: Existing check result:', existing)

      if (existing && existing.length > 0) {
        return { success: false, error: 'Company already exists in your watchlist' }
      }
    }

    // Insert new company
    console.log('JobHunt AI: Inserting new company...')
    const response = await fetch(
      `${config.supabaseUrl}/rest/v1/intent_companies`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': config.supabaseAnonKey,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(companyPayload)
      }
    )

    console.log('JobHunt AI: Insert response status:', response.status)

    if (!response.ok) {
      const errorText = await response.text()
      console.error('JobHunt AI: Save intent company error response:', response.status, errorText)

      // Parse error for user-friendly message
      let errorMsg = `Failed to save (${response.status})`
      if (response.status === 401) {
        errorMsg = 'Session expired. Please re-login to extension.'
      } else if (response.status === 403) {
        errorMsg = 'Permission denied. Contact support.'
      } else if (response.status === 404) {
        errorMsg = 'Intent Watchlist feature not available. Contact support.'
      } else if (errorText.includes('violates')) {
        errorMsg = 'Database constraint error. Company may already exist.'
      }

      throw new Error(errorMsg)
    }

    const savedCompany = await response.json()
    console.log('JobHunt AI: Intent company saved successfully:', savedCompany)

    // Show notification
    try {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: '../icons/icon128.png',
        title: '🎯 Added to Intent Watchlist!',
        message: `${companyData.company_name} is now being monitored for hiring signals`
      })
    } catch (e) {
      console.log('Notification error:', e)
    }

    // Notify dashboard tabs to refresh
    notifyDashboardIntentCompanySaved(savedCompany[0] || savedCompany)

    return { success: true, company: savedCompany[0] || savedCompany }
  } catch (e) {
    console.error('Save intent company error:', e)
    return { success: false, error: e.message }
  }
}

// Notify dashboard about new intent company
async function notifyDashboardIntentCompanySaved(company) {
  console.log('JobHunt AI: Notifying dashboard about intent company:', company?.company_name)

  try {
    const tabs = await chrome.tabs.query({ url: ['http://localhost:*/*', 'https://jobhunt-ai-eight.vercel.app/*'] })
    console.log('JobHunt AI: Found', tabs.length, 'dashboard tabs to notify')

    for (const tab of tabs) {
      try {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'intentCompanySaved',
          company
        })
        console.log('JobHunt AI: Sent notification to tab', tab.id)
      } catch (e) {
        console.log('JobHunt AI: Could not notify tab', tab.id, '- probably no content script')
      }
    }
  } catch (e) {
    console.log('Dashboard notification error:', e)
  }
}

// Initialize
updateBadge()

// Ensure config is always stored
function ensureConfig() {
  chrome.storage.local.set({
    supabaseUrl: CONFIG.SUPABASE_URL,
    supabaseAnonKey: CONFIG.SUPABASE_ANON_KEY
  })
  console.log('JobHunt AI: Config stored')
}

// Listen for installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('JobHunt AI extension installed/updated')
  ensureConfig()
  chrome.storage.local.set({
    settings: { notifications: true },
    autoScrapeEnabled: true // Enable auto-scrape by default
  })

  // Start auto-scraper
  if (typeof scheduleAutoScrape === 'function') {
    scheduleAutoScrape()
    console.log('JobHunt AI: Auto-scraper scheduled')
  }

  // Run initial scrape after 10 seconds
  setTimeout(() => {
    if (typeof autoScrapeJobs === 'function') {
      autoScrapeJobs()
    }
  }, 10000)
})

// Keep service worker alive
chrome.runtime.onStartup.addListener(() => {
  console.log('JobHunt AI: Service worker startup')
  ensureConfig()
  updateBadge()

  // Start auto-scraper
  if (typeof scheduleAutoScrape === 'function') {
    scheduleAutoScrape()
  }
})

// Listen for alarms (auto-scrape)
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'autoScrapeJobs') {
    console.log('JobHunt AI: Auto-scrape alarm triggered')
    if (typeof autoScrapeJobs === 'function') {
      autoScrapeJobs()
    }
  }
})
