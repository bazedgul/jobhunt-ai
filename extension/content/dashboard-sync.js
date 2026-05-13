/**
 * Dashboard Sync Content Script
 * Syncs saved jobs from extension storage to the dashboard
 * Uses UNIVERSAL KEY - no userId dependency for reliable sync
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

  const UNIVERSAL_KEY = 'jobHuntAI_savedJobs'

  // Sync jobs to dashboard - NO userId required
  const syncJobsToDashboard = async () => {
    try {
      // Get jobs from extension storage using universal key
      const result = await chrome.storage.local.get([UNIVERSAL_KEY])
      const jobs = result[UNIVERSAL_KEY] || []

      console.log(`[JobHunt Extension] Found ${jobs.length} jobs in extension storage`)

      // Save to localStorage for dashboard to read
      localStorage.setItem(UNIVERSAL_KEY, JSON.stringify(jobs))

      // Dispatch event to notify dashboard
      window.dispatchEvent(new CustomEvent('extensionJobsSync', {
        detail: { jobs, timestamp: Date.now() }
      }))

      // Also post message
      window.postMessage({
        type: 'EXTENSION_JOBS_SYNC',
        jobs,
        key: UNIVERSAL_KEY,
        timestamp: Date.now()
      }, '*')

      if (jobs.length > 0) {
        console.log(`[JobHunt Extension] Synced ${jobs.length} jobs to dashboard localStorage`)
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
    if (event.data?.type === 'CLEAR_EXTENSION_JOBS') {
      console.log('[JobHunt Extension] Clearing extension jobs')
      await chrome.storage.local.set({ [UNIVERSAL_KEY]: [] })
      localStorage.removeItem(UNIVERSAL_KEY)
    }
  })

  // Auto-sync on page load - multiple attempts
  setTimeout(syncJobsToDashboard, 500)
  setTimeout(syncJobsToDashboard, 2000)
  setTimeout(syncJobsToDashboard, 5000)

  // Re-sync when storage changes (debounced)
  let syncTimeout
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[UNIVERSAL_KEY]) {
      clearTimeout(syncTimeout)
      syncTimeout = setTimeout(() => {
        console.log('[JobHunt Extension] Storage changed, re-syncing')
        syncJobsToDashboard()
      }, 300)
    }
  })

  // Expose sync function globally for manual triggering
  window.__jobHuntExtension = {
    syncJobs: syncJobsToDashboard,
    getJobs: async () => {
      const result = await chrome.storage.local.get([UNIVERSAL_KEY])
      return result[UNIVERSAL_KEY] || []
    },
    clearJobs: async () => {
      await chrome.storage.local.set({ [UNIVERSAL_KEY]: [] })
      localStorage.removeItem(UNIVERSAL_KEY)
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
