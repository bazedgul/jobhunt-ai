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
      const result = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey', 'authUser'])
      return {
        url: result.supabaseUrl,
        key: result.supabaseAnonKey,
        token: result.authUser?.access_token
      }
    } catch (e) {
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

  async function saveJob(jobData, userId = null) {
    // Check extension context first
    if (!isExtensionValid()) {
      showToast('Please refresh page and try again', 'error')
      return false
    }

    try {
      // Get auth user if not provided
      let authUser = null
      if (!userId) {
        authUser = await getAuthUser()
        if (!authUser) {
          showToast('Please login in extension first', 'error')
          return false
        }
        userId = authUser.id
      } else {
        authUser = await getAuthUser()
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

      // 1. Save to Supabase FIRST (source of truth)
      const supabaseJob = await saveToSupabase(newJob, userId)

      // Use Supabase ID if available, otherwise generate local ID
      const finalJob = supabaseJob || {
        ...newJob,
        id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9)
      }

      // 2. Cache in local storage
      savedJobs.unshift(finalJob)
      await chrome.storage.local.set({ [storageKey]: savedJobs })

      // 3. Notify background script and dashboard
      try {
        chrome.runtime.sendMessage({
          action: 'jobSaved',
          job: finalJob,
          userId,
          savedToSupabase: !!supabaseJob
        })
      } catch (e) {
        // Ignore messaging errors
      }

      showToast(supabaseJob ? 'Job saved & synced!' : 'Job saved locally!', 'success')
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
      }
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

      // Find job by URL
      const jobIndex = savedJobs.findIndex(j => j.url === jobUrl || jobUrl.includes(j.url) || j.url.includes(jobUrl.split('?')[0]))

      if (jobIndex !== -1) {
        // Job exists, update status
        savedJobs[jobIndex].status = 'applied'
        savedJobs[jobIndex].applied_date = new Date().toISOString()
        await chrome.storage.local.set({ [storageKey]: savedJobs })

        // Notify background
        try {
          chrome.runtime.sendMessage({
            action: 'jobApplied',
            job: savedJobs[jobIndex],
            userId: authUser.id
          })
        } catch (e) {}

        showToast('Marked as Applied! ✓', 'success')
        return true
      } else {
        // Job not saved yet, save it as applied
        const jobData = extractJobData()
        if (jobData && jobData.title) {
          const newJob = {
            ...jobData,
            id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
            user_id: authUser.id,
            status: 'applied',
            applied_date: new Date().toISOString(),
            created_at: new Date().toISOString()
          }

          savedJobs.unshift(newJob)
          await chrome.storage.local.set({ [storageKey]: savedJobs })

          try {
            chrome.runtime.sendMessage({ action: 'jobApplied', job: newJob, userId: authUser.id })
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

  // Detect Apply button clicks
  function setupApplyDetection() {
    // LinkedIn Apply button selectors
    const applyButtonSelectors = [
      '.jobs-apply-button',
      '.jobs-apply-button--top-card',
      '[data-job-apply-button]',
      'button[aria-label*="Apply"]',
      'button[aria-label*="Easy Apply"]',
      '.jobs-s-apply button',
      '.job-details-jobs-unified-top-card__container button'
    ]

    // Click handler for apply buttons
    function handleApplyClick(e) {
      const button = e.target.closest('button')
      if (!button) return

      const buttonText = button.textContent?.toLowerCase() || ''
      const ariaLabel = button.getAttribute('aria-label')?.toLowerCase() || ''

      // Check if it's an apply button
      const isApplyButton =
        buttonText.includes('apply') ||
        buttonText.includes('easy apply') ||
        ariaLabel.includes('apply')

      if (isApplyButton) {
        console.log('JobHunt AI: Apply button clicked!')

        // Wait a moment for the modal to potentially open
        setTimeout(() => {
          markJobAsApplied(window.location.href)
        }, 1000)
      }
    }

    // Add click listener to document
    document.addEventListener('click', handleApplyClick, true)

    // Also observe for modal submissions (Easy Apply flow)
    const modalObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check for success messages in Easy Apply modal
            const successIndicators = node.querySelectorAll?.('[class*="success"], [class*="submitted"], [aria-label*="submitted"]') || []
            const text = node.textContent?.toLowerCase() || ''

            if (text.includes('application submitted') ||
                text.includes('application sent') ||
                text.includes('you applied') ||
                successIndicators.length > 0) {
              console.log('JobHunt AI: Application submitted detected!')
              markJobAsApplied(window.location.href)
            }
          }
        }
      }
    })

    modalObserver.observe(document.body, {
      childList: true,
      subtree: true
    })

    console.log('JobHunt AI: Auto-apply detection enabled')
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
        saveJob(jobData, message.userId)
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
