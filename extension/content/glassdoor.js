// JobHunt AI - Glassdoor Content Script

(function() {
  'use strict'

  if (window.jobHuntGlassdoorInjected) return
  window.jobHuntGlassdoorInjected = true

  console.log('JobHunt AI: Glassdoor script loaded')

  // Check if extension context is valid
  function isExtensionValid() {
    try {
      return chrome.runtime && chrome.runtime.id
    } catch (e) {
      return false
    }
  }

  // Get current user from extension storage
  async function getAuthUser() {
    if (!isExtensionValid()) {
      console.log('Extension context invalidated - please refresh page')
      return null
    }
    try {
      const { authUser } = await chrome.storage.local.get('authUser')
      return authUser
    } catch (e) {
      console.error('Error getting auth user:', e)
      return null
    }
  }

  // Check if auth token is valid and not expired
  async function isAuthValid() {
    try {
      const authUser = await getAuthUser()
      if (!authUser || !authUser.access_token) {
        return { valid: false, reason: 'not_logged_in' }
      }

      // Decode JWT to check expiry
      const tokenParts = authUser.access_token.split('.')
      if (tokenParts.length !== 3) {
        return { valid: false, reason: 'invalid_token' }
      }

      const payload = JSON.parse(atob(tokenParts[1]))
      const expiry = payload.exp * 1000 // Convert to milliseconds
      const now = Date.now()

      // Check if token is expired or will expire in next 30 seconds
      if (expiry - now < 30000) {
        return { valid: false, reason: 'token_expired' }
      }

      return { valid: true, authUser }
    } catch (e) {
      console.error('Auth validation error:', e)
      return { valid: false, reason: 'validation_error' }
    }
  }

  function showToast(message, type = 'success') {
    const existingToast = document.querySelector('.jobhunt-toast')
    if (existingToast) existingToast.remove()

    const toast = document.createElement('div')
    toast.className = `jobhunt-toast ${type}`
    toast.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        ${type === 'success'
          ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'
          : '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'
        }
      </svg>
      <span>${message}</span>
    `
    document.body.appendChild(toast)

    setTimeout(() => {
      toast.classList.add('hiding')
      setTimeout(() => toast.remove(), 300)
    }, 3000)
  }

  function extractJobData() {
    try {
      const titleEl = document.querySelector('[data-test="job-title"]') ||
                      document.querySelector('.css-1vg6q84') ||
                      document.querySelector('h1') ||
                      document.querySelector('[data-test="jobTitle"]')

      const companyEl = document.querySelector('[data-test="employer-name"]') ||
                        document.querySelector('.css-87uc0g') ||
                        document.querySelector('[data-test="employerName"]') ||
                        document.querySelector('.employer-name')

      const locationEl = document.querySelector('[data-test="location"]') ||
                         document.querySelector('.css-56kyx5') ||
                         document.querySelector('[data-test="emp-location"]')

      const salaryEl = document.querySelector('[data-test="detailSalary"]') ||
                       document.querySelector('.css-1bluz6i') ||
                       document.querySelector('[data-test="salary-estimate"]')

      const descriptionEl = document.querySelector('.jobDescriptionContent') ||
                            document.querySelector('[data-test="description"]') ||
                            document.querySelector('.desc') ||
                            document.querySelector('#JobDescriptionContainer')

      const title = titleEl?.textContent?.trim() || ''
      const company = companyEl?.textContent?.trim() || ''
      const location = locationEl?.textContent?.trim() || ''
      const description = descriptionEl?.textContent?.trim() || ''
      const salaryText = salaryEl?.textContent?.trim() || ''

      let jobType = 'onsite'
      const locationLower = location.toLowerCase()
      if (locationLower.includes('remote')) jobType = 'remote'
      else if (locationLower.includes('hybrid')) jobType = 'hybrid'

      let salaryMin = null
      let salaryMax = null
      const salaryMatch = salaryText.match(/\$?([\d,]+)(?:K?)(?:\s*[-–]\s*\$?([\d,]+))?/i)
      if (salaryMatch) {
        salaryMin = parseInt(salaryMatch[1].replace(/,/g, '')) || null
        salaryMax = salaryMatch[2] ? parseInt(salaryMatch[2].replace(/,/g, '')) : null
        if (salaryMin && salaryMin < 1000) salaryMin *= 1000
        if (salaryMax && salaryMax < 1000) salaryMax *= 1000
      }

      return {
        title,
        company,
        location,
        description: description.substring(0, 2000),
        job_type: jobType,
        salary_min: salaryMin,
        salary_max: salaryMax,
        url: window.location.href,
        source: 'glassdoor',
        experience_level: detectExperienceLevel(title, description),
        match_score: calculateMatchScore(title, description)
      }
    } catch (error) {
      console.error('JobHunt AI: Error extracting job data', error)
      return null
    }
  }

  function detectExperienceLevel(title, description) {
    const text = (title + ' ' + description).toLowerCase()
    if (text.includes('senior') || text.includes('lead') || text.includes('principal')) return 'senior'
    if (text.includes('junior') || text.includes('entry') || text.includes('associate')) return 'entry'
    return 'mid'
  }

  function calculateMatchScore(title, description) {
    const skills = ['react', 'javascript', 'typescript', 'node', 'python', 'laravel', 'php', 'mongodb', 'sql', 'tailwind']
    const text = (title + ' ' + description).toLowerCase()
    let matches = 0
    skills.forEach(skill => { if (text.includes(skill)) matches++ })
    return Math.min(95, 55 + (matches * 4))
  }

  // Extract job ID from Glassdoor URL
  function extractJobId(url) {
    // Glassdoor job URLs: /job-listing/job-title-company-JV_123456789.htm
    const match = url.match(/JV[_IC]*(\d+)/)
    return match ? match[1] : null
  }

  // Check if job is already saved
  async function checkIfJobSaved(jobUrl) {
    if (!isExtensionValid()) return { saved: false, status: null }

    try {
      const authUser = await getAuthUser()
      if (!authUser) return { saved: false, status: null }

      const storageKey = `savedJobs_${authUser.id}`
      const result = await chrome.storage.local.get(storageKey)
      const savedJobs = result[storageKey] || []

      // First try exact URL match
      let job = savedJobs.find(j => j.url === jobUrl)

      // If not found, try job ID match
      if (!job) {
        const currentJobId = extractJobId(jobUrl)
        if (currentJobId) {
          job = savedJobs.find(j => {
            const savedJobId = extractJobId(j.url)
            return savedJobId === currentJobId
          })
        }
      }

      return { saved: !!job, status: job?.status || null, job }
    } catch (e) {
      console.error('checkIfJobSaved error:', e)
      return { saved: false, status: null }
    }
  }

  // Get Supabase config
  async function getSupabaseConfig() {
    try {
      const result = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey', 'authUser', 'selectedOrganization'])
      return {
        url: result.supabaseUrl,
        key: result.supabaseAnonKey,
        token: result.authUser?.access_token,
        organizationId: result.selectedOrganization || null
      }
    } catch (e) { return null }
  }

  // Save job to organization_shared_jobs table
  async function saveToOrganization(jobId, orgId, userId) {
    const config = await getSupabaseConfig()
    if (!config?.url || !config?.token || !orgId) return null

    try {
      const response = await fetch(`${config.url}/rest/v1/organization_shared_jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.token}`,
          'apikey': config.key,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          organization_id: orgId,
          job_id: jobId,
          shared_by: userId
        })
      })

      if (response.ok) {
        const data = await response.json()
        return data[0]
      }
      return null
    } catch (e) {
      console.error('Organization save error:', e)
      return null
    }
  }

  // Save to Supabase
  async function saveToSupabase(job, userId) {
    const config = await getSupabaseConfig()
    if (!config?.url || !config?.token) return null
    try {
      const response = await fetch(`${config.url}/rest/v1/jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.token}`,
          'apikey': config.key,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({ ...job, user_id: userId })
      })
      if (response.ok) { const data = await response.json(); return data[0] }
      return null
    } catch (e) { return null }
  }

  async function updateSupabaseJobStatus(job, userId, status) {
    const config = await getSupabaseConfig()
    if (!config?.url || !config?.key) {
      console.log('JobHunt AI: Cannot update Supabase - missing config')
      return false
    }
    if (!config?.token) {
      console.log('JobHunt AI: Auth token missing - please re-login in extension')
      showToast('Please re-login in extension', 'error')
      return false
    }
    if (!job) {
      console.log('JobHunt AI: No job data to update')
      return false
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.token}`,
      'apikey': config.key,
      'Prefer': 'return=representation'
    }

    console.log('JobHunt AI: Attempting to update job status in Supabase...', { jobId: job.id, title: job.title })

    // Strategy 1: UUID ID match (most reliable)
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(job.id || '')
    if (isUuid) {
      try {
        const safeUpdates = { status: 'applied', applied_date: new Date().toISOString() }
        const response = await fetch(`${config.url}/rest/v1/jobs?id=eq.${job.id}&user_id=eq.${userId}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(safeUpdates)
        })
        if (response.status === 401) {
          console.log('JobHunt AI: Auth token expired - please re-login in extension')
          showToast('Session expired - please re-login', 'error')
          return false
        }
        if (response.ok) {
          const data = await response.json()
          if (data && data.length > 0) {
            console.log('JobHunt AI: ✓ Updated by UUID:', data[0].title, 'to status:', data[0].status)
            return true
          }
        }
      } catch (e) {
        console.error('Strategy 1 failed:', e)
      }
    }

    // Strategy 2: Find job by Glassdoor job ID from URL (STRICT matching only)
    try {
      const searchResponse = await fetch(`${config.url}/rest/v1/jobs?user_id=eq.${userId}&select=id,url,title,company,status`, {
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'apikey': config.key
        }
      })

      if (searchResponse.status === 401) {
        console.log('JobHunt AI: Auth token expired - please re-login in extension')
        showToast('Session expired - please re-login', 'error')
        return false
      }

      if (searchResponse.ok) {
        const jobs = await searchResponse.json()
        console.log('JobHunt AI: Found', jobs.length, 'jobs for user')

        // Extract Glassdoor job ID from current job URL
        const currentJobGlassdoorId = extractJobId(job.url)
        const jobUrl = job.url?.split('?')[0] || ''

        console.log('JobHunt AI: Looking for job with Glassdoor ID:', currentJobGlassdoorId)
        console.log('JobHunt AI: Current job details:', {
          title: job.title,
          company: job.company,
          url: job.url
        })

        // STRICT matching - only by Glassdoor job ID or exact URL
        let matchingJob = null
        let matchMethod = ''

        // Priority 1: Match by Glassdoor job ID in URL (most reliable)
        if (currentJobGlassdoorId) {
          matchingJob = jobs.find(j => {
            const savedJobGlassdoorId = extractJobId(j.url)
            return savedJobGlassdoorId && savedJobGlassdoorId === currentJobGlassdoorId
          })
          if (matchingJob) matchMethod = 'Glassdoor Job ID'
        }

        // Priority 2: Match by exact URL (without params) - but only if URL has a meaningful path
        // Skip if URL is just domain (e.g., https://glassdoor.com/) as that would match any job
        const hasPath = jobUrl && (jobUrl.includes('/job-listing/') || jobUrl.includes('/Job/'))
        if (!matchingJob && jobUrl && hasPath) {
          matchingJob = jobs.find(j => {
            const savedUrl = j.url?.split('?')[0] || ''
            return savedUrl && savedUrl === jobUrl
          })
          if (matchingJob) matchMethod = 'Exact URL'
        }

        // Priority 3: Match by EXACT title AND company (strict - both must match exactly)
        if (!matchingJob && job.title && job.company) {
          const candidates = jobs.filter(j => {
            const titleMatch = j.title?.toLowerCase().trim() === job.title?.toLowerCase().trim()
            const companyMatch = j.company?.toLowerCase().trim() === job.company?.toLowerCase().trim()
            return titleMatch && companyMatch
          })

          // Only use title+company match if there's exactly ONE candidate
          if (candidates.length === 1) {
            matchingJob = candidates[0]
            matchMethod = 'Title + Company (unique match)'
          } else if (candidates.length > 1) {
            console.log('JobHunt AI: Multiple jobs match title+company, skipping ambiguous match:', candidates.length)
          }
        }

        if (matchingJob) {
          console.log('JobHunt AI: ✓ Found matching job via', matchMethod)
          console.log('JobHunt AI: Matched job:', {
            id: matchingJob.id,
            title: matchingJob.title,
            company: matchingJob.company,
            currentStatus: matchingJob.status,
            url: matchingJob.url
          })

          const safeUpdates = { status: 'applied', applied_date: new Date().toISOString() }
          console.log('JobHunt AI: Sending update:', safeUpdates)

          const updateResponse = await fetch(`${config.url}/rest/v1/jobs?id=eq.${matchingJob.id}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify(safeUpdates)
          })

          console.log('JobHunt AI: Update response status:', updateResponse.status)

          if (updateResponse.ok) {
            const data = await updateResponse.json()
            if (data && data.length > 0) {
              console.log('JobHunt AI: ✓ Successfully updated job:', data[0].title, 'to status:', data[0].status)
              return true
            }
          } else {
            const errorText = await updateResponse.text()
            console.error('JobHunt AI: Update failed:', errorText)
          }
        } else {
          console.log('JobHunt AI: ✗ No matching job found!')
          console.log('JobHunt AI: Searched for Glassdoor ID:', currentJobGlassdoorId)
          console.log('JobHunt AI: Searched for URL:', jobUrl)
          console.log('JobHunt AI: Searched for title:', job.title)
          console.log('JobHunt AI: Searched for company:', job.company)
        }
      }
    } catch (e) {
      console.error('Strategy 2 failed:', e)
    }

    console.log('JobHunt AI: Could not update job in Supabase')
    return false
  }

  async function saveJob(jobData, userId = null, organizationId = null) {
    if (!isExtensionValid()) {
      showToast('Please refresh page and try again', 'error')
      return false
    }

    try {
      // STRICT AUTH CHECK - Verify token is valid before saving
      const authCheck = await isAuthValid()
      if (!authCheck.valid) {
        if (authCheck.reason === 'token_expired') {
          showToast('Session expired! Please login again in extension', 'error')
        } else {
          showToast('Please login in extension first', 'error')
        }
        console.log('JobHunt AI: Auth check failed -', authCheck.reason)
        return false
      }

      const authUser = authCheck.authUser
      userId = userId || authUser.id

      // Get organization from storage if not provided
      if (!organizationId) {
        const config = await getSupabaseConfig()
        organizationId = config?.organizationId || null
      }

      const storageKey = `savedJobs_${userId}`
      const result = await chrome.storage.local.get(storageKey)
      const savedJobs = result[storageKey] || []

      const exists = savedJobs.some(j => j.url === jobData.url)
      if (exists) {
        showToast('Job already saved!', 'error')
        return false
      }

      const newJob = { ...jobData, user_id: userId, status: 'saved', created_at: new Date().toISOString() }

      // Save to Supabase - THIS IS MANDATORY NOW
      const supabaseJob = await saveToSupabase(newJob, userId)

      // If Supabase save failed, show error and DON'T save locally
      if (!supabaseJob) {
        showToast('Sync failed! Please check login & try again', 'error')
        console.log('JobHunt AI: Supabase save failed - not saving locally')
        return false
      }

      // If organization selected and job saved to Supabase, also share to organization
      let orgSaved = false
      if (organizationId && supabaseJob?.id) {
        const orgResult = await saveToOrganization(supabaseJob.id, organizationId, userId)
        orgSaved = !!orgResult
      }

      // Only save locally AFTER Supabase success
      savedJobs.unshift(supabaseJob)
      await chrome.storage.local.set({ [storageKey]: savedJobs })

      try {
        chrome.runtime.sendMessage({
          action: 'jobSaved',
          job: supabaseJob,
          userId,
          savedToSupabase: true,
          sharedToOrg: orgSaved,
          organizationId: orgSaved ? organizationId : null
        })
      } catch (e) {}

      // Show success toast
      if (orgSaved) {
        showToast('Job saved & shared to team!', 'success')
      } else {
        showToast('Job saved & synced!', 'success')
      }
      return true
    } catch (error) {
      console.error('JobHunt AI: Error saving job', error)
      showToast('Failed to save job', 'error')
      return false
    }
  }

  async function injectFloatingButton() {
    const existingBtn = document.querySelector('.jobhunt-floating-btn')
    if (existingBtn && existingBtn.dataset.jobUrl === window.location.href) {
      return // Already exists for this job
    }
    if (existingBtn) existingBtn.remove()

    const floatingBtn = document.createElement('button')
    floatingBtn.className = 'jobhunt-floating-btn'
    floatingBtn.dataset.jobUrl = window.location.href

    // Check if already saved
    const { saved, status } = await checkIfJobSaved(window.location.href)

    if (saved) {
      floatingBtn.classList.add('saved')
      if (status === 'applied') {
        floatingBtn.classList.add('applied')
        floatingBtn.innerHTML = `
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
        `
        floatingBtn.title = 'Already Applied'
      } else {
        // Job is saved but NOT applied - show "Mark Applied" option
        floatingBtn.innerHTML = `
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
        `
        floatingBtn.title = 'Click to Mark as Applied'
        floatingBtn.style.background = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'

        // Click to mark as applied
        floatingBtn.addEventListener('click', async () => {
          const success = await markJobAsApplied(window.location.href)
          if (success) {
            floatingBtn.classList.add('applied')
            floatingBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
            floatingBtn.innerHTML = `
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            `
            floatingBtn.title = 'Applied!'
          }
        })
      }
    } else {
      floatingBtn.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
          <polyline points="17 21 17 13 7 13 7 21"/>
          <polyline points="7 3 7 8 15 8"/>
        </svg>
      `
      floatingBtn.title = 'Save to JobHunt AI'

      floatingBtn.addEventListener('click', async () => {
        if (!isExtensionValid()) {
          showToast('Please refresh page and try again', 'error')
          return
        }

        const authUser = await getAuthUser()
        if (!authUser) {
          showToast('Please login in extension first', 'error')
          return
        }

        // Double-check if already saved
        const { saved: alreadySaved } = await checkIfJobSaved(window.location.href)
        if (alreadySaved) {
          showToast('Job already saved!', 'error')
          floatingBtn.classList.add('saved')
          floatingBtn.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          `
          return
        }

        const jobData = extractJobData()
        if (jobData && jobData.title) {
          const success = await saveJob(jobData, authUser.id)
          if (success) {
            floatingBtn.classList.add('saved')
            floatingBtn.innerHTML = `
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            `
          }
        } else {
          showToast('Navigate to a job posting first', 'error')
        }
      })
    }

    document.body.appendChild(floatingBtn)
  }

  // ========== AUTO-APPLY DETECTION ==========

  async function markJobAsApplied(jobUrl) {
    if (!isExtensionValid()) return false

    try {
      const authUser = await getAuthUser()
      if (!authUser) return false

      const storageKey = `savedJobs_${authUser.id}`
      const result = await chrome.storage.local.get(storageKey)
      const savedJobs = result[storageKey] || []

      const jobIndex = savedJobs.findIndex(j =>
        j.url === jobUrl || jobUrl.includes(j.url.split('?')[0]) || j.url.includes(jobUrl.split('?')[0])
      )

      if (jobIndex !== -1) {
        savedJobs[jobIndex].status = 'applied'
        savedJobs[jobIndex].applied_date = new Date().toISOString()
        await updateSupabaseJobStatus(savedJobs[jobIndex], authUser.id, 'applied')
        await chrome.storage.local.set({ [storageKey]: savedJobs })

        try {
          chrome.runtime.sendMessage({ action: 'jobApplied', job: savedJobs[jobIndex], userId: authUser.id })
        } catch (e) {}

        showToast('Marked as Applied! ✓', 'success')
        return true
      } else {
        const jobData = extractJobData()
        if (jobData && jobData.title) {
          const newJob = {
            ...jobData,
            user_id: authUser.id,
            status: 'applied',
            applied_date: new Date().toISOString(),
            created_at: new Date().toISOString()
          }

          const supabaseJob = await saveToSupabase(newJob, authUser.id)
          const finalJob = supabaseJob || {
            ...newJob,
            id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9)
          }

          savedJobs.unshift(finalJob)
          await chrome.storage.local.set({ [storageKey]: savedJobs })

          try {
            chrome.runtime.sendMessage({ action: 'jobApplied', job: finalJob, userId: authUser.id })
          } catch (e) {}

          showToast('Job saved & marked Applied! ✓', 'success')
          return true
        }
      }
      return false
    } catch (error) {
      console.error('JobHunt AI: Error marking job as applied', error)
      return false
    }
  }

  function setupApplyDetection() {
    // Flag to prevent multiple triggers
    let hasTriggeredApply = false
    let lastApplyUrl = ''

    // ONLY detect SUCCESS messages - NOT button clicks
    // This ensures we only mark as "applied" when application is ACTUALLY submitted
    const modalObserver = new MutationObserver((mutations) => {
      // Skip if already triggered for this URL
      if (hasTriggeredApply && lastApplyUrl === window.location.href) return

      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue

          const text = node.textContent?.toLowerCase() || ''
          // Only trigger on SUCCESS messages (not on button clicks)
          if ((text.includes('application submitted') && text.length < 300) ||
              (text.includes('successfully applied') && text.length < 300) ||
              (text.includes('application has been sent') && text.length < 300) ||
              (text.includes('your application was sent') && text.length < 300)) {
            console.log('JobHunt AI: ✓ Glassdoor application SUCCESS detected!')
            hasTriggeredApply = true
            lastApplyUrl = window.location.href
            markJobAsApplied(window.location.href)
            // Reset after 30 seconds (for next application)
            setTimeout(() => { hasTriggeredApply = false }, 30000)
            return
          }
        }
      }
    })

    modalObserver.observe(document.body, { childList: true, subtree: true })
    console.log('JobHunt AI: Glassdoor auto-apply detection enabled (success messages only)')
  }

  // Debounce flag
  let isInjecting = false

  async function safeInjectButton() {
    if (isInjecting) return
    isInjecting = true
    try {
      await injectFloatingButton()
    } finally {
      isInjecting = false
    }
  }

  function init() {
    setTimeout(() => {
      safeInjectButton()
      setupApplyDetection()
    }, 2000)

    // Only check when URL changes
    let lastUrl = window.location.href
    setInterval(() => {
      if (window.location.href !== lastUrl) {
        lastUrl = window.location.href
        setTimeout(safeInjectButton, 1000)
      }
    }, 1000)
  }

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'triggerSave') {
      const jobData = extractJobData()
      if (jobData && jobData.title) {
        saveJob(jobData, message.userId, message.organizationId)
      } else {
        showToast('Could not extract job details', 'error')
      }
    }
    if (message.action === 'orgChanged') {
      console.log('JobHunt AI: Organization changed to', message.organizationId || 'Personal')
    }
  })

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
