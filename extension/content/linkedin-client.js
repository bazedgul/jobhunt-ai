/**
 * LinkedIn Client Scraper
 * Adds "Save as Client" button on LinkedIn company pages
 * For Freelancing/Client Hunter feature
 */

(function() {
  'use strict';

  let buttonInjected = false;

  // Check if we're on a company page
  function isCompanyPage() {
    return window.location.pathname.includes('/company/') ||
           window.location.pathname.includes('/school/');
  }

  // Extract company data from the page
  function extractCompanyData() {
    const data = {
      company_name: '',
      industry: '',
      business_size: '',
      location: '',
      website: '',
      linkedin_url: window.location.href.split('?')[0],
      owner_name: '',
      source: 'linkedin',
      status: 'lead',
    };

    // Company name - try multiple selectors
    const nameSelectors = [
      'h1.org-top-card-summary__title',
      'h1.top-card-layout__title',
      '.org-top-card-summary-info-list__info-item span',
      'h1[data-test-id="org-name"]',
      '.org-top-card__primary-content h1',
      'h1'
    ];

    for (const selector of nameSelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent.trim()) {
        data.company_name = el.textContent.trim();
        break;
      }
    }

    // Industry
    const industrySelectors = [
      '.org-top-card-summary-info-list__info-item:nth-child(1)',
      '.top-card-layout__headline',
      'div[data-test-id="org-industry"]'
    ];

    for (const selector of industrySelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent.trim()) {
        data.industry = el.textContent.trim();
        break;
      }
    }

    // Company size (employees)
    const sizeSelectors = [
      '.org-top-card-summary-info-list__info-item:nth-child(2)',
      '.org-about-company-module__company-staff-count-range'
    ];

    for (const selector of sizeSelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent.includes('employee')) {
        const sizeText = el.textContent.trim();
        // Map to our business_size format
        if (sizeText.includes('1-10') || sizeText.includes('2-10')) {
          data.business_size = '1-10';
        } else if (sizeText.includes('11-50') || sizeText.includes('10-50')) {
          data.business_size = '10-50';
        } else if (sizeText.includes('51-200') || sizeText.includes('50-100')) {
          data.business_size = '50-100';
        } else if (sizeText.includes('201') || sizeText.includes('100+') || sizeText.includes('200+')) {
          data.business_size = '100+';
        } else if (sizeText.includes('1 ') || sizeText.includes('Self')) {
          data.business_size = 'solo';
        }
        break;
      }
    }

    // Location
    const locationSelectors = [
      '.org-top-card-summary-info-list__info-item:last-child',
      '.top-card__subline-item',
      'div[data-test-id="org-location"]'
    ];

    for (const selector of locationSelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent.trim() && !el.textContent.includes('employee') && !el.textContent.includes('follower')) {
        data.location = el.textContent.trim();
        break;
      }
    }

    // Website from About section
    const websiteLinks = document.querySelectorAll('a[href*="http"]');
    for (const link of websiteLinks) {
      const href = link.getAttribute('href');
      if (href && !href.includes('linkedin.com') && !href.includes('google.com')) {
        // Check if it's in the about/overview section
        const parent = link.closest('.org-about-module, .org-page-details, .about-us');
        if (parent || link.textContent.includes('.com') || link.textContent.includes('.io')) {
          data.website = href;
          break;
        }
      }
    }

    return data;
  }

  // Create and inject the save button
  function injectSaveButton() {
    if (buttonInjected || !isCompanyPage()) return;

    // Find a good place to inject the button
    const targetSelectors = [
      '.org-top-card-primary-actions',
      '.org-top-card__primary-content',
      '.pvs-header__container',
      '.pv-top-card-v2-ctas'
    ];

    let target = null;
    for (const selector of targetSelectors) {
      target = document.querySelector(selector);
      if (target) break;
    }

    if (!target) {
      // Fallback: create floating button
      target = document.body;
    }

    // Create button container
    const container = document.createElement('div');
    container.id = 'jobhunt-client-saver';
    container.innerHTML = `
      <button id="jobhunt-save-intent-btn" class="jobhunt-save-client-btn jobhunt-intent-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
        </svg>
        Add to Intent Watchlist
      </button>
      <button id="jobhunt-save-client-btn" class="jobhunt-save-client-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
          <polyline points="17 21 17 13 7 13 7 21"/>
          <polyline points="7 3 7 8 15 8"/>
        </svg>
        Save as Client
      </button>
      <div id="jobhunt-save-status" class="jobhunt-save-status"></div>
    `;

    // Add styles
    const style = document.createElement('style');
    style.textContent = `
      #jobhunt-client-saver {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 9999;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
      }

      .jobhunt-save-client-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 20px;
        background: linear-gradient(135deg, #00d4ff, #00b4d8);
        color: #000;
        border: none;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 15px rgba(0, 212, 255, 0.3);
        transition: all 0.3s ease;
      }

      .jobhunt-save-client-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(0, 212, 255, 0.4);
      }

      .jobhunt-save-client-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      .jobhunt-save-client-btn.success {
        background: linear-gradient(135deg, #00c853, #00e676);
      }

      .jobhunt-intent-btn {
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        color: #fff;
        box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
      }

      .jobhunt-intent-btn:hover {
        box-shadow: 0 6px 20px rgba(99, 102, 241, 0.4);
      }

      .jobhunt-save-status {
        display: none;
        padding: 8px 16px;
        background: rgba(0, 0, 0, 0.8);
        color: #fff;
        border-radius: 8px;
        font-size: 12px;
      }

      .jobhunt-save-status.show {
        display: block;
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(container);

    // Add click handlers
    const btn = document.getElementById('jobhunt-save-client-btn');
    const intentBtn = document.getElementById('jobhunt-save-intent-btn');
    const status = document.getElementById('jobhunt-save-status');

    // Intent Watchlist button handler
    intentBtn.addEventListener('click', async () => {
      console.log('JobHunt AI: Intent button clicked!');
      intentBtn.disabled = true;
      intentBtn.textContent = 'Adding...';
      status.textContent = 'Saving...';
      status.classList.add('show');

      try {
        // Check if extension context is valid
        if (!chrome.runtime?.id) {
          throw new Error('Extension reloaded. Please refresh this page.');
        }

        const companyData = extractCompanyData();
        console.log('JobHunt AI: Extracted company data:', companyData);

        if (!companyData.company_name) {
          throw new Error('Could not extract company name from this page');
        }

        // Map to intent company format
        const intentData = {
          company_name: companyData.company_name,
          industry: companyData.industry,
          company_size: companyData.business_size,
          headquarters_location: companyData.location,
          website: companyData.website,
          linkedin_url: companyData.linkedin_url,
          added_via: 'extension',
          status: 'watching',
        };

        console.log('JobHunt AI: Sending SAVE_INTENT_COMPANY message...');
        status.textContent = 'Connecting to server...';

        // Send to service worker
        const response = await chrome.runtime.sendMessage({
          type: 'SAVE_INTENT_COMPANY',
          data: intentData
        });

        console.log('JobHunt AI: Response:', response);

        if (response && response.success) {
          intentBtn.classList.add('success');
          intentBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Added to Watchlist!
          `;
          status.textContent = `✓ ${companyData.company_name} added to Intent Watchlist!`;
          status.style.background = 'rgba(0, 200, 83, 0.9)';

          setTimeout(() => {
            status.classList.remove('show');
            status.style.background = '';
          }, 4000);
        } else {
          throw new Error(response?.error || 'Failed to save');
        }
      } catch (error) {
        console.error('JobHunt AI: Save error:', error);
        status.textContent = '✗ ' + error.message;
        status.style.background = 'rgba(255, 50, 50, 0.9)';
        intentBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
          </svg>
          Try Again
        `;
        intentBtn.disabled = false;

        setTimeout(() => {
          status.classList.remove('show');
          status.style.background = '';
        }, 6000);
      }
    });

    // Client button handler
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Saving...';

      try {
        const clientData = extractCompanyData();

        if (!clientData.company_name) {
          throw new Error('Could not extract company name');
        }

        // Send to dashboard via message
        const response = await chrome.runtime.sendMessage({
          type: 'SAVE_CLIENT',
          data: clientData
        });

        if (response && response.success) {
          btn.classList.add('success');
          btn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Saved!
          `;
          status.textContent = `${clientData.company_name} added to pipeline`;
          status.classList.add('show');

          setTimeout(() => {
            status.classList.remove('show');
          }, 3000);
        } else {
          throw new Error(response?.error || 'Failed to save');
        }
      } catch (error) {
        console.error('Save client error:', error);
        status.textContent = error.message;
        status.classList.add('show');
        btn.textContent = 'Try Again';
        btn.disabled = false;

        setTimeout(() => {
          status.classList.remove('show');
        }, 3000);
      }
    });

    buttonInjected = true;
  }

  // Remove existing buttons
  function removeExistingButtons() {
    const existing = document.getElementById('jobhunt-client-saver');
    if (existing) {
      existing.remove();
    }
    buttonInjected = false;
  }

  // Initialize with retry logic
  function tryInjectButton(retries = 3) {
    if (!isCompanyPage()) {
      removeExistingButtons();
      return;
    }

    // Check if page has loaded enough
    const hasContent = document.querySelector('h1') || document.querySelector('.org-top-card');
    if (!hasContent && retries > 0) {
      setTimeout(() => tryInjectButton(retries - 1), 500);
      return;
    }

    injectSaveButton();
  }

  // Initialize
  function init() {
    console.log('JobHunt AI: LinkedIn client script initializing...');

    // Initial injection with delay for page load
    setTimeout(tryInjectButton, 500);

    // Watch for URL changes (SPA navigation)
    let lastUrl = location.href;
    let lastPathname = location.pathname;

    // Method 1: MutationObserver for DOM changes
    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl || location.pathname !== lastPathname) {
        console.log('JobHunt AI: URL changed to', location.pathname);
        lastUrl = location.href;
        lastPathname = location.pathname;
        removeExistingButtons();
        setTimeout(tryInjectButton, 800);
      }
    });

    observer.observe(document.body, { subtree: true, childList: true });

    // Method 2: History API interception
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function(...args) {
      originalPushState.apply(this, args);
      console.log('JobHunt AI: pushState detected');
      setTimeout(() => {
        removeExistingButtons();
        tryInjectButton();
      }, 500);
    };

    history.replaceState = function(...args) {
      originalReplaceState.apply(this, args);
      setTimeout(() => {
        removeExistingButtons();
        tryInjectButton();
      }, 500);
    };

    // Method 3: Popstate event (back/forward navigation)
    window.addEventListener('popstate', () => {
      console.log('JobHunt AI: popstate detected');
      setTimeout(() => {
        removeExistingButtons();
        tryInjectButton();
      }, 500);
    });

    // Method 4: Periodic check as fallback
    setInterval(() => {
      if (isCompanyPage() && !buttonInjected && !document.getElementById('jobhunt-client-saver')) {
        console.log('JobHunt AI: Button missing, re-injecting...');
        tryInjectButton();
      } else if (!isCompanyPage() && buttonInjected) {
        removeExistingButtons();
      }
    }, 2000);
  }

  init();
})();
