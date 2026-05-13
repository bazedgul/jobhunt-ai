// JobHunt AI - Universal Save Button
// Shows a floating save button on ALL websites

;(function() {
  'use strict'

  if (window.__jobhuntUniversalSaveInjected) return
  window.__jobhuntUniversalSaveInjected = true

  let floatingButton = null
  let authUser = null

  // Check auth
  async function checkAuth() {
    try {
      const result = await chrome.storage.local.get('authUser')
      if (result.authUser && result.authUser.access_token) {
        authUser = result.authUser
        createFloatingButton()
      }
    } catch (e) {
      console.error('JobHunt AI: Auth error', e)
    }
  }

  // Create floating button
  function createFloatingButton() {
    if (floatingButton) return

    floatingButton = document.createElement('div')
    floatingButton.id = 'jobhunt-floating-save'
    floatingButton.innerHTML = `
      <button id="jobhunt-float-btn" title="Save to JobHunt AI">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
          <polyline points="17 21 17 13 7 13 7 21"/>
          <polyline points="7 3 7 8 15 8"/>
        </svg>
        <span>Save Job</span>
      </button>
    `

    const style = document.createElement('style')
    style.id = 'jobhunt-float-style'
    style.textContent = `
      #jobhunt-floating-save {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 2147483646;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      }
      #jobhunt-float-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 20px;
        background: #0f0f10;
        border: 1px solid rgba(0, 245, 255, 0.3);
        border-radius: 50px;
        color: #00f5ff;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
        transition: all 0.2s ease;
      }
      #jobhunt-float-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 25px rgba(0, 0, 0, 0.5), 0 0 20px rgba(0, 245, 255, 0.15);
        border-color: #00f5ff;
      }
      @media (max-width: 600px) {
        #jobhunt-float-btn span { display: none; }
        #jobhunt-float-btn { padding: 14px; border-radius: 50%; }
      }
    `

    document.head.appendChild(style)
    document.body.appendChild(floatingButton)

    document.getElementById('jobhunt-float-btn').addEventListener('click', showModal)
  }

  // Auto-detect job info from page
  function detectJobInfo() {
    const info = { title: '', company: '', location: '', salary: '' }

    // Title detection
    const titleSelectors = [
      'h1',
      '[class*="job-title"]', '[class*="jobTitle"]', '[class*="JobTitle"]',
      '[class*="position-title"]', '[class*="positionTitle"]',
      '[data-testid*="title"]', '.job-title', '.posting-title'
    ]
    for (const sel of titleSelectors) {
      const el = document.querySelector(sel)
      if (el && el.textContent.trim().length > 3 && el.textContent.trim().length < 200) {
        info.title = el.textContent.trim()
        break
      }
    }

    // Company detection
    const companySelectors = [
      '[class*="company-name"]', '[class*="companyName"]', '[class*="CompanyName"]',
      '[class*="employer"]', '[class*="Employer"]', '[class*="organization"]',
      '[data-testid*="company"]', '.company-name', '.employer-name',
      '[class*="hiring-company"]', '[class*="company_name"]',
      'a[href*="/company/"]', '[class*="company-link"]'
    ]
    for (const sel of companySelectors) {
      const el = document.querySelector(sel)
      if (el && el.textContent.trim().length > 1 && el.textContent.trim().length < 100) {
        info.company = el.textContent.trim()
        break
      }
    }

    // Location detection
    const locationSelectors = [
      '[class*="location"]', '[class*="Location"]',
      '[class*="job-location"]', '[class*="jobLocation"]',
      '[data-testid*="location"]', '.location', '.job-location',
      '[class*="workplace"]', '[class*="address"]'
    ]
    for (const sel of locationSelectors) {
      const el = document.querySelector(sel)
      if (el && el.textContent.trim().length > 2 && el.textContent.trim().length < 100) {
        info.location = el.textContent.trim()
        break
      }
    }

    // Salary detection
    const salarySelectors = [
      '[class*="salary"]', '[class*="Salary"]',
      '[class*="compensation"]', '[class*="Compensation"]',
      '[class*="pay"]', '[class*="Pay"]',
      '[data-testid*="salary"]', '.salary', '.compensation'
    ]
    for (const sel of salarySelectors) {
      const el = document.querySelector(sel)
      if (el && el.textContent.trim().length > 2 && el.textContent.trim().length < 100) {
        info.salary = el.textContent.trim()
        break
      }
    }

    // Fallback: Use page title for job title
    if (!info.title) {
      info.title = document.title.split(' - ')[0].split(' | ')[0].split(' at ')[0].trim()
    }

    // Fallback: Try to extract company from page title (e.g., "Job Title at Company")
    if (!info.company) {
      const titleMatch = document.title.match(/at\s+([^|\-–]+)/i)
      if (titleMatch) {
        info.company = titleMatch[1].trim()
      }
    }

    return info
  }

  // Show modal
  function showModal() {
    document.getElementById('jobhunt-float-btn').style.display = 'none'

    const existing = document.getElementById('jobhunt-modal')
    if (existing) existing.remove()

    const jobInfo = detectJobInfo()
    const source = getSource()

    const modal = document.createElement('div')
    modal.id = 'jobhunt-modal'
    modal.innerHTML = `
      <style>
        #jobhunt-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2147483647;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          padding: 20px;
        }

        .jh-card {
          background: #111;
          border-radius: 16px;
          width: 100%;
          max-width: 400px;
          border: 1px solid #222;
          overflow: hidden;
        }

        .jh-header {
          background: #0a0a0a;
          padding: 16px 20px;
          border-bottom: 1px solid #222;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .jh-logo {
          font-size: 16px;
          font-weight: 600;
          color: #fff;
        }

        .jh-logo span {
          color: #00f5ff;
        }

        .jh-close {
          background: none;
          border: none;
          color: #666;
          font-size: 24px;
          cursor: pointer;
          padding: 0;
          line-height: 1;
        }

        .jh-close:hover {
          color: #fff;
        }

        .jh-body {
          padding: 20px;
        }

        .jh-title {
          color: #fff;
          font-size: 18px;
          font-weight: 600;
          margin: 0 0 4px 0;
        }

        .jh-desc {
          color: #666;
          font-size: 13px;
          margin: 0 0 20px 0;
        }

        .jh-form-group {
          margin-bottom: 16px;
        }

        .jh-label {
          display: block;
          color: #888;
          font-size: 12px;
          font-weight: 500;
          margin-bottom: 6px;
        }

        .jh-label .req {
          color: #ff4444;
        }

        .jh-label .opt {
          color: #555;
          font-weight: 400;
          font-size: 11px;
        }

        .jh-input {
          width: 100%;
          padding: 12px;
          background: #0a0a0a !important;
          border: 1px solid #333 !important;
          border-radius: 8px;
          color: #ffffff !important;
          font-size: 14px;
          outline: none;
          box-sizing: border-box;
          -webkit-text-fill-color: #ffffff !important;
        }

        .jh-input:focus {
          border-color: #00f5ff !important;
          background: #0f0f0f !important;
        }

        .jh-input::placeholder {
          color: #666 !important;
          -webkit-text-fill-color: #666 !important;
        }

        textarea.jh-input {
          resize: vertical;
          min-height: 50px;
          font-family: inherit;
        }

        .jh-row {
          display: flex;
          gap: 12px;
        }

        .jh-row .jh-form-group {
          flex: 1;
        }

        .jh-source {
          background: #1a1a1a;
          border: 1px solid #333;
          border-radius: 8px;
          padding: 10px 12px;
          color: #00f5ff;
          font-size: 12px;
          margin-bottom: 20px;
        }

        .jh-buttons {
          display: flex;
          gap: 12px;
        }

        .jh-btn {
          flex: 1;
          padding: 12px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .jh-btn-cancel {
          background: #222;
          color: #888;
        }

        .jh-btn-cancel:hover {
          background: #333;
          color: #fff;
        }

        .jh-btn-save {
          background: #00f5ff;
          color: #000;
        }

        .jh-btn-save:hover {
          background: #00d4e0;
        }

        .jh-btn-save:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .jh-btn-save.success {
          background: #22c55e;
          color: #fff;
        }

        .jh-btn-save.error {
          background: #ef4444;
          color: #fff;
        }
      </style>

      <div class="jh-card">
        <div class="jh-header">
          <div class="jh-logo">JobHunt<span>AI</span></div>
          <button class="jh-close" id="jh-close">&times;</button>
        </div>

        <div class="jh-body">
          <h2 class="jh-title">Save Job</h2>
          <p class="jh-desc">Add this job to your dashboard</p>

          <form id="jh-form">
            <div class="jh-form-group">
              <label class="jh-label">Job Title <span class="req">*</span></label>
              <input type="text" class="jh-input" id="jh-title-input" value="${escapeAttr(jobInfo.title)}" placeholder="e.g. Software Engineer" required>
            </div>

            <div class="jh-form-group">
              <label class="jh-label">Company <span class="req">*</span></label>
              <input type="text" class="jh-input" id="jh-company" value="${escapeAttr(jobInfo.company)}" placeholder="e.g. Google" required>
            </div>

            <div class="jh-row">
              <div class="jh-form-group">
                <label class="jh-label">Location <span class="opt">(optional)</span></label>
                <input type="text" class="jh-input" id="jh-location" value="${escapeAttr(jobInfo.location)}" placeholder="e.g. Remote">
              </div>
              <div class="jh-form-group">
                <label class="jh-label">Salary <span class="opt">(optional)</span></label>
                <input type="text" class="jh-input" id="jh-salary" value="${escapeAttr(jobInfo.salary)}" placeholder="e.g. $100k">
              </div>
            </div>

            <div class="jh-form-group">
              <label class="jh-label">Notes <span class="opt">(optional)</span></label>
              <textarea class="jh-input" id="jh-notes" rows="2" placeholder="Any notes..."></textarea>
            </div>

            <div class="jh-source">Source: ${source}</div>

            <div class="jh-buttons">
              <button type="button" class="jh-btn jh-btn-cancel" id="jh-cancel">Cancel</button>
              <button type="submit" class="jh-btn jh-btn-save" id="jh-save">Save Job</button>
            </div>
          </form>
        </div>
      </div>
    `

    document.body.appendChild(modal)

    // Events
    const close = () => {
      modal.remove()
      document.getElementById('jobhunt-float-btn').style.display = 'flex'
    }

    document.getElementById('jh-close').onclick = close
    document.getElementById('jh-cancel').onclick = close
    modal.onclick = (e) => { if (e.target === modal) close() }
    document.onkeydown = (e) => { if (e.key === 'Escape') close() }

    // Form submit
    document.getElementById('jh-form').onsubmit = async (e) => {
      e.preventDefault()

      const saveBtn = document.getElementById('jh-save')
      saveBtn.disabled = true
      saveBtn.textContent = 'Saving...'

      const job = {
        title: document.getElementById('jh-title-input').value.trim(),
        company: document.getElementById('jh-company').value.trim(),
        location: document.getElementById('jh-location').value.trim() || null,
        salary: document.getElementById('jh-salary').value.trim() || null,
        url: window.location.href,
        notes: document.getElementById('jh-notes').value.trim() || null,
        source: source,
        description: null,
        match_score: 0
      }

      try {
        const response = await chrome.runtime.sendMessage({
          action: 'quickSaveJob',
          job: job,
          userId: authUser.id
        })

        if (response && response.success) {
          saveBtn.textContent = '✓ Saved!'
          saveBtn.classList.add('success')
          setTimeout(close, 1000)
        } else {
          saveBtn.textContent = response?.error || 'Error'
          saveBtn.classList.add('error')
          setTimeout(() => {
            saveBtn.disabled = false
            saveBtn.classList.remove('error')
            saveBtn.textContent = 'Save Job'
          }, 2000)
        }
      } catch (err) {
        console.error('Save error:', err)
        saveBtn.textContent = 'Error'
        saveBtn.classList.add('error')
        setTimeout(() => {
          saveBtn.disabled = false
          saveBtn.classList.remove('error')
          saveBtn.textContent = 'Save Job'
        }, 2000)
      }
    }

    // Focus
    setTimeout(() => {
      if (!document.getElementById('jh-title-input').value) {
        document.getElementById('jh-title-input').focus()
      } else {
        document.getElementById('jh-company').focus()
      }
    }, 100)
  }

  // Get source from URL
  function getSource() {
    try {
      const h = location.hostname.toLowerCase().replace('www.', '')
      const map = {
        'relocate.me': 'Relocate.me',
        'wellfound.com': 'Wellfound',
        'angel.co': 'AngelList',
        'dice.com': 'Dice',
        'monster.com': 'Monster',
        'ziprecruiter.com': 'ZipRecruiter',
        'simplyhired.com': 'SimplyHired',
        'remoteok.com': 'RemoteOK',
        'weworkremotely.com': 'WeWorkRemotely',
        'naukri.com': 'Naukri',
        'rozee.pk': 'Rozee.pk'
      }
      for (const [k, v] of Object.entries(map)) {
        if (h.includes(k)) return v
      }
      return h.split('.')[0].charAt(0).toUpperCase() + h.split('.')[0].slice(1)
    } catch {
      return 'Manual'
    }
  }

  function escapeAttr(t) {
    return (t || '').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }

  // Auth change listener
  chrome.storage.onChanged.addListener((changes, ns) => {
    if (ns === 'local' && changes.authUser) {
      if (changes.authUser.newValue?.access_token) {
        authUser = changes.authUser.newValue
        createFloatingButton()
      } else {
        authUser = null
        if (floatingButton) {
          floatingButton.remove()
          floatingButton = null
        }
      }
    }
  })

  // Init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAuth)
  } else {
    checkAuth()
  }
})()
