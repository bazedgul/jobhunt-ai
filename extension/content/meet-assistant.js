// JobHunt AI - Interview Assistant for Google Meet
// Phase 1: Core MVP - Caption Reading, AI Answers, Overlay Panel, Panic Button

;(function() {
  'use strict'

  console.log('🎤 JobHunt AI: Interview Assistant loaded')

  // Prevent multiple injections
  if (window.__jobhuntMeetAssistantLoaded) return
  window.__jobhuntMeetAssistantLoaded = true

  // State
  let isEnabled = false
  let isPanelVisible = false
  let panel = null
  let lastCaption = ''
  let lastQuestion = ''
  let captionObserver = null
  let userProfile = null // User's profile/resume data
  let isScreenSharing = false
  let mobileSessionId = null
  let screenShareObserver = null
  let settings = {
    aiProvider: 'groq', // groq (free & fast), gemini, or openai
    apiKey: '',
    groqApiKey: '',
    language: 'english',
    experienceLevel: 'mid',
    mobileMode: false // Send answers to mobile instead of showing on screen
  }

  // Initialize
  async function init() {
    console.log('🎤 Interview Assistant: Initializing...')

    // Load settings
    await loadSettings()

    // Load user profile for context
    await loadUserProfile()

    // Create UI
    createPanel()
    createToggleButton()

    // Setup keyboard shortcuts
    setupKeyboardShortcuts()

    // Listen for settings changes
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'local' && changes.interviewAssistantSettings) {
        settings = { ...settings, ...changes.interviewAssistantSettings.newValue }
        console.log('🎤 Settings updated:', settings)
      }
    })

    console.log('🎤 Interview Assistant: Ready!')
    if (userProfile) {
      console.log('🎤 Profile loaded:', userProfile.full_name || 'Anonymous')
    }

    // Start screen share detection
    startScreenShareDetection()

    // Generate mobile session ID
    generateMobileSession()
  }

  // Detect screen sharing in Google Meet
  function startScreenShareDetection() {
    console.log('🎤 Starting screen share detection...')

    // Method 1: Watch for Google Meet's "You are presenting" UI
    screenShareObserver = new MutationObserver(() => {
      checkScreenShareStatus()
    })

    screenShareObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'data-is-presenting']
    })

    // Check periodically as backup
    setInterval(checkScreenShareStatus, 2000)
  }

  function checkScreenShareStatus() {
    // Multiple ways to detect screen sharing in Google Meet
    const presentingIndicators = [
      // "You are presenting" text
      () => document.body.innerText.includes('You are presenting'),
      () => document.body.innerText.includes('Stop presenting'),
      // Presentation controls visible
      () => !!document.querySelector('[data-is-presenting="true"]'),
      () => !!document.querySelector('[aria-label*="Stop presenting"]'),
      () => !!document.querySelector('[aria-label*="presenting"]'),
      // Stop share button
      () => !!document.querySelector('[data-tooltip*="Stop presenting"]'),
      () => !!document.querySelector('[aria-label="Stop sharing"]')
    ]

    const wasScreenSharing = isScreenSharing
    isScreenSharing = presentingIndicators.some(check => {
      try { return check() } catch { return false }
    })

    if (isScreenSharing !== wasScreenSharing) {
      console.log('🎤 Screen share status changed:', isScreenSharing ? 'PRESENTING' : 'NOT PRESENTING')

      if (isScreenSharing) {
        // Auto-hide panel when screen sharing starts
        if (isPanelVisible && !settings.mobileMode) {
          console.log('🎤 ⚠️ Screen sharing detected! Hiding panel...')
          hidePanel()
          showScreenShareWarning()
        }
      }
    }
  }

  // Show brief notification for mobile mode
  function showMobileNotification(message) {
    // Remove any existing notification
    const existing = document.getElementById('jh-mobile-toast')
    if (existing) existing.remove()

    const toast = document.createElement('div')
    toast.id = 'jh-mobile-toast'
    toast.innerHTML = `
      <div style="
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #0a1a2a;
        border: 1px solid #00f5ff;
        border-radius: 8px;
        padding: 10px 16px;
        color: #00f5ff;
        font-size: 13px;
        z-index: 10001;
        box-shadow: 0 4px 20px rgba(0,245,255,0.2);
      ">
        ${message}
      </div>
    `
    document.body.appendChild(toast)
    setTimeout(() => toast.remove(), 2000)
  }

  function showScreenShareWarning() {
    // Brief toast notification (disappears quickly)
    const toast = document.createElement('div')
    toast.id = 'jh-screenshare-toast'
    toast.innerHTML = `
      <div style="
        position: fixed;
        bottom: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: #1a1a1a;
        border: 1px solid #f59e0b;
        border-radius: 8px;
        padding: 12px 20px;
        color: #f59e0b;
        font-size: 14px;
        z-index: 10001;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.5);
      ">
        <span>⚠️</span>
        <span>Screen sharing detected - AI Panel hidden. Use Mobile Mode for safety.</span>
      </div>
    `
    document.body.appendChild(toast)

    setTimeout(() => toast.remove(), 4000)
  }

  // Generate unique session for mobile companion
  function generateMobileSession() {
    mobileSessionId = 'jh_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6)
    console.log('🎤 Mobile session ID:', mobileSessionId)
  }

  // Load settings from storage
  async function loadSettings() {
    try {
      // Load user settings
      const result = await chrome.storage.local.get(['interviewAssistantSettings', 'groqApiKey'])

      if (result.interviewAssistantSettings) {
        settings = { ...settings, ...result.interviewAssistantSettings }
      }

      // Load Groq API key from config
      if (result.groqApiKey) {
        settings.groqApiKey = result.groqApiKey
        settings.aiProvider = 'groq'
        console.log('🎤 Groq API key loaded from config')
      }
    } catch (e) {
      console.error('🎤 Failed to load settings:', e)
    }
  }

  // Load user profile from Supabase for context
  async function loadUserProfile() {
    try {
      const storageData = await chrome.storage.local.get([
        'authUser', 'supabaseUrl', 'supabaseAnonKey'
      ])

      console.log('🎤 Storage check:', {
        hasAuthUser: !!storageData.authUser,
        hasToken: !!storageData.authUser?.access_token,
        hasUrl: !!storageData.supabaseUrl,
        userId: storageData.authUser?.id
      })

      if (!storageData.authUser?.access_token || !storageData.supabaseUrl) {
        console.log('🎤 No auth user or Supabase config, skipping profile load')
        console.log('🎤 TIP: Login to dashboard first to sync profile')
        return
      }

      console.log('🎤 Loading user profile for:', storageData.authUser.email)

      const url = `${storageData.supabaseUrl}/rest/v1/user_profiles?user_id=eq.${storageData.authUser.id}&select=*`
      console.log('🎤 Fetching from:', url)

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${storageData.authUser.access_token}`,
          'apikey': storageData.supabaseAnonKey
        }
      })

      console.log('🎤 Profile API response:', response.status, response.statusText)

      if (response.ok) {
        const profiles = await response.json()
        console.log('🎤 Profiles received:', profiles.length)

        if (profiles && profiles.length > 0) {
          userProfile = profiles[0]
          console.log('🎤 ✅ Profile loaded successfully:', {
            name: userProfile.full_name,
            headline: userProfile.headline,
            location: userProfile.location,
            skills: userProfile.parsed_skills?.length || 0,
            experience: userProfile.parsed_experience?.length || 0
          })
        } else {
          console.log('🎤 ⚠️ No profile found in database')
        }
      } else {
        const errorText = await response.text()
        console.warn('🎤 ❌ Failed to load profile:', response.status, errorText)
      }
    } catch (e) {
      console.error('🎤 ❌ Error loading profile:', e)
    }
  }

  // Build profile context for AI
  function buildProfileContext() {
    if (!userProfile) {
      console.log('🎤 buildProfileContext: No profile available')
      return ''
    }

    console.log('🎤 Building profile context from:', userProfile.full_name)

    let context = '\n\n--- CANDIDATE PROFILE (Answer based on this) ---\n'

    // Basic info
    if (userProfile.full_name) {
      context += `Name: ${userProfile.full_name}\n`
    }
    if (userProfile.headline) {
      context += `Current Role: ${userProfile.headline}\n`
    }
    if (userProfile.location) {
      context += `Location: ${userProfile.location}\n`
    }
    if (userProfile.experience_level) {
      context += `Experience Level: ${userProfile.experience_level}\n`
    }

    // Summary
    if (userProfile.parsed_summary) {
      context += `\nProfessional Summary:\n${userProfile.parsed_summary}\n`
    }

    // Skills
    if (userProfile.parsed_skills && userProfile.parsed_skills.length > 0) {
      const skillNames = userProfile.parsed_skills.map(s =>
        typeof s === 'string' ? s : (s.name || s.skill_name || '')
      ).filter(Boolean)
      if (skillNames.length > 0) {
        context += `\nSkills: ${skillNames.join(', ')}\n`
      }
    }

    // Experience
    if (userProfile.parsed_experience && userProfile.parsed_experience.length > 0) {
      context += `\nWork Experience:\n`
      userProfile.parsed_experience.slice(0, 3).forEach((exp, i) => {
        const title = exp.title || exp.position || ''
        const company = exp.company || exp.organization || ''
        const duration = exp.duration || exp.dates || ''
        const description = exp.description || exp.responsibilities || ''

        if (title || company) {
          context += `${i + 1}. ${title}${company ? ' at ' + company : ''}${duration ? ' (' + duration + ')' : ''}\n`
          if (description) {
            context += `   ${description.substring(0, 200)}${description.length > 200 ? '...' : ''}\n`
          }
        }
      })
    }

    // Education
    if (userProfile.parsed_education && userProfile.parsed_education.length > 0) {
      context += `\nEducation:\n`
      userProfile.parsed_education.slice(0, 2).forEach((edu, i) => {
        const degree = edu.degree || edu.qualification || ''
        const institution = edu.institution || edu.school || edu.university || ''
        const year = edu.year || edu.graduation_year || ''

        if (degree || institution) {
          context += `${i + 1}. ${degree}${institution ? ' from ' + institution : ''}${year ? ' (' + year + ')' : ''}\n`
        }
      })
    }

    // Target roles and goals
    if (userProfile.target_roles && userProfile.target_roles.length > 0) {
      context += `\nTarget Roles: ${userProfile.target_roles.join(', ')}\n`
    }
    if (userProfile.career_goals) {
      context += `Career Goals: ${userProfile.career_goals}\n`
    }

    // LinkedIn/Portfolio
    if (userProfile.linkedin_url) {
      context += `LinkedIn: ${userProfile.linkedin_url}\n`
    }
    if (userProfile.portfolio_url) {
      context += `Portfolio: ${userProfile.portfolio_url}\n`
    }
    if (userProfile.github_username) {
      context += `GitHub: github.com/${userProfile.github_username}\n`
    }

    context += '--- END PROFILE ---\n'

    return context
  }

  // Format answer with proper spacing between languages
  function formatAnswer(answer) {
    if (!answer) return ''

    // Escape HTML
    let formatted = answer
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

    // Replace --- with styled divider for language separation
    formatted = formatted.replace(/\n*---\n*/g, `</p>
      <div style="
        margin: 12px 0;
        padding: 6px 12px;
        background: linear-gradient(90deg, transparent, #1a2a3a, transparent);
        border-radius: 4px;
        text-align: center;
        color: #00f5ff;
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 1px;
      ">📝 ROMAN URDU</div>
      <p style="margin: 0;">`)

    // Split into paragraphs and wrap
    const paragraphs = formatted.split(/\n\n+/)
    formatted = paragraphs
      .map(p => `<p style="margin: 0 0 10px 0;">${p.replace(/\n/g, '<br>')}</p>`)
      .join('')

    return formatted
  }

  // Create toggle button (floating)
  function createToggleButton() {
    const btn = document.createElement('div')
    btn.id = 'jh-meet-toggle'
    btn.innerHTML = `
      <button id="jh-toggle-btn" title="Toggle Interview AI Assistant">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
          <line x1="12" x2="12" y1="19" y2="22"/>
        </svg>
      </button>
    `

    const style = document.createElement('style')
    style.textContent = `
      #jh-meet-toggle {
        position: fixed;
        bottom: 10px;
        left: 5px;
        z-index: 9999;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        opacity: 0;
        transition: opacity 0.3s;
      }
      /* Only show on hover at bottom-left corner */
      #jh-meet-toggle:hover,
      #jh-meet-toggle.force-show {
        opacity: 1;
      }
      /* Invisible trigger zone */
      #jh-meet-toggle::before {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        width: 60px;
        height: 60px;
        cursor: pointer;
      }
      #jh-toggle-btn {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: rgba(26, 26, 26, 0.8);
        border: 1px solid #333;
        color: #666;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      }
      #jh-toggle-btn svg {
        width: 16px;
        height: 16px;
      }
      #jh-toggle-btn:hover {
        border-color: #00f5ff;
        color: #00f5ff;
      }
      #jh-toggle-btn.active {
        background: rgba(0, 245, 255, 0.9);
        border-color: #00f5ff;
        color: #000;
      }
    `

    document.head.appendChild(style)
    document.body.appendChild(btn)

    document.getElementById('jh-toggle-btn').addEventListener('click', toggleAssistant)
  }

  // Create AI panel
  function createPanel() {
    panel = document.createElement('div')
    panel.id = 'jh-ai-panel'
    panel.innerHTML = `
      <div class="jh-panel-header">
        <div class="jh-panel-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
          </svg>
          <span>Interview AI</span>
        </div>
        <div class="jh-panel-controls">
          <button id="jh-panel-settings" title="Settings">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
            </svg>
          </button>
          <button id="jh-panel-close" title="Close (Esc)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      <div class="jh-panel-status" id="jh-status">
        <span class="jh-status-dot"></span>
        <span id="jh-status-text">Waiting for captions...</span>
      </div>

      <div class="jh-panel-content">
        <div class="jh-section" id="jh-question-section" style="display: none;">
          <div class="jh-section-label">QUESTION DETECTED</div>
          <div class="jh-question" id="jh-question-text"></div>
        </div>

        <div class="jh-section" id="jh-answer-section" style="display: none;">
          <div class="jh-section-label">SUGGESTED ANSWER</div>
          <div class="jh-answer" id="jh-answer-text"></div>
          <button class="jh-copy-btn" id="jh-copy-answer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
            Copy
          </button>
        </div>

        <div class="jh-section jh-help" id="jh-help-section">
          <p>📍 Turn on <strong>Captions</strong> in Google Meet</p>
          <p>🎯 AI will detect questions and suggest answers</p>
          <p>⌨️ Press <strong>Esc</strong> to hide instantly</p>
        </div>

        <div class="jh-section jh-test-section">
          <div class="jh-section-label">TEST AI (Manual)</div>
          <input type="text" class="jh-test-input" id="jh-test-question" placeholder="Type a question to test...">
          <button class="jh-test-btn" id="jh-test-btn">Test AI</button>
        </div>
      </div>

      <div class="jh-panel-footer">
        <span class="jh-shortcut">Esc = Hide</span>
        <span class="jh-branding">JobHunt<span>AI</span></span>
      </div>
    `

    const style = document.createElement('style')
    style.id = 'jh-panel-styles'
    style.textContent = `
      #jh-ai-panel {
        position: fixed;
        top: 50%;
        right: 15px;
        transform: translateY(-50%);
        width: 360px;
        max-height: 85vh;
        background: #0d0d0d;
        border: 1px solid #2a2a2a;
        border-radius: 12px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        z-index: 10000;
        display: none;
        flex-direction: column;
        box-shadow: 0 8px 32px rgba(0,0,0,0.6);
        overflow: hidden;
      }
      #jh-ai-panel.visible {
        display: flex;
      }
      /* Custom scrollbar */
      #jh-ai-panel ::-webkit-scrollbar {
        width: 5px;
      }
      #jh-ai-panel ::-webkit-scrollbar-track {
        background: transparent;
      }
      #jh-ai-panel ::-webkit-scrollbar-thumb {
        background: #333;
        border-radius: 3px;
      }
      #jh-ai-panel ::-webkit-scrollbar-thumb:hover {
        background: #444;
      }
      .jh-panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 14px 16px;
        background: #0a0a0a;
        border-bottom: 1px solid #222;
      }
      .jh-panel-title {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #fff;
        font-weight: 600;
        font-size: 14px;
      }
      .jh-panel-title svg {
        color: #00f5ff;
      }
      .jh-panel-controls {
        display: flex;
        gap: 4px;
      }
      .jh-panel-controls button {
        background: transparent;
        border: none;
        color: #666;
        cursor: pointer;
        padding: 6px;
        border-radius: 6px;
        transition: all 0.15s;
      }
      .jh-panel-controls button:hover {
        background: #222;
        color: #fff;
      }
      .jh-panel-status {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        background: #0f0f0f;
        border-bottom: 1px solid #222;
        font-size: 12px;
        color: #888;
      }
      .jh-status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #666;
      }
      .jh-panel-status.listening .jh-status-dot {
        background: #22c55e;
        animation: pulse 1.5s infinite;
      }
      .jh-panel-status.processing .jh-status-dot {
        background: #f59e0b;
        animation: pulse 0.5s infinite;
      }
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
      .jh-panel-content {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 12px 14px;
        min-height: 0;
        text-align: left;
      }
      .jh-section {
        margin-bottom: 14px;
        text-align: left;
      }
      .jh-section-label {
        font-size: 10px;
        font-weight: 600;
        color: #888;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 6px;
        text-align: left;
      }
      .jh-question {
        background: #1a1a1a;
        border: 1px solid #333;
        border-left: 3px solid #f59e0b;
        border-radius: 8px;
        padding: 12px;
        color: #fff;
        font-size: 13px;
        line-height: 1.5;
        text-align: left;
        word-wrap: break-word;
      }
      .jh-answer {
        background: #0a1a1a;
        border: 1px solid #1a3a3a;
        border-left: 3px solid #00f5ff;
        border-radius: 8px;
        padding: 14px;
        color: #e0e0e0;
        font-size: 13px;
        line-height: 1.65;
        margin-bottom: 10px;
        max-height: 50vh;
        overflow-y: auto;
        scroll-behavior: smooth;
        text-align: left;
        word-wrap: break-word;
      }
      .jh-answer p {
        margin: 0 0 12px 0;
        text-align: left;
      }
      .jh-answer p:last-child {
        margin-bottom: 0;
      }
      .jh-copy-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        background: #222;
        border: 1px solid #333;
        color: #888;
        padding: 8px 12px;
        border-radius: 6px;
        font-size: 12px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .jh-copy-btn:hover {
        background: #333;
        color: #fff;
      }
      .jh-copy-btn.copied {
        background: #22c55e;
        border-color: #22c55e;
        color: #fff;
      }
      .jh-help {
        text-align: center;
        color: #666;
        font-size: 13px;
        line-height: 2;
      }
      .jh-help strong {
        color: #00f5ff;
      }
      .jh-panel-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 16px;
        background: #0a0a0a;
        border-top: 1px solid #222;
        font-size: 11px;
      }
      .jh-shortcut {
        color: #555;
        background: #1a1a1a;
        padding: 3px 8px;
        border-radius: 4px;
      }
      .jh-branding {
        color: #666;
      }
      .jh-branding span {
        color: #00f5ff;
      }
      .jh-test-section {
        border-top: 1px solid #333;
        padding-top: 16px;
        margin-top: 16px;
      }
      .jh-test-input {
        width: 100%;
        padding: 10px 12px;
        background: #0a0a0a;
        border: 1px solid #333;
        border-radius: 8px;
        color: #fff;
        font-size: 13px;
        margin-bottom: 8px;
        box-sizing: border-box;
      }
      .jh-test-input:focus {
        outline: none;
        border-color: #00f5ff;
      }
      .jh-test-btn {
        width: 100%;
        padding: 10px;
        background: #00f5ff;
        border: none;
        border-radius: 8px;
        color: #000;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s;
      }
      .jh-test-btn:hover {
        background: #00d4e0;
      }
      .jh-test-btn:disabled {
        opacity: 0.6;
        cursor: wait;
      }
      /* Settings modal */
      #jh-settings-modal {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.8);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 10001;
      }
      #jh-settings-modal.visible {
        display: flex;
      }
      .jh-settings-card {
        background: #111;
        border: 1px solid #333;
        border-radius: 16px;
        width: 400px;
        max-width: 95vw;
        padding: 24px;
      }
      .jh-settings-title {
        color: #fff;
        font-size: 18px;
        font-weight: 600;
        margin-bottom: 20px;
      }
      .jh-settings-group {
        margin-bottom: 16px;
      }
      .jh-settings-label {
        display: block;
        color: #888;
        font-size: 12px;
        margin-bottom: 6px;
      }
      .jh-settings-input {
        width: 100%;
        padding: 10px 12px;
        background: #0a0a0a;
        border: 1px solid #333;
        border-radius: 8px;
        color: #fff;
        font-size: 14px;
        box-sizing: border-box;
      }
      .jh-settings-input:focus {
        outline: none;
        border-color: #00f5ff;
      }
      .jh-settings-select {
        width: 100%;
        padding: 10px 12px;
        background: #0a0a0a;
        border: 1px solid #333;
        border-radius: 8px;
        color: #fff;
        font-size: 14px;
      }
      .jh-settings-buttons {
        display: flex;
        gap: 10px;
        margin-top: 20px;
      }
      .jh-settings-btn {
        flex: 1;
        padding: 12px;
        border: none;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
      }
      .jh-settings-btn-cancel {
        background: #222;
        color: #888;
      }
      .jh-settings-btn-save {
        background: #00f5ff;
        color: #000;
      }
    `

    document.head.appendChild(style)
    document.body.appendChild(panel)

    // Create settings modal
    createSettingsModal()

    // Event listeners
    document.getElementById('jh-panel-close').addEventListener('click', hidePanel)
    document.getElementById('jh-panel-settings').addEventListener('click', showSettings)
    document.getElementById('jh-copy-answer').addEventListener('click', copyAnswer)

    // Test button
    document.getElementById('jh-test-btn').addEventListener('click', testAI)
    document.getElementById('jh-test-question').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') testAI()
    })
  }

  // Test AI manually
  async function testAI() {
    const input = document.getElementById('jh-test-question')
    const btn = document.getElementById('jh-test-btn')
    const question = input.value.trim()

    if (!question) {
      alert('Please enter a question to test')
      return
    }

    btn.disabled = true
    btn.textContent = 'Testing...'

    await handleQuestion(question)

    btn.disabled = false
    btn.textContent = 'Test AI'
    input.value = ''
  }

  // Create settings modal
  function createSettingsModal() {
    const modal = document.createElement('div')
    modal.id = 'jh-settings-modal'
    modal.innerHTML = `
      <div class="jh-settings-card">
        <div class="jh-settings-title">⚙️ Interview AI Settings</div>

        <div class="jh-settings-group jh-profile-status" id="jh-profile-status">
          <label class="jh-settings-label">Profile Status</label>
          <div class="jh-profile-info" id="jh-profile-info">
            <span class="jh-profile-dot"></span>
            <span id="jh-profile-name">Loading...</span>
          </div>
          <button class="jh-reload-profile-btn" id="jh-reload-profile">Reload Profile</button>
        </div>

        <div class="jh-settings-group">
          <label class="jh-settings-label">AI Provider</label>
          <select class="jh-settings-select" id="jh-ai-provider">
            <option value="groq">Groq LLaMA 3.3 (Free & Fast)</option>
            <option value="gemini">Google Gemini</option>
            <option value="openai">OpenAI GPT-4</option>
          </select>
        </div>

        <div class="jh-settings-group">
          <label class="jh-settings-label">Groq API Key (Get free: console.groq.com)</label>
          <input type="password" class="jh-settings-input" id="jh-groq-key" placeholder="gsk_...">
        </div>

        <div class="jh-settings-group">
          <label class="jh-settings-label">Response Language</label>
          <select class="jh-settings-select" id="jh-language">
            <option value="english">English</option>
            <option value="roman-urdu">Roman Urdu</option>
            <option value="both">English + Roman Urdu</option>
          </select>
        </div>

        <div class="jh-settings-group">
          <label class="jh-settings-label">Experience Level (from profile if set)</label>
          <select class="jh-settings-select" id="jh-experience">
            <option value="fresher">Fresher (0-1 years)</option>
            <option value="junior">Junior (1-3 years)</option>
            <option value="mid">Mid-Level (3-5 years)</option>
            <option value="senior">Senior (5+ years)</option>
          </select>
        </div>

        <div class="jh-settings-group jh-mobile-section">
          <label class="jh-settings-label">📱 Mobile Mode (Safe for Screen Share)</label>
          <div class="jh-mobile-toggle">
            <input type="checkbox" id="jh-mobile-mode" class="jh-toggle-checkbox">
            <label for="jh-mobile-mode" class="jh-toggle-label">
              <span class="jh-toggle-inner"></span>
              <span class="jh-toggle-switch"></span>
            </label>
            <span id="jh-mobile-status">Off</span>
          </div>
          <p class="jh-mobile-desc">When ON: Answers go to your phone instead of screen</p>
          <div id="jh-qr-container" style="display: none;">
            <p class="jh-qr-instruction">📱 Scan QR with phone to receive answers:</p>
            <div id="jh-qr-code"></div>
            <p class="jh-qr-link" id="jh-mobile-link"></p>
          </div>
        </div>

        <div class="jh-settings-buttons">
          <button class="jh-settings-btn jh-settings-btn-cancel" id="jh-settings-cancel">Cancel</button>
          <button class="jh-settings-btn jh-settings-btn-save" id="jh-settings-save">Save</button>
        </div>
      </div>
    `

    // Add extra styles for profile section
    const extraStyles = document.createElement('style')
    extraStyles.textContent = `
      .jh-profile-status {
        background: #0a0a0a;
        border: 1px solid #222;
        border-radius: 8px;
        padding: 12px !important;
        margin-bottom: 16px;
      }
      .jh-profile-info {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #fff;
        font-size: 14px;
        margin-bottom: 8px;
      }
      .jh-profile-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #666;
      }
      .jh-profile-dot.loaded {
        background: #22c55e;
      }
      .jh-profile-dot.error {
        background: #ef4444;
      }
      .jh-reload-profile-btn {
        width: 100%;
        padding: 8px;
        background: #222;
        border: 1px solid #333;
        border-radius: 6px;
        color: #888;
        font-size: 12px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .jh-reload-profile-btn:hover {
        background: #333;
        color: #fff;
      }
      /* Mobile Mode Styles */
      .jh-mobile-section {
        background: linear-gradient(135deg, #0a1a2a 0%, #0a0a0a 100%);
        border: 1px solid #1a3a5a;
        border-radius: 8px;
        padding: 12px !important;
      }
      .jh-mobile-toggle {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 8px 0;
      }
      .jh-toggle-checkbox {
        display: none;
      }
      .jh-toggle-label {
        position: relative;
        width: 50px;
        height: 26px;
        background: #333;
        border-radius: 13px;
        cursor: pointer;
        transition: all 0.3s;
      }
      .jh-toggle-checkbox:checked + .jh-toggle-label {
        background: #00f5ff;
      }
      .jh-toggle-switch {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 20px;
        height: 20px;
        background: #fff;
        border-radius: 50%;
        transition: all 0.3s;
      }
      .jh-toggle-checkbox:checked + .jh-toggle-label .jh-toggle-switch {
        left: 27px;
      }
      #jh-mobile-status {
        color: #888;
        font-size: 13px;
      }
      .jh-mobile-desc {
        color: #666;
        font-size: 11px;
        margin: 4px 0 0 0;
      }
      #jh-qr-container {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid #333;
        text-align: center;
      }
      .jh-qr-instruction {
        color: #00f5ff;
        font-size: 12px;
        margin-bottom: 10px;
      }
      #jh-qr-code {
        display: inline-block;
        padding: 10px;
        background: #fff;
        border-radius: 8px;
      }
      #jh-qr-code img, #jh-qr-code canvas {
        display: block;
      }
      .jh-qr-link {
        color: #666;
        font-size: 10px;
        margin-top: 8px;
        word-break: break-all;
      }
    `
    document.head.appendChild(extraStyles)

    document.body.appendChild(modal)

    // Events
    document.getElementById('jh-settings-cancel').addEventListener('click', hideSettings)
    document.getElementById('jh-settings-save').addEventListener('click', saveSettings)
    document.getElementById('jh-reload-profile').addEventListener('click', async () => {
      const btn = document.getElementById('jh-reload-profile')
      btn.textContent = 'Loading...'
      btn.disabled = true
      await loadUserProfile()
      updateProfileStatus()
      btn.textContent = 'Reload Profile'
      btn.disabled = false
    })

    // Mobile mode toggle
    document.getElementById('jh-mobile-mode').addEventListener('change', (e) => {
      settings.mobileMode = e.target.checked
      document.getElementById('jh-mobile-status').textContent = settings.mobileMode ? 'ON - Answers go to phone' : 'Off'
      document.getElementById('jh-mobile-status').style.color = settings.mobileMode ? '#00f5ff' : '#888'
      document.getElementById('jh-qr-container').style.display = settings.mobileMode ? 'block' : 'none'

      if (settings.mobileMode) {
        generateQRCode()
      }
    })

    modal.addEventListener('click', (e) => {
      if (e.target === modal) hideSettings()
    })
  }

  // Generate QR code for mobile companion
  function generateQRCode() {
    const container = document.getElementById('jh-qr-code')
    const linkEl = document.getElementById('jh-mobile-link')

    if (!container) return

    // Mobile companion URL
    const mobileUrl = `https://jobhunt-ai-eight.vercel.app/interview-mobile?session=${mobileSessionId}`

    linkEl.textContent = mobileUrl

    // Create QR code using simple canvas approach
    container.innerHTML = ''

    // Use a QR code API for simplicity
    const qrImg = document.createElement('img')
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(mobileUrl)}`
    qrImg.alt = 'QR Code'
    qrImg.style.width = '150px'
    qrImg.style.height = '150px'
    container.appendChild(qrImg)

    console.log('🎤 Mobile QR generated:', mobileUrl)
  }

  // Send answer to mobile via Supabase (cross-device sync)
  async function sendAnswerToMobile(question, answer) {
    if (!mobileSessionId) {
      console.log('🎤 No mobile session ID')
      return false
    }

    console.log('🎤 Attempting to send answer to mobile...')
    console.log('🎤 Session ID:', mobileSessionId)

    try {
      const storageData = await chrome.storage.local.get([
        'supabaseUrl', 'supabaseAnonKey', 'authUser'
      ])

      console.log('🎤 Mobile sync auth check:', {
        hasUrl: !!storageData.supabaseUrl,
        hasKey: !!storageData.supabaseAnonKey,
        hasToken: !!storageData.authUser?.access_token
      })

      if (!storageData.supabaseUrl || !storageData.authUser?.access_token) {
        console.log('🎤 ❌ Cannot send to mobile: no auth - login to dashboard first')
        return false
      }

      const data = {
        session_id: mobileSessionId,
        user_id: storageData.authUser.id,
        question: question,
        answer: answer,
        created_at: new Date().toISOString()
      }

      console.log('🎤 Sending to interview_answers table...')

      // Store in Supabase for mobile to fetch
      const response = await fetch(`${storageData.supabaseUrl}/rest/v1/interview_answers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${storageData.authUser.access_token}`,
          'apikey': storageData.supabaseAnonKey,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(data)
      })

      console.log('🎤 Mobile sync response:', response.status)

      if (response.ok) {
        console.log('🎤 ✅ Answer sent to mobile via Supabase!')
        return true
      } else {
        const errorText = await response.text()
        console.log('🎤 ❌ Supabase error:', response.status, errorText)

        // Check for JWT expired - need to re-login
        if (response.status === 401 && errorText.includes('JWT expired')) {
          console.log('🎤 ⚠️ JWT expired! User needs to re-login to dashboard')
          showMobileNotification('⚠️ Session expired - Please re-login to dashboard')
        }
        return false
      }

    } catch (e) {
      console.error('🎤 ❌ Error sending to mobile:', e)
      return false
    }
  }

  // Update profile status in settings
  function updateProfileStatus() {
    const dot = document.querySelector('.jh-profile-dot')
    const name = document.getElementById('jh-profile-name')

    if (!dot || !name) return

    if (userProfile && userProfile.full_name) {
      dot.classList.add('loaded')
      dot.classList.remove('error')
      name.textContent = `${userProfile.full_name} (${userProfile.headline || 'No headline'})`
      name.style.color = '#22c55e'
    } else if (userProfile) {
      dot.classList.add('loaded')
      dot.classList.remove('error')
      name.textContent = 'Profile loaded (no name set)'
      name.style.color = '#f59e0b'
    } else {
      dot.classList.remove('loaded')
      dot.classList.add('error')
      name.textContent = 'Not connected - Login to dashboard first'
      name.style.color = '#ef4444'
    }
  }

  // Toggle assistant on/off
  function toggleAssistant() {
    isEnabled = !isEnabled
    const btn = document.getElementById('jh-toggle-btn')

    if (isEnabled) {
      btn.classList.add('active')
      showPanel()
      startCaptionMonitoring()
    } else {
      btn.classList.remove('active')
      hidePanel()
      stopCaptionMonitoring()
    }
  }

  // Show/hide panel
  function showPanel() {
    panel.classList.add('visible')
    isPanelVisible = true
  }

  function hidePanel() {
    panel.classList.remove('visible')
    isPanelVisible = false
  }

  // Show/hide settings
  function showSettings() {
    const modal = document.getElementById('jh-settings-modal')
    modal.classList.add('visible')

    // Load current settings
    document.getElementById('jh-ai-provider').value = settings.aiProvider
    document.getElementById('jh-groq-key').value = settings.groqApiKey || ''
    document.getElementById('jh-language').value = settings.language

    // Use experience from profile if available, else from settings
    const expLevel = userProfile?.experience_level || settings.experienceLevel || 'mid'
    document.getElementById('jh-experience').value = expLevel

    // Update profile status
    updateProfileStatus()

    // Update mobile mode toggle
    document.getElementById('jh-mobile-mode').checked = settings.mobileMode
    document.getElementById('jh-mobile-status').textContent = settings.mobileMode ? 'ON - Answers go to phone' : 'Off'
    document.getElementById('jh-mobile-status').style.color = settings.mobileMode ? '#00f5ff' : '#888'
    document.getElementById('jh-qr-container').style.display = settings.mobileMode ? 'block' : 'none'

    if (settings.mobileMode) {
      generateQRCode()
    }
  }

  function hideSettings() {
    document.getElementById('jh-settings-modal').classList.remove('visible')
  }

  async function saveSettings() {
    settings.aiProvider = document.getElementById('jh-ai-provider').value
    settings.groqApiKey = document.getElementById('jh-groq-key').value
    settings.language = document.getElementById('jh-language').value
    settings.experienceLevel = document.getElementById('jh-experience').value

    // Save to chrome storage
    await chrome.storage.local.set({
      interviewAssistantSettings: settings,
      groqApiKey: settings.groqApiKey
    })

    hideSettings()
    updateStatus('Settings saved!', 'listening')
    console.log('🎤 Settings saved:', settings)
  }

  // Caption monitoring
  function startCaptionMonitoring() {
    console.log('🎤 Starting caption monitoring...')
    updateStatus('Listening for captions...', 'listening')

    // Start observing immediately
    observeAllCaptions()

    // Also poll for captions every 2 seconds as backup
    setInterval(() => {
      if (isEnabled) {
        extractCaptionText()
      }
    }, 2000)

    console.log('🎤 Caption monitoring started - polling every 2s')
  }

  function stopCaptionMonitoring() {
    if (captionObserver) {
      captionObserver.disconnect()
      captionObserver = null
    }
    updateStatus('Stopped', '')
  }

  function observeCaptions(container) {
    console.log('🎤 Observing caption container:', container)

    captionObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList' || mutation.type === 'characterData') {
          extractCaptionText()
        }
      }
    })

    captionObserver.observe(container, {
      childList: true,
      subtree: true,
      characterData: true
    })
  }

  function observeAllCaptions() {
    console.log('🎤 Observing all caption elements...')

    captionObserver = new MutationObserver((mutations) => {
      extractCaptionText()
    })

    captionObserver.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    })
  }

  function extractCaptionText() {
    // Google Meet captions appear at the bottom of screen
    // We need to find ONLY the actual caption text, not settings menus

    // The raw text from selectors often includes menu content
    // We need to extract just the caption portion

    let rawText = ''

    // Get all potential caption elements
    const selectors = ['.a4cQT', '.iTTPOb', '[jsname="tgaKEf"]', '[jsname="YSxPC"]']

    for (const selector of selectors) {
      try {
        const elements = document.querySelectorAll(selector)
        for (const el of elements) {
          const text = el.textContent?.trim()
          if (text && text.length > 10) {
            rawText = text
            break
          }
        }
        if (rawText) break
      } catch (e) {}
    }

    if (!rawText) return

    // Extract ONLY the caption part - it comes after settings and before "arrow_downward"
    // Pattern: ...settingsOpen caption settings[CAPTIONS HERE]arrow_downwardJump to bottom

    let captionText = rawText

    // Remove everything before "Open caption settings" or "settingsOpen"
    const settingsIndex = rawText.indexOf('Open caption settings')
    if (settingsIndex > -1) {
      captionText = rawText.substring(settingsIndex + 'Open caption settings'.length)
    } else {
      const settingsIndex2 = rawText.indexOf('settingsOpen')
      if (settingsIndex2 > -1) {
        captionText = rawText.substring(settingsIndex2 + 'settingsOpen caption settings'.length)
      }
    }

    // Remove "arrow_downward" and everything after
    const arrowIndex = captionText.indexOf('arrow_downward')
    if (arrowIndex > -1) {
      captionText = captionText.substring(0, arrowIndex)
    }

    // Clean up
    captionText = captionText.trim()

    // Skip if empty or same as last
    if (!captionText || captionText.length < 3 || captionText === lastCaption) {
      return
    }

    console.log('🎤 Raw caption extracted:', captionText)

    // Now parse the caption - format: "SpeakerName1Text1 SpeakerName2Text2..."
    // Example: "YouHello there bgHow are you?"

    // Split by speaker patterns (Name followed by capital or text)
    // Look for the LAST speaker's text (most recent)
    const speakerPattern = /([A-Za-z]{1,20})([A-Z][a-z].*?)(?=(?:[A-Za-z]{1,20}[A-Z])|$)/g
    const matches = [...captionText.matchAll(speakerPattern)]

    if (matches.length === 0) {
      // No pattern found, use the whole text
      lastCaption = captionText
      console.log('🎤 Caption (no speaker):', captionText)

      if (isQuestion(captionText)) {
        handleQuestion(captionText)
      }
      return
    }

    // Get the last match (most recent speaker)
    const lastMatch = matches[matches.length - 1]
    const speaker = lastMatch[1]
    const spokenText = lastMatch[2].trim()

    lastCaption = captionText

    // Check if it's "You" (user's own speech)
    if (speaker.toLowerCase() === 'you') {
      console.log('🎤 Your speech (ignored):', spokenText.substring(0, 50))
      updateStatus('You: ' + spokenText.substring(0, 25) + '...', 'listening')
      return // Don't respond to your own questions
    }

    // It's from interviewer!
    console.log('🎤 Interviewer (' + speaker + '):', spokenText)
    updateStatus(speaker + ': ' + spokenText.substring(0, 25) + '...', 'listening')

    // Check if it's a question and respond
    if (isQuestion(spokenText)) {
      handleQuestion(spokenText)
    }
  }

  // Detect if text is a question
  function isQuestion(text) {
    const lowerText = text.toLowerCase()

    // Question patterns - check ANYWHERE in text, not just start
    const questionPatterns = [
      /\?/,  // Contains question mark anywhere

      // English question words
      /\b(what|how|why|when|where|which|who)\b/i,
      /\b(can you|could you|tell me|describe|explain|walk me through)\b/i,
      /\b(about yourself|your experience|your background|your skills)\b/i,
      /\b(introduce|introduction|strength|weakness|salary|expect)\b/i,

      // Roman Urdu - Question words
      /\b(kya|kaise|kyun|kyon|kab|kahan|kaun|konsa|konsi|kitna|kitni|kitne)\b/i,

      // Roman Urdu - Request phrases
      /\b(batao|bataiye|batain|batayen|samjhao|samjhaiye)\b/i,
      /\b(apne baare|apna|apni|tumhara|tumhari|aapka|aapki)\b/i,

      // Roman Urdu - Interview phrases
      /\b(tajurba|experience|skills|maharat|kaam|job|naukri)\b/i,
      /\b(pichli|pehle|agla|future|goals|maqsad)\b/i,
      /\b(tankhwah|salary|pagaar|expect|umeed)\b/i,
      /\b(kamzori|strength|taqat|weakness|achhai|burai)\b/i,
      /\b(seekha|sikhaya|kiya|banaya|project)\b/i,
      /\b(introduce|taaruf|parichay)\b/i,

      // Common interview starters in Roman Urdu
      /\b(zara|thora|please|meharbani)\b/i,
    ]

    const isQ = questionPatterns.some(pattern => pattern.test(lowerText) || pattern.test(text))
    console.log('🎤 isQuestion check:', text.substring(0, 50), '=> ', isQ)
    return isQ
  }

  // Handle detected question
  async function handleQuestion(question) {
    if (question === lastQuestion) {
      console.log('🎤 Same question as before, skipping:', question.substring(0, 30))
      return
    }
    lastQuestion = question

    console.log('🎤 ⭐ NEW QUESTION DETECTED:', question)
    console.log('🎤 Mobile mode:', settings.mobileMode)
    console.log('🎤 Groq API key present:', !!settings.groqApiKey)

    // Show question in panel
    document.getElementById('jh-question-section').style.display = 'block'
    document.getElementById('jh-question-text').textContent = question
    document.getElementById('jh-answer-section').style.display = 'block'
    document.getElementById('jh-answer-text').innerHTML = '<em>Generating answer...</em>'
    document.getElementById('jh-help-section').style.display = 'none'

    updateStatus('Generating answer...', 'processing')

    // Generate AI answer
    try {
      const answer = await generateAnswer(question)

      // Format the answer
      const formattedAnswer = formatAnswer(answer)
      document.getElementById('jh-answer-text').innerHTML = formattedAnswer

      // If mobile mode is ON, try to send to mobile
      if (settings.mobileMode) {
        console.log('🎤 Mobile mode is ON, sending to mobile...')
        const sent = await sendAnswerToMobile(question, answer)

        if (sent) {
          showMobileNotification('✅ Answer sent to phone!')
          updateStatus('Sent to mobile!', 'listening')
        } else {
          // Mobile send failed - show in panel as fallback
          console.log('🎤 Mobile send failed, showing in panel instead')
          showMobileNotification('⚠️ Mobile failed - check panel')
          updateStatus('Answer ready in panel!', 'listening')
          // Make sure panel is visible
          if (!isPanelVisible) {
            showPanel()
          }
        }
      } else {
        // Normal mode - show in panel
        console.log('🎤 Normal mode - answer displayed in panel')
        updateStatus('Answer ready!', 'listening')
      }
    } catch (error) {
      console.error('🎤 Answer generation failed:', error)
      document.getElementById('jh-answer-text').innerHTML = '<em style="color:#ef4444;">Failed to generate answer. Check API key in settings.</em>'
      updateStatus('Error generating answer', '')
    }
  }

  // Generate AI answer
  async function generateAnswer(question) {
    console.log('🎤 Generating answer for:', question)
    console.log('🎤 Using provider:', settings.aiProvider)
    console.log('🎤 Profile available:', !!userProfile)
    console.log('🎤 Profile data:', userProfile ? {
      name: userProfile.full_name,
      location: userProfile.location,
      headline: userProfile.headline,
      skills: userProfile.parsed_skills?.length || 0
    } : 'NO PROFILE')

    // Check for API key
    const apiKey = settings.aiProvider === 'groq' ? settings.groqApiKey : settings.apiKey

    console.log('🎤 API Key present:', !!apiKey)

    if (!apiKey) {
      throw new Error('API key not configured. Add GROQ_API_KEY in extension/config.js')
    }

    const experienceMap = {
      'fresher': '0-1 years experience fresher',
      'junior': '1-3 years experience junior',
      'mid': '3-5 years experience mid-level',
      'senior': '5+ years experience senior'
    }

    // Use experience from profile if available
    const expLevel = userProfile?.experience_level || settings.experienceLevel || 'mid'

    const languageMap = {
      'english': 'Respond ONLY in English.',
      'roman-urdu': 'Respond ONLY in Roman Urdu (Urdu written in English letters).',
      'both': `Respond in BOTH languages with clear separation:
1. First write the answer in English
2. Then add a blank line
3. Then write "---"
4. Then add another blank line
5. Then write the same answer in Roman Urdu

Example format:
[English answer here]

---

[Roman Urdu answer here]`
    }

    // Build profile context
    const profileContext = buildProfileContext()
    console.log('🎤 Profile context length:', profileContext.length)
    if (profileContext) {
      console.log('🎤 Profile context preview:', profileContext.substring(0, 200) + '...')
    }

    const systemPrompt = `You are an expert interview assistant helping a ${experienceMap[expLevel] || 'mid-level'} professional.
${profileContext}

IMPORTANT INSTRUCTIONS:
- Answer questions based on the candidate profile above
- Use FIRST PERSON (I, my, me) as if you ARE the candidate
- For personal questions (name, location, experience), use EXACT data from the profile
- Be specific and give real examples from the profile
- Elaborate briefly - don't just give one-line answers
- Add context and explain WHY (e.g., "I chose React because...")
- Keep answers around 250-300 words per language
- Sound natural, confident, and professional
- ${languageMap[settings.language] || 'Respond in English.'}

ANSWER STYLE (Detailed & Professional):
1. Start with a STRONG opening - direct answer to the question
2. Provide SPECIFIC details from the profile (company names, project names, technologies)
3. Explain the HOW - what you did, how you approached it
4. Share RESULTS/IMPACT - what you achieved, metrics if available
5. Connect to the ROLE - how this experience helps for the position
6. End with confidence - show enthusiasm

STRUCTURE YOUR ANSWER:
- Opening: Direct answer (1-2 sentences)
- Body: Details, examples, achievements (3-4 paragraphs)
- Closing: Connection to role/enthusiasm (1 sentence)

Example: If asked "What's your experience with React?"
"I have over 3 years of hands-on experience with React, building production-grade applications from scratch.

At [Company from profile], I led the frontend development of [Project], a complex web application serving thousands of users. I implemented advanced patterns including custom hooks, context API for state management, and optimized rendering using React.memo and useMemo.

One of my key achievements was reducing the initial load time by 40% through code splitting and lazy loading. I also integrated REST APIs and worked closely with backend teams to design efficient data flows.

I'm particularly excited about this role because I can bring this experience to build scalable, user-friendly interfaces for your team."

Answer the following interview question as if you are the candidate:`

    try {
      if (settings.aiProvider === 'groq') {
        return await callGroq(question, systemPrompt)
      } else if (settings.aiProvider === 'gemini') {
        return await callGemini(question, systemPrompt)
      } else {
        return await callOpenAI(question, systemPrompt)
      }
    } catch (error) {
      console.error('🎤 AI Error:', error)
      throw error
    }
  }

  // Call Groq API (FREE & FAST)
  async function callGroq(question, systemPrompt) {
    console.log('🎤 Calling Groq API...')

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${settings.groqApiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: question }
          ],
          max_tokens: 1024,
          temperature: 0.7
        })
      })

      console.log('🎤 Groq response status:', response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('🎤 Groq error:', errorText)
        throw new Error(`Groq API Error: ${response.status}`)
      }

      const data = await response.json()
      console.log('🎤 Groq response:', data)

      const answer = data.choices?.[0]?.message?.content
      if (!answer) {
        throw new Error('No answer generated')
      }

      return answer
    } catch (error) {
      console.error('🎤 Groq call failed:', error)
      throw error
    }
  }

  // Call Gemini API
  async function callGemini(question, systemPrompt) {
    console.log('🎤 Calling Gemini API...')

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${settings.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `${systemPrompt}\n\nQuestion: ${question}`
            }]
          }],
          generationConfig: {
            maxOutputTokens: 256,
            temperature: 0.7
          }
        })
      })

      console.log('🎤 Gemini response status:', response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('🎤 Gemini error response:', errorText)
        throw new Error(`API Error: ${response.status} - Check your API key`)
      }

      const data = await response.json()
      console.log('🎤 Gemini response:', data)

      if (data.error) {
        throw new Error(data.error.message || 'Gemini API error')
      }

      const answer = data.candidates?.[0]?.content?.parts?.[0]?.text
      if (!answer) {
        throw new Error('No answer generated')
      }

      return answer
    } catch (error) {
      console.error('🎤 Gemini call failed:', error)
      throw error
    }
  }

  // Call OpenAI API
  async function callOpenAI(question, systemPrompt) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Interview Question: ${question}` }
        ],
        max_tokens: 300,
        temperature: 0.7
      })
    })

    const data = await response.json()

    if (data.error) {
      throw new Error(data.error.message)
    }

    return data.choices?.[0]?.message?.content || 'Could not generate answer'
  }

  // Update status display
  function updateStatus(text, state) {
    const statusEl = document.getElementById('jh-status')
    const statusText = document.getElementById('jh-status-text')

    statusText.textContent = text
    statusEl.className = 'jh-panel-status ' + state
  }

  // Copy answer
  function copyAnswer() {
    const answerEl = document.getElementById('jh-answer-text')
    // Get plain text, replacing dividers with ---
    const answer = answerEl.innerText || answerEl.textContent
    navigator.clipboard.writeText(answer)

    const btn = document.getElementById('jh-copy-answer')
    btn.classList.add('copied')
    btn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
      Copied!
    `

    setTimeout(() => {
      btn.classList.remove('copied')
      btn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        Copy
      `
    }, 2000)
  }

  // Keyboard shortcuts
  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Escape = Hide panel (Panic button)
      if (e.key === 'Escape' && isPanelVisible) {
        hidePanel()
        e.preventDefault()
      }

      // Ctrl + Shift + A = Toggle assistant
      if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        toggleAssistant()
        e.preventDefault()
      }
    })
  }

  // Wait for page to be ready, then initialize
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    setTimeout(init, 1000) // Wait a bit for Meet to load
  }
})()
