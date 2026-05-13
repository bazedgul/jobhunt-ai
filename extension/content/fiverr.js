// JobHunt AI - Fiverr Buyer Requests Script (Simplified)
// Works on: Seller Dashboard > Buyer Requests

(function() {
  'use strict'

  if (window.jobHuntFiverrInjected) return
  window.jobHuntFiverrInjected = true

  console.log('JobHunt AI: Fiverr script loaded')

  function isExtensionValid() {
    try { return chrome.runtime && chrome.runtime.id } catch (e) { return false }
  }

  async function getAuthUser() {
    if (!isExtensionValid()) return null
    try {
      const { authUser } = await chrome.storage.local.get('authUser')
      return authUser
    } catch (e) { return null }
  }

  function showToast(message, type = 'success') {
    const existing = document.querySelector('.jobhunt-toast')
    if (existing) existing.remove()

    const toast = document.createElement('div')
    toast.className = `jobhunt-toast ${type}`
    toast.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        ${type === 'success'
          ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'
          : '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'}
      </svg>
      <span>${message}</span>
    `
    document.body.appendChild(toast)
    setTimeout(() => {
      toast.classList.add('hiding')
      setTimeout(() => toast.remove(), 300)
    }, 3000)
  }

  function extractRequestData(card) {
    try {
      const title = card.querySelector('h3, .title, [class*="title"]')?.textContent?.trim() || 'Buyer Request'
      const desc = card.querySelector('p, .description, [class*="description"]')?.textContent?.trim() || ''
      const budget = card.querySelector('[class*="budget"], [class*="price"]')?.textContent?.trim() || ''

      let budgetValue = null
      const match = budget.match(/\$?([\d,]+)/)
      if (match) budgetValue = parseInt(match[1].replace(/,/g, ''))

      return {
        platform: 'fiverr',
        platform_job_id: 'fv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        title,
        description: desc.substring(0, 2000),
        url: window.location.href,
        budget_type: 'fixed',
        budget_min: budgetValue,
        budget_max: budgetValue,
        match_score: 50,
        source: 'extension',
        status: 'saved',
        scraped_at: new Date().toISOString()
      }
    } catch (e) {
      return null
    }
  }

  async function getSupabaseConfig() {
    try {
      const result = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey', 'authUser'])
      return { url: result.supabaseUrl, key: result.supabaseAnonKey, token: result.authUser?.access_token }
    } catch (e) { return null }
  }

  async function saveJob(jobData, userId) {
    if (!isExtensionValid()) return false
    try {
      const storageKey = `freelanceJobs_${userId}`
      const result = await chrome.storage.local.get(storageKey)
      const savedJobs = result[storageKey] || []

      const newJob = { ...jobData, user_id: userId, created_at: new Date().toISOString(), id: 'local_' + Date.now() }
      savedJobs.unshift(newJob)
      await chrome.storage.local.set({ [storageKey]: savedJobs })

      // Try Supabase
      const config = await getSupabaseConfig()
      if (config?.url && config?.token) {
        fetch(`${config.url}/rest/v1/freelance_jobs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.token}`,
            'apikey': config.key
          },
          body: JSON.stringify({ ...jobData, user_id: userId })
        }).catch(() => {})
      }

      showToast('Saved!', 'success')
      return true
    } catch (e) {
      showToast('Failed', 'error')
      return false
    }
  }

  function addSaveButtons() {
    // Look for request cards with various possible class names
    const cards = document.querySelectorAll(
      '.request-card, .buyer-request-card, [class*="RequestCard"], [class*="request-item"], ' +
      '.tr-request, [data-testid="request"], .gig-request'
    )

    if (cards.length === 0) {
      // Try broader selectors if specific ones don't work
      const possibleCards = document.querySelectorAll('article, .card, [role="listitem"]')
      possibleCards.forEach(addButtonToCard)
    } else {
      cards.forEach(addButtonToCard)
    }
  }

  function addButtonToCard(card) {
    if (card.querySelector('.jobhunt-save-btn')) return
    if (card.offsetHeight < 50) return // Skip tiny elements

    const btn = document.createElement('button')
    btn.className = 'jobhunt-save-btn fiverr-mini'
    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/></svg>`
    btn.title = 'Save to JobHunt AI'

    Object.assign(btn.style, {
      position: 'absolute',
      top: '8px',
      right: '8px',
      background: '#1dbf73',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      padding: '6px 10px',
      cursor: 'pointer',
      zIndex: '1000',
      display: 'flex',
      alignItems: 'center',
      gap: '4px',
      fontSize: '12px',
      fontWeight: '500'
    })

    btn.onclick = async (e) => {
      e.preventDefault()
      e.stopPropagation()

      const authUser = await getAuthUser()
      if (!authUser) {
        showToast('Login in extension first', 'error')
        return
      }

      const data = extractRequestData(card)
      if (data) {
        const success = await saveJob(data, authUser.id)
        if (success) {
          btn.style.background = '#5f3dc4'
          btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
        }
      }
    }

    card.style.position = 'relative'
    card.appendChild(btn)
  }

  // Simple floating button for the page
  function createFloatingButton() {
    if (document.querySelector('.jobhunt-floating-btn')) return

    const btn = document.createElement('button')
    btn.className = 'jobhunt-floating-btn fiverr'
    btn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`
    btn.title = 'JobHunt AI - Save buyer requests'

    btn.onclick = () => {
      showToast('Click save button on each request', 'success')
      addSaveButtons() // Re-scan for buttons
    }

    document.body.appendChild(btn)
  }

  function init() {
    setTimeout(() => {
      createFloatingButton()
      addSaveButtons()
    }, 2000)

    // Re-check every 5 seconds for dynamically loaded content
    setInterval(addSaveButtons, 5000)
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'savePlatformJob') {
      showToast('Click save on each request card', 'success')
    }
  })

  if (document.readyState === 'complete') {
    init()
  } else {
    window.addEventListener('load', init)
  }
})()
