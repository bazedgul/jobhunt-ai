// JobHunt AI - Freelancer.com Content Script

(function() {
  'use strict'

  if (window.jobHuntFreelancerInjected) return
  window.jobHuntFreelancerInjected = true

  console.log('JobHunt AI: Freelancer.com script loaded')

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
      console.log('JobHunt AI: Extracting job data from Freelancer...')

      // Freelancer uses Angular, so classes can be dynamic
      // Try multiple selector strategies

      // Strategy 1: Look for common project detail page elements
      let title = ''
      let description = ''
      let budget = ''
      let skills = []
      let clientName = ''

      // Title - try multiple selectors
      const titleSelectors = [
        'h1',
        '.project-title',
        '[data-project-title]',
        '.PageProjectViewLogout-header h1',
        '.ProjectViewDetails-header h1',
        'app-project-view-header h1',
        '.fl-heading'
      ]

      for (const sel of titleSelectors) {
        const el = document.querySelector(sel)
        if (el && el.textContent.trim().length > 5) {
          title = el.textContent.trim()
          console.log('JobHunt AI: Found title with selector:', sel, title)
          break
        }
      }

      // Description
      const descSelectors = [
        '.project-description',
        '.ProjectDescription',
        '[data-description]',
        '.PageProjectViewLogout-detail',
        '.ProjectViewDetails-detail',
        'app-project-view-description',
        '.fl-text'
      ]

      for (const sel of descSelectors) {
        const el = document.querySelector(sel)
        if (el && el.textContent.trim().length > 20) {
          description = el.textContent.trim()
          break
        }
      }

      // If no description found, try to get from main content area
      if (!description) {
        const mainContent = document.querySelector('main') || document.querySelector('.main-content') || document.querySelector('#main')
        if (mainContent) {
          const paragraphs = mainContent.querySelectorAll('p')
          const texts = []
          paragraphs.forEach(p => {
            if (p.textContent.trim().length > 50) {
              texts.push(p.textContent.trim())
            }
          })
          description = texts.slice(0, 3).join(' ')
        }
      }

      // Budget
      const budgetSelectors = [
        '.Budget',
        '.project-budget',
        '[data-budget]',
        '.PageProjectViewLogout-header-byLine',
        '.ProjectViewDetails-budget',
        'app-project-budget'
      ]

      for (const sel of budgetSelectors) {
        const el = document.querySelector(sel)
        if (el) {
          budget = el.textContent.trim()
          break
        }
      }

      // Also look for budget in text that contains $ and USD
      if (!budget) {
        const allText = document.body.innerText
        const budgetMatch = allText.match(/\$[\d,]+(?:\s*-\s*\$[\d,]+)?\s*(?:USD|AUD|EUR|GBP)?/i)
        if (budgetMatch) {
          budget = budgetMatch[0]
        }
      }

      // Skills
      const skillSelectors = [
        '.skill-tag',
        '.PageProjectViewLogout-detail-tags a',
        '.ProjectViewDetails-skills a',
        'app-skill-tag',
        '[data-skill]',
        '.fl-skill'
      ]

      for (const sel of skillSelectors) {
        const els = document.querySelectorAll(sel)
        if (els.length > 0) {
          els.forEach(el => {
            const skill = el.textContent.trim()
            if (skill && skill.length < 50) skills.push(skill)
          })
          break
        }
      }

      // Client name
      const clientSelectors = [
        '.employer-name',
        '.PageProjectViewLogout-header-employer a',
        '.ProjectViewDetails-employer',
        'app-employer-badge',
        '[data-employer]'
      ]

      for (const sel of clientSelectors) {
        const el = document.querySelector(sel)
        if (el) {
          clientName = el.textContent.trim()
          break
        }
      }

      // Parse budget
      let salaryMin = null
      let salaryMax = null

      const rangeMatch = budget.match(/\$?([\d,]+)\s*[-–]\s*\$?([\d,]+)/i)
      const singleMatch = budget.match(/\$?([\d,]+)/i)

      if (rangeMatch) {
        salaryMin = parseInt(rangeMatch[1].replace(/,/g, ''))
        salaryMax = parseInt(rangeMatch[2].replace(/,/g, ''))
      } else if (singleMatch) {
        salaryMin = parseInt(singleMatch[1].replace(/,/g, ''))
        salaryMax = salaryMin
      }

      // Extract project ID from URL
      const projectIdMatch = window.location.pathname.match(/\/projects\/[^/]+\/([^/]+)/i) ||
                            window.location.pathname.match(/\/projects\/(\d+)/i)
      const projectId = projectIdMatch ? projectIdMatch[1] : null

      const jobData = {
        title: title || document.title.split(' - ')[0] || 'Freelancer Project',
        company: clientName || 'Freelancer Client',
        location: 'Remote',
        description: description.substring(0, 2000) || 'No description available',
        job_type: 'remote',
        salary_min: salaryMin,
        salary_max: salaryMax,
        url: window.location.href,
        source: 'freelancer',
        platform_job_id: projectId,
        skills_required: skills,
        experience_level: detectExperienceLevel(title, description),
        match_score: calculateMatchScore(title, description, skills)
      }

      console.log('JobHunt AI: Extracted job data:', jobData)
      return jobData
    } catch (error) {
      console.error('JobHunt AI: Error extracting job data', error)
      return null
    }
  }

  function detectExperienceLevel(title, description) {
    const text = (title + ' ' + description).toLowerCase()
    if (text.includes('expert') || text.includes('senior') || text.includes('lead') || text.includes('10+ years')) return 'senior'
    if (text.includes('junior') || text.includes('entry') || text.includes('beginner')) return 'entry'
    return 'mid'
  }

  function calculateMatchScore(title, description, skills = []) {
    const userSkills = ['react', 'javascript', 'typescript', 'node', 'python', 'laravel', 'php', 'mongodb', 'sql', 'tailwind', 'vue', 'angular', 'next', 'express', 'web scraping', 'scraping']
    const text = (title + ' ' + description + ' ' + skills.join(' ')).toLowerCase()
    let matches = 0
    userSkills.forEach(skill => { if (text.includes(skill)) matches++ })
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

  function createFloatingButton() {
    const existingBtn = document.querySelector('.jobhunt-floating-btn')
    if (existingBtn) existingBtn.remove()

    const floatingBtn = document.createElement('button')
    floatingBtn.className = 'jobhunt-floating-btn'
    floatingBtn.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
      z-index: 999999;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s ease;
    `
    floatingBtn.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
        <polyline points="17 21 17 13 7 13 7 21"/>
        <polyline points="7 3 7 8 15 8"/>
      </svg>
    `
    floatingBtn.title = 'Save to JobHunt AI'

    floatingBtn.addEventListener('mouseenter', () => {
      floatingBtn.style.transform = 'scale(1.1)'
    })
    floatingBtn.addEventListener('mouseleave', () => {
      floatingBtn.style.transform = 'scale(1)'
    })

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

      const jobData = extractJobData()
      if (jobData && jobData.title && jobData.title !== 'Freelancer Project') {
        const { saved } = await checkIfJobSaved(jobData.url)
        if (saved) {
          showToast('Job already saved!', 'error')
          floatingBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
          floatingBtn.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          `
          return
        }

        const success = await saveJob(jobData, authUser.id)
        if (success) {
          floatingBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
          floatingBtn.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          `
        }
      } else {
        showToast('Wait for page to load or navigate to a project', 'error')
      }
    })

    document.body.appendChild(floatingBtn)
    console.log('JobHunt AI: Floating button injected')
  }

  // Check if we're on a project page
  function isProjectPage() {
    const url = window.location.href
    return url.includes('/projects/') || url.includes('/job/')
  }

  function init() {
    console.log('JobHunt AI: Initializing Freelancer script...')

    // Wait for page to load since Freelancer is SPA
    const checkAndInject = () => {
      if (isProjectPage()) {
        createFloatingButton()
      }
    }

    // Initial check after delay
    setTimeout(checkAndInject, 2000)
    setTimeout(checkAndInject, 4000)
    setTimeout(checkAndInject, 6000)

    // Watch for URL changes (SPA navigation)
    let lastUrl = window.location.href
    const observer = new MutationObserver(() => {
      if (window.location.href !== lastUrl) {
        lastUrl = window.location.href
        console.log('JobHunt AI: URL changed to', lastUrl)
        setTimeout(checkAndInject, 1500)
      }
    })

    observer.observe(document.body, { childList: true, subtree: true })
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
  })

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
