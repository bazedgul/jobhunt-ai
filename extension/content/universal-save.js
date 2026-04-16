// JobHunt AI - Universal Save Button
// Shows a floating save button on ALL websites (except job boards that have their own)

(function() {
  // Don't run on sites that already have dedicated scripts
  const hostname = window.location.hostname.toLowerCase()
  const excludedSites = [
    'linkedin.com',
    'indeed.com',
    'glassdoor.com',
    'glassdoor.co.in',
    'glassdoor.co.uk',
    'localhost',
    'jobhunt-ai-eight.vercel.app'
  ]

  // Check if current site is excluded
  const isExcluded = excludedSites.some(site => hostname.includes(site))
  if (isExcluded) return

  // Prevent multiple injections
  if (window.__jobhuntUniversalSaveInjected) return
  window.__jobhuntUniversalSaveInjected = true

  let floatingButton = null
  let isLoggedIn = false
  let authUser = null

  // Check if user is logged in
  async function checkAuth() {
    try {
      const result = await chrome.storage.local.get('authUser')
      if (result.authUser && result.authUser.access_token) {
        isLoggedIn = true
        authUser = result.authUser
        createFloatingButton()
      }
    } catch (e) {
      console.log('JobHunt AI: Auth check failed', e)
    }
  }

  // Create the floating save button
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

    // Add styles
    const style = document.createElement('style')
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
        background: linear-gradient(135deg, #0a0a0b 0%, #1a1a1b 100%);
        border: 1px solid rgba(0, 245, 255, 0.3);
        border-radius: 50px;
        color: #00f5ff;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 20px rgba(0, 245, 255, 0.1);
        transition: all 0.2s ease;
        outline: none;
      }

      #jobhunt-float-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 25px rgba(0, 0, 0, 0.5), 0 0 30px rgba(0, 245, 255, 0.2);
        border-color: rgba(0, 245, 255, 0.5);
        background: linear-gradient(135deg, #1a1a1b 0%, #2a2a2b 100%);
      }

      #jobhunt-float-btn:active {
        transform: translateY(0);
      }

      #jobhunt-float-btn svg {
        flex-shrink: 0;
      }

      #jobhunt-float-btn.saving {
        pointer-events: none;
        opacity: 0.8;
      }

      #jobhunt-float-btn.success {
        background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
        border-color: #22c55e;
        color: #fff;
      }

      @keyframes jobhunt-float-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      #jobhunt-float-btn.saving svg {
        animation: jobhunt-float-spin 1s linear infinite;
      }

      /* Hide on mobile - too small */
      @media (max-width: 768px) {
        #jobhunt-float-btn span {
          display: none;
        }
        #jobhunt-float-btn {
          padding: 14px;
          border-radius: 50%;
        }
      }
    `

    document.head.appendChild(style)
    document.body.appendChild(floatingButton)

    // Handle click
    document.getElementById('jobhunt-float-btn').addEventListener('click', handleSaveClick)
  }

  // Handle save button click
  async function handleSaveClick() {
    const btn = document.getElementById('jobhunt-float-btn')

    // Inject quick save modal
    try {
      btn.classList.add('saving')
      btn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
        <span>Opening...</span>
      `

      // Check if quick-save.js is already loaded
      if (!window.__jobhuntQuickSaveInjected) {
        // Request background to inject quick save script
        await chrome.runtime.sendMessage({ action: 'injectQuickSave' })
      }

      // Show modal
      setTimeout(() => {
        chrome.runtime.sendMessage({
          action: 'triggerQuickSaveModal',
          pageTitle: document.title,
          pageUrl: window.location.href
        })
      }, 100)

      // Reset button after a delay
      setTimeout(() => {
        btn.classList.remove('saving')
        btn.innerHTML = `
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
            <polyline points="17 21 17 13 7 13 7 21"/>
            <polyline points="7 3 7 8 15 8"/>
          </svg>
          <span>Save Job</span>
        `
      }, 500)

    } catch (error) {
      console.error('JobHunt AI: Save error', error)
      btn.classList.remove('saving')
      btn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
          <polyline points="17 21 17 13 7 13 7 21"/>
          <polyline points="7 3 7 8 15 8"/>
        </svg>
        <span>Save Job</span>
      `
    }
  }

  // Listen for auth changes
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.authUser) {
      if (changes.authUser.newValue) {
        isLoggedIn = true
        authUser = changes.authUser.newValue
        createFloatingButton()
      } else {
        isLoggedIn = false
        authUser = null
        if (floatingButton) {
          floatingButton.remove()
          floatingButton = null
        }
      }
    }
  })

  // Initialize
  checkAuth()
})()
