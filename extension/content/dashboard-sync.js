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

      // Only update if different
      if (mergedJobs.length !== localJobs.length) {
        localStorage.setItem('jobhunt_jobs', JSON.stringify(mergedJobs))
        console.log(`JobHunt AI: Synced ${mergedJobs.length} jobs to localStorage`)

        // Notify dashboard to refresh
        window.dispatchEvent(new CustomEvent('jobhunt-extension-synced', {
          detail: { count: mergedJobs.length }
        }))
      }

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
    if (message.action === 'jobSaved' || message.action === 'jobApplied') {
      syncJobsToLocalStorage()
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
