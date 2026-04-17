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
  let settings = {
    aiProvider: 'groq', // groq (free & fast), gemini, or openai
    apiKey: '',
    groqApiKey: '',
    language: 'english',
    experienceLevel: 'mid'
  }

  // Initialize
  async function init() {
    console.log('🎤 Interview Assistant: Initializing...')

    // Load settings
    await loadSettings()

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
        bottom: 100px;
        right: 24px;
        z-index: 9999;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      }
      #jh-toggle-btn {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: #1a1a1a;
        border: 2px solid #333;
        color: #888;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
        box-shadow: 0 4px 15px rgba(0,0,0,0.3);
      }
      #jh-toggle-btn:hover {
        border-color: #00f5ff;
        color: #00f5ff;
        transform: scale(1.05);
      }
      #jh-toggle-btn.active {
        background: #00f5ff;
        border-color: #00f5ff;
        color: #000;
      }
      #jh-toggle-btn.active:hover {
        background: #00d4e0;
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
        top: 80px;
        right: 20px;
        width: 340px;
        max-height: calc(100vh - 120px);
        background: #111;
        border: 1px solid #333;
        border-radius: 16px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        z-index: 10000;
        display: none;
        flex-direction: column;
        box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        overflow: hidden;
      }
      #jh-ai-panel.visible {
        display: flex;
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
        padding: 16px;
      }
      .jh-section {
        margin-bottom: 16px;
      }
      .jh-section-label {
        font-size: 10px;
        font-weight: 600;
        color: #666;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 8px;
      }
      .jh-question {
        background: #1a1a1a;
        border: 1px solid #333;
        border-left: 3px solid #f59e0b;
        border-radius: 8px;
        padding: 12px;
        color: #fff;
        font-size: 14px;
        line-height: 1.5;
      }
      .jh-answer {
        background: #0a1a1a;
        border: 1px solid #1a3a3a;
        border-left: 3px solid #00f5ff;
        border-radius: 8px;
        padding: 12px;
        color: #e0e0e0;
        font-size: 14px;
        line-height: 1.6;
        margin-bottom: 10px;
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
          <label class="jh-settings-label">Experience Level</label>
          <select class="jh-settings-select" id="jh-experience">
            <option value="fresher">Fresher (0-1 years)</option>
            <option value="junior">Junior (1-3 years)</option>
            <option value="mid">Mid-Level (3-5 years)</option>
            <option value="senior">Senior (5+ years)</option>
          </select>
        </div>

        <div class="jh-settings-buttons">
          <button class="jh-settings-btn jh-settings-btn-cancel" id="jh-settings-cancel">Cancel</button>
          <button class="jh-settings-btn jh-settings-btn-save" id="jh-settings-save">Save</button>
        </div>
      </div>
    `

    document.body.appendChild(modal)

    // Events
    document.getElementById('jh-settings-cancel').addEventListener('click', hideSettings)
    document.getElementById('jh-settings-save').addEventListener('click', saveSettings)
    modal.addEventListener('click', (e) => {
      if (e.target === modal) hideSettings()
    })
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
    document.getElementById('jh-experience').value = settings.experienceLevel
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
    // Try multiple selectors for Google Meet captions (2024 updated)
    const captionSelectors = [
      // New Google Meet selectors
      '[jsname="tgaKEf"]',
      '[jsname="YSxPC"]',
      '.iTTPOb',
      '.CNusmb',
      // Older selectors
      '[data-message-text]',
      '.a4cQT',
      '.TBMuR',
      '.iOzk7',
      '.Mz6pEf',
      '.zs7s8d',
      // Generic caption selectors
      '[jscontroller="D1tHje"] span',
      '[class*="caption"] span',
      '[class*="Caption"] span'
    ]

    let captionText = ''
    let foundSelector = ''

    for (const selector of captionSelectors) {
      try {
        const elements = document.querySelectorAll(selector)
        if (elements.length > 0) {
          // Get text from all matching elements
          const allText = Array.from(elements).map(el => el.textContent?.trim()).filter(t => t).join(' ')
          if (allText && allText.length > 5) {
            captionText = allText
            foundSelector = selector
            break
          }
        }
      } catch (e) {
        // Selector might be invalid, skip
      }
    }

    // Also try to find any element with caption-like content
    if (!captionText) {
      const allSpans = document.querySelectorAll('span')
      for (const span of allSpans) {
        const parent = span.parentElement
        if (parent && (
          parent.className.includes('caption') ||
          parent.className.includes('Caption') ||
          parent.getAttribute('jscontroller')
        )) {
          const text = span.textContent?.trim()
          if (text && text.length > 10) {
            captionText = text
            foundSelector = 'span search'
            break
          }
        }
      }
    }

    if (captionText && captionText !== lastCaption && captionText.length > 10) {
      lastCaption = captionText
      console.log('🎤 Caption detected via', foundSelector, ':', captionText)
      updateStatus('Caption: ' + captionText.substring(0, 30) + '...', 'listening')

      // Check if it's a question
      if (isQuestion(captionText)) {
        handleQuestion(captionText)
      }
    }
  }

  // Detect if text is a question
  function isQuestion(text) {
    const lowerText = text.toLowerCase()

    // Question patterns
    const questionPatterns = [
      /\?$/,
      /^(what|how|why|when|where|which|who|can you|could you|tell me|describe|explain)/i,
      /^(kya|kaise|kyun|kab|kahan|kaun|batao|bataiye)/i, // Roman Urdu
    ]

    return questionPatterns.some(pattern => pattern.test(lowerText) || pattern.test(text))
  }

  // Handle detected question
  async function handleQuestion(question) {
    if (question === lastQuestion) return
    lastQuestion = question

    console.log('🎤 Question detected:', question)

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
      document.getElementById('jh-answer-text').textContent = answer
      updateStatus('Answer ready!', 'listening')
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

    const languageMap = {
      'english': 'Respond only in English.',
      'roman-urdu': 'Respond in Roman Urdu (Urdu written in English letters).',
      'both': 'Respond in English, then provide a brief Roman Urdu summary.'
    }

    const systemPrompt = `You are an expert interview assistant helping a ${experienceMap[settings.experienceLevel] || 'mid-level'} professional.

Instructions:
- Provide concise, confident, and professional answers
- Keep answers under 100 words
- Be natural and conversational
- ${languageMap[settings.language] || 'Respond in English.'}

Answer the following interview question helpfully:`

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
          max_tokens: 256,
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
    const answer = document.getElementById('jh-answer-text').textContent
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
