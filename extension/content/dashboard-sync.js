/**
 * Dashboard Sync Content Script
 * Syncs saved jobs from extension storage to the dashboard
 * Uses USER-SPECIFIC storage keys for proper data isolation
 */

;(async function() {
  'use strict'

  // Only run on dashboard pages
  const isDashboard = window.location.href.includes('localhost:') ||
                      window.location.href.includes('127.0.0.1') ||
                      window.location.href.includes('job-hunt') ||
                      window.location.href.includes('vercel.app')

  if (!isDashboard) return

  console.log('[JobHunt Extension] Dashboard sync script loaded')

  // Get current logged-in user from extension
  const getExtensionUser = async () => {
    try {
      const { authUser } = await chrome.storage.local.get('authUser')
      return authUser || null
    } catch (e) {
      return null
    }
  }

  // Sync jobs to dashboard - USER-SPECIFIC
  const syncJobsToDashboard = async () => {
    try {
      const authUser = await getExtensionUser()

      if (!authUser) {
        console.log('[JobHunt Extension] No user logged in extension')
        window.postMessage({
          type: 'EXTENSION_USER_STATUS',
          loggedIn: false,
          timestamp: Date.now()
        }, '*')
        return
      }

      // Use user-specific storage key
      const storageKey = `savedJobs_${authUser.id}`
      const result = await chrome.storage.local.get([storageKey])
      const jobs = result[storageKey] || []

      console.log(`[JobHunt Extension] Found ${jobs.length} jobs for user ${authUser.email}`)

      // Send user info and jobs to dashboard
      window.postMessage({
        type: 'EXTENSION_JOBS_SYNC',
        jobs,
        userId: authUser.id,
        userEmail: authUser.email,
        timestamp: Date.now()
      }, '*')

      // Also dispatch event
      window.dispatchEvent(new CustomEvent('extensionJobsSync', {
        detail: {
          jobs,
          userId: authUser.id,
          userEmail: authUser.email,
          timestamp: Date.now()
        }
      }))

      if (jobs.length > 0) {
        console.log(`[JobHunt Extension] Synced ${jobs.length} jobs to dashboard`)
      }

    } catch (error) {
      console.error('[JobHunt Extension] Error syncing jobs:', error)
    }
  }

  // Listen for messages from dashboard
  window.addEventListener('message', async (event) => {
    if (event.data?.type === 'REQUEST_EXTENSION_JOBS') {
      console.log('[JobHunt Extension] Received sync request from dashboard')
      await syncJobsToDashboard()
    }
    if (event.data?.type === 'REQUEST_EXTENSION_USER') {
      const authUser = await getExtensionUser()
      window.postMessage({
        type: 'EXTENSION_USER_STATUS',
        loggedIn: !!authUser,
        userId: authUser?.id,
        userEmail: authUser?.email,
        timestamp: Date.now()
      }, '*')
    }
    if (event.data?.type === 'CLEAR_EXTENSION_JOBS') {
      console.log('[JobHunt Extension] Clearing extension jobs')
      const authUser = await getExtensionUser()
      if (authUser) {
        const storageKey = `savedJobs_${authUser.id}`
        await chrome.storage.local.set({ [storageKey]: [] })
      }
    }
  })

  // Auto-sync on page load - multiple attempts
  setTimeout(syncJobsToDashboard, 500)
  setTimeout(syncJobsToDashboard, 2000)
  setTimeout(syncJobsToDashboard, 5000)

  // Re-sync when storage changes (debounced)
  let syncTimeout
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      // Check if any savedJobs key changed
      const hasJobsChange = Object.keys(changes).some(key => key.startsWith('savedJobs_'))
      if (hasJobsChange) {
        clearTimeout(syncTimeout)
        syncTimeout = setTimeout(() => {
          console.log('[JobHunt Extension] Storage changed, re-syncing')
          syncJobsToDashboard()
        }, 300)
      }
    }
  })

  // Expose sync function globally for manual triggering
  window.__jobHuntExtension = {
    syncJobs: syncJobsToDashboard,
    getUser: getExtensionUser,
    getJobs: async () => {
      const authUser = await getExtensionUser()
      if (!authUser) return []
      const storageKey = `savedJobs_${authUser.id}`
      const result = await chrome.storage.local.get([storageKey])
      return result[storageKey] || []
    },
    clearJobs: async () => {
      const authUser = await getExtensionUser()
      if (authUser) {
        const storageKey = `savedJobs_${authUser.id}`
        await chrome.storage.local.set({ [storageKey]: [] })
      }
      console.log('[JobHunt Extension] Jobs cleared')
    },
    debugStorage: async () => {
      const all = await chrome.storage.local.get(null)
      console.log('[JobHunt Extension] All storage:', all)
      return all
    }
  }

  console.log('[JobHunt Extension] Dashboard sync ready. Use window.__jobHuntExtension.syncJobs() to manually sync.')

})()
