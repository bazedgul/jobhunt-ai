// JobHunt AI - Background Service Worker

console.log('JobHunt AI: Service worker started')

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

  // Quick Save job from any website
  if (message.action === 'quickSaveJob') {
    handleQuickSaveJob(message.job, message.userId)
      .then(result => sendResponse(result))
      .catch(e => sendResponse({ success: false, error: e.message }))
    return true
  }

  // Inject quick save script (from floating button)
  if (message.action === 'injectQuickSave') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
        if (tab) {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content/quick-save.js']
          })
          await chrome.scripting.insertCSS({
            target: { tabId: tab.id },
            files: ['content/quick-save.css']
          })
        }
        sendResponse({ success: true })
      } catch (e) {
        sendResponse({ success: false, error: e.message })
      }
    })()
    return true
  }

  // Trigger quick save modal (from floating button)
  if (message.action === 'triggerQuickSaveModal') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
        const { authUser } = await chrome.storage.local.get('authUser')

        if (tab && authUser) {
          // Inject scripts first if needed
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              files: ['content/quick-save.js']
            })
            await chrome.scripting.insertCSS({
              target: { tabId: tab.id },
              files: ['content/quick-save.css']
            })
          } catch (e) {
            // Already injected, ignore
          }

          // Send message to show modal
          setTimeout(() => {
            chrome.tabs.sendMessage(tab.id, {
              action: 'showQuickSaveModal',
              pageTitle: message.pageTitle || tab.title,
              pageUrl: message.pageUrl || tab.url,
              userId: authUser.id,
              userEmail: authUser.email
            })
          }, 100)
        }
        sendResponse({ success: true })
      } catch (e) {
        sendResponse({ success: false, error: e.message })
      }
    })()
    return true
  }
})

// Handle quick save job
async function handleQuickSaveJob(job, userId) {
  try {
    const config = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey'])
    const { authUser } = await chrome.storage.local.get('authUser')

    if (!config.supabaseUrl || !authUser?.access_token) {
      throw new Error('Not configured or not logged in')
    }

    // Add to local storage first
    const storageKey = `savedJobs_${userId}`
    const { [storageKey]: existingJobs = [] } = await chrome.storage.local.get(storageKey)

    // Check for duplicate
    const isDuplicate = existingJobs.some(j => j.url === job.url)
    if (isDuplicate) {
      return { success: false, error: 'Job already saved' }
    }

    // Add job
    const newJob = {
      ...job,
      id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      user_id: userId,
      status: 'saved',
      source: job.source || 'manual',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    existingJobs.unshift(newJob)
    await chrome.storage.local.set({ [storageKey]: existingJobs })

    // Save to Supabase
    try {
      const response = await fetch(`${config.supabaseUrl}/rest/v1/jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authUser.access_token}`,
          'apikey': config.supabaseAnonKey,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(newJob)
      })

      if (!response.ok) {
        console.error('Supabase save failed:', response.status)
      }
    } catch (e) {
      console.error('Supabase save error:', e)
    }

    // Update badge
    updateBadge(userId)

    // Notify dashboard
    notifyDashboard(newJob)

    // Show notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Job Saved!',
      message: `${newJob.title} at ${newJob.company}`
    })

    return { success: true, job: newJob }
  } catch (error) {
    console.error('Quick save error:', error)
    return { success: false, error: error.message }
  }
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
    settings: { notifications: true }
  })

  // Create context menu for Quick Save
  chrome.contextMenus.create({
    id: 'jobhunt-quick-save',
    title: 'Save to JobHunt AI',
    contexts: ['page', 'link']
  })
})

// Handle context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'jobhunt-quick-save') {
    // Check if user is logged in
    const { authUser } = await chrome.storage.local.get('authUser')

    if (!authUser || !authUser.access_token) {
      // Show notification to login first
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: 'Login Required',
        message: 'Please login to JobHunt AI extension first.'
      })
      return
    }

    // Inject quick save script
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/quick-save.js']
      })

      // Also inject CSS
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['content/quick-save.css']
      })

      // Send message to show modal with page info
      setTimeout(() => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'showQuickSaveModal',
          pageTitle: tab.title,
          pageUrl: info.linkUrl || tab.url,
          userId: authUser.id,
          userEmail: authUser.email
        })
      }, 100)
    } catch (error) {
      console.error('Quick save injection error:', error)
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: 'Error',
        message: 'Could not open Quick Save on this page.'
      })
    }
  }
})

// Keep service worker alive
chrome.runtime.onStartup.addListener(() => {
  console.log('JobHunt AI: Service worker startup')
  ensureConfig()
  updateBadge()
})
