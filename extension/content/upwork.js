// JobHunt AI - Upwork (Ultra Simple)

(function() {
  'use strict'

  // Prevent double injection
  if (window._jobhuntUpwork) return
  window._jobhuntUpwork = true

  // Wait for page to be fully ready
  setTimeout(function() {
    // Only proceed if we can see a job title
    if (!document.querySelector('h1')) {
      console.log('JobHunt AI: No job content found')
      return
    }

    // Check if button already exists
    if (document.querySelector('.jobhunt-floating-btn')) return

    // Create simple floating button
    const btn = document.createElement('button')
    btn.className = 'jobhunt-floating-btn upwork'
    btn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>'
    btn.title = 'Save to JobHunt AI'

    btn.addEventListener('click', async function() {
      try {
        // Get auth
        const storage = await chrome.storage.local.get('authUser')
        const authUser = storage.authUser

        if (!authUser) {
          alert('Please login in JobHunt AI extension first')
          return
        }

        // Extract job data
        const title = document.querySelector('h1')?.textContent?.trim() || ''
        const desc = document.querySelector('[data-test="description"], .job-description')?.textContent?.trim() || ''

        if (!title) {
          alert('Could not find job title')
          return
        }

        // Extract job ID from URL (handles ~0123456789 format)
        const jobIdMatch = window.location.href.match(/~(\d+)/)
        const jobId = jobIdMatch ? jobIdMatch[1] : Date.now().toString()

        const job = {
          platform: 'upwork',
          platform_job_id: 'up_' + jobId,
          title: title,
          description: desc.substring(0, 2000),
          url: window.location.href,
          match_score: 70,
          status: 'saved',
          user_id: authUser.id,
          created_at: new Date().toISOString()
        }

        // Save to local storage
        const key = 'freelanceJobs_' + authUser.id
        const existing = await chrome.storage.local.get(key)
        const jobs = existing[key] || []

        // Check duplicate
        if (jobs.some(j => j.url === job.url)) {
          alert('Already saved!')
          return
        }

        jobs.unshift(job)
        await chrome.storage.local.set({ [key]: jobs })

        // Update button to show saved
        btn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
        btn.classList.add('saved')

        alert('Job saved!')
      } catch (err) {
        console.error('JobHunt AI error:', err)
        alert('Error: ' + err.message)
      }
    })

    document.body.appendChild(btn)
    console.log('JobHunt AI: Button added')

  }, 4000) // Wait 4 seconds
})()
