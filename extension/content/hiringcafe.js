/** Hiring Cafe content script for JobHunt AI. */
;(function () {
  'use strict'

  const CARD_SELECTOR = '[data-testid*="job"], article, .job-card, [class*="JobCard"]'

  function init() {
    new MutationObserver(injectSaveButtons).observe(document.body, { childList: true, subtree: true })
    injectSaveButtons()
  }

  function injectSaveButtons() {
    document.querySelectorAll(CARD_SELECTOR).forEach((card) => {
      if (card.querySelector('.jobhunt-save-btn')) return

      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'jobhunt-save-btn'
      button.textContent = 'Save to JobHunt AI'
      button.style.cssText = [
        'display:inline-flex', 'align-items:center', 'margin:6px 0',
        'padding:4px 10px', 'background:#0ea5e9', 'color:#fff',
        'border:0', 'border-radius:6px', 'font-size:12px',
        'font-weight:600', 'cursor:pointer', 'position:relative', 'z-index:100'
      ].join(';')
      button.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopPropagation()
        saveJob(card, button)
      })
      card.appendChild(button)
    })
  }

  function saveJob(card, button) {
    const title = card.querySelector('h1, h2, h3, [class*="title" i]')?.innerText?.trim() || 'Untitled'
    const company = card.querySelector('[class*="company" i]')?.innerText?.trim() || 'Unknown Company'
    const location = card.querySelector('[class*="location" i]')?.innerText?.trim() || 'Remote'
    const link = card.querySelector('a[href*="/jobs/"]')
    const job = {
      title,
      company,
      location,
      description: card.innerText?.trim().slice(0, 8000) || '',
      url: link?.href || window.location.href,
      source: 'hiringcafe',
    }

    button.textContent = 'Saving...'
    chrome.runtime.sendMessage({ type: 'SAVE_JOB', job }, (response) => {
      if (chrome.runtime.lastError || !response?.success) {
        button.textContent = 'Save failed'
        button.style.background = '#ef4444'
      } else if (response.duplicate) {
        button.textContent = 'Already saved'
        button.style.background = '#64748b'
      } else {
        button.textContent = response.synced ? 'Saved & synced' : 'Saved locally'
        button.style.background = '#10b981'
      }
    })
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
