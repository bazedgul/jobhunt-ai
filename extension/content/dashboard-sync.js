// JobHunt AI - Dashboard Sync Script
// Syncs jobs from extension storage to dashboard localStorage

(function() {
  'use strict'

  if (window.jobHuntDashboardSyncInjected) return
  window.jobHuntDashboardSyncInjected = true

  console.log('JobHunt AI: Dashboard sync script loaded')

  // Get auth user from extension storage
  async function getAuthUser() {
    try {
      const { authUser } = await chrome.storage.local.get('authUser')
      return authUser
    } catch (e) {
      return null
    }
  }

  // Sync extension jobs to localStorage
  async function syncJobsToLocalStorage() {
    try {
      const authUser = await getAuthUser()
      if (!authUser) {
        console.log('JobHunt AI: No user in extension')
        return
      }

      // Get jobs from extension storage
      const storageKey = `savedJobs_${authUser.id}`
      const result = await chrome.storage.local.get(storageKey)
      const extensionJobs = result[storageKey] || []

      if (extensionJobs.length === 0) {
        console.log('JobHunt AI: No jobs in extension storage')
        return
      }

      // Get current localStorage jobs
      const localJobs = JSON.parse(localStorage.getItem('jobhunt_jobs') || '[]')

      // Merge: keep all unique jobs by URL
      const jobsByUrl = new Map()

      // Add localStorage jobs first
      localJobs.forEach(job => {
        jobsByUrl.set(job.url, job)
      })

      // Add extension jobs (will overwrite if same URL)
      extensionJobs.forEach(job => {
        jobsByUrl.set(job.url, { ...job, user_id: authUser.id })
      })

      // Convert to array
      const mergedJobs = Array.from(jobsByUrl.values())

      const hasChanges = JSON.stringify(mergedJobs) !== JSON.stringify(localJobs)

      // Update on status changes too, not only when the count changes.
      if (hasChanges) {
        localStorage.setItem('jobhunt_jobs', JSON.stringify(mergedJobs))
        console.log(`JobHunt AI: Synced ${mergedJobs.length} jobs to localStorage`)
      }

      // Notify dashboard to refresh from its source of truth.
      window.dispatchEvent(new CustomEvent('jobhunt-extension-synced', {
        detail: { count: mergedJobs.length, changed: hasChanges }
      }))

      // Store auth info
      localStorage.setItem('jobhunt_extension_user', JSON.stringify({
        id: authUser.id,
        email: authUser.email,
        role: authUser.role
      }))

    } catch (error) {
      console.error('JobHunt AI: Sync error', error)
    }
  }

  // Listen for messages from background
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'jobSaved') {
      syncJobsToLocalStorage()
    }
    if (message.action === 'jobApplied') {
      console.log('JobHunt AI: Job applied notification received')
      syncJobsToLocalStorage()

      // Dispatch event to force dashboard to reload from Supabase
      window.dispatchEvent(new CustomEvent('jobhunt-job-applied', {
        detail: {
          job: message.job,
          supabaseUpdated: message.supabaseUpdated
        }
      }))

      // Also trigger jobs-updated event for immediate refresh
      window.dispatchEvent(new CustomEvent('jobhunt-jobs-updated', {
        detail: { source: 'extension-apply', job: message.job }
      }))
    }
    // Freelancing client saved from LinkedIn/Google Maps
    if (message.action === 'clientSaved') {
      console.log('JobHunt AI: Client saved notification received', message.client)

      // Dispatch event to refresh clients in dashboard
      window.dispatchEvent(new CustomEvent('jobhunt-client-saved', {
        detail: { client: message.client }
      }))
    }

    // Intent company saved from LinkedIn (Intent Prediction feature)
    if (message.action === 'intentCompanySaved') {
      console.log('JobHunt AI: Intent company saved notification received', message.company)

      // Post message to window for React to catch
      window.postMessage({
        type: 'INTENT_COMPANY_SAVED',
        company: message.company
      }, '*')

      // Also dispatch custom event
      window.dispatchEvent(new CustomEvent('jobhunt-intent-company-saved', {
        detail: { company: message.company }
      }))
    }
  })

  // Initial sync
  syncJobsToLocalStorage()

  // Sync when tab becomes visible
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncJobsToLocalStorage()
    }
  })
})()
