// JobHunt AI - Rozee.pk Content Script

(function() {
  'use strict'

  if (window.jobHuntRozeeInjected) return
  window.jobHuntRozeeInjected = true

  console.log('JobHunt AI: Rozee.pk script loaded')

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
      // Rozee.pk job page selectors
      // Job title - typically in h1 or specific class
      const titleEl = document.querySelector('.job-title h1') ||
                      document.querySelector('h1.jobtitle') ||
                      document.querySelector('.jobdetail h1') ||
                      document.querySelector('h1[itemprop="title"]') ||
                      document.querySelector('.job-detail-title h1') ||
                      document.querySelector('.job_title h1') ||
                      document.querySelector('.title h1') ||
                      document.querySelector('h1')

      // Company name
      const companyEl = document.querySelector('.company-name a') ||
                        document.querySelector('.company-name') ||
                        document.querySelector('a[itemprop="hiringOrganization"]') ||
                        document.querySelector('.employer-name') ||
                        document.querySelector('.jobdetail .company') ||
                        document.querySelector('.job-company') ||
                        document.querySelector('[itemprop="name"]')

      // Location
      const locationEl = document.querySelector('.job-location') ||
                         document.querySelector('.location') ||
                         document.querySelector('[itemprop="jobLocation"]') ||
                         document.querySelector('.jobdetail .location') ||
                         document.querySelector('.city')

      // Salary
      const salaryEl = document.querySelector('.salary') ||
                       document.querySelector('.job-salary') ||
                       document.querySelector('[itemprop="baseSalary"]') ||
                       document.querySelector('.salary-range') ||
                       document.querySelector('.expected-salary')

      // Job description
      const descriptionEl = document.querySelector('.job-description') ||
                            document.querySelector('#job-description') ||
                            document.querySelector('.jobdetail-desc') ||
                            document.querySelector('[itemprop="description"]') ||
                            document.querySelector('.description') ||
                            document.querySelector('.job-detail-description')

      // Experience
      const experienceEl = document.querySelector('.experience') ||
                           document.querySelector('.job-experience') ||
                           document.querySelector('[itemprop="experienceRequirements"]')

      const title = titleEl?.textContent?.trim() || ''
      const company = companyEl?.textContent?.trim() || ''
      const location = locationEl?.textContent?.trim() || ''
      const description = descriptionEl?.textContent?.trim() || ''
      const salaryText = salaryEl?.textContent?.trim() || ''
      const experienceText = experienceEl?.textContent?.trim() || ''

      // Determine job type from location/description
      let jobType = 'onsite'
      const textLower = (location + ' ' + description).toLowerCase()
      if (textLower.includes('remote') || textLower.includes('work from home') || textLower.includes('wfh')) {
        jobType = 'remote'
      } else if (textLower.includes('hybrid')) {
        jobType = 'hybrid'
      }

      // Parse salary (Pakistani format: PKR, Rs, etc.)
      let salaryMin = null
      let salaryMax = null
      // Match formats like: PKR 50,000 - 100,000 or Rs. 50000-100000 or 50k-100k
      const salaryMatch = salaryText.match(/(?:PKR|Rs\.?|₨)?\s*([\d,]+)(?:k|K)?\s*[-–to]\s*(?:PKR|Rs\.?|₨)?\s*([\d,]+)(?:k|K)?/i)
      if (salaryMatch) {
        salaryMin = parseInt(salaryMatch[1].replace(/,/g, '')) || null
        salaryMax = parseInt(salaryMatch[2].replace(/,/g, '')) || null
        // Handle 'k' notation (50k = 50000)
        if (salaryText.toLowerCase().includes('k')) {
          if (salaryMin && salaryMin < 1000) salaryMin *= 1000
          if (salaryMax && salaryMax < 1000) salaryMax *= 1000
        }
      }

      return {
        title,
        company,
        location: location || 'Pakistan',
        description: description.substring(0, 2000),
        job_type: jobType,
        salary_min: salaryMin,
        salary_max: salaryMax,
        url: window.location.href,
        source: 'rozee',
        experience_level: detectExperienceLevel(title, description, experienceText),
        match_score: calculateMatchScore(title, description)
      }
    } catch (error) {
      console.error('JobHunt AI: Error extracting job data', error)
      return null
    }
  }

  function detectExperienceLevel(title, description, experienceText = '') {
    const text = (title + ' ' + description + ' ' + experienceText).toLowerCase()
    if (text.includes('senior') || text.includes('lead') || text.includes('principal') || text.includes('manager')) return 'senior'
    if (text.includes('junior') || text.includes('entry') || text.includes('fresh') || text.includes('graduate') || text.includes('trainee')) return 'entry'
    // Check for years of experience
    const yearsMatch = text.match(/(\d+)\+?\s*(?:years?|yrs?)/)
    if (yearsMatch) {
      const years = parseInt(yearsMatch[1])
      if (years >= 5) return 'senior'
      if (years <= 2) return 'entry'
    }
    return 'mid'
  }

  function calculateMatchScore(title, description) {
    const skills = ['react', 'javascript', 'typescript', 'node', 'python', 'laravel', 'php', 'mongodb', 'sql', 'tailwind', 'angular', 'vue', 'django', 'flutter', 'kotlin', 'swift', 'java', 'c#', '.net', 'aws', 'azure']
    const text = (title + ' ' + description).toLowerCase()
    let matches = 0
    skills.forEach(skill => { if (text.includes(skill)) matches++ })
    return Math.min(95, 55 + (matches * 4))
  }

  // Extract job ID from Rozee URL
  // Rozee URLs: https://www.rozee.pk/job/detail/1234567-job-title
  function extractJobId(url) {
    // Try to match job ID from URL path
    // Pattern: /job/detail/1234567-title or /job/1234567
    const detailMatch = url.match(/\/job\/detail\/(\d+)/)
    if (detailMatch) return detailMatch[1]

    const jobMatch = url.match(/\/job\/(\d+)/)
    if (jobMatch) return jobMatch[1]

    // Also try query param: ?id=123456
    const idMatch = url.match(/[?&]id=(\d+)/)
    if (idMatch) return idMatch[1]

    return null
  }

  // Extract job title from page
  function extractJobTitle() {
    const titleEl = document.querySelector('.job-title h1') ||
                    document.querySelector('h1.jobtitle') ||
                    document.querySelector('.jobdetail h1') ||
                    document.querySelector('h1')
    return titleEl?.textContent?.trim() || ''
  }

  // Extract company name from page
  function extractCompanyName() {
    const companyEl = document.querySelector('.company-name a') ||
                      document.querySelector('.company-name') ||
                      document.querySelector('.employer-name') ||
                      document.querySelector('.job-company')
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

      // Also try matching by URL without query params
      if (!job) {
        const urlWithoutParams = jobUrl.split('?')[0]
        job = savedJobs.find(j => j.url.split('?')[0] === urlWithoutParams)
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

    // Strategy 2: Find job by Rozee job ID from URL (STRICT matching only)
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

        // Extract Rozee job ID from current job URL
        const currentJobRozeeId = extractJobId(job.url)
        const jobUrl = job.url?.split('?')[0] || ''

        console.log('JobHunt AI: Looking for job with Rozee ID:', currentJobRozeeId)

        // STRICT matching - only by Rozee job ID or exact URL
        let matchingJob = null
        let matchMethod = ''

        // Priority 1: Match by Rozee job ID in URL (most reliable)
        if (currentJobRozeeId) {
          matchingJob = jobs.find(j => {
            const savedJobRozeeId = extractJobId(j.url)
            return savedJobRozeeId && savedJobRozeeId === currentJobRozeeId
          })
          if (matchingJob) matchMethod = 'Rozee Job ID'
        }

        // Priority 2: Match by exact URL (without params)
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
          }
        }

        if (matchingJob) {
          console.log('JobHunt AI: Found matching job via', matchMethod)

          const safeUpdates = { status: 'applied' }
          if (status === 'applied') {
            safeUpdates.applied_date = new Date().toISOString()
          }

          const updateResponse = await fetch(`${config.url}/rest/v1/jobs?id=eq.${matchingJob.id}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify(safeUpdates)
          })

          if (updateResponse.ok) {
            const data = await updateResponse.json()
            if (data && data.length > 0) {
              console.log('JobHunt AI: Successfully updated job:', data[0].title)
              return true
            }
          }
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

    // Find appropriate container on Rozee.pk job page
    const buttonContainer = document.querySelector('.job-title')?.parentElement ||
                            document.querySelector('.job-header') ||
                            document.querySelector('.jobdetail-header') ||
                            document.querySelector('.job-actions') ||
                            document.querySelector('.apply-btn')?.parentElement ||
                            document.querySelector('h1')?.parentElement

    if (!buttonContainer) {
      console.log('JobHunt AI: Could not find button container on Rozee.pk')
      return
    }

    const saveBtn = document.createElement('button')
    saveBtn.className = 'jobhunt-save-btn'
    saveBtn.style.marginTop = '10px'
    saveBtn.style.marginLeft = '10px'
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

      // Extract job ID from URL for better matching
      const currentJobId = extractJobId(jobUrl)
      const urlWithoutParams = jobUrl.split('?')[0]

      // Find job by multiple methods
      const jobIndex = savedJobs.findIndex(j => {
        if (j.url === jobUrl) return true
        if (currentJobId && extractJobId(j.url) === currentJobId) return true
        if (j.url.split('?')[0] === urlWithoutParams) return true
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
        // Job not saved yet - save it as applied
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

  // Mark job as applied using STORED job details (from click time)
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

      // Find job using stored details
      const jobIndex = savedJobs.findIndex(j => {
        // Match by job ID (most reliable)
        if (jobDetails.jobId && extractJobId(j.url) === jobDetails.jobId) return true
        // Match by exact URL
        if (j.url === jobDetails.url) return true
        // Match by title AND company
        const titleMatch = j.title?.toLowerCase().includes(jobDetails.title?.toLowerCase()?.substring(0, 20)) ||
                          jobDetails.title?.toLowerCase().includes(j.title?.toLowerCase()?.substring(0, 20))
        const companyMatch = j.company?.toLowerCase().includes(jobDetails.company?.toLowerCase()?.substring(0, 10)) ||
                            jobDetails.company?.toLowerCase().includes(j.company?.toLowerCase()?.substring(0, 10))
        if (titleMatch && companyMatch) return true
        return false
      })

      if (jobIndex !== -1) {
        savedJobs[jobIndex].status = 'applied'
        savedJobs[jobIndex].applied_date = new Date().toISOString()

        const supabaseUpdated = await updateSupabaseJobStatus(savedJobs[jobIndex], authUser.id, 'applied')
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
        // Job not saved - create new entry
        const newJob = {
          title: jobDetails.title || 'Unknown Position',
          company: jobDetails.company || 'Unknown Company',
          url: jobDetails.url,
          source: 'rozee',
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
    let hasTriggeredApply = false
    let lastApplyUrl = ''
    let applyButtonClicked = false
    let applyClickTime = 0
    let pendingApplyJob = null

    // Track when Apply button is clicked
    document.addEventListener('click', (e) => {
      const button = e.target.closest('button, a, input[type="submit"]')
      if (!button) return

      const buttonText = button.textContent?.toLowerCase() || ''
      const buttonId = button.id?.toLowerCase() || ''
      const buttonClass = button.className?.toLowerCase() || ''
      const buttonValue = button.value?.toLowerCase() || ''

      const isApplyButton =
        buttonText.includes('apply') ||
        buttonId.includes('apply') ||
        buttonClass.includes('apply') ||
        buttonValue.includes('apply') ||
        buttonText.includes('submit application') ||
        buttonText.includes('easy apply')

      if (isApplyButton && !hasTriggeredApply) {
        const currentUrl = window.location.href
        const jobId = extractJobId(currentUrl)
        const jobTitle = extractJobTitle()
        const jobCompany = extractCompanyName()

        pendingApplyJob = {
          url: currentUrl,
          jobId: jobId,
          title: jobTitle,
          company: jobCompany,
          clickTime: Date.now()
        }

        console.log('JobHunt AI: Apply button clicked - stored job details:', pendingApplyJob)
        applyButtonClicked = true
        applyClickTime = Date.now()
      }
    }, true)

    // Detect success via DOM mutations
    const modalObserver = new MutationObserver((mutations) => {
      if (hasTriggeredApply && lastApplyUrl === pendingApplyJob?.url) return

      for (const mutation of mutations) {
        // Check for success messages in new nodes
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue

          const text = node.textContent?.toLowerCase() || ''

          // Check for Rozee.pk specific success messages
          if ((text.includes('application submitted') && text.length < 500) ||
              (text.includes('successfully applied') && text.length < 500) ||
              (text.includes('application sent') && text.length < 500) ||
              (text.includes('thank you for applying') && text.length < 500) ||
              (text.includes('thanks for applying') && text.length < 500) ||
              (text.includes('application received') && text.length < 500) ||
              (text.includes('we have received your application') && text.length < 500) ||
              (text.includes('application complete') && text.length < 500) ||
              (text.includes('you have applied') && text.length < 500)) {
            console.log('JobHunt AI: Rozee.pk application SUCCESS detected!')
            if (pendingApplyJob) {
              hasTriggeredApply = true
              lastApplyUrl = pendingApplyJob.url
              applyButtonClicked = false
              markJobAsAppliedWithDetails(pendingApplyJob)
              setTimeout(() => { hasTriggeredApply = false; pendingApplyJob = null }, 30000)
            }
            return
          }
        }
      }
    })

    modalObserver.observe(document.body, { childList: true, subtree: true, attributes: true })
    console.log('JobHunt AI: Rozee.pk auto-apply detection enabled')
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
    // Wait for page to fully load
    setTimeout(() => {
      safeInjectButtons()
      setupApplyDetection()
    }, 2000)

    // Re-check when URL changes (SPA navigation)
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
