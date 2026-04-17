# Interview AI Assistant - Requirements Document

> **Version:** 1.0
> **Date:** April 2026
> **Status:** Planning
> **Project:** JobHunt AI

---

## 1. Executive Summary

### 1.1 Purpose
Interview AI Assistant is a feature that helps job seekers during live video interviews by providing real-time AI-generated answers to interviewer questions. The system captures questions from Google Meet (via captions), processes them through AI, and displays suggested answers through multiple safe display options.

### 1.2 Problem Statement
Job seekers often struggle during interviews due to:
- Nervousness causing memory blanks
- Technical questions requiring precise answers
- Language barriers (English/Urdu)
- Lack of preparation for unexpected questions

### 1.3 Solution
A smart AI assistant that:
- Listens to interviewer questions in real-time
- Generates helpful answer suggestions
- Displays answers through safe, hidden methods
- Supports multiple languages (English + Roman Urdu)

---

## 2. User Stories

### 2.1 Primary User Stories

| ID | As a... | I want to... | So that... |
|----|---------|--------------|------------|
| US-01 | Job seeker | See AI-suggested answers during interview | I can respond more confidently |
| US-02 | Job seeker | Choose how answers are displayed | I can pick the safest option for my situation |
| US-03 | Job seeker | Hide the AI panel instantly | Interviewer doesn't see it during screen share |
| US-04 | Job seeker | Use my phone as display | It's completely hidden from screen share |
| US-05 | Job seeker | Get answers in my language | I understand better in Roman Urdu |

### 2.2 Secondary User Stories

| ID | As a... | I want to... | So that... |
|----|---------|--------------|------------|
| US-06 | Job seeker | Configure AI behavior | Answers match my experience level |
| US-07 | Job seeker | See question history | I can review what was asked |
| US-08 | Job seeker | Practice with mock interviews | I'm prepared for real interviews |
| US-09 | Job seeker | Auto-detect screen share | Panel hides automatically |
| US-10 | Job seeker | Use keyboard shortcuts | Quick access without mouse |

---

## 3. Functional Requirements

### 3.1 Core Features

#### FR-01: Caption Reading
| Requirement | Description |
|-------------|-------------|
| FR-01.1 | System shall read Google Meet captions in real-time |
| FR-01.2 | System shall detect when new caption text appears |
| FR-01.3 | System shall filter out user's own speech |
| FR-01.4 | System shall combine fragmented captions into complete questions |
| FR-01.5 | System shall support English and Roman Urdu text |

#### FR-02: AI Answer Generation
| Requirement | Description |
|-------------|-------------|
| FR-02.1 | System shall send detected questions to AI service |
| FR-02.2 | System shall generate concise, interview-appropriate answers |
| FR-02.3 | System shall respond within 3 seconds |
| FR-02.4 | System shall support multiple AI providers (OpenAI, Gemini) |
| FR-02.5 | System shall handle follow-up questions with context |

#### FR-03: Display Modes
| Requirement | Description |
|-------------|-------------|
| FR-03.1 | **Overlay Panel**: Show answers on right side of Meet |
| FR-03.2 | **Separate Window**: Open answers in new browser window |
| FR-03.3 | **Second Monitor**: Display on secondary screen only |
| FR-03.4 | **Mobile Companion**: Send answers to connected phone |
| FR-03.5 | User shall be able to switch modes during interview |

#### FR-04: Safety Features
| Requirement | Description |
|-------------|-------------|
| FR-04.1 | System shall detect when screen sharing starts |
| FR-04.2 | System shall auto-hide panel when screen share detected |
| FR-04.3 | System shall provide panic button (Esc key) to hide instantly |
| FR-04.4 | System shall show warning before screen share |
| FR-04.5 | System shall remember last used safe mode |

#### FR-05: Mobile Companion
| Requirement | Description |
|-------------|-------------|
| FR-05.1 | System shall generate QR code for phone connection |
| FR-05.2 | System shall sync questions/answers in real-time |
| FR-05.3 | Mobile app shall work offline after initial connection |
| FR-05.4 | System shall reconnect automatically if disconnected |
| FR-05.5 | Mobile app shall have minimal, readable UI |

### 3.2 Settings & Configuration

#### FR-06: User Settings
| Requirement | Description |
|-------------|-------------|
| FR-06.1 | User shall configure preferred display mode |
| FR-06.2 | User shall set AI API key (OpenAI/Gemini) |
| FR-06.3 | User shall select response language |
| FR-06.4 | User shall customize keyboard shortcuts |
| FR-06.5 | User shall set answer length preference (brief/detailed) |
| FR-06.6 | User shall configure experience level for context |

---

## 4. Non-Functional Requirements

### 4.1 Performance

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-01 | Caption detection latency | < 500ms |
| NFR-02 | AI response time | < 3 seconds |
| NFR-03 | Mobile sync latency | < 1 second |
| NFR-04 | Panel hide time (panic button) | < 100ms |
| NFR-05 | Memory usage | < 100MB |

### 4.2 Reliability

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-06 | System uptime during interview | 99.9% |
| NFR-07 | Auto-reconnect on connection loss | Within 5 seconds |
| NFR-08 | Graceful degradation if AI fails | Show "Processing..." |

### 4.3 Security & Privacy

| ID | Requirement |
|----|-------------|
| NFR-09 | No interview data stored on servers |
| NFR-10 | API keys stored locally, encrypted |
| NFR-11 | Mobile connection encrypted (WSS) |
| NFR-12 | No analytics/tracking during interviews |

### 4.4 Compatibility

| ID | Requirement |
|----|-------------|
| NFR-13 | Chrome browser v100+ |
| NFR-14 | Google Meet web version |
| NFR-15 | Mobile: iOS 14+ / Android 10+ |
| NFR-16 | Works with multiple monitors |

---

## 5. Technical Architecture

### 5.1 System Components

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         INTERVIEW AI ASSISTANT                          │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐              │
│  │   CAPTURE    │    │  PROCESSING  │    │   DISPLAY    │              │
│  │   MODULE     │───▶│   MODULE     │───▶│   MODULE     │              │
│  └──────────────┘    └──────────────┘    └──────────────┘              │
│         │                   │                   │                       │
│         ▼                   ▼                   ▼                       │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐              │
│  │ Google Meet  │    │  AI Service  │    │ • Overlay    │              │
│  │ Captions DOM │    │ (GPT/Gemini) │    │ • Window     │              │
│  └──────────────┘    └──────────────┘    │ • Monitor    │              │
│                                          │ • Mobile     │              │
│                                          └──────────────┘              │
│                                                                         │
│  ┌──────────────────────────────────────────────────────┐              │
│  │                   SAFETY MODULE                       │              │
│  │  • Screen Share Detection                             │              │
│  │  • Auto-Hide Logic                                    │              │
│  │  • Panic Button Handler                               │              │
│  └──────────────────────────────────────────────────────┘              │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Component Details

#### 5.2.1 Chrome Extension
```
extension/
├── manifest.json           # Extension config
├── background/
│   └── service-worker.js   # Background tasks, AI calls
├── content/
│   ├── meet-assistant.js   # Google Meet integration
│   ├── caption-reader.js   # Caption extraction
│   ├── screen-share-detector.js
│   └── panel-ui.js         # Overlay panel
├── popup/
│   ├── popup.html          # Quick settings
│   └── popup.js
├── pages/
│   ├── settings.html       # Full settings page
│   ├── mobile-connect.html # QR code page
│   └── window-panel.html   # Separate window mode
└── lib/
    ├── ai-service.js       # AI API integration
    └── websocket-sync.js   # Mobile sync
```

#### 5.2.2 Mobile PWA
```
mobile-app/
├── index.html
├── manifest.json           # PWA manifest
├── service-worker.js       # Offline support
├── css/
│   └── styles.css
└── js/
    ├── app.js              # Main app
    ├── websocket.js        # Real-time sync
    └── ui.js               # Display answers
```

### 5.3 Data Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Google     │     │  Caption    │     │   Question  │     │     AI      │
│  Meet       │────▶│  Reader     │────▶│  Detector   │────▶│   Service   │
│  Captions   │     │  (DOM)      │     │  (Filter)   │     │  (API)      │
└─────────────┘     └─────────────┘     └─────────────┘     └──────┬──────┘
                                                                   │
                                                                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  User Sees  │     │  Display    │     │   Safety    │     │   Answer    │
│  Answer     │◀────│  Manager    │◀────│   Check     │◀────│  Generated  │
│             │     │             │     │             │     │             │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
```

---

## 6. UI/UX Design

### 6.1 Overlay Panel (Default Mode)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        GOOGLE MEET                                      │
│  ┌─────────────────────────────────────────┐  ┌──────────────────────┐ │
│  │                                         │  │ 🤖 AI Assistant      │ │
│  │                                         │  ├──────────────────────┤ │
│  │            VIDEO CALL                   │  │ Q: Tell me about     │ │
│  │                                         │  │ your experience      │ │
│  │                                         │  │ with React?          │ │
│  │                                         │  ├──────────────────────┤ │
│  │                                         │  │ 💡 Suggested Answer: │ │
│  │                                         │  │                      │ │
│  │                                         │  │ I have 3+ years of   │ │
│  │                                         │  │ experience with      │ │
│  │                                         │  │ React, including...  │ │
│  │                                         │  │                      │ │
│  │                                         │  ├──────────────────────┤ │
│  │                                         │  │ [Hide] [New Window]  │ │
│  └─────────────────────────────────────────┘  └──────────────────────┘ │
│                                                                         │
│  [🎤 Mute] [📹 Video] [📤 Share] [❌ Leave]                             │
└────────────────────────────────────────────────────────────────────────┘
```

### 6.2 Separate Window Mode

```
┌─────────────────────────────────┐    ┌─────────────────────────────────┐
│        GOOGLE MEET              │    │      AI ASSISTANT WINDOW        │
│   (Sharing this tab only)       │    │      (Hidden from share)        │
│                                 │    │                                 │
│  ┌───────────────────────────┐  │    │  ┌───────────────────────────┐  │
│  │                           │  │    │  │  Question:                │  │
│  │                           │  │    │  │  "What is your biggest    │  │
│  │      VIDEO CALL           │  │    │  │   weakness?"              │  │
│  │                           │  │    │  │                           │  │
│  │                           │  │    │  │  Answer:                  │  │
│  │                           │  │    │  │  "I sometimes focus too   │  │
│  │                           │  │    │  │   much on details, but    │  │
│  │                           │  │    │  │   I've learned to..."     │  │
│  │                           │  │    │  │                           │  │
│  └───────────────────────────┘  │    │  └───────────────────────────┘  │
│                                 │    │                                 │
│  [🎤] [📹] [📤 Sharing Tab]     │    │  Mode: Window | [Settings]      │
└─────────────────────────────────┘    └─────────────────────────────────┘
```

### 6.3 Mobile Companion UI

```
┌─────────────────────┐
│    📱 PHONE APP     │
├─────────────────────┤
│                     │
│  🟢 Connected       │
│                     │
│  ─────────────────  │
│                     │
│  ❓ QUESTION:       │
│  "Why do you want   │
│   to work here?"    │
│                     │
│  ─────────────────  │
│                     │
│  💡 ANSWER:         │
│                     │
│  "I'm excited about │
│   this role because │
│   your company's    │
│   mission aligns    │
│   with my passion   │
│   for..."           │
│                     │
│  ─────────────────  │
│                     │
│  [📋 Copy] [🔄 New] │
│                     │
└─────────────────────┘
```

### 6.4 Settings Page

```
┌────────────────────────────────────────────────────────────────────────┐
│  ⚙️  INTERVIEW AI ASSISTANT - SETTINGS                                │
├────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  📺 DISPLAY MODE                                                        │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  ○ Overlay Panel      - Shows on right side of Meet            │    │
│  │  ◉ Separate Window    - Opens in new window (Recommended)      │    │
│  │  ○ Second Monitor     - Shows on secondary display only        │    │
│  │  ○ Mobile Companion   - Shows on connected phone (Safest)      │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  🛡️ SAFETY SETTINGS                                                    │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  ☑ Auto-hide when screen sharing starts                        │    │
│  │  ☑ Enable panic button (Esc key)                               │    │
│  │  ☑ Show warning before hiding                                  │    │
│  │  ☐ Stealth mode (minimal UI, no branding)                      │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  🤖 AI SETTINGS                                                         │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  AI Provider:    [OpenAI GPT-4      ▼]                         │    │
│  │  API Key:        [••••••••••••••••••••] [Show]                 │    │
│  │  Language:       [English + Roman Urdu ▼]                      │    │
│  │  Answer Style:   [Concise ▼]                                   │    │
│  │  Experience:     [Mid-Level (3-5 years) ▼]                     │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  ⌨️ KEYBOARD SHORTCUTS                                                  │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  Panic Hide:           [Esc]                                   │    │
│  │  Toggle Panel:         [Ctrl + Shift + A]                      │    │
│  │  Copy Answer:          [Ctrl + Shift + C]                      │    │
│  │  Switch Mode:          [Ctrl + Shift + M]                      │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  📱 MOBILE COMPANION                                                    │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                                                                │    │
│  │     [QR CODE]         Scan with your phone                     │    │
│  │     [  :::  ]         to connect mobile app                    │    │
│  │     [  :::  ]                                                  │    │
│  │                       Status: Not Connected                    │    │
│  │                                                                │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│                                              [Save Settings]            │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 7. API Requirements

### 7.1 AI Service Integration

#### OpenAI GPT-4
```javascript
// Request
POST https://api.openai.com/v1/chat/completions
{
  "model": "gpt-4",
  "messages": [
    {
      "role": "system",
      "content": "You are an interview assistant. Provide concise, professional answers to interview questions. User experience level: Mid-Level. Language: English."
    },
    {
      "role": "user",
      "content": "Interview question: Tell me about yourself"
    }
  ],
  "max_tokens": 200,
  "temperature": 0.7
}

// Response
{
  "choices": [
    {
      "message": {
        "content": "I'm a software developer with 4 years of experience..."
      }
    }
  ]
}
```

#### Google Gemini
```javascript
// Request
POST https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent
{
  "contents": [
    {
      "parts": [
        {
          "text": "As an interview assistant, answer: Tell me about yourself"
        }
      ]
    }
  ]
}
```

### 7.2 WebSocket (Mobile Sync)

```javascript
// Connection
wss://jobhunt-ai-sync.example.com/interview/{session-id}

// Message Types
{
  "type": "question",
  "data": {
    "text": "What is your experience with React?",
    "timestamp": "2024-01-15T10:30:00Z"
  }
}

{
  "type": "answer",
  "data": {
    "text": "I have 3+ years of experience with React...",
    "timestamp": "2024-01-15T10:30:02Z"
  }
}

{
  "type": "status",
  "data": {
    "connected": true,
    "mode": "mobile"
  }
}
```

---

## 8. Security & Privacy Considerations

### 8.1 Data Handling

| Data Type | Storage | Retention |
|-----------|---------|-----------|
| API Keys | Local (encrypted) | Persistent |
| Interview Q&A | Memory only | Session only |
| Settings | Local storage | Persistent |
| Captions | Memory only | Real-time only |

### 8.2 Privacy Policy Requirements

1. **No Server Storage**: All interview data processed locally
2. **No Analytics**: No tracking during interviews
3. **User Control**: User can delete all data anytime
4. **Encryption**: API keys encrypted at rest
5. **Consent**: Clear disclosure of AI usage

### 8.3 Ethical Considerations

> ⚠️ **Disclaimer**: This tool is designed to assist users in preparing and organizing their thoughts during interviews. Users are responsible for ensuring their use complies with:
> - Interview terms and conditions
> - Company policies
> - Local laws and regulations

---

## 9. Development Phases

### Phase 1: Core MVP (Week 1-2)
- [ ] Google Meet caption reading
- [ ] Basic AI integration (OpenAI)
- [ ] Overlay panel display
- [ ] Basic panic button (Esc)

### Phase 2: Safety Features (Week 3)
- [ ] Screen share detection
- [ ] Auto-hide functionality
- [ ] Separate window mode
- [ ] Warning notifications

### Phase 3: Mobile Companion (Week 4)
- [ ] Mobile PWA development
- [ ] WebSocket sync server
- [ ] QR code connection
- [ ] Real-time sync

### Phase 4: Advanced Features (Week 5)
- [ ] Second monitor detection
- [ ] Multiple AI providers
- [ ] Language support (Roman Urdu)
- [ ] Settings page

### Phase 5: Polish & Testing (Week 6)
- [ ] UI/UX improvements
- [ ] Performance optimization
- [ ] Bug fixes
- [ ] Documentation

---

## 10. Testing Requirements

### 10.1 Test Cases

| ID | Test Case | Expected Result |
|----|-----------|-----------------|
| TC-01 | Detect caption text | Caption extracted within 500ms |
| TC-02 | Generate AI answer | Answer displayed within 3s |
| TC-03 | Panic button press | Panel hidden within 100ms |
| TC-04 | Screen share start | Auto-hide triggered |
| TC-05 | Mobile connection | Sync within 1s |
| TC-06 | Window mode | Opens in separate window |
| TC-07 | Second monitor | Panel moves to secondary display |
| TC-08 | API failure | Graceful error message |
| TC-09 | Reconnection | Auto-reconnect within 5s |
| TC-10 | Settings save | Settings persist after reload |

### 10.2 Test Environments

| Environment | Browser | OS |
|-------------|---------|-----|
| Dev | Chrome 120+ | Windows 11 |
| Test | Chrome 120+ | macOS, Windows |
| Mobile | Chrome/Safari | iOS 14+, Android 10+ |

---

## 11. Success Metrics

| Metric | Target |
|--------|--------|
| Caption detection accuracy | > 95% |
| AI response relevance | > 85% |
| Panel hide latency | < 100ms |
| User satisfaction | > 4.5/5 |
| Mobile sync reliability | > 99% |

---

## 12. Risks & Mitigation

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Google Meet UI changes | High | Medium | Abstract DOM selectors, quick updates |
| API rate limits | Medium | Low | Caching, request throttling |
| Screen share detection fails | High | Low | Multiple detection methods |
| Mobile sync lag | Medium | Medium | Fallback to polling |
| AI generates wrong answer | Medium | Medium | Disclaimer, user verification |

---

## 13. Future Enhancements

1. **Mock Interview Mode**: Practice with AI interviewer
2. **Answer Templates**: Pre-saved answers for common questions
3. **Interview Analytics**: Post-interview review and improvement tips
4. **Voice Output**: Optional audio answers through earpiece
5. **Multi-platform**: Support for Zoom, Teams, etc.
6. **Resume Context**: AI uses uploaded resume for personalized answers

---

## 14. Appendix

### A. Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Esc` | Panic hide (instant) |
| `Ctrl + Shift + A` | Toggle AI panel |
| `Ctrl + Shift + C` | Copy current answer |
| `Ctrl + Shift + M` | Switch display mode |
| `Ctrl + Shift + S` | Open settings |

### B. Supported Languages

| Language | Code | Status |
|----------|------|--------|
| English | en | ✅ Supported |
| Roman Urdu | ur-roman | ✅ Supported |
| Hindi | hi | 🔄 Planned |
| Arabic | ar | 🔄 Planned |

### C. AI Prompt Templates

```
System Prompt:
You are an expert interview assistant helping a {experience_level} professional
in a job interview. Provide concise, confident, and professional answers.

Guidelines:
- Keep answers under 100 words unless detailed explanation needed
- Use STAR method for behavioral questions
- Be honest but positive
- Match the language of the question (English/Roman Urdu)

User's Background:
{resume_summary}
```

---

**Document End**

*Last Updated: April 2026*
*Author: JobHunt AI Team*
