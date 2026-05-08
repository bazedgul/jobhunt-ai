/**
 * Google Maps Business Scraper
 * Adds "Save as Client" button on Google Maps business listings
 * For Freelancing/Client Hunter feature
 */

(function() {
  'use strict';

  let buttonInjected = false;
  let lastBusinessName = '';

  // Check if we're viewing a business
  function isBusinessPage() {
    // Google Maps business pages have specific patterns
    const hasPlace = window.location.href.includes('/place/') ||
                     window.location.href.includes('/maps/place/');
    const hasBusinessPanel = document.querySelector('[data-section-id="ol"]') ||
                            document.querySelector('.DkEaL') ||
                            document.querySelector('.x3AX1-LfntMc-header-title');
    return hasPlace || hasBusinessPanel;
  }

  // Extract business data from the page
  function extractBusinessData() {
    const data = {
      company_name: '',
      industry: '',
      phone: '',
      website: '',
      location: '',
      google_maps_url: window.location.href,
      source: 'google_maps',
      status: 'lead',
      notes: '',
    };

    // Business name - multiple selectors for different layouts
    const nameSelectors = [
      'h1.DUwDvf',
      'h1.fontHeadlineLarge',
      '.x3AX1-LfntMc-header-title span',
      'h1[data-attrid="title"]',
      '.qBF1Pd.fontHeadlineSmall',
      'h1'
    ];

    for (const selector of nameSelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent.trim()) {
        data.company_name = el.textContent.trim();
        break;
      }
    }

    // Category/Industry
    const categorySelectors = [
      'button.DkEaL',
      '.fontBodyMedium button[jsaction*="category"]',
      '.skqShb span',
      '.LBgpqf button',
      '.fontBodyMedium .DkEaL'
    ];

    for (const selector of categorySelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent.trim()) {
        data.industry = el.textContent.trim();
        break;
      }
    }

    // Address/Location
    const addressSelectors = [
      'button[data-item-id="address"]',
      '[data-tooltip="Copy address"]',
      '.rogA2c .Io6YTe',
      'button[aria-label*="Address"]',
      '.AeaXub .rogA2c'
    ];

    for (const selector of addressSelectors) {
      const el = document.querySelector(selector);
      if (el) {
        // Get text content, might be nested
        const textEl = el.querySelector('.Io6YTe') || el.querySelector('.fontBodyMedium') || el;
        if (textEl && textEl.textContent.trim()) {
          data.location = textEl.textContent.trim();
          break;
        }
      }
    }

    // Phone number
    const phoneSelectors = [
      'button[data-item-id^="phone"]',
      '[data-tooltip="Copy phone number"]',
      'button[aria-label*="Phone"]',
      'a[href^="tel:"]'
    ];

    for (const selector of phoneSelectors) {
      const el = document.querySelector(selector);
      if (el) {
        const textEl = el.querySelector('.Io6YTe') || el.querySelector('.fontBodyMedium') || el;
        const text = textEl.textContent.trim();
        // Extract phone number pattern
        const phoneMatch = text.match(/[\d\s\-\(\)\+]{7,}/);
        if (phoneMatch) {
          data.phone = phoneMatch[0].trim();
          break;
        }
      }
    }

    // Email - try multiple methods
    // Method 1: mailto links
    const mailtoLinks = document.querySelectorAll('a[href^="mailto:"]');
    for (const link of mailtoLinks) {
      const href = link.getAttribute('href');
      if (href) {
        const email = href.replace('mailto:', '').split('?')[0].trim();
        if (email && email.includes('@')) {
          data.email = email;
          break;
        }
      }
    }

    // Method 2: Look for email in the page text if not found
    if (!data.email) {
      const pageText = document.body.innerText;
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      const emails = pageText.match(emailRegex);
      if (emails && emails.length > 0) {
        // Filter out common non-business emails
        const validEmail = emails.find(e =>
          !e.includes('google.com') &&
          !e.includes('gmail.com') &&
          !e.includes('example.com') &&
          !e.includes('email.com')
        );
        if (validEmail) {
          data.email = validEmail;
        }
      }
    }

    // Website
    const websiteSelectors = [
      'a[data-item-id="authority"]',
      'a[href*="http"][data-tooltip="Open website"]',
      'button[aria-label*="Website"] a',
      '.rogA2c a[href*="http"]'
    ];

    for (const selector of websiteSelectors) {
      const el = document.querySelector(selector);
      if (el) {
        const href = el.getAttribute('href');
        if (href && !href.includes('google.com') && !href.includes('maps')) {
          // Sometimes it's a redirect URL
          if (href.includes('url?q=')) {
            const match = href.match(/url\?q=([^&]+)/);
            if (match) {
              data.website = decodeURIComponent(match[1]);
            }
          } else {
            data.website = href;
          }
          break;
        }
      }
    }

    // Rating and reviews for notes
    const ratingEl = document.querySelector('.F7nice span[aria-hidden="true"]') ||
                     document.querySelector('.fontDisplayLarge');
    const reviewCountEl = document.querySelector('.F7nice span[aria-label*="review"]') ||
                         document.querySelector('span[aria-label*="reviews"]');

    if (ratingEl || reviewCountEl) {
      const rating = ratingEl ? ratingEl.textContent.trim() : '';
      const reviews = reviewCountEl ? reviewCountEl.textContent.trim().replace(/[()]/g, '') : '';
      if (rating || reviews) {
        data.notes = `Google Rating: ${rating} (${reviews})`;
      }
    }

    return data;
  }

  // Remove existing button
  function removeExistingButton() {
    const existing = document.getElementById('jobhunt-maps-saver');
    if (existing) {
      existing.remove();
    }
  }

  // Create and inject the save button
  function injectSaveButton() {
    if (!isBusinessPage()) {
      removeExistingButton();
      return;
    }

    const data = extractBusinessData();

    // Check if same business
    if (buttonInjected && data.company_name === lastBusinessName) {
      return;
    }

    removeExistingButton();
    lastBusinessName = data.company_name;

    if (!data.company_name) {
      return;
    }

    // Create button container
    const container = document.createElement('div');
    container.id = 'jobhunt-maps-saver';
    container.innerHTML = `
      <button id="jobhunt-save-maps-btn" class="jobhunt-save-maps-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
          <polyline points="17 21 17 13 7 13 7 21"/>
          <polyline points="7 3 7 8 15 8"/>
        </svg>
        Save as Client
      </button>
      <div id="jobhunt-maps-status" class="jobhunt-maps-status"></div>
    `;

    // Add styles (if not already added)
    if (!document.getElementById('jobhunt-maps-styles')) {
      const style = document.createElement('style');
      style.id = 'jobhunt-maps-styles';
      style.textContent = `
        #jobhunt-maps-saver {
          position: fixed;
          bottom: 100px;
          right: 20px;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
        }

        .jobhunt-save-maps-btn {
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
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .jobhunt-save-maps-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(0, 212, 255, 0.4);
        }

        .jobhunt-save-maps-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .jobhunt-save-maps-btn.success {
          background: linear-gradient(135deg, #00c853, #00e676);
        }

        .jobhunt-maps-status {
          display: none;
          padding: 8px 16px;
          background: rgba(0, 0, 0, 0.8);
          color: #fff;
          border-radius: 8px;
          font-size: 12px;
          max-width: 250px;
          text-align: right;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .jobhunt-maps-status.show {
          display: block;
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(container);

    // Add click handler
    const btn = document.getElementById('jobhunt-save-maps-btn');
    const status = document.getElementById('jobhunt-maps-status');

    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Saving...';

      try {
        const clientData = extractBusinessData();

        if (!clientData.company_name) {
          throw new Error('Could not extract business name');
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

  // Debounce function
  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  // Initialize
  function init() {
    const debouncedInject = debounce(injectSaveButton, 500);

    // Initial check
    setTimeout(injectSaveButton, 1000);

    // Watch for page changes (Google Maps is an SPA)
    new MutationObserver(() => {
      debouncedInject();
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: false
    });

    // Also check on URL changes
    let lastUrl = location.href;
    setInterval(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        buttonInjected = false;
        lastBusinessName = '';
        setTimeout(injectSaveButton, 500);
      }
    }, 500);
  }

  init();
})();
