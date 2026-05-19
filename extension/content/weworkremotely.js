// JobHunt AI - We Work Remotely Content Script

(function() {
  'use strict'

  if (window.jobHuntWWRInjected) return
  window.jobHuntWWRInjected = true

  console.log('JobHunt AI: We Work Remotely script loaded')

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

      const tokenParts = authUser.access_token.split('.')
      if (tokenParts.length !== 3) {
        return { valid: false, reason: 'invalid_token' }
      }

      const payload = JSON.parse(atob(tokenParts[1]))
      const expiry = payload.exp * 1000
      const now = Date.now()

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
      // We Work Remotely job detail page selectors
      const titleEl = document.querySelector('.listing-header-container h1') ||
                      document.querySelector('h1.listing-title') ||
                      document.querySelector('.job-title') ||
                      document.querySelector('h1')

      const companyEl = document.querySelector('.listing-header-container h2') ||
                        document.querySelector('.company-name') ||
                        document.querySelector('h2 a') ||
                        document.querySelector('.company')

      const descriptionEl = document.querySelector('.listing-container') ||
                            document.querySelector('.job-description') ||
                            document.querySelector('.listing-content')

      const categoryEl = document.querySelector('.listing-tag') ||
                         document.querySelector('.category') ||
                         document.querySelector('.job-category')

      const regionEl = document.querySelector('.region') ||
                       document.querySelector('.location') ||
                       document.querySelector('[data-region]')

      const title = titleEl?.textContent?.trim() || ''
      const company = companyEl?.textContent?.trim() || ''
      const description = descriptionEl?.textContent?.trim() || ''
      const category = categoryEl?.textContent?.trim() || ''
      const region = regionEl?.textContent?.trim() || 'Worldwide'

      // Extract salary if present in description
      let salaryMin = null
      let salaryMax = null
      const salaryMatch = description.match(/\$?([\d,]+)(?:k)?(?:\s*[-–]\s*\$?([\d,]+))?(?:k)?\s*(?:\/\s*(?:year|yr|annually))?/i)
      if (salaryMatch) {
        salaryMin = parseInt(salaryMatch[1].replace(/,/g, ''))
        salaryMax = salaryMatch[2] ? parseInt(salaryMatch[2].replace(/,/g, '')) : null
        if (salaryMin && salaryMin < 1000) salaryMin *= 1000
        if (salaryMax && salaryMax < 1000) salaryMax *= 1000
      }

      // Detect job type from category
      let jobType = 'remote' // WWR is all remote
      if (category.toLowerCase().includes('part-time') || description.toLowerCase().includes('part-time')) {
        jobType = 'remote' // Still remote, just part-time
      }

      return {
        title,
        company,
        location: region || 'Remote',
        description: description.substring(0, 2000),
        job_type: jobType,
        salary_min: salaryMin,
        salary_max: salaryMax,
        url: window.location.href,
        source: 'weworkremotely',
        category: category,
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
    if (text.includes('senior') || text.includes('lead') || text.includes('principal') || text.includes('staff') || text.includes('director')) return 'senior'
    if (text.includes('junior') || text.includes('entry') || text.includes('intern') || text.includes('graduate')) return 'entry'
    return 'mid'
  }

  function calculateMatchScore(title, description) {
    const skills = ['react', 'javascript', 'typescript', 'node', 'python', 'ruby', 'rails', 'laravel', 'php', 'mongodb', 'sql', 'tailwind', 'vue', 'angular', 'golang', 'aws', 'docker', 'kubernetes']
    const text = (title + ' ' + description).toLowerCase()
    let matches = 0
    skills.forEach(skill => { if (text.includes(skill)) matches++ })
    return Math.min(95, 55 + (matches * 4))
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

      const job = savedJobs.find(j => j.url === jobUrl || j.url.includes(jobUrl.split('?')[0]))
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

  // Save to organization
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

      let orgSaved = false
      if (organizationId && supabaseJob?.id) {
        const orgResult = await saveToOrganization(supabaseJob.id, organizationId, userId)
        orgSaved = !!orgResult
      }

      // Only save locally AFTER Supabase success
      savedJobs.unshift(supabaseJob)
      await chrome.storage.local.set({ [storageKey]: savedJobs })

      // ALSO save to universal key for dashboard sync (no userId dependency)
      const universalKey = 'jobHuntAI_savedJobs'
      const universalResult = await chrome.storage.local.get(universalKey)
      const universalJobs = universalResult[universalKey] || []
      const existsInUniversal = universalJobs.some(j => j.url === supabaseJob.url)
      if (!existsInUniversal) {
        universalJobs.unshift({ ...supabaseJob, savedAt: new Date().toISOString() })
        await chrome.storage.local.set({ [universalKey]: universalJobs })
      }

      try {
        chrome.runtime.sendMessage({
          action: 'jobSaved',
          job: supabaseJob,
          userId,
          savedToSupabase: true,
          sharedToOrg: orgSaved
        })
      } catch (e) {}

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
      return
    }
    if (existingBtn) existingBtn.remove()

    const floatingBtn = document.createElement('button')
    floatingBtn.className = 'jobhunt-floating-btn'
    floatingBtn.dataset.jobUrl = window.location.href

    const { saved, status } = await checkIfJobSaved(window.location.href)

    if (saved) {
      floatingBtn.classList.add('saved')
      floatingBtn.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
      `
      floatingBtn.title = status === 'applied' ? 'Already Applied' : 'Already Saved'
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

  async function injectSaveButton() {
    const existingBtn = document.querySelector('.jobhunt-save-btn')
    if (existingBtn && existingBtn.dataset.jobUrl === window.location.href) {
      return
    }
    if (existingBtn) existingBtn.remove()

    // Find container - WWR specific
    const buttonContainer = document.querySelector('.listing-header-container') ||
                            document.querySelector('.job-header') ||
                            document.querySelector('h1')?.parentElement

    if (!buttonContainer) return

    const saveBtn = document.createElement('button')
    saveBtn.className = 'jobhunt-save-btn'
    saveBtn.style.marginTop = '15px'
    saveBtn.dataset.jobUrl = window.location.href

    const { saved, status } = await checkIfJobSaved(window.location.href)

    if (saved) {
      saveBtn.classList.add('saved')
      saveBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
        <span>${status === 'applied' ? 'Applied ✓' : 'Saved ✓'}</span>
      `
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

  // Add save buttons to job listings on the main page
  function injectSaveButtonsToListings() {
    const jobListings = document.querySelectorAll('li.feature:not(.jobhunt-processed), section.jobs article:not(.jobhunt-processed)')

    jobListings.forEach(listing => {
      listing.classList.add('jobhunt-processed')

      const linkEl = listing.querySelector('a[href*="/remote-jobs/"]')
      if (!linkEl) return

      const saveBtn = document.createElement('button')
      saveBtn.className = 'jobhunt-listing-save-btn'
      saveBtn.style.cssText = `
        background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
        color: white;
        border: none;
        padding: 4px 10px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
        margin-left: 8px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        position: absolute;
        right: 10px;
        top: 50%;
        transform: translateY(-50%);
      `
      saveBtn.innerHTML = `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
        </svg>
        Save
      `

      // Make listing position relative for absolute positioning
      listing.style.position = 'relative'

      saveBtn.addEventListener('click', async (e) => {
        e.preventDefault()
        e.stopPropagation()

        const authUser = await getAuthUser()
        if (!authUser) {
          showToast('Please login in extension first', 'error')
          return
        }

        const jobUrl = linkEl.href
        const { saved } = await checkIfJobSaved(jobUrl)
        if (saved) {
          showToast('Job already saved!', 'error')
          saveBtn.innerHTML = '✓'
          saveBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
          return
        }

        // Extract basic data from listing
        const titleEl = listing.querySelector('.title') || listing.querySelector('span.title')
        const companyEl = listing.querySelector('.company') || listing.querySelector('span.company')

        const jobData = {
          title: titleEl?.textContent?.trim() || 'Remote Job',
          company: companyEl?.textContent?.trim() || 'Unknown Company',
          location: 'Remote',
          url: jobUrl,
          source: 'weworkremotely',
          job_type: 'remote',
          experience_level: 'mid',
          match_score: 70
        }

        const success = await saveJob(jobData, authUser.id)
        if (success) {
          saveBtn.innerHTML = '✓'
          saveBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
        }
      })

      listing.appendChild(saveBtn)
    })
  }

  let isInjecting = false

  async function safeInjectButtons() {
    if (isInjecting) return
    isInjecting = true
    try {
      // Check if we're on a job detail page
      if (window.location.pathname.includes('/remote-jobs/') && !window.location.pathname.endsWith('/remote-jobs/')) {
        await injectSaveButton()
        await injectFloatingButton()
      } else {
        // On listings page
        injectSaveButtonsToListings()
        await injectFloatingButton()
      }
    } finally {
      isInjecting = false
    }
  }

  function init() {
    setTimeout(() => {
      safeInjectButtons()
    }, 2000)

    let lastUrl = window.location.href
    setInterval(() => {
      if (window.location.href !== lastUrl) {
        lastUrl = window.location.href
        setTimeout(safeInjectButtons, 1000)
      }
    }, 1000)

    // Watch for dynamically loaded job listings
    const observer = new MutationObserver(() => {
      injectSaveButtonsToListings()
    })
    observer.observe(document.body, { childList: true, subtree: true })
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'triggerSave') {
      const jobData = extractJobData()
      if (jobData && jobData.title) {
        saveJob(jobData, message.userId, message.organizationId)
      } else {
        showToast('Could not extract job details', 'error')
      }
    }
  })

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
