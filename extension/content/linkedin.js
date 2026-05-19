// JobHunt AI - LinkedIn Content Script

(function() {
  'use strict'

  if (window.jobHuntLinkedInInjected) return
  window.jobHuntLinkedInInjected = true

  console.log('JobHunt AI: LinkedIn script loaded')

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
      const titleEl = document.querySelector('.job-details-jobs-unified-top-card__job-title h1') ||
                      document.querySelector('.jobs-unified-top-card__job-title') ||
                      document.querySelector('.t-24.t-bold') ||
                      document.querySelector('h1')

      const companyEl = document.querySelector('.job-details-jobs-unified-top-card__company-name a') ||
                        document.querySelector('.jobs-unified-top-card__company-name a') ||
                        document.querySelector('.jobs-unified-top-card__company-name') ||
                        document.querySelector('[data-tracking-control-name="public_jobs_topcard-org-name"]')

      const locationEl = document.querySelector('.job-details-jobs-unified-top-card__bullet') ||
                         document.querySelector('.jobs-unified-top-card__bullet') ||
                         document.querySelector('.jobs-unified-top-card__subtitle-primary-grouping .t-black--light')

      const descriptionEl = document.querySelector('.jobs-description__content') ||
                            document.querySelector('.jobs-box__html-content') ||
                            document.querySelector('.description__text')

      const workplaceEl = document.querySelector('.job-details-jobs-unified-top-card__workplace-type') ||
                          document.querySelector('.jobs-unified-top-card__workplace-type')

      const salaryEl = document.querySelector('[class*="salary"]') ||
                       document.querySelector('[class*="compensation"]')

      const title = titleEl?.textContent?.trim() || ''
      const company = companyEl?.textContent?.trim() || ''
      const location = locationEl?.textContent?.trim() || ''
      const description = descriptionEl?.textContent?.trim() || ''
      const workplace = workplaceEl?.textContent?.trim()?.toLowerCase() || ''
      const salary = salaryEl?.textContent?.trim() || ''

      let jobType = 'onsite'
      if (workplace.includes('remote') || location.toLowerCase().includes('remote')) jobType = 'remote'
      else if (workplace.includes('hybrid')) jobType = 'hybrid'

      let salaryMin = null
      let salaryMax = null
      if (salary) {
        const salaryMatch = salary.match(/\$?([\d,]+)(?:K?)(?:\s*[-–]\s*\$?([\d,]+))?/i)
        if (salaryMatch) {
          salaryMin = parseInt(salaryMatch[1].replace(/,/g, '')) || null
          salaryMax = salaryMatch[2] ? parseInt(salaryMatch[2].replace(/,/g, '')) : salaryMin
          if (salaryMin && salaryMin < 1000) salaryMin *= 1000
          if (salaryMax && salaryMax < 1000) salaryMax *= 1000
        }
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
        source: 'linkedin',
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
    if (text.includes('senior') || text.includes('lead') || text.includes('principal') || text.includes('staff')) {
      return 'senior'
    }
    if (text.includes('junior') || text.includes('entry') || text.includes('associate') || text.includes('graduate')) {
      return 'entry'
    }
    return 'mid'
  }

  function calculateMatchScore(title, description) {
    const skills = ['react', 'javascript', 'typescript', 'node', 'python', 'laravel', 'php', 'mongodb', 'sql', 'tailwind', 'css', 'html']
    const text = (title + ' ' + description).toLowerCase()
    let matches = 0
    skills.forEach(skill => {
      if (text.includes(skill)) matches++
    })
    return Math.min(95, 55 + (matches * 4))
  }

  // Get Supabase config from extension storage
  async function getSupabaseConfig() {
    try {
      const result = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey', 'authUser', 'selectedOrganization'])
      return {
        url: result.supabaseUrl,
        key: result.supabaseAnonKey,
        token: result.authUser?.access_token,
        organizationId: result.selectedOrganization || null
      }
    } catch (e) {
      return null
    }
  }

  // Save job to organization_shared_jobs table
  async function saveToOrganization(jobId, orgId, userId, teamNotes = null) {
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
          shared_by: userId,
          team_notes: teamNotes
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

  // Save job to Supabase directly
  async function saveToSupabase(job, userId) {
    const config = await getSupabaseConfig()
    if (!config?.url || !config?.token) {
      console.log('Supabase not configured, saving locally only')
      return null
    }

    try {
      const response = await fetch(`${config.url}/rest/v1/jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.token}`,
          'apikey': config.key,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          ...job,
          user_id: userId
        })
      })

      if (response.ok) {
        const data = await response.json()
        return data[0] // Return the created job with Supabase ID
      }
      return null
    } catch (e) {
      console.error('Supabase save error:', e)
      return null
    }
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

    // Strategy 2: Find job by LinkedIn job ID from URL (STRICT matching only)
    try {
      // First, get all user's jobs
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

        // Extract LinkedIn job ID from current job URL
        const currentJobLinkedInId = extractJobId(job.url)
        const jobUrl = job.url?.split('?')[0] || ''

        console.log('JobHunt AI: Looking for job with LinkedIn ID:', currentJobLinkedInId)
        console.log('JobHunt AI: Current job details:', {
          title: job.title,
          company: job.company,
          url: job.url
        })

        // STRICT matching - only by LinkedIn job ID or exact URL
        let matchingJob = null
        let matchMethod = ''

        // Priority 1: Match by LinkedIn job ID in URL (most reliable)
        if (currentJobLinkedInId) {
          matchingJob = jobs.find(j => {
            const savedJobLinkedInId = extractJobId(j.url)
            return savedJobLinkedInId && savedJobLinkedInId === currentJobLinkedInId
          })
          if (matchingJob) matchMethod = 'LinkedIn Job ID'
        }

        // Priority 2: Match by exact URL (without params) - but only if URL has a meaningful path
        // Skip if URL is just domain (e.g., https://linkedin.com/) as that would match any job
        const hasPath = jobUrl && jobUrl.includes('/jobs/')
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

          // Now update by the found ID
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
              console.log('JobHunt AI: Update returned empty array - no rows matched')
            }
          } else {
            const errorText = await updateResponse.text()
            console.error('JobHunt AI: Update failed with error:', errorText)
          }
        } else {
          console.log('JobHunt AI: ✗ No matching job found!')
          console.log('JobHunt AI: Searched for LinkedIn ID:', currentJobLinkedInId)
          console.log('JobHunt AI: Searched for URL:', jobUrl)
          console.log('JobHunt AI: Searched for title:', job.title)
          console.log('JobHunt AI: Searched for company:', job.company)

          // Log all jobs for debugging
          console.log('JobHunt AI: Available jobs in Supabase:')
          jobs.slice(0, 10).forEach((j, i) => {
            console.log(`  ${i+1}. "${j.title}" at "${j.company}" (LinkedIn ID: ${extractJobId(j.url) || 'none'})`)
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
    // Check extension context first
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

      // User-specific storage key
      const storageKey = `savedJobs_${userId}`
      const result = await chrome.storage.local.get(storageKey)
      const savedJobs = result[storageKey] || []

      const exists = savedJobs.some(j => j.url === jobData.url)
      if (exists) {
        showToast('Job already saved!', 'error')
        return false
      }

      // Create job object
      const newJob = {
        ...jobData,
        user_id: userId,
        status: 'saved',
        created_at: new Date().toISOString()
      }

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

      // Notify background script and dashboard
      try {
        chrome.runtime.sendMessage({
          action: 'jobSaved',
          job: supabaseJob,
          userId,
          savedToSupabase: true,
          sharedToOrg: orgSaved,
          organizationId: orgSaved ? organizationId : null
        })
      } catch (e) {
        // Ignore messaging errors
      }

      // Show success toast
      if (orgSaved) {
        showToast('Job saved & shared to team!', 'success')
      } else {
        showToast('Job saved & synced!', 'success')
      }
      return true
    } catch (error) {
      console.error('JobHunt AI: Error saving job', error)
      if (error.message?.includes('Extension context invalidated')) {
        showToast('Please refresh page and try again', 'error')
      } else {
        showToast('Failed to save job', 'error')
      }
      return false
    }
  }

  // Extract job ID from LinkedIn URL
  function extractJobId(url) {
    // LinkedIn job URLs: /jobs/view/1234567890/ or /jobs/view/1234567890?...
    const match = url.match(/\/jobs\/view\/(\d+)/)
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

      // Extract job ID from current URL
      const currentJobId = extractJobId(jobUrl)
      if (!currentJobId) return { saved: false, status: null }

      // Find job by ID match
      const job = savedJobs.find(j => {
        const savedJobId = extractJobId(j.url)
        return savedJobId === currentJobId
      })

      return { saved: !!job, status: job?.status || null, job }
    } catch (e) {
      console.error('checkIfJobSaved error:', e)
      return { saved: false, status: null }
    }
  }

  async function injectSaveButton() {
    // Check if button already exists for this URL
    const existingBtn = document.querySelector('.jobhunt-save-btn')
    if (existingBtn && existingBtn.dataset.jobUrl === window.location.href) {
      return // Button already exists for this job, don't recreate
    }

    // Remove old button if URL changed
    if (existingBtn) existingBtn.remove()

    // Find the Apply button's parent container (most reliable)
    const applyButton = document.querySelector('.jobs-apply-button') ||
                        document.querySelector('.jobs-s-apply button')

    const buttonContainer = applyButton?.parentElement

    if (!buttonContainer) return

    const saveBtn = document.createElement('button')
    saveBtn.className = 'jobhunt-save-btn'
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
    // Remove existing and recreate if URL changed
    const existing = document.querySelector('.jobhunt-floating-btn')
    if (existing) {
      // Check if it's for the same job
      if (existing.dataset.jobUrl === window.location.href) return
      existing.remove()
    }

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

  // Update job status to "applied"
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
        // Method 1: Exact URL match
        if (j.url === jobUrl) return true
        // Method 2: Job ID match (most reliable)
        if (currentJobId && extractJobId(j.url) === currentJobId) return true
        // Method 3: URL without params match
        if (j.url.split('?')[0] === urlWithoutParams) return true
        // Method 4: URL contains check
        if (jobUrl.includes(j.url.split('?')[0]) || j.url.includes(urlWithoutParams)) return true
        return false
      })

      if (jobIndex !== -1) {
        // Job exists, update status
        savedJobs[jobIndex].status = 'applied'
        savedJobs[jobIndex].applied_date = new Date().toISOString()

        // Update Supabase first
        const supabaseUpdated = await updateSupabaseJobStatus(savedJobs[jobIndex], authUser.id, 'applied')

        // Update local storage
        await chrome.storage.local.set({ [storageKey]: savedJobs })

        // Notify background to refresh dashboard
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
        // Job not saved yet, save it as applied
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

  // Detect successful application submissions (NOT button clicks)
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

          // Check for success indicators
          const successIndicators = node.querySelectorAll?.('[class*="success"], [class*="submitted"], [aria-label*="submitted"]') || []
          const text = node.textContent?.toLowerCase() || ''

          // Only trigger on SUCCESS messages (not on button clicks)
          if ((text.includes('application submitted') && text.length < 300) ||
              (text.includes('application sent') && text.length < 300) ||
              (text.includes('your application was sent') && text.length < 300) ||
              (text.includes('you applied to') && text.length < 200) ||
              (successIndicators.length > 0 && text.includes('appli'))) {
            console.log('JobHunt AI: ✓ LinkedIn application SUCCESS detected!')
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

    modalObserver.observe(document.body, {
      childList: true,
      subtree: true
    })

    console.log('JobHunt AI: Auto-apply detection enabled (success messages only)')
  }

  // Debounce to prevent multiple calls
  let isInjecting = false

  async function safeInjectButton() {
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
      safeInjectButton()
      setupApplyDetection()
    }, 2000)

    // Only check when URL changes (SPA navigation)
    let lastUrl = window.location.href
    const checkUrlChange = () => {
      if (window.location.href !== lastUrl) {
        lastUrl = window.location.href
        if (lastUrl.includes('/jobs/')) {
          setTimeout(safeInjectButton, 1000)
        }
      }
    }

    // Check for URL changes periodically
    setInterval(checkUrlChange, 1000)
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
      // Organization selection changed, will be picked up on next save
      console.log('JobHunt AI: Organization changed to', message.organizationId || 'Personal')
    }
  })

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
