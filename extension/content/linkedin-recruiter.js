// JobHunt AI - LinkedIn Recruiter Profile Scraper
// Runs on LinkedIn profile pages (linkedin.com/in/*)

(function() {
  'use strict'

  // Debug: Very visible log to confirm script loading
  console.log('%c JobHunt AI: LinkedIn Recruiter script loaded on ' + window.location.href, 'background: #7c3aed; color: white; font-size: 14px; padding: 4px 8px; border-radius: 4px;')

  if (window.jobHuntRecruiterInjected) {
    console.log('JobHunt AI: Already injected, skipping')
    return
  }
  window.jobHuntRecruiterInjected = true

  console.log('JobHunt AI: First-time injection proceeding')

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

  // Toast notification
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

  // Detect seniority level from headline/title
  function detectSeniority(headline) {
    if (!headline) return 'recruiter'
    const lower = headline.toLowerCase()

    if (lower.includes('head of') || lower.includes('director') || lower.includes('vp') || lower.includes('vice president')) {
      return 'talent_head'
    }
    if (lower.includes('hr manager') || lower.includes('human resources manager') || lower.includes('people manager')) {
      return 'hr_manager'
    }
    if (lower.includes('senior') || lower.includes('lead') || lower.includes('principal')) {
      return 'senior_recruiter'
    }
    if (lower.includes('recruiter') || lower.includes('talent') || lower.includes('hr') || lower.includes('human resources') || lower.includes('hiring')) {
      return 'recruiter'
    }
    return 'unknown'
  }

  // Detect relationship type from headline
  function detectRelationship(headline) {
    if (!headline) return 'recruiter'
    const lower = headline.toLowerCase()

    if (lower.includes('recruiter') || lower.includes('recruiting') || lower.includes('talent acquisition')) {
      return 'recruiter'
    }
    if (lower.includes('hr') || lower.includes('human resources') || lower.includes('people')) {
      return 'hr'
    }
    if (lower.includes('hiring manager') || lower.includes('engineering manager') || lower.includes('team lead')) {
      return 'hiring_manager'
    }
    return 'recruiter'
  }

  // Extract contact info by clicking "Contact info" link and reading modal
  async function extractContactInfo() {
    return new Promise((resolve) => {
      console.log('JobHunt AI: Attempting to extract contact info...')

      // Find "Contact info" link
      const contactLinks = Array.from(document.querySelectorAll('a, button, span')).filter(el =>
        el.textContent.trim().toLowerCase() === 'contact info' ||
        el.getAttribute('aria-label')?.toLowerCase().includes('contact info')
      )

      console.log('JobHunt AI: Found contact info links:', contactLinks.length)

      if (contactLinks.length === 0) {
        console.log('JobHunt AI: No contact info link found')
        resolve({ email: '', phone: '' })
        return
      }

      const contactLink = contactLinks[0]

      // Click to open modal
      contactLink.click()
      console.log('JobHunt AI: Clicked contact info link')

      // Wait for modal to appear
      setTimeout(() => {
        let email = ''
        let phone = ''

        // Try to find email in modal
        const emailLinks = document.querySelectorAll('a[href^="mailto:"]')
        if (emailLinks.length > 0) {
          email = emailLinks[0].textContent.trim() || emailLinks[0].href.replace('mailto:', '')
          console.log('JobHunt AI: Found email:', email)
        }

        // Try to find phone in modal
        const phoneLinks = document.querySelectorAll('a[href^="tel:"]')
        if (phoneLinks.length > 0) {
          phone = phoneLinks[0].textContent.trim() || phoneLinks[0].href.replace('tel:', '')
          console.log('JobHunt AI: Found phone:', phone)
        }

        // Also search in modal text content
        const modal = document.querySelector('[role="dialog"]') ||
                      document.querySelector('.artdeco-modal') ||
                      document.querySelector('[data-test-modal]')

        if (modal) {
          const modalText = modal.innerText

          // Extract email with regex if not found
          if (!email) {
            const emailMatch = modalText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)
            if (emailMatch) {
              email = emailMatch[0]
              console.log('JobHunt AI: Found email via regex:', email)
            }
          }

          // Extract phone with regex if not found
          if (!phone) {
            const phoneMatch = modalText.match(/[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{2,4}[-\s\.]?[0-9]{2,4}[-\s\.]?[0-9]{0,4}/g)
            if (phoneMatch) {
              phone = phoneMatch[0]
              console.log('JobHunt AI: Found phone via regex:', phone)
            }
          }

          // Close the modal
          const closeBtn = modal.querySelector('[aria-label="Dismiss"]') ||
                          modal.querySelector('[aria-label="Close"]') ||
                          modal.querySelector('button[data-test-modal-close-btn]') ||
                          document.querySelector('.artdeco-modal__dismiss')

          if (closeBtn) {
            closeBtn.click()
            console.log('JobHunt AI: Closed contact info modal')
          } else {
            // Try pressing escape
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
          }
        }

        resolve({ email, phone })
      }, 1500) // Wait 1.5s for modal to load
    })
  }

  // Extract profile data from LinkedIn profile page
  async function extractProfileData() {
    try {
      console.log('JobHunt AI: Starting profile data extraction...')

      // LinkedIn 2025 uses hashed class names, so we parse the text content instead
      const mainSection = document.querySelector('main section')
      const profileText = mainSection?.innerText || ''

      console.log('JobHunt AI: Profile text (first 500 chars):', profileText.substring(0, 500))

      if (!profileText) {
        console.log('JobHunt AI: No profile text found')
        return null
      }

      // Split by newlines and filter empty lines
      const lines = profileText.split('\n').map(l => l.trim()).filter(l => l && l !== '·')

      console.log('JobHunt AI: Parsed lines:', lines.slice(0, 15))

      // Parse the structure:
      // Line 0: Name
      // Line 1: Usually "· 1st" or "· 2nd" (connection degree) - skip
      // Line 2: Headline/Title
      // Then: Location, Company info, etc.

      let name = ''
      let headline = ''
      let location = ''
      let company = ''
      let mutualConnections = []

      // Find name - first substantial line (not connection degree)
      for (let i = 0; i < Math.min(5, lines.length); i++) {
        const line = lines[i]
        // Skip connection degree indicators
        if (line.match(/^(1st|2nd|3rd|\d+th)$/i)) continue
        // Skip "Message", "Connect", etc buttons
        if (['Message', 'Connect', 'Follow', 'More', 'Pending'].includes(line)) continue
        // Name is usually first valid line
        if (line.length > 1 && line.length < 60 && !line.includes('|') && !line.includes('followers')) {
          name = line
          break
        }
      }

      // Find headline - usually contains "|" or job-related keywords, or is after the name
      for (let i = 0; i < Math.min(10, lines.length); i++) {
        const line = lines[i]
        if (line === name) continue
        // Headline often has | separators or is a longer description
        if (line.includes('|') ||
            line.toLowerCase().includes('recruiter') ||
            line.toLowerCase().includes('manager') ||
            line.toLowerCase().includes('engineer') ||
            line.toLowerCase().includes('developer') ||
            line.toLowerCase().includes('consultant') ||
            line.toLowerCase().includes('specialist') ||
            line.toLowerCase().includes('director') ||
            line.toLowerCase().includes('head of') ||
            line.toLowerCase().includes('hr ') ||
            line.toLowerCase().includes('talent')) {
          headline = line
          break
        }
      }

      // Find location - usually a place name (city, country)
      const locationPatterns = [
        /^[A-Z][a-z]+,\s*[A-Z][a-z]+/, // City, Country
        /^[A-Z][a-z]+\s*·/, // City ·
        /^(Egypt|India|Pakistan|USA|UK|United States|United Kingdom|Canada|Australia|Germany|France|UAE|Dubai|Singapore|China|Japan)/i
      ]
      for (let i = 0; i < Math.min(15, lines.length); i++) {
        const line = lines[i]
        if (line === name || line === headline) continue
        for (const pattern of locationPatterns) {
          if (pattern.test(line)) {
            location = line.replace(/\s*·\s*$/, '').trim()
            break
          }
        }
        if (location) break
        // Also check for short location-like entries
        if (line.length < 40 && !line.includes('|') && !line.includes('followers') &&
            !line.includes('connections') && !line.includes('mutual') &&
            !['Message', 'Connect', 'Follow', 'More', 'Contact info', 'Pending'].includes(line)) {
          // Could be location if it's after headline
          const nameIdx = lines.indexOf(name)
          const headlineIdx = lines.indexOf(headline)
          if (i > headlineIdx && i < headlineIdx + 4) {
            location = line
            break
          }
        }
      }

      // Find company - look for company-like patterns
      for (let i = 0; i < Math.min(20, lines.length); i++) {
        const line = lines[i]
        if (line === name || line === headline || line === location) continue
        // Skip common non-company lines
        if (line.includes('followers') || line.includes('connections') ||
            line.includes('mutual') || line === 'Contact info' ||
            ['Message', 'Connect', 'Follow', 'More', 'Pending'].includes(line)) continue
        // Company is often after location, and before followers count
        if (line.length > 2 && line.length < 80 && !line.match(/^\d/)) {
          const idx = lines.indexOf(line)
          const locationIdx = lines.indexOf(location)
          if (idx > locationIdx && idx < locationIdx + 5) {
            company = line
            break
          }
        }
      }

      // Find mutual connections
      for (const line of lines) {
        if (line.includes('mutual connection')) {
          const match = line.match(/(\d+)\s*(other\s+)?mutual/)
          if (match) {
            mutualConnections = [`${match[1]} mutual connections`]
          } else {
            mutualConnections = [line]
          }
          break
        }
      }

      // Profile image - find the actual profile photo, NOT cover photo
      let profileImageUrl = ''

      // Method 1: Find by specific profile picture classes
      const profilePicSelectors = [
        'img.pv-top-card-profile-picture__image',
        'img.presence-entity__image',
        'img.EntityPhoto-circle-9',
        'img.EntityPhoto-circle-8',
        'img.EntityPhoto-circle-7',
        'button[aria-label*="profile photo"] img',
        'button[aria-label*="profile picture"] img',
        '[data-test-id="profile-photo"] img',
      ]

      for (const selector of profilePicSelectors) {
        const img = document.querySelector(selector)
        if (img?.src && !img.src.includes('ghost') && !img.src.includes('placeholder')) {
          profileImageUrl = img.src
          console.log('JobHunt AI: Found profile pic with selector:', selector)
          break
        }
      }

      // Method 2: Find circular/square images (profile pics), exclude wide images (cover)
      if (!profileImageUrl) {
        const allImages = document.querySelectorAll('main section img')
        for (const img of allImages) {
          if (!img.src || img.src.includes('ghost') || img.src.includes('placeholder')) continue

          // Skip cover photos - they have 4:1 aspect ratio or are very wide
          const rect = img.getBoundingClientRect()
          const aspectRatio = rect.width / rect.height

          // Profile pics are roughly square (aspect ratio close to 1)
          // Cover photos are wide (aspect ratio > 2)
          if (aspectRatio > 0.7 && aspectRatio < 1.5 && rect.width > 50 && rect.width < 400) {
            // Check if it's not a company logo (usually smaller)
            if (rect.width > 80) {
              profileImageUrl = img.src
              console.log('JobHunt AI: Found profile pic by aspect ratio:', aspectRatio, rect.width, 'x', rect.height)
              break
            }
          }
        }
      }

      // Method 3: Look for image with person's name in alt text
      if (!profileImageUrl && name) {
        const nameBasedImg = document.querySelector(`img[alt*="${name.split(' ')[0]}"]`)
        if (nameBasedImg?.src && !nameBasedImg.src.includes('ghost')) {
          const rect = nameBasedImg.getBoundingClientRect()
          const aspectRatio = rect.width / rect.height
          // Make sure it's not a cover photo
          if (aspectRatio < 2) {
            profileImageUrl = nameBasedImg.src
            console.log('JobHunt AI: Found profile pic by name in alt')
          }
        }
      }

      console.log('JobHunt AI: Extracted values:', { name, headline, company, location })

      // Try to extract contact info (email/phone) from modal
      let email = ''
      let phone = ''
      try {
        const contactInfo = await extractContactInfo()
        email = contactInfo.email || ''
        phone = contactInfo.phone || ''
      } catch (e) {
        console.log('JobHunt AI: Could not extract contact info:', e)
      }

      // Build recruiter data object
      const recruiterData = {
        name,
        email,
        phone,
        linkedin_url: window.location.href.split('?')[0],
        company,
        job_title: headline,
        location,
        relationship: detectRelationship(headline),
        seniority_level: detectSeniority(headline),
        linkedin_headline: headline,
        mutual_connections: mutualConnections,
        profile_source: 'linkedin_extension',
        profile_image_url: profileImageUrl,
        source: 'linkedin',
        last_activity_date: new Date().toISOString(),
      }

      console.log('JobHunt AI: Final extracted profile data:', recruiterData)
      return recruiterData
    } catch (error) {
      console.error('JobHunt AI: Error extracting profile data', error)
      return null
    }
  }

  // Get Supabase config from extension storage
  async function getSupabaseConfig() {
    try {
      const result = await chrome.storage.local.get(['supabaseUrl', 'supabaseAnonKey', 'authUser'])
      return {
        url: result.supabaseUrl,
        key: result.supabaseAnonKey,
        token: result.authUser?.access_token,
      }
    } catch (e) {
      return null
    }
  }

  // Save recruiter to Supabase contacts table
  async function saveToSupabase(recruiterData, userId) {
    const config = await getSupabaseConfig()
    if (!config?.url || !config?.token) {
      console.log('JobHunt AI: Supabase not configured, saving locally only')
      return null
    }

    try {
      // First check if contact already exists (by LinkedIn URL)
      const checkResponse = await fetch(
        `${config.url}/rest/v1/contacts?user_id=eq.${userId}&linkedin_url=eq.${encodeURIComponent(recruiterData.linkedin_url)}`,
        {
          headers: {
            'Authorization': `Bearer ${config.token}`,
            'apikey': config.key,
          }
        }
      )

      if (checkResponse.ok) {
        const existing = await checkResponse.json()
        if (existing && existing.length > 0) {
          // Update existing contact
          const updateResponse = await fetch(
            `${config.url}/rest/v1/contacts?id=eq.${existing[0].id}`,
            {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.token}`,
                'apikey': config.key,
                'Prefer': 'return=representation'
              },
              body: JSON.stringify({
                ...recruiterData,
                updated_at: new Date().toISOString(),
              })
            }
          )

          if (updateResponse.ok) {
            const data = await updateResponse.json()
            return { data: data[0], isUpdate: true }
          }
        }
      }

      // Create new contact
      const response = await fetch(`${config.url}/rest/v1/contacts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.token}`,
          'apikey': config.key,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          ...recruiterData,
          user_id: userId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
      })

      if (response.ok) {
        const data = await response.json()
        return { data: data[0], isUpdate: false }
      }

      const errorText = await response.text()
      console.error('JobHunt AI: Save error:', errorText)
      return null
    } catch (e) {
      console.error('JobHunt AI: Supabase save error:', e)
      return null
    }
  }

  // Save recruiter contact
  async function saveRecruiter(recruiterData, userId = null) {
    if (!isExtensionValid()) {
      showToast('Please refresh page and try again', 'error')
      return false
    }

    try {
      // Get auth user if not provided
      if (!userId) {
        const authUser = await getAuthUser()
        if (!authUser) {
          showToast('Please login in extension first', 'error')
          return false
        }
        userId = authUser.id
      }

      // Save to Supabase
      const result = await saveToSupabase(recruiterData, userId)

      if (result) {
        if (result.isUpdate) {
          showToast('Recruiter profile updated!', 'success')
        } else {
          showToast('Recruiter saved to contacts!', 'success')
        }

        // Notify dashboard
        try {
          chrome.runtime.sendMessage({
            action: 'recruiterSaved',
            recruiter: result.data,
            userId,
            savedToSupabase: true,
          })
        } catch (e) {
          // Ignore messaging errors
        }

        return true
      } else {
        showToast('Failed to save recruiter', 'error')
        return false
      }
    } catch (error) {
      console.error('JobHunt AI: Error saving recruiter', error)
      showToast('Failed to save recruiter', 'error')
      return false
    }
  }

  // Check if this profile is already saved
  async function checkIfSaved(linkedinUrl) {
    if (!isExtensionValid()) return { saved: false }

    try {
      const authUser = await getAuthUser()
      if (!authUser) return { saved: false }

      const config = await getSupabaseConfig()
      if (!config?.url || !config?.token) return { saved: false }

      const cleanUrl = linkedinUrl.split('?')[0]
      const response = await fetch(
        `${config.url}/rest/v1/contacts?user_id=eq.${authUser.id}&linkedin_url=eq.${encodeURIComponent(cleanUrl)}&select=id,name`,
        {
          headers: {
            'Authorization': `Bearer ${config.token}`,
            'apikey': config.key,
          }
        }
      )

      if (response.ok) {
        const data = await response.json()
        return { saved: data && data.length > 0, contact: data?.[0] }
      }
      return { saved: false }
    } catch (e) {
      console.error('checkIfSaved error:', e)
      return { saved: false }
    }
  }

  // Inject floating save button
  async function injectFloatingButton() {
    console.log('JobHunt AI: injectFloatingButton() called')

    // Remove existing button if URL changed
    const existing = document.querySelector('.jobhunt-recruiter-btn')
    if (existing) {
      console.log('JobHunt AI: Found existing button, checking URL match')
      if (existing.dataset.profileUrl === window.location.href.split('?')[0]) {
        console.log('JobHunt AI: Button already exists for this profile, skipping')
        return
      }
      console.log('JobHunt AI: URL changed, removing old button')
      existing.remove()
    }

    console.log('JobHunt AI: Creating new button element')
    const floatingBtn = document.createElement('button')
    floatingBtn.className = 'jobhunt-recruiter-btn'
    floatingBtn.dataset.profileUrl = window.location.href.split('?')[0]

    // Apply inline styles to ensure visibility (backup if CSS injection fails)
    floatingBtn.style.cssText = `
      position: fixed !important;
      bottom: 100px !important;
      right: 24px !important;
      z-index: 2147483647 !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      padding: 12px 20px !important;
      background: linear-gradient(135deg, #00d4ff 0%, #7c3aed 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 12px !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      box-shadow: 0 4px 20px rgba(0, 212, 255, 0.4) !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      visibility: visible !important;
      opacity: 1 !important;
    `

    // Check if already saved
    const { saved } = await checkIfSaved(window.location.href)

    if (saved) {
      floatingBtn.classList.add('saved')
      floatingBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
      floatingBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
        <span>Saved</span>
      `
      floatingBtn.title = 'Already saved to JobHunt'
    } else {
      floatingBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <line x1="19" y1="8" x2="19" y2="14"/>
          <line x1="22" y1="11" x2="16" y2="11"/>
        </svg>
        <span>Save to JobHunt</span>
      `
      floatingBtn.title = 'Save this recruiter to JobHunt'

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

        // Check again if already saved
        const { saved: alreadySaved } = await checkIfSaved(window.location.href)
        if (alreadySaved) {
          showToast('Recruiter already saved!', 'error')
          floatingBtn.classList.add('saved')
          floatingBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
          floatingBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <span>Saved</span>
          `
          return
        }

        // Show saving state
        floatingBtn.classList.add('saving')
        floatingBtn.style.background = 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)'
        floatingBtn.style.cursor = 'wait'
        floatingBtn.innerHTML = `
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
          <span>Saving...</span>
        `

        const profileData = await extractProfileData()
        if (profileData && profileData.name) {
          const success = await saveRecruiter(profileData, authUser.id)
          if (success) {
            floatingBtn.classList.remove('saving')
            floatingBtn.classList.add('saved')
            floatingBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
            floatingBtn.style.cursor = 'pointer'
            floatingBtn.innerHTML = `
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <span>Saved!</span>
            `
          } else {
            floatingBtn.classList.remove('saving')
            floatingBtn.style.background = 'linear-gradient(135deg, #00d4ff 0%, #7c3aed 100%)'
            floatingBtn.style.cursor = 'pointer'
            floatingBtn.innerHTML = `
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <line x1="19" y1="8" x2="19" y2="14"/>
                <line x1="22" y1="11" x2="16" y2="11"/>
              </svg>
              <span>Save to JobHunt</span>
            `
          }
        } else {
          floatingBtn.classList.remove('saving')
          showToast('Could not extract profile details', 'error')
        }
      })
    }

    document.body.appendChild(floatingBtn)
    console.log('%c JobHunt AI: Button appended to DOM!', 'background: #10b981; color: white; font-size: 12px; padding: 4px 8px;')

    // Verify button is in DOM
    const verifyBtn = document.querySelector('.jobhunt-recruiter-btn')
    console.log('JobHunt AI: Button in DOM after append:', !!verifyBtn, verifyBtn)
  }

  // Add custom styles for the button
  function injectStyles() {
    if (document.getElementById('jobhunt-recruiter-styles')) return

    const style = document.createElement('style')
    style.id = 'jobhunt-recruiter-styles'
    style.textContent = `
      .jobhunt-recruiter-btn {
        position: fixed;
        bottom: 100px;
        right: 24px;
        z-index: 10000;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 20px;
        background: linear-gradient(135deg, #00d4ff 0%, #7c3aed 100%);
        color: white;
        border: none;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 20px rgba(0, 212, 255, 0.4);
        transition: all 0.3s ease;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      .jobhunt-recruiter-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 24px rgba(0, 212, 255, 0.5);
      }

      .jobhunt-recruiter-btn.saving {
        background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
        cursor: wait;
      }

      .jobhunt-recruiter-btn.saved {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        box-shadow: 0 4px 20px rgba(16, 185, 129, 0.4);
      }

      .jobhunt-recruiter-btn svg {
        flex-shrink: 0;
      }

      .jobhunt-recruiter-btn svg.spin {
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      /* Toast styles */
      .jobhunt-toast {
        position: fixed;
        bottom: 170px;
        right: 24px;
        z-index: 10001;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 14px 20px;
        background: #1f2937;
        color: white;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 500;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        animation: slideIn 0.3s ease;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      .jobhunt-toast.success svg {
        color: #10b981;
      }

      .jobhunt-toast.error svg {
        color: #ef4444;
      }

      .jobhunt-toast.hiding {
        animation: slideOut 0.3s ease forwards;
      }

      @keyframes slideIn {
        from {
          opacity: 0;
          transform: translateX(100px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }

      @keyframes slideOut {
        from {
          opacity: 1;
          transform: translateX(0);
        }
        to {
          opacity: 0;
          transform: translateX(100px);
        }
      }
    `
    document.head.appendChild(style)
  }

  // Check if current page is a LinkedIn profile page
  function isProfilePage() {
    const pathname = window.location.pathname
    const hostname = window.location.hostname
    const isLinkedIn = hostname.includes('linkedin.com')
    const isInPath = pathname.startsWith('/in/')

    console.log('JobHunt AI: isProfilePage check:', { hostname, pathname, isLinkedIn, isInPath })

    return isLinkedIn && isInPath
  }

  // Initialize
  function init() {
    console.log('%c JobHunt AI: init() called', 'background: #10b981; color: white; padding: 2px 6px; border-radius: 3px;')
    console.log('JobHunt AI: pathname =', window.location.pathname)
    console.log('JobHunt AI: isProfilePage() =', isProfilePage())

    if (!isProfilePage()) {
      console.log('JobHunt AI: Not a profile page (pathname must start with /in/), skipping')
      return
    }

    console.log('%c JobHunt AI: Profile page detected! Injecting button...', 'background: #00d4ff; color: black; padding: 2px 6px; border-radius: 3px;')
    injectStyles()

    // Wait for page to load - try multiple times
    const tryInjectButton = (attempts = 0) => {
      console.log(`JobHunt AI: Inject button attempt ${attempts + 1}/4`)

      // Check if button already exists
      const existingBtn = document.querySelector('.jobhunt-recruiter-btn')
      if (existingBtn) {
        console.log('JobHunt AI: Button already exists, skipping')
        return
      }

      injectFloatingButton().then(() => {
        console.log('%c JobHunt AI: Button injected successfully!', 'background: #10b981; color: white; padding: 2px 6px;')
      }).catch(err => {
        console.error('JobHunt AI: Error injecting button:', err)
      })

      // Retry a few times in case LinkedIn is slow to load
      if (attempts < 3) {
        setTimeout(() => tryInjectButton(attempts + 1), 2000)
      }
    }

    // Start injection after a small delay
    setTimeout(() => tryInjectButton(), 1000)

    // Watch for URL changes (SPA navigation)
    let lastUrl = window.location.href
    const checkUrlChange = () => {
      if (window.location.href !== lastUrl) {
        lastUrl = window.location.href
        console.log('JobHunt AI: URL changed to', lastUrl)
        if (isProfilePage()) {
          setTimeout(() => injectFloatingButton(), 1000)
        } else {
          // Remove button if not on profile page
          const btn = document.querySelector('.jobhunt-recruiter-btn')
          if (btn) btn.remove()
        }
      }
    }

    setInterval(checkUrlChange, 1000)
  }

  // Listen for messages from popup/background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'saveRecruiter') {
      if (isProfilePage()) {
        (async () => {
          const profileData = await extractProfileData()
          if (profileData && profileData.name) {
            saveRecruiter(profileData, message.userId)
          } else {
            showToast('Could not extract profile details', 'error')
          }
        })()
      }
    }
  })

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
