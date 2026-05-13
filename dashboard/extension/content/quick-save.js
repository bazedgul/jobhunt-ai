// JobHunt AI - Quick Save Content Script
// Allows saving jobs from any website

(function() {
  // Prevent multiple injections
  if (window.__jobhuntQuickSaveInjected) return
  window.__jobhuntQuickSaveInjected = true

  let modalContainer = null
  let currentUserId = null

  // Listen for messages from background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'showQuickSaveModal') {
      currentUserId = message.userId
      showQuickSaveModal(message.pageTitle, message.pageUrl)
    }
  })

  // Extract potential job info from page
  function extractPageInfo() {
    const info = {
      title: '',
      company: '',
      location: '',
      salary: '',
      description: ''
    }

    // Try to get job title from common selectors
    const titleSelectors = [
      'h1',
      '[class*="job-title"]',
      '[class*="jobTitle"]',
      '[class*="position"]',
      '[data-testid="job-title"]',
      '.job-title',
      '.position-title'
    ]

    for (const selector of titleSelectors) {
      const el = document.querySelector(selector)
      if (el && el.textContent.trim()) {
        info.title = el.textContent.trim().substring(0, 200)
        break
      }
    }

    // Try to get company name
    const companySelectors = [
      '[class*="company-name"]',
      '[class*="companyName"]',
      '[class*="employer"]',
      '[data-testid="company-name"]',
      '.company-name',
      '.employer-name'
    ]

    for (const selector of companySelectors) {
      const el = document.querySelector(selector)
      if (el && el.textContent.trim()) {
        info.company = el.textContent.trim().substring(0, 100)
        break
      }
    }

    // Try to get location
    const locationSelectors = [
      '[class*="location"]',
      '[class*="Location"]',
      '[data-testid="location"]',
      '.job-location',
      '.location'
    ]

    for (const selector of locationSelectors) {
      const el = document.querySelector(selector)
      if (el && el.textContent.trim()) {
        info.location = el.textContent.trim().substring(0, 100)
        break
      }
    }

    // Try to get salary
    const salarySelectors = [
      '[class*="salary"]',
      '[class*="Salary"]',
      '[class*="compensation"]',
      '[data-testid="salary"]',
      '.salary',
      '.compensation'
    ]

    for (const selector of salarySelectors) {
      const el = document.querySelector(selector)
      if (el && el.textContent.trim()) {
        info.salary = el.textContent.trim().substring(0, 100)
        break
      }
    }

    return info
  }

  // Get source name from URL
  function getSourceFromUrl(url) {
    try {
      const hostname = new URL(url).hostname.toLowerCase()

      // Known job boards
      if (hostname.includes('linkedin')) return 'LinkedIn'
      if (hostname.includes('indeed')) return 'Indeed'
      if (hostname.includes('glassdoor')) return 'Glassdoor'
      if (hostname.includes('relocate.me')) return 'Relocate.me'
      if (hostname.includes('wellfound') || hostname.includes('angel.co')) return 'Wellfound'
      if (hostname.includes('dice.com')) return 'Dice'
      if (hostname.includes('monster.com')) return 'Monster'
      if (hostname.includes('ziprecruiter')) return 'ZipRecruiter'
      if (hostname.includes('simplyhired')) return 'SimplyHired'
      if (hostname.includes('stackoverflow') || hostname.includes('stackoverflowjobs')) return 'StackOverflow'
      if (hostname.includes('remoteok')) return 'RemoteOK'
      if (hostname.includes('weworkremotely')) return 'WeWorkRemotely'
      if (hostname.includes('remotive')) return 'Remotive'
      if (hostname.includes('greenhouse')) return 'Greenhouse'
      if (hostname.includes('lever.co')) return 'Lever'
      if (hostname.includes('workday')) return 'Workday'
      if (hostname.includes('smartrecruiters')) return 'SmartRecruiters'
      if (hostname.includes('jobs.google')) return 'Google Jobs'
      if (hostname.includes('careers.microsoft')) return 'Microsoft'
      if (hostname.includes('amazon.jobs')) return 'Amazon'
      if (hostname.includes('meta.com/careers')) return 'Meta'
      if (hostname.includes('apple.com/careers')) return 'Apple'
      if (hostname.includes('naukri.com')) return 'Naukri'
      if (hostname.includes('rozee.pk')) return 'Rozee.pk'
      if (hostname.includes('mustakbil')) return 'Mustakbil'

      // Extract domain name as source
      const parts = hostname.replace('www.', '').split('.')
      return parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
    } catch {
      return 'Manual'
    }
  }

  // Show the quick save modal
  function showQuickSaveModal(pageTitle, pageUrl) {
    // Remove existing modal if any
    if (modalContainer) {
      modalContainer.remove()
    }

    // Extract info from page
    const pageInfo = extractPageInfo()
    const source = getSourceFromUrl(pageUrl)

    // Use page title as fallback for job title
    const jobTitle = pageInfo.title || pageTitle.split(' - ')[0].split(' | ')[0].trim()

    // Create modal HTML
    modalContainer = document.createElement('div')
    modalContainer.id = 'jobhunt-quick-save-modal'
    modalContainer.innerHTML = `
      <div class="jobhunt-modal-overlay">
        <div class="jobhunt-modal">
          <div class="jobhunt-modal-header">
            <div class="jobhunt-modal-logo">
              <span class="jobhunt-logo-text">JobHunt</span><span class="jobhunt-logo-accent">AI</span>
            </div>
            <button class="jobhunt-close-btn" id="jobhuntCloseModal">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div class="jobhunt-modal-body">
            <h2 class="jobhunt-modal-title">Quick Save Job</h2>
            <p class="jobhunt-modal-subtitle">Save this job to your dashboard</p>

            <form id="jobhuntQuickSaveForm">
              <div class="jobhunt-form-group">
                <label>Job Title <span class="jobhunt-required">*</span></label>
                <input type="text" id="jobhuntJobTitle" value="${escapeHtml(jobTitle)}" placeholder="e.g. Senior Software Engineer" required>
              </div>

              <div class="jobhunt-form-group">
                <label>Company <span class="jobhunt-required">*</span></label>
                <input type="text" id="jobhuntCompany" value="${escapeHtml(pageInfo.company)}" placeholder="e.g. Google, Microsoft" required>
              </div>

              <div class="jobhunt-form-row">
                <div class="jobhunt-form-group">
                  <label>Location</label>
                  <input type="text" id="jobhuntLocation" value="${escapeHtml(pageInfo.location)}" placeholder="e.g. Remote, New York">
                </div>
                <div class="jobhunt-form-group">
                  <label>Salary</label>
                  <input type="text" id="jobhuntSalary" value="${escapeHtml(pageInfo.salary)}" placeholder="e.g. $100k - $150k">
                </div>
              </div>

              <div class="jobhunt-form-group">
                <label>Job URL</label>
                <input type="url" id="jobhuntUrl" value="${escapeHtml(pageUrl)}" readonly>
              </div>

              <div class="jobhunt-form-group">
                <label>Notes</label>
                <textarea id="jobhuntNotes" placeholder="Add any notes about this job..." rows="2"></textarea>
              </div>

              <div class="jobhunt-source-badge">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 16v-4"/>
                  <path d="M12 8h.01"/>
                </svg>
                Source: ${escapeHtml(source)}
              </div>

              <div class="jobhunt-form-actions">
                <button type="button" class="jobhunt-btn jobhunt-btn-secondary" id="jobhuntCancelBtn">Cancel</button>
                <button type="submit" class="jobhunt-btn jobhunt-btn-primary" id="jobhuntSaveBtn">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                    <polyline points="17 21 17 13 7 13 7 21"/>
                    <polyline points="7 3 7 8 15 8"/>
                  </svg>
                  Save Job
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `

    document.body.appendChild(modalContainer)

    // Event listeners
    document.getElementById('jobhuntCloseModal').addEventListener('click', closeModal)
    document.getElementById('jobhuntCancelBtn').addEventListener('click', closeModal)

    modalContainer.querySelector('.jobhunt-modal-overlay').addEventListener('click', (e) => {
      if (e.target.classList.contains('jobhunt-modal-overlay')) {
        closeModal()
      }
    })

    // Handle form submit
    document.getElementById('jobhuntQuickSaveForm').addEventListener('submit', async (e) => {
      e.preventDefault()

      const saveBtn = document.getElementById('jobhuntSaveBtn')
      saveBtn.disabled = true
      saveBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="jobhunt-spin">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
        Saving...
      `

      const job = {
        title: document.getElementById('jobhuntJobTitle').value.trim(),
        company: document.getElementById('jobhuntCompany').value.trim(),
        location: document.getElementById('jobhuntLocation').value.trim() || null,
        salary: document.getElementById('jobhuntSalary').value.trim() || null,
        url: document.getElementById('jobhuntUrl').value.trim(),
        notes: document.getElementById('jobhuntNotes').value.trim() || null,
        source: source,
        description: null,
        match_score: 0
      }

      try {
        const response = await chrome.runtime.sendMessage({
          action: 'quickSaveJob',
          job: job,
          userId: currentUserId
        })

        if (response.success) {
          saveBtn.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            Saved!
          `
          saveBtn.classList.add('jobhunt-btn-success')

          setTimeout(() => {
            closeModal()
          }, 1000)
        } else {
          saveBtn.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            ${response.error || 'Error'}
          `
          saveBtn.classList.add('jobhunt-btn-error')

          setTimeout(() => {
            saveBtn.disabled = false
            saveBtn.classList.remove('jobhunt-btn-error')
            saveBtn.innerHTML = `
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
              </svg>
              Save Job
            `
          }, 2000)
        }
      } catch (error) {
        console.error('Quick save error:', error)
        saveBtn.innerHTML = 'Error - Try again'
        saveBtn.disabled = false
      }
    })

    // Focus on first empty required field
    if (!document.getElementById('jobhuntJobTitle').value) {
      document.getElementById('jobhuntJobTitle').focus()
    } else if (!document.getElementById('jobhuntCompany').value) {
      document.getElementById('jobhuntCompany').focus()
    }

    // Handle escape key
    document.addEventListener('keydown', handleEscape)
  }

  function closeModal() {
    if (modalContainer) {
      modalContainer.remove()
      modalContainer = null
    }
    document.removeEventListener('keydown', handleEscape)
  }

  function handleEscape(e) {
    if (e.key === 'Escape') {
      closeModal()
    }
  }

  function escapeHtml(text) {
    if (!text) return ''
    const div = document.createElement('div')
    div.textContent = text
    return div.innerHTML.replace(/"/g, '&quot;')
  }
})()
