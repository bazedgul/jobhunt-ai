// JobHunt AI - Indeed Content Script

(function() {
  'use strict'

  if (window.jobHuntIndeedInjected) return
  window.jobHuntIndeedInjected = true

  console.log('JobHunt AI: Indeed script loaded')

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
      const titleEl = document.querySelector('.jobsearch-JobInfoHeader-title') ||
                      document.querySelector('[data-testid="jobsearch-JobInfoHeader-title"]') ||
                      document.querySelector('h1.jobTitle') ||
                      document.querySelector('h1')

      const companyEl = document.querySelector('[data-testid="inlineHeader-companyName"]') ||
                        document.querySelector('.jobsearch-InlineCompanyRating-companyHeader a') ||
                        document.querySelector('.companyName') ||
                        document.querySelector('[data-testid="company-name"]')

      const locationEl = document.querySelector('[data-testid="job-location"]') ||
                         document.querySelector('[data-testid="inlineHeader-companyLocation"]') ||
                         document.querySelector('.companyLocation')

      const salaryEl = document.querySelector('[data-testid="attribute_snippet_testid"]') ||
                       document.querySelector('.jobsearch-JobMetadataHeader-item') ||
                       document.querySelector('#salaryInfoAndJobType')

      const descriptionEl = document.querySelector('#jobDescriptionText') ||
                            document.querySelector('.jobsearch-jobDescriptionText')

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
        location: location.replace(/remote/gi, '').trim() || 'Remote',
        description: description.substring(0, 2000),
        job_type: jobType,
        salary_min: salaryMin,
        salary_max: salaryMax,
        url: window.location.href,
        source: 'indeed',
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

  // Extract job key from Indeed URL
  function extractJobKey(url) {
    // Indeed job URLs have various formats:
    // - /viewjob?jk=abc123
    // - /rc/clk?jk=abc123
    // - /?vjk=abc123 (view job key - common format)
    // - /jobs/title-abc123

    // First try vjk= (view job key) - most common on pk.indeed.com
    const vjkMatch = url.match(/[?&]vjk=([a-zA-Z0-9]+)/)
    if (vjkMatch) return vjkMatch[1]

    // Then try jk= (job key)
    const jkMatch = url.match(/[?&]jk=([a-zA-Z0-9]+)/)
    if (jkMatch) return jkMatch[1]

    // Also try to get from path: /jobs/software-engineer-abc123
    const pathMatch = url.match(/\/jobs\/[^/]+-([a-f0-9]{16})/)
    if (pathMatch) return pathMatch[1]

    return null
  }

  // Extract job title from page
  function extractJobTitle() {
    const titleEl = document.querySelector('.jobsearch-JobInfoHeader-title') ||
                    document.querySelector('[data-testid="jobsearch-JobInfoHeader-title"]') ||
                    document.querySelector('h1.jobTitle') ||
                    document.querySelector('h1')
    return titleEl?.textContent?.trim() || ''
  }

  // Extract company name from page
  function extractCompanyName() {
    const companyEl = document.querySelector('[data-testid="inlineHeader-companyName"]') ||
                      document.querySelector('.jobsearch-InlineCompanyRating-companyHeader a') ||
                      document.querySelector('.companyName') ||
                      document.querySelector('[data-testid="company-name"]')
    return companyEl?.textContent?.trim() || ''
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

      // If not found, try job key match
      if (!job) {
        const currentJobKey = extractJobKey(jobUrl)
        if (currentJobKey) {
          job = savedJobs.find(j => {
            const savedJobKey = extractJobKey(j.url)
            return savedJobKey === currentJobKey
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

    const updates = {
      status,
      applied_date: status === 'applied' ? new Date().toISOString() : job.applied_date || null,
      updated_at: new Date().toISOString()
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
        const response = await fetch(`${config.url}/rest/v1/jobs?id=eq.${job.id}&user_id=eq.${userId}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(updates)
        })
        if (response.status === 401) {
          console.log('JobHunt AI: Auth token expired - please re-login in extension')
          showToast('Session expired - please re-login', 'error')
          return false
        }
        if (response.ok) {
          const data = await response.json()
          if (data && data.length > 0) {
            console.log('JobHunt AI: Updated by ID:', data[0].status)
            return true
          }
        }
      } catch (e) {
        console.error('Strategy 1 failed:', e)
      }
    }

    // Strategy 2: Find job by Indeed job key from URL (STRICT matching only)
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

        // Extract Indeed job key from current job URL
        const currentJobIndeedKey = extractJobKey(job.url)
        const jobUrl = job.url?.split('?')[0] || ''

        console.log('JobHunt AI: Looking for job with Indeed key:', currentJobIndeedKey)
        console.log('JobHunt AI: Current job details:', {
          title: job.title,
          company: job.company,
          url: job.url
        })

        // STRICT matching - only by Indeed job key or exact URL
        let matchingJob = null
        let matchMethod = ''

        // Priority 1: Match by Indeed job key in URL (most reliable)
        if (currentJobIndeedKey) {
          matchingJob = jobs.find(j => {
            const savedJobIndeedKey = extractJobKey(j.url)
            return savedJobIndeedKey && savedJobIndeedKey === currentJobIndeedKey
          })
          if (matchingJob) matchMethod = 'Indeed Job Key'
        }

        // Priority 2: Match by exact URL (without params) - but only if URL has a path
        // Skip if URL is just domain (e.g., https://pk.indeed.com/) as that would match any job
        const hasPath = jobUrl && !jobUrl.match(/^https?:\/\/[^/]+\/?$/)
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

          // ONLY send status and applied_date - minimal fields
          const safeUpdates = { status: 'applied' }
          if (status === 'applied') {
            safeUpdates.applied_date = new Date().toISOString()
          }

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
            } else {
              console.log('JobHunt AI: Update returned empty array')
            }
          } else {
            const errorText = await updateResponse.text()
            console.error('JobHunt AI: Update failed:', errorText)
          }
        } else {
          console.log('JobHunt AI: ✗ No matching job found!')
          console.log('JobHunt AI: Searched for Indeed key:', currentJobIndeedKey)
          console.log('JobHunt AI: Searched for URL:', jobUrl)
          console.log('JobHunt AI: Searched for title:', job.title)
          console.log('JobHunt AI: Searched for company:', job.company)

          // Log all jobs for debugging
          console.log('JobHunt AI: Available jobs in Supabase:')
          jobs.slice(0, 10).forEach((j, i) => {
            console.log(`  ${i+1}. "${j.title}" at "${j.company}" (Indeed key: ${extractJobKey(j.url) || 'none'})`)
          })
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

  async function injectSaveButton() {
    // Check if button already exists for this URL
    const existingBtn = document.querySelector('.jobhunt-save-btn')
    if (existingBtn && existingBtn.dataset.jobUrl === window.location.href) {
      return // Already exists for this job
    }
    if (existingBtn) existingBtn.remove()

    const buttonContainer = document.querySelector('.jobsearch-JobInfoHeader-title')?.parentElement ||
                            document.querySelector('.jobsearch-ViewJobButtons') ||
                            document.querySelector('#viewJobButtonsContainer') ||
                            document.querySelector('.jobsearch-InfoHeaderContainer')

    if (!buttonContainer) return

    const saveBtn = document.createElement('button')
    saveBtn.className = 'jobhunt-save-btn'
    saveBtn.style.marginTop = '10px'
    saveBtn.dataset.jobUrl = window.location.href

    // Check if already saved
    const { saved, status } = await checkIfJobSaved(window.location.href)

    if (saved) {
      saveBtn.classList.add('saved')
      if (status === 'applied') {
        saveBtn.classList.add('applied')
        saveBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          <span>Applied ✓</span>
        `
      } else {
        saveBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          <span>Saved ✓</span>
        `
      }
    } else {
      saveBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
          <polyline points="17 21 17 13 7 13 7 21"/>
          <polyline points="7 3 7 8 15 8"/>
        </svg>
        <span>Save Job</span>
      `

      saveBtn.addEventListener('click', async (e) => {
        e.preventDefault()
        e.stopPropagation()

        if (saveBtn.classList.contains('saving') || saveBtn.classList.contains('saved')) return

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
          saveBtn.classList.add('saved')
          saveBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <span>Saved ✓</span>
          `
          return
        }

        saveBtn.classList.add('saving')
        saveBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
          <span>Saving...</span>
        `

        const jobData = extractJobData()
        if (jobData && jobData.title) {
          const success = await saveJob(jobData, authUser.id)
          if (success) {
            saveBtn.classList.remove('saving')
            saveBtn.classList.add('saved')
            saveBtn.innerHTML = `
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <span>Saved!</span>
            `
          } else {
            saveBtn.classList.remove('saving')
            saveBtn.innerHTML = `
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
              </svg>
              <span>Save Job</span>
            `
          }
        } else {
          saveBtn.classList.remove('saving')
          showToast('Could not extract job details', 'error')
        }
      })
    }

    buttonContainer.appendChild(saveBtn)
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

      // Extract job key from URL for better matching
      const currentJobKey = extractJobKey(jobUrl)
      const urlWithoutParams = jobUrl.split('?')[0]

      // Find job by multiple methods
      const jobIndex = savedJobs.findIndex(j => {
        if (j.url === jobUrl) return true
        if (currentJobKey && extractJobKey(j.url) === currentJobKey) return true
        if (j.url.split('?')[0] === urlWithoutParams) return true
        if (jobUrl.includes(j.url.split('?')[0]) || j.url.includes(urlWithoutParams)) return true
        return false
      })

      if (jobIndex !== -1) {
        savedJobs[jobIndex].status = 'applied'
        savedJobs[jobIndex].applied_date = new Date().toISOString()

        // Update Supabase first
        const supabaseUpdated = await updateSupabaseJobStatus(savedJobs[jobIndex], authUser.id, 'applied')

        // Update local storage
        await chrome.storage.local.set({ [storageKey]: savedJobs })

        try {
          chrome.runtime.sendMessage({
            action: 'jobApplied',
            job: savedJobs[jobIndex],
            userId: authUser.id,
            supabaseUpdated
          })
        } catch (e) {}

        if (supabaseUpdated) {
          showToast('Applied! Dashboard updated ✓', 'success')
        } else {
          showToast('Applied! (Sync pending)', 'success')
        }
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

  // New function: Mark job as applied using STORED job details (from click time)
  async function markJobAsAppliedWithDetails(jobDetails) {
    if (!isExtensionValid()) return false
    if (!jobDetails) {
      console.log('JobHunt AI: No job details stored, falling back to URL-based method')
      return markJobAsApplied(window.location.href)
    }

    try {
      const authUser = await getAuthUser()
      if (!authUser) return false

      console.log('JobHunt AI: Marking job as applied with stored details:', jobDetails)

      const storageKey = `savedJobs_${authUser.id}`
      const result = await chrome.storage.local.get(storageKey)
      const savedJobs = result[storageKey] || []

      // Find job using stored details - multiple matching strategies
      const jobIndex = savedJobs.findIndex(j => {
        // Match by job key (most reliable)
        if (jobDetails.jobKey && extractJobKey(j.url) === jobDetails.jobKey) return true
        // Match by exact URL
        if (j.url === jobDetails.url) return true
        // Match by title AND company (fuzzy)
        const titleMatch = j.title?.toLowerCase().includes(jobDetails.title?.toLowerCase()?.substring(0, 20)) ||
                          jobDetails.title?.toLowerCase().includes(j.title?.toLowerCase()?.substring(0, 20))
        const companyMatch = j.company?.toLowerCase().includes(jobDetails.company?.toLowerCase()?.substring(0, 10)) ||
                            jobDetails.company?.toLowerCase().includes(j.company?.toLowerCase()?.substring(0, 10))
        if (titleMatch && companyMatch) return true
        return false
      })

      console.log('JobHunt AI: Found job index:', jobIndex, 'using stored details')

      if (jobIndex !== -1) {
        savedJobs[jobIndex].status = 'applied'
        savedJobs[jobIndex].applied_date = new Date().toISOString()

        // Update Supabase first
        const supabaseUpdated = await updateSupabaseJobStatus(savedJobs[jobIndex], authUser.id, 'applied')

        // Update local storage
        await chrome.storage.local.set({ [storageKey]: savedJobs })

        try {
          chrome.runtime.sendMessage({
            action: 'jobApplied',
            job: savedJobs[jobIndex],
            userId: authUser.id,
            supabaseUpdated
          })
        } catch (e) {}

        if (supabaseUpdated) {
          showToast(`Applied to ${jobDetails.company}! ✓`, 'success')
        } else {
          showToast(`Applied to ${jobDetails.company}! (Sync pending)`, 'success')
        }
        return true
      } else {
        // Job not saved - create new entry with stored details
        console.log('JobHunt AI: Job not found in saved jobs, creating new entry')
        const newJob = {
          title: jobDetails.title || 'Unknown Position',
          company: jobDetails.company || 'Unknown Company',
          url: jobDetails.url,
          source: 'indeed',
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

        showToast(`Applied to ${jobDetails.company}! ✓`, 'success')
        return true
      }
    } catch (error) {
      console.error('JobHunt AI: Error marking job as applied with details', error)
      return false
    }
  }

  function setupApplyDetection() {
    // Flag to prevent multiple triggers
    let hasTriggeredApply = false
    let lastApplyUrl = ''
    let applyButtonClicked = false
    let applyClickTime = 0
    let pendingApplyJob = null // Store job details when apply is clicked

    // Track when Apply button is clicked - STORE JOB DETAILS
    document.addEventListener('click', (e) => {
      const button = e.target.closest('button, a')
      if (!button) return

      const buttonText = button.textContent?.toLowerCase() || ''
      const buttonId = button.id?.toLowerCase() || ''
      const buttonClass = button.className?.toLowerCase() || ''

      const isApplyButton =
        buttonText.includes('apply') ||
        buttonId.includes('apply') ||
        buttonClass.includes('apply')

      if (isApplyButton && !hasTriggeredApply) {
        // Extract and store job details NOW (before page changes)
        const currentUrl = window.location.href
        const jobKey = extractJobKey(currentUrl)
        const jobTitle = extractJobTitle()
        const jobCompany = extractCompanyName()

        pendingApplyJob = {
          url: currentUrl,
          jobKey: jobKey,
          title: jobTitle,
          company: jobCompany,
          clickTime: Date.now()
        }

        console.log('JobHunt AI: Apply button clicked - stored job details:', pendingApplyJob)
        applyButtonClicked = true
        applyClickTime = Date.now()
      }
    }, true)

    // Detect success via multiple methods
    const modalObserver = new MutationObserver((mutations) => {
      // Skip if already triggered for this URL or no pending job
      if (hasTriggeredApply && lastApplyUrl === pendingApplyJob?.url) return

      for (const mutation of mutations) {
        // Method 1: Check for "Applied" badge appearing
        const appliedBadges = document.querySelectorAll('[class*="applied"], [data-testid*="applied"], .jobsearch-AppliedChip')
        if (appliedBadges.length > 0 && applyButtonClicked && pendingApplyJob) {
          const timeSinceClick = Date.now() - applyClickTime
          if (timeSinceClick < 120000) { // Within 2 minutes of clicking apply
            console.log('JobHunt AI: ✓ Indeed "Applied" badge detected!')
            console.log('JobHunt AI: Using stored job details:', pendingApplyJob)
            hasTriggeredApply = true
            lastApplyUrl = pendingApplyJob.url
            applyButtonClicked = false
            // Use stored job details for marking applied
            markJobAsAppliedWithDetails(pendingApplyJob)
            setTimeout(() => { hasTriggeredApply = false; pendingApplyJob = null }, 30000)
            return
          }
        }

        // Method 2: Check for success messages in new nodes
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue

          const text = node.textContent?.toLowerCase() || ''

          // Check for success messages
          if ((text.includes('application submitted') && text.length < 500) ||
              (text.includes('your application has been sent') && text.length < 500) ||
              (text.includes('successfully applied') && text.length < 500) ||
              (text.includes('application was sent') && text.length < 500) ||
              (text.includes('you applied') && text.length < 300) ||
              (text.includes('application received') && text.length < 500) ||
              (text.includes('thank you for applying') && text.length < 500) ||
              (text.includes('thanks for applying') && text.length < 500) ||
              (text.includes('we received your application') && text.length < 500) ||
              (text.includes('application complete') && text.length < 500)) {
            console.log('JobHunt AI: ✓ Indeed application SUCCESS detected!')
            if (pendingApplyJob) {
              console.log('JobHunt AI: Using stored job details:', pendingApplyJob)
              hasTriggeredApply = true
              lastApplyUrl = pendingApplyJob.url
              applyButtonClicked = false
              markJobAsAppliedWithDetails(pendingApplyJob)
              setTimeout(() => { hasTriggeredApply = false; pendingApplyJob = null }, 30000)
            }
            return
          }

          // Method 3: Check if apply button changed to "Applied" state
          if (applyButtonClicked && pendingApplyJob && node.textContent?.toLowerCase().includes('applied') &&
              !node.textContent?.toLowerCase().includes('apply now')) {
            const timeSinceClick = Date.now() - applyClickTime
            if (timeSinceClick < 120000 && timeSinceClick > 3000) { // 3 sec - 2 min after click
              console.log('JobHunt AI: ✓ Apply button changed to Applied state!')
              console.log('JobHunt AI: Using stored job details:', pendingApplyJob)
              hasTriggeredApply = true
              lastApplyUrl = pendingApplyJob.url
              applyButtonClicked = false
              markJobAsAppliedWithDetails(pendingApplyJob)
              setTimeout(() => { hasTriggeredApply = false; pendingApplyJob = null }, 30000)
              return
            }
          }
        }
      }
    })

    modalObserver.observe(document.body, { childList: true, subtree: true, attributes: true })
    console.log('JobHunt AI: Indeed auto-apply detection enabled (multiple methods)')
  }

  // Debounce flag
  let isInjecting = false

  async function safeInjectButtons() {
    if (isInjecting) return
    isInjecting = true
    try {
      await injectSaveButton()
      await injectFloatingButton()
    } finally {
      isInjecting = false
    }
  }

  function init() {
    setTimeout(() => {
      safeInjectButtons()
      setupApplyDetection()
    }, 2000)

    // Only check when URL changes
    let lastUrl = window.location.href
    setInterval(() => {
      if (window.location.href !== lastUrl) {
        lastUrl = window.location.href
        setTimeout(safeInjectButtons, 1000)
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
