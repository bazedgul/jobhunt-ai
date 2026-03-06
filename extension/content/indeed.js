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
    // Indeed job URLs: /viewjob?jk=abc123 or /rc/clk?jk=abc123
    const match = url.match(/[?&]jk=([a-zA-Z0-9]+)/)
    if (match) return match[1]
    // Also try to get from path: /jobs/software-engineer-abc123
    const pathMatch = url.match(/\/jobs\/[^/]+-([a-f0-9]{16})/)
    return pathMatch ? pathMatch[1] : null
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
      const result = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey', 'authUser'])
      return { url: result.supabaseUrl, key: result.supabaseAnonKey, token: result.authUser?.access_token }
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

  async function saveJob(jobData, userId = null) {
    if (!isExtensionValid()) {
      showToast('Please refresh page and try again', 'error')
      return false
    }

    try {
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

      const storageKey = `savedJobs_${userId}`
      const result = await chrome.storage.local.get(storageKey)
      const savedJobs = result[storageKey] || []

      const exists = savedJobs.some(j => j.url === jobData.url)
      if (exists) {
        showToast('Job already saved!', 'error')
        return false
      }

      const newJob = { ...jobData, user_id: userId, status: 'saved', created_at: new Date().toISOString() }

      // Save to Supabase first
      const supabaseJob = await saveToSupabase(newJob, userId)
      const finalJob = supabaseJob || { ...newJob, id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9) }

      savedJobs.unshift(finalJob)
      await chrome.storage.local.set({ [storageKey]: savedJobs })

      try {
        chrome.runtime.sendMessage({ action: 'jobSaved', job: finalJob, userId, savedToSupabase: !!supabaseJob })
      } catch (e) {}

      showToast(supabaseJob ? 'Job saved & synced!' : 'Job saved!', 'success')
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

  function setupApplyDetection() {
    const applyButtonSelectors = [
      '#indeedApplyButton',
      '[data-testid="indeedApplyButton"]',
      '.jobsearch-IndeedApplyButton',
      'button[id*="apply"]',
      'button[class*="apply"]',
      'a[href*="apply"]'
    ]

    function handleApplyClick(e) {
      const button = e.target.closest('button, a')
      if (!button) return

      const buttonText = button.textContent?.toLowerCase() || ''
      const buttonId = button.id?.toLowerCase() || ''
      const buttonClass = button.className?.toLowerCase() || ''

      const isApplyButton =
        buttonText.includes('apply') ||
        buttonId.includes('apply') ||
        buttonClass.includes('apply')

      if (isApplyButton) {
        console.log('JobHunt AI: Indeed Apply button clicked!')
        setTimeout(() => {
          markJobAsApplied(window.location.href)
        }, 1500)
      }
    }

    document.addEventListener('click', handleApplyClick, true)

    // Observe for Indeed's apply confirmation
    const modalObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        const text = document.body.textContent?.toLowerCase() || ''
        if (text.includes('application submitted') ||
            text.includes('your application has been sent') ||
            text.includes('successfully applied')) {
          console.log('JobHunt AI: Indeed application submitted!')
          markJobAsApplied(window.location.href)
        }
      }
    })

    modalObserver.observe(document.body, { childList: true, subtree: true })
    console.log('JobHunt AI: Indeed auto-apply detection enabled')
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
