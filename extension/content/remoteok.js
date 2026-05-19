// JobHunt AI - RemoteOK Content Script

(function() {
  'use strict'

  if (window.jobHuntRemoteOKInjected) return
  window.jobHuntRemoteOKInjected = true

  console.log('JobHunt AI: RemoteOK script loaded')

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
    toast.style.cssText = `
      position: fixed;
      bottom: 90px;
      right: 20px;
      background: ${type === 'success' ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'};
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      z-index: 999999;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
      display: flex;
      align-items: center;
      gap: 8px;
      animation: slideIn 0.3s ease;
    `
    toast.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        ${type === 'success'
          ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'
          : '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'
        }
      </svg>
      <span>${message}</span>
    `

    // Add animation styles
    const style = document.createElement('style')
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `
    document.head.appendChild(style)

    document.body.appendChild(toast)

    setTimeout(() => {
      toast.style.opacity = '0'
      toast.style.transform = 'translateX(100px)'
      setTimeout(() => toast.remove(), 300)
    }, 3000)
  }

  function extractJobData() {
    try {
      console.log('JobHunt AI: Extracting job data from RemoteOK...')

      // RemoteOK structure - jobs are in table rows with class "job"
      // When expanded, they show more details

      let title = ''
      let company = ''
      let description = ''
      let salary = ''
      let tags = []
      let jobUrl = window.location.href

      // Check if we're on a specific job page
      const isJobPage = window.location.pathname.includes('/remote-jobs/') &&
                        window.location.pathname.split('/').length > 2

      if (isJobPage) {
        // On a specific job detail page
        const h1 = document.querySelector('h1')
        const h2 = document.querySelector('h2')
        const markdown = document.querySelector('.markdown')
        const tagEls = document.querySelectorAll('.tag')

        title = h1?.textContent?.trim() || ''
        company = h2?.textContent?.trim() || ''
        description = markdown?.textContent?.trim() || ''

        tagEls.forEach(el => {
          const tag = el.textContent?.trim()
          if (tag && !tag.includes('$') && tag.length < 30) {
            tags.push(tag)
          }
        })

        // Look for salary
        const allText = document.body.innerText
        const salaryMatch = allText.match(/\$[\d,]+k?\s*(?:-|to)\s*\$?[\d,]+k?/i) ||
                           allText.match(/\$[\d,]+k?(?:\s*\/\s*(?:year|yr))?/i)
        if (salaryMatch) {
          salary = salaryMatch[0]
        }
      } else {
        // On the main listing page - find expanded job or first job
        const expandedJob = document.querySelector('tr.job.expand') ||
                            document.querySelector('tr.job[data-url]') ||
                            document.querySelector('tr.job')

        if (expandedJob) {
          const companyEl = expandedJob.querySelector('.company h3, .company span, td.company')
          const positionEl = expandedJob.querySelector('.company h2, .position, td.position')
          const tagEls = expandedJob.querySelectorAll('.tag, .tags span')
          const salaryEl = expandedJob.querySelector('.salary, td.salary')
          const urlAttr = expandedJob.getAttribute('data-url')

          title = positionEl?.textContent?.trim() || ''
          company = companyEl?.textContent?.trim() || ''
          salary = salaryEl?.textContent?.trim() || ''

          if (urlAttr) {
            jobUrl = `https://remoteok.com${urlAttr}`
          }

          tagEls.forEach(el => {
            const tag = el.textContent?.trim()
            if (tag && !tag.includes('$') && tag.length < 30) {
              tags.push(tag)
            }
          })

          // Try to get description from expanded content
          const descEl = expandedJob.querySelector('.description, .markdown, td.description')
          description = descEl?.textContent?.trim() || ''
        }
      }

      // Parse salary
      let salaryMin = null
      let salaryMax = null

      if (salary) {
        // Format: "$60k – $80k" or "$120,000"
        const rangeMatch = salary.match(/\$?([\d,]+)k?\s*[-–to]+\s*\$?([\d,]+)k?/i)
        const singleMatch = salary.match(/\$?([\d,]+)k?/i)

        if (rangeMatch) {
          salaryMin = parseInt(rangeMatch[1].replace(/,/g, ''))
          salaryMax = parseInt(rangeMatch[2].replace(/,/g, ''))
          // If values are small, they're in thousands (k)
          if (salaryMin < 1000) salaryMin *= 1000
          if (salaryMax < 1000) salaryMax *= 1000
        } else if (singleMatch) {
          salaryMin = parseInt(singleMatch[1].replace(/,/g, ''))
          if (salaryMin < 1000) salaryMin *= 1000
          salaryMax = salaryMin
        }
      }

      const jobData = {
        title: title || 'Remote Job',
        company: company || 'Remote Company',
        location: 'Remote',
        description: description.substring(0, 2000) || 'Remote position',
        job_type: 'remote',
        salary_min: salaryMin,
        salary_max: salaryMax,
        url: jobUrl,
        source: 'remoteok',
        skills_required: tags,
        experience_level: detectExperienceLevel(title, description),
        match_score: calculateMatchScore(title, description, tags)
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
    if (text.includes('senior') || text.includes('lead') || text.includes('principal') || text.includes('staff')) return 'senior'
    if (text.includes('junior') || text.includes('entry') || text.includes('intern')) return 'entry'
    return 'mid'
  }

  function calculateMatchScore(title, description, tags = []) {
    const skills = ['react', 'javascript', 'typescript', 'node', 'python', 'laravel', 'php', 'mongodb', 'sql', 'tailwind', 'vue', 'angular', 'golang', 'rust', 'aws', 'docker']
    const text = (title + ' ' + description + ' ' + tags.join(' ')).toLowerCase()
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

  function createFloatingButton() {
    const existingBtn = document.querySelector('.jobhunt-floating-btn')
    if (existingBtn) return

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
      if (jobData && jobData.title && jobData.title !== 'Remote Job') {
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
        showToast('Click on a job to view details first', 'error')
      }
    })

    document.body.appendChild(floatingBtn)
    console.log('JobHunt AI: Floating button injected')
  }

  function init() {
    console.log('JobHunt AI: Initializing RemoteOK script...')

    // Inject floating button after delay
    setTimeout(createFloatingButton, 2000)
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
