# Phase 3: Map Business Discovery - Full Automation

> **Status**: Planning
> **Type**: Admin Only Feature (Extension of Client Hunter)
> **Purpose**: Automated Local Business Lead Generation via Map Search
> **Dependencies**: Phase 1 (Intent Prediction), Phase 2 (AI Outbound Agent), Client Hunter

---

## Table of Contents

1. [Overview](#overview)
2. [Problem Statement](#problem-statement)
3. [Solution Architecture](#solution-architecture)
4. [API Options & Pricing](#api-options--pricing)
5. [Full Automation Flow](#full-automation-flow)
6. [Existing Features to Reuse](#existing-features-to-reuse)
7. [New Components to Build](#new-components-to-build)
8. [Database Schema](#database-schema)
9. [AI Analysis Engine](#ai-analysis-engine)
10. [Auto-Budget Calculation](#auto-budget-calculation)
11. [Category-Specific Analysis](#category-specific-analysis)
12. [UI/UX Design](#uiux-design)
13. [Implementation Plan](#implementation-plan)
14. [API Integration Guide](#api-integration-guide)
15. [Security & Compliance](#security--compliance)

---

## Overview

Map Business Discovery is a **fully automated** system that:
1. Searches local businesses via Map APIs (Google Places or FREE alternatives)
2. AI analyzes each business for digital gaps (no website, no ordering, etc.)
3. AI calculates budget/pricing automatically
4. AI generates personalized pitch emails
5. Auto-queues and sends emails with rate limiting
6. Detects replies and AI responds
7. Books meetings automatically

### Key Goals
- **Zero Manual Work**: Set once, AI handles everything
- **Smart Targeting**: Only pitch businesses that need help
- **Personalized Outreach**: Each email is specific to that business
- **Compliance**: Rate limiting, warmup, unsubscribe handling

---

## Problem Statement

### Current Manual Process
```
1. Manually search Google Maps for businesses
2. Click each one, check if they have website
3. Visit website, analyze if it's good or bad
4. Manually find contact email
5. Manually write personalized pitch
6. Send email
7. Track replies manually
8. Follow up manually

Time: 30-60 minutes per lead
Leads per day: 10-20 max
```

### With Full Automation
```
1. Set location + category once
2. AI does everything else

Time: 5 minutes setup
Leads per day: 100+ analyzed, 20 pitched (rate limited)
```

---

## Solution Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    MAP BUSINESS DISCOVERY - ARCHITECTURE                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                         USER CONFIGURATION                            │   │
│  │  Location: [Lahore, PK]  Categories: [Restaurant, Dentist, Gym]      │   │
│  │  Radius: [10km]  Min Score: [70]  Daily Limit: [20 emails]          │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                      1. MAP SEARCH ENGINE                             │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                   │   │
│  │  │ Google      │  │ Geoapify    │  │ Overpass    │  ← API Options    │   │
│  │  │ Places API  │  │ (FREE)      │  │ (FREE OSM)  │                   │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘                   │   │
│  │                                                                       │   │
│  │  Output: Business Name, Address, Phone, Website, Rating, Category    │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                      2. AI GAP ANALYZER                               │   │
│  │  ┌─────────────────────────────────────────────────────────────────┐ │   │
│  │  │ ✅ REUSE: lib/businessAnalyzerAI.js                             │ │   │
│  │  │                                                                  │ │   │
│  │  │ Checks:                                                          │ │   │
│  │  │ • Has Website? → If no, score +30                               │ │   │
│  │  │ • Website Mobile-Friendly? → If no, score +15                   │ │   │
│  │  │ • Has Online Ordering? → If no (restaurant), score +25          │ │   │
│  │  │ • Has Appointment Booking? → If no (clinic), score +25          │ │   │
│  │  │ • Has Google My Business? → If no/poor, score +10               │ │   │
│  │  │ • Has Social Media? → If no/inactive, score +10                 │ │   │
│  │  │ • Has Reviews Strategy? → If no, score +5                       │ │   │
│  │  └─────────────────────────────────────────────────────────────────┘ │   │
│  │                                                                       │   │
│  │  Output: Opportunity Score (0-100), Missing Items, Pain Points       │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                    3. AI BUDGET CALCULATOR                            │   │
│  │  ┌─────────────────────────────────────────────────────────────────┐ │   │
│  │  │ ✅ REUSE: lib/businessAnalyzerAI.js (enhanced)                  │ │   │
│  │  │                                                                  │ │   │
│  │  │ Auto-calculates based on:                                        │ │   │
│  │  │ • What's missing (website, ordering, booking)                   │ │   │
│  │  │ • Business size (solo vs 10+ employees)                         │ │   │
│  │  │ • Location (developed vs developing market)                     │ │   │
│  │  │ • Industry standard rates                                        │ │   │
│  │  │ • Complexity estimate                                            │ │   │
│  │  └─────────────────────────────────────────────────────────────────┘ │   │
│  │                                                                       │   │
│  │  Output: Budget Range ($300-$800), Service Breakdown                 │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                    4. AI PITCH GENERATOR                              │   │
│  │  ┌─────────────────────────────────────────────────────────────────┐ │   │
│  │  │ ✅ REUSE: lib/businessAnalyzerAI.js → generateOutreachEmail()   │ │   │
│  │  │ ✅ REUSE: lib/intentPrediction/emailGenerator.js                │ │   │
│  │  │                                                                  │ │   │
│  │  │ Generates:                                                       │ │   │
│  │  │ • Personalized subject line                                     │ │   │
│  │  │ • Business-specific opening                                      │ │   │
│  │  │ • Pain points mentioned                                          │ │   │
│  │  │ • Solution proposed                                              │ │   │
│  │  │ • Soft CTA                                                       │ │   │
│  │  │ • Multi-language support                                         │ │   │
│  │  └─────────────────────────────────────────────────────────────────┘ │   │
│  │                                                                       │   │
│  │  Output: Email Subject + Body, Language Auto-Detected                │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                    5. OUTREACH AUTOMATION                             │   │
│  │  ┌─────────────────────────────────────────────────────────────────┐ │   │
│  │  │ ✅ REUSE: lib/intentPrediction/outreachQueue.js                 │ │   │
│  │  │ ✅ REUSE: lib/gmailApi.js                                       │ │   │
│  │  │ ✅ REUSE: context/FreelancingContext.jsx                        │ │   │
│  │  │                                                                  │ │   │
│  │  │ Features:                                                        │ │   │
│  │  │ • Rate limiting (20/day, 5/hour)                                │ │   │
│  │  │ • Warmup system (Week 1: 10, Week 2: 15...)                     │ │   │
│  │  │ • Send window (9AM-5PM)                                         │ │   │
│  │  │ • Auto-add to pipeline                                           │ │   │
│  │  │ • Follow-up scheduling (Day 3, 7, 14)                           │ │   │
│  │  └─────────────────────────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                    6. REPLY DETECTION & AI RESPONSE                   │   │
│  │  ┌─────────────────────────────────────────────────────────────────┐ │   │
│  │  │ ✅ REUSE: lib/intentPrediction/replyDetector.js                 │ │   │
│  │  │ ✅ REUSE: lib/intentPrediction/conversationHandler.js           │ │   │
│  │  │ ✅ REUSE: lib/intentPrediction/meetingBooker.js                 │ │   │
│  │  │                                                                  │ │   │
│  │  │ Flow:                                                            │ │   │
│  │  │ 1. Check Gmail for replies                                       │ │   │
│  │  │ 2. AI analyzes sentiment (positive/negative/question)           │ │   │
│  │  │ 3. AI generates appropriate response                             │ │   │
│  │  │ 4. If interested → Send Calendly link                           │ │   │
│  │  │ 5. Update pipeline status                                        │ │   │
│  │  └─────────────────────────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## API Options & Pricing

### Option 1: Google Places API (PAID)

**Pricing (After March 2025):**
| SKU | Free Tier | Cost per 1000 |
|-----|-----------|---------------|
| Text Search (Basic) | 10,000/month | $32.00 |
| Text Search (Advanced) | 5,000/month | $35.00 |
| Nearby Search | 10,000/month | $32.00 |
| Place Details (Basic) | 10,000/month | $17.00 |
| Place Details (Advanced) | 5,000/month | $20.00 |

**Pros:**
- Most comprehensive business data
- Accurate and up-to-date
- Phone numbers, websites, hours included

**Cons:**
- Expensive for high volume
- Free tier limited
- Requires billing account

**Best For:** Production use with budget

**Source:** [Google Maps Platform Pricing](https://developers.google.com/maps/billing-and-pricing/pricing)

---

### Option 2: Geoapify (FREE Tier Available) ⭐ RECOMMENDED

**Pricing:**
| Plan | Requests/Day | Cost |
|------|--------------|------|
| Free | 3,000 | $0 |
| Hobby | 6,000 | $49/month |
| Business | 30,000 | $199/month |

**Pros:**
- Generous free tier (3,000/day = 90,000/month)
- Built on OpenStreetMap (comprehensive)
- Place search, details, categories
- No credit card required for free tier

**Cons:**
- Less accurate than Google in some regions
- Business data may be incomplete

**Best For:** Starting out, MVP, budget-conscious

**Source:** [Geoapify Places API](https://www.geoapify.com/geoapify-as-a-google-places-api-alternative/)

---

### Option 3: Overpass API (COMPLETELY FREE)

**Pricing:** 100% FREE (OpenStreetMap data)

**Pros:**
- Completely free
- No API key required
- Full OSM database access
- Can query by category, location, tags

**Cons:**
- Requires learning Overpass QL
- No phone numbers (OSM rarely has them)
- Website data often missing
- Rate limiting for public server

**Best For:** Supplementary data, testing

**Source:** [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API)

---

### Option 4: HERE Places API

**Pricing:**
| Plan | Requests/Month | Cost |
|------|----------------|------|
| Free | 250,000 | $0 |
| Pay-As-You-Go | Unlimited | $0.50 per 1000 |

**Pros:**
- Very generous free tier (250K/month!)
- Good global coverage
- Phone numbers included

**Cons:**
- Less detailed than Google
- Some regions have sparse data

**Best For:** High volume with budget constraints

**Source:** [HERE Developer Pricing](https://www.here.com/platform/pricing)

---

### Option 5: Radar API

**Pricing:**
| Plan | Requests/Month | Cost |
|------|----------------|------|
| Free | 100,000 | $0 |
| Growth | 500,000 | $250/month |

**Pros:**
- Good free tier
- Clean API
- POI search included

**Cons:**
- Less comprehensive than Google
- Business-focused features limited

**Source:** [Radar Pricing](https://radar.com/pricing)

---

### Recommended Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                    MULTI-API STRATEGY                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  PRIMARY: Geoapify (FREE - 3,000/day)                           │
│  ├── Use for: Initial business search                           │
│  ├── Get: Name, Address, Category, Coordinates                  │
│  └── Cost: $0                                                    │
│                                                                  │
│  SECONDARY: HERE Places (FREE - 250K/month)                     │
│  ├── Use for: Phone number enrichment                           │
│  ├── Get: Phone, Website (if available)                         │
│  └── Cost: $0                                                    │
│                                                                  │
│  FALLBACK: Google Places (PAID - when needed)                   │
│  ├── Use for: Missing critical data                             │
│  ├── Get: Accurate phone, website, hours                        │
│  └── Cost: Pay per use                                           │
│                                                                  │
│  TOTAL MONTHLY COST: $0 - $50 (depending on volume)             │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Full Automation Flow

### User Configuration (One-Time Setup)

```
┌─────────────────────────────────────────────────────────────────┐
│ 🗺️ MAP BUSINESS DISCOVERY - SETTINGS                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│ 📍 TARGET LOCATION                                               │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ City/Area: [Lahore, Pakistan              ]                 │ │
│ │ Radius:    [10] km                                          │ │
│ │ Coordinates: 31.5204° N, 74.3587° E (auto-detected)        │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                  │
│ 🏢 BUSINESS CATEGORIES                                           │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ ☑️ Restaurant      ☑️ Dentist/Clinic   ☐ Gym/Fitness        │ │
│ │ ☐ Salon/Spa       ☐ Retail Store      ☐ Real Estate        │ │
│ │ ☐ Hotel           ☐ Auto Service      ☐ Professional       │ │
│ │ [+ Add Custom Category]                                     │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                  │
│ 🎯 TARGETING FILTERS                                             │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ Min Opportunity Score: [70]/100                             │ │
│ │ Min Google Rating:     [3.5] stars                          │ │
│ │ Min Reviews:           [10]                                 │ │
│ │                                                              │ │
│ │ MUST BE MISSING:                                             │ │
│ │ ☑️ No Website          ☐ No Online Ordering                 │ │
│ │ ☐ No Appointment System ☐ Poor Google Listing               │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                  │
│ 💰 BUDGET RANGE (Auto-Calculated, but can override)             │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ Min Project Value: $[200]                                   │ │
│ │ Max Project Value: $[2000]                                  │ │
│ │ ☑️ Let AI calculate budget per business                     │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                  │
│ 📧 OUTREACH SETTINGS                                             │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ Daily Email Limit:     [20]                                 │ │
│ │ Hourly Limit:          [5]                                  │ │
│ │ Send Window:           [9:00 AM] - [5:00 PM]                │ │
│ │ Send Days:             ☑️Mon ☑️Tue ☑️Wed ☑️Thu ☑️Fri ☐Sat ☐Sun │ │
│ │                                                              │ │
│ │ Follow-up Sequence:                                          │ │
│ │ ☑️ Day 3: First follow-up                                   │ │
│ │ ☑️ Day 7: Second follow-up                                  │ │
│ │ ☑️ Day 14: Breakup email                                    │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                  │
│ 🤖 AI SETTINGS                                                   │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ ☑️ Auto-generate pitch emails                               │ │
│ │ ☑️ Auto-respond to replies                                  │ │
│ │ ☑️ Auto-send calendar link when interested                  │ │
│ │ ☐ Require approval before sending (manual review)          │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                  │
│         [💾 Save Settings]    [🚀 Start Auto-Discovery]          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Automation Engine Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTO-DISCOVERY ENGINE                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  STEP 1: SEARCH                                     [Running]    │
│  ─────────────────────────────────────────────────────────────  │
│  📍 Searching: "Restaurants in Lahore, 10km radius"             │
│  ⏳ Progress: ████████████████████░░░░░░░░ 65%                  │
│  📊 Found: 147 businesses                                        │
│                                                                  │
│  STEP 2: ANALYZE                                    [Pending]    │
│  ─────────────────────────────────────────────────────────────  │
│  🤖 AI analyzing each business for digital gaps...              │
│  ⏳ Progress: ░░░░░░░░░░░░░░░░░░░░░░░░░░░░ 0%                   │
│  📊 Analyzed: 0 / 147                                            │
│                                                                  │
│  STEP 3: SCORE & PRIORITIZE                         [Pending]    │
│  ─────────────────────────────────────────────────────────────  │
│  📊 Score 90+: -- businesses                                     │
│  📊 Score 70-89: -- businesses                                   │
│  📊 Score <70: -- businesses (will skip)                         │
│                                                                  │
│  STEP 4: GENERATE PITCHES                           [Pending]    │
│  ─────────────────────────────────────────────────────────────  │
│  ✉️ Emails Generated: 0                                          │
│  📝 Pending Review: 0 (if approval required)                     │
│                                                                  │
│  STEP 5: QUEUE & SEND                               [Pending]    │
│  ─────────────────────────────────────────────────────────────  │
│  📤 Queued: 0                                                    │
│  ✅ Sent Today: 0 / 20                                           │
│  ⏰ Next Send: --:-- AM                                          │
│                                                                  │
│  [⏸️ Pause]  [🔄 Restart]  [📊 View Results]                     │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Existing Features to Reuse

### 1. Business Analysis AI
**File:** `lib/businessAnalyzerAI.js`

```javascript
// Already exists and does:
analyzeClientBusiness(client)     // Finds gaps & opportunities
generateOutreachEmail(client)     // Creates personalized pitch
detectLanguageFromLocation(loc)   // Multi-language support
getIndustryInsights(industry)     // Industry-specific analysis

// Output includes:
{
  website_score: 3,           // 1-10 rating
  whats_missing: [...],       // List of missing digital assets
  whats_broken: [...],        // List of broken/outdated things
  pain_points: [...],         // Business pain points
  opportunities: [...],       // Services we can sell
  suggested_approach: {...},  // How to pitch them
}
```

### 2. Email Generation
**File:** `lib/intentPrediction/emailGenerator.js`

```javascript
// Already exists and does:
generateOutreachEmail({...})     // Cold email
generateFollowupEmail({...})     // Follow-up sequence
generateReplyEmail({...})        // Reply to responses
saveToOutreachQueue({...})       // Save to DB
```

### 3. Outreach Queue
**File:** `lib/intentPrediction/outreachQueue.js`

```javascript
// Already exists and does:
checkDailyLimit(userId)          // Rate limiting
checkHourlyLimit(userId)         // Hourly rate limit
getNextSendTime(userId)          // Smart scheduling
processOutreachQueue(userId)     // Auto-send queued emails
getWarmupMultiplier(startDate)   // Warmup system
```

### 4. Gmail Integration
**File:** `lib/gmailApi.js`

```javascript
// Already exists and does:
sendEmail(to, subject, body)           // Send via Gmail
sendEmailWithAttachment(...)           // With attachments
fetchFileAsBase64(url)                 // For attachments
```

### 5. Reply Detection
**File:** `lib/intentPrediction/replyDetector.js`

```javascript
// Already exists and does:
detectReplies(userId)                  // Check Gmail for replies
analyzeReply(email)                    // AI sentiment analysis
categorizeReply(analysis)              // positive/negative/question
```

### 6. Conversation Handler
**File:** `lib/intentPrediction/conversationHandler.js`

```javascript
// Already exists and does:
handleReply(reply, context)            // Process incoming reply
generateResponse(reply, analysis)      // AI generates response
determineNextAction(sentiment)         // What to do next
```

### 7. Meeting Booker
**File:** `lib/intentPrediction/meetingBooker.js`

```javascript
// Already exists and does:
sendCalendlyLink(contact)              // Send booking link
checkAvailability(date)                // Calendar check
bookMeeting(details)                   // Create meeting
```

### 8. Client/Lead Management
**File:** `context/FreelancingContext.jsx`

```javascript
// Already exists and does:
addClient(client)                      // Add to pipeline
updateClient(id, data)                 // Update client
updateClientStatus(id, status)         // Move in pipeline
getClients(filters)                    // Get with filters
calculateStats(clients)                // Pipeline stats
```

---

## New Components to Build

### 1. Places API Service (NEW)
**File:** `lib/mapDiscovery/placesApi.js`

```javascript
// To be built:
export const PlacesAPI = {
  // Search businesses
  searchNearby: async (location, category, radius) => {...},

  // Get business details
  getPlaceDetails: async (placeId) => {...},

  // Multi-provider support
  providers: {
    geoapify: {...},    // Free tier
    here: {...},        // Free tier
    google: {...},      // Paid fallback
    overpass: {...},    // Free OSM
  },

  // Auto-select best provider
  autoSelect: (requirements) => {...},
}
```

### 2. Auto-Discovery Engine (NEW)
**File:** `lib/mapDiscovery/autoDiscoveryEngine.js`

```javascript
// To be built - orchestrates everything:
export const AutoDiscoveryEngine = {
  // Configuration
  configure: (settings) => {...},

  // Main workflow
  startDiscovery: async () => {
    // 1. Search businesses via Places API
    // 2. Analyze each with businessAnalyzerAI
    // 3. Score and prioritize
    // 4. Generate pitches with emailGenerator
    // 5. Queue for sending with outreachQueue
    // 6. Monitor replies with replyDetector
    // 7. Respond with conversationHandler
    // 8. Book meetings with meetingBooker
  },

  // Control
  pause: () => {...},
  resume: () => {...},
  stop: () => {...},

  // Status
  getStatus: () => {...},
  getResults: () => {...},
}
```

### 3. Map Discovery Context (NEW)
**File:** `context/MapDiscoveryContext.jsx`

```javascript
// To be built - state management:
export const MapDiscoveryProvider = ({ children }) => {
  // State
  const [discoveries, setDiscoveries] = useState([])
  const [settings, setSettings] = useState({})
  const [status, setStatus] = useState('idle')
  const [stats, setStats] = useState({})

  // Actions
  const startDiscovery = async () => {...}
  const pauseDiscovery = () => {...}
  const updateSettings = (settings) => {...}

  return (
    <MapDiscoveryContext.Provider value={{...}}>
      {children}
    </MapDiscoveryContext.Provider>
  )
}
```

### 4. UI Components (NEW)
**Directory:** `components/mapDiscovery/`

```
components/mapDiscovery/
├── index.js                    # Exports
├── MapDiscoveryPanel.jsx       # Main panel
├── DiscoverySettings.jsx       # Settings form
├── BusinessSearchResults.jsx   # Search results
├── BusinessCard.jsx            # Single business card
├── DiscoveryProgress.jsx       # Progress indicator
├── DiscoveryStats.jsx          # Results dashboard
├── DiscoveryQueue.jsx          # Queued businesses
└── MapView.jsx                 # Optional map visualization
```

---

## Database Schema

### New Tables

```sql
-- =====================================================
-- MAP DISCOVERY SETTINGS (per user)
-- =====================================================
CREATE TABLE IF NOT EXISTS map_discovery_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Location settings
    location_name VARCHAR(255),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    radius_km INTEGER DEFAULT 10,

    -- Categories (array of strings)
    categories JSONB DEFAULT '["restaurant"]',

    -- Targeting filters
    min_opportunity_score INTEGER DEFAULT 70,
    min_rating DECIMAL(2,1) DEFAULT 3.5,
    min_reviews INTEGER DEFAULT 10,
    required_missing JSONB DEFAULT '[]', -- ["website", "ordering"]

    -- Budget settings
    min_budget DECIMAL(10,2) DEFAULT 200,
    max_budget DECIMAL(10,2) DEFAULT 2000,
    auto_budget BOOLEAN DEFAULT true,

    -- Outreach settings
    daily_limit INTEGER DEFAULT 20,
    hourly_limit INTEGER DEFAULT 5,
    send_window_start TIME DEFAULT '09:00',
    send_window_end TIME DEFAULT '17:00',
    send_days JSONB DEFAULT '["monday","tuesday","wednesday","thursday","friday"]',

    -- Follow-up settings
    followup_day_1 INTEGER DEFAULT 3,
    followup_day_2 INTEGER DEFAULT 7,
    followup_day_3 INTEGER DEFAULT 14,

    -- AI settings
    auto_generate_pitch BOOLEAN DEFAULT true,
    auto_respond BOOLEAN DEFAULT true,
    auto_send_calendar BOOLEAN DEFAULT true,
    require_approval BOOLEAN DEFAULT false,

    -- API settings
    preferred_api VARCHAR(50) DEFAULT 'geoapify', -- geoapify, here, google
    api_keys JSONB DEFAULT '{}', -- encrypted

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    UNIQUE(user_id)
);

-- =====================================================
-- MAP DISCOVERY RUNS (each discovery session)
-- =====================================================
CREATE TABLE IF NOT EXISTS map_discovery_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    settings_id UUID REFERENCES map_discovery_settings(id),

    -- Run info
    status VARCHAR(50) DEFAULT 'pending', -- pending, searching, analyzing, generating, sending, completed, paused, failed
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    paused_at TIMESTAMP WITH TIME ZONE,

    -- Search params (snapshot)
    search_location VARCHAR(255),
    search_categories JSONB,
    search_radius_km INTEGER,

    -- Results
    businesses_found INTEGER DEFAULT 0,
    businesses_analyzed INTEGER DEFAULT 0,
    businesses_qualified INTEGER DEFAULT 0,
    pitches_generated INTEGER DEFAULT 0,
    emails_queued INTEGER DEFAULT 0,
    emails_sent INTEGER DEFAULT 0,

    -- Errors
    error_message TEXT,
    error_details JSONB,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- MAP DISCOVERED BUSINESSES
-- =====================================================
CREATE TABLE IF NOT EXISTS map_discovered_businesses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    run_id UUID REFERENCES map_discovery_runs(id),

    -- Source info
    source_api VARCHAR(50), -- geoapify, here, google, overpass
    source_place_id VARCHAR(255), -- API's place ID

    -- Business info
    business_name VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),

    -- Contact info
    phone VARCHAR(50),
    website VARCHAR(500),
    email VARCHAR(255), -- if found

    -- Google/Yelp info
    rating DECIMAL(2,1),
    review_count INTEGER,
    price_level INTEGER, -- 1-4

    -- AI Analysis
    opportunity_score INTEGER DEFAULT 0, -- 0-100
    ai_analysis JSONB DEFAULT '{}',
    whats_missing JSONB DEFAULT '[]',
    whats_broken JSONB DEFAULT '[]',
    pain_points JSONB DEFAULT '[]',
    opportunities JSONB DEFAULT '[]',
    suggested_budget JSONB DEFAULT '{}', -- {min, max, breakdown}

    -- Status
    status VARCHAR(50) DEFAULT 'discovered', -- discovered, analyzed, qualified, pitched, contacted, replied, converted, skipped
    skip_reason TEXT,

    -- Pipeline link
    client_id UUID REFERENCES freelancing_clients(id), -- when added to pipeline

    -- Timestamps
    discovered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    analyzed_at TIMESTAMP WITH TIME ZONE,
    pitched_at TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    UNIQUE(user_id, source_api, source_place_id)
);

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_map_discovery_settings_user ON map_discovery_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_map_discovery_runs_user ON map_discovery_runs(user_id);
CREATE INDEX IF NOT EXISTS idx_map_discovery_runs_status ON map_discovery_runs(status);
CREATE INDEX IF NOT EXISTS idx_map_discovered_businesses_user ON map_discovered_businesses(user_id);
CREATE INDEX IF NOT EXISTS idx_map_discovered_businesses_run ON map_discovered_businesses(run_id);
CREATE INDEX IF NOT EXISTS idx_map_discovered_businesses_score ON map_discovered_businesses(opportunity_score DESC);
CREATE INDEX IF NOT EXISTS idx_map_discovered_businesses_status ON map_discovered_businesses(status);

-- =====================================================
-- RLS POLICIES
-- =====================================================
ALTER TABLE map_discovery_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE map_discovery_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE map_discovered_businesses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own discovery settings"
ON map_discovery_settings FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own discovery runs"
ON map_discovery_runs FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own discovered businesses"
ON map_discovered_businesses FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- GRANTS (for Supabase Data API)
-- =====================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON map_discovery_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON map_discovery_runs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON map_discovered_businesses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON map_discovery_settings TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON map_discovery_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON map_discovered_businesses TO service_role;
```

---

## AI Analysis Engine

### Opportunity Scoring Algorithm

```javascript
/**
 * Calculate opportunity score for a business
 * Score: 0-100 (higher = better opportunity)
 */
function calculateOpportunityScore(business, analysis) {
  let score = 0;

  // ==========================================
  // CRITICAL MISSING (High Impact)
  // ==========================================

  // No website at all = massive opportunity
  if (!business.website) {
    score += 30;
  } else {
    // Website exists but is bad
    if (analysis.website_score <= 3) score += 20;
    else if (analysis.website_score <= 5) score += 10;
  }

  // Category-specific missing features
  if (business.category === 'restaurant') {
    if (!analysis.has_online_ordering) score += 25;
    if (!analysis.has_menu_online) score += 10;
    if (!analysis.has_reservation_system) score += 10;
  }

  if (['dentist', 'clinic', 'doctor', 'salon', 'spa'].includes(business.category)) {
    if (!analysis.has_appointment_booking) score += 25;
    if (!analysis.has_patient_portal) score += 10;
  }

  if (business.category === 'gym' || business.category === 'fitness') {
    if (!analysis.has_membership_signup) score += 20;
    if (!analysis.has_class_booking) score += 15;
  }

  // ==========================================
  // DIGITAL PRESENCE GAPS (Medium Impact)
  // ==========================================

  // Google My Business
  if (!analysis.has_gmb || analysis.gmb_incomplete) score += 10;

  // Social Media
  if (!analysis.has_social_media) score += 10;
  else if (analysis.social_media_inactive) score += 5;

  // SEO issues
  if (analysis.seo_score < 30) score += 10;

  // Mobile-friendliness
  if (analysis.website && !analysis.mobile_friendly) score += 15;

  // ==========================================
  // BUSINESS QUALITY (Positive Indicators)
  // ==========================================

  // Good rating = more likely to invest
  if (business.rating >= 4.0) score += 5;

  // Has reviews = established business
  if (business.review_count >= 20) score += 5;

  // ==========================================
  // NEGATIVE FACTORS (Reduce Score)
  // ==========================================

  // Already has good website = less opportunity
  if (analysis.website_score >= 8) score -= 20;

  // Has all digital assets = skip
  if (analysis.has_online_ordering &&
      analysis.has_appointment_booking &&
      analysis.has_gmb &&
      analysis.has_social_media) {
    score -= 30;
  }

  // Very low rating = might be closing
  if (business.rating < 2.5) score -= 15;

  // Clamp to 0-100
  return Math.max(0, Math.min(100, score));
}
```

### Auto-Budget Calculation

```javascript
/**
 * Calculate suggested budget based on gaps and business type
 */
function calculateSuggestedBudget(business, analysis, location) {
  const budget = {
    services: [],
    total_min: 0,
    total_max: 0,
    currency: 'USD',
  };

  // Location-based rate multiplier
  const locationMultiplier = getLocationMultiplier(location);
  // Pakistan/India: 0.3-0.5
  // Eastern Europe: 0.5-0.7
  // Western Europe: 1.0
  // USA/Canada: 1.2-1.5

  // ==========================================
  // SERVICE PRICING
  // ==========================================

  if (!business.website) {
    budget.services.push({
      name: 'Website Development',
      min: Math.round(400 * locationMultiplier),
      max: Math.round(1200 * locationMultiplier),
      priority: 'high',
    });
  } else if (analysis.website_score <= 5) {
    budget.services.push({
      name: 'Website Redesign',
      min: Math.round(300 * locationMultiplier),
      max: Math.round(800 * locationMultiplier),
      priority: 'high',
    });
  }

  if (business.category === 'restaurant' && !analysis.has_online_ordering) {
    budget.services.push({
      name: 'Online Ordering System',
      min: Math.round(200 * locationMultiplier),
      max: Math.round(500 * locationMultiplier),
      priority: 'high',
    });
  }

  if (['dentist', 'clinic', 'salon'].includes(business.category) &&
      !analysis.has_appointment_booking) {
    budget.services.push({
      name: 'Online Booking System',
      min: Math.round(150 * locationMultiplier),
      max: Math.round(400 * locationMultiplier),
      priority: 'high',
    });
  }

  if (!analysis.has_gmb || analysis.gmb_incomplete) {
    budget.services.push({
      name: 'Google My Business Optimization',
      min: Math.round(100 * locationMultiplier),
      max: Math.round(250 * locationMultiplier),
      priority: 'medium',
    });
  }

  if (!analysis.has_social_media) {
    budget.services.push({
      name: 'Social Media Setup',
      min: Math.round(150 * locationMultiplier),
      max: Math.round(400 * locationMultiplier),
      priority: 'medium',
    });
  }

  if (analysis.seo_score < 50) {
    budget.services.push({
      name: 'SEO Optimization',
      min: Math.round(200 * locationMultiplier),
      max: Math.round(600 * locationMultiplier),
      priority: 'medium',
    });
  }

  // Calculate totals
  budget.total_min = budget.services.reduce((sum, s) => sum + s.min, 0);
  budget.total_max = budget.services.reduce((sum, s) => sum + s.max, 0);

  return budget;
}

function getLocationMultiplier(location) {
  const country = location?.country?.toLowerCase() || '';

  const multipliers = {
    // South Asia
    'pakistan': 0.35,
    'india': 0.35,
    'bangladesh': 0.30,

    // Southeast Asia
    'philippines': 0.40,
    'vietnam': 0.40,
    'indonesia': 0.40,

    // Eastern Europe
    'poland': 0.60,
    'ukraine': 0.50,
    'romania': 0.55,

    // Middle East
    'uae': 0.90,
    'saudi arabia': 0.85,
    'qatar': 0.90,

    // Western Europe
    'germany': 1.00,
    'france': 1.00,
    'uk': 1.10,
    'netherlands': 1.05,

    // North America
    'usa': 1.30,
    'canada': 1.20,

    // Australia
    'australia': 1.25,
  };

  return multipliers[country] || 0.70; // Default
}
```

---

## Category-Specific Analysis

### Restaurant Analysis

```javascript
const restaurantChecklist = {
  critical: [
    { item: 'Online Menu', check: 'has_menu_online' },
    { item: 'Online Ordering', check: 'has_online_ordering' },
    { item: 'Delivery Integration', check: 'has_delivery' },
    { item: 'Table Reservation', check: 'has_reservation' },
  ],
  important: [
    { item: 'Google My Business', check: 'has_gmb' },
    { item: 'Photos on Google', check: 'has_photos' },
    { item: 'Social Media', check: 'has_social' },
    { item: 'Review Responses', check: 'responds_reviews' },
  ],
  nice_to_have: [
    { item: 'Loyalty Program', check: 'has_loyalty' },
    { item: 'Email Newsletter', check: 'has_newsletter' },
    { item: 'Mobile App', check: 'has_app' },
  ],
};
```

### Clinic/Dentist Analysis

```javascript
const clinicChecklist = {
  critical: [
    { item: 'Online Appointment Booking', check: 'has_booking' },
    { item: 'Service Listing', check: 'has_services' },
    { item: 'Doctor Profiles', check: 'has_doctors' },
    { item: 'Contact Form', check: 'has_contact_form' },
  ],
  important: [
    { item: 'Google My Business', check: 'has_gmb' },
    { item: 'Patient Reviews', check: 'has_reviews' },
    { item: 'Location/Directions', check: 'has_directions' },
    { item: 'Operating Hours', check: 'has_hours' },
  ],
  nice_to_have: [
    { item: 'Patient Portal', check: 'has_portal' },
    { item: 'Telemedicine', check: 'has_telehealth' },
    { item: 'Health Blog', check: 'has_blog' },
  ],
};
```

### Gym/Fitness Analysis

```javascript
const gymChecklist = {
  critical: [
    { item: 'Membership Signup', check: 'has_signup' },
    { item: 'Class Schedule', check: 'has_schedule' },
    { item: 'Pricing Page', check: 'has_pricing' },
    { item: 'Class Booking', check: 'has_class_booking' },
  ],
  important: [
    { item: 'Virtual Tour', check: 'has_tour' },
    { item: 'Trainer Profiles', check: 'has_trainers' },
    { item: 'Social Media', check: 'has_social' },
    { item: 'Trial Offer', check: 'has_trial' },
  ],
  nice_to_have: [
    { item: 'Mobile App', check: 'has_app' },
    { item: 'Workout Tracking', check: 'has_tracking' },
    { item: 'Nutrition Plans', check: 'has_nutrition' },
  ],
};
```

### Salon/Spa Analysis

```javascript
const salonChecklist = {
  critical: [
    { item: 'Online Booking', check: 'has_booking' },
    { item: 'Service Menu', check: 'has_services' },
    { item: 'Pricing Display', check: 'has_pricing' },
    { item: 'Staff Profiles', check: 'has_staff' },
  ],
  important: [
    { item: 'Photo Gallery', check: 'has_gallery' },
    { item: 'Google My Business', check: 'has_gmb' },
    { item: 'Instagram Presence', check: 'has_instagram' },
    { item: 'Reviews/Testimonials', check: 'has_reviews' },
  ],
  nice_to_have: [
    { item: 'Loyalty Program', check: 'has_loyalty' },
    { item: 'Gift Cards', check: 'has_giftcards' },
    { item: 'Product Sales', check: 'has_products' },
  ],
};
```

---

## UI/UX Design

### Main Discovery Page

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🗺️ Map Business Discovery                    [⚙️ Settings] [📊 Analytics]  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ 📍 QUICK SEARCH                                                        │  │
│  │ ┌─────────────────────────────────────────────────────────────────┐   │  │
│  │ │ Location: [Lahore, Pakistan        ] Radius: [10 km ▼]          │   │  │
│  │ │ Category: [🍕 Restaurant ▼]                                      │   │  │
│  │ │                                                                  │   │  │
│  │ │ [🔍 Search Now]        [🚀 Start Full Auto-Discovery]           │   │  │
│  │ └─────────────────────────────────────────────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌────────────────────────────────┐  ┌────────────────────────────────────┐ │
│  │ 📊 DISCOVERY STATS              │  │ 🎯 TODAY'S PROGRESS                │ │
│  │ ─────────────────────────────── │  │ ──────────────────────────────────│ │
│  │ Total Discovered: 1,247         │  │ Businesses Analyzed: 47           │ │
│  │ Qualified (70+): 423            │  │ Pitches Generated: 23             │ │
│  │ Emails Sent: 156                │  │ Emails Sent: 18/20                │ │
│  │ Replies: 23 (14.7%)             │  │ Replies Today: 3                  │ │
│  │ Meetings Booked: 8              │  │ ████████████████████░░ 90%        │ │
│  └────────────────────────────────┘  └────────────────────────────────────┘ │
│                                                                              │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ 📋 RECENT DISCOVERIES                    [View All] [Export CSV]       │  │
│  │ ─────────────────────────────────────────────────────────────────────  │  │
│  │                                                                         │  │
│  │ ┌─────────────────────────────────────────────────────────────────┐   │  │
│  │ │ 🍕 Pizza Palace                        Score: 92 🔥              │   │  │
│  │ │ 📍 MM Alam Road, Lahore               ⭐ 4.2 (89 reviews)        │   │  │
│  │ │ ❌ No Website  ❌ No Ordering  ❌ No Booking                      │   │  │
│  │ │ 💰 Suggested: $400 - $800                                        │   │  │
│  │ │ Status: [Pitch Generated ✅]                                     │   │  │
│  │ │                                                                  │   │  │
│  │ │ [👁️ View Analysis] [✉️ View Pitch] [📤 Send Now] [⏭️ Skip]       │   │  │
│  │ └─────────────────────────────────────────────────────────────────┘   │  │
│  │                                                                         │  │
│  │ ┌─────────────────────────────────────────────────────────────────┐   │  │
│  │ │ 🦷 Smile Dental Clinic                  Score: 85 ⚡             │   │  │
│  │ │ 📍 Gulberg III, Lahore                 ⭐ 4.5 (156 reviews)      │   │  │
│  │ │ ✅ Has Website  ❌ No Online Booking  ❌ Poor GMB                 │   │  │
│  │ │ 💰 Suggested: $250 - $450                                        │   │  │
│  │ │ Status: [Email Sent ✅] [Waiting for Reply]                      │   │  │
│  │ │                                                                  │   │  │
│  │ │ [👁️ View Analysis] [📧 View Thread] [📝 Add Note]                │   │  │
│  │ └─────────────────────────────────────────────────────────────────┘   │  │
│  │                                                                         │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Business Analysis Modal

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🤖 AI ANALYSIS - Pizza Palace                              [✕ Close]       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌────────────────────────────┐  ┌────────────────────────────────────────┐ │
│  │ 📊 OPPORTUNITY SCORE        │  │ 💼 BUSINESS INFO                       │ │
│  │                             │  │                                        │ │
│  │        ┌─────────┐         │  │ 📍 MM Alam Road, Gulberg III           │ │
│  │        │   92    │         │  │ 📞 +92 300 123 4567                    │ │
│  │        │  /100   │         │  │ 🌐 No Website                          │ │
│  │        └─────────┘         │  │ ⭐ 4.2 (89 reviews)                    │ │
│  │     🔥 HOT OPPORTUNITY     │  │ 🏷️ Restaurant, Pizza, Fast Food        │ │
│  │                             │  │                                        │ │
│  └────────────────────────────┘  └────────────────────────────────────────┘ │
│                                                                              │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ ❌ WHAT'S MISSING (High Priority)                                      │  │
│  │ ─────────────────────────────────────────────────────────────────────  │  │
│  │                                                                         │  │
│  │ 1. NO WEBSITE                                          Score: +30      │  │
│  │    Impact: Customers can't find menu, hours, or location online        │  │
│  │    Service: Website Development                                         │  │
│  │    Budget: $400 - $800                                                  │  │
│  │                                                                         │  │
│  │ 2. NO ONLINE ORDERING                                  Score: +25      │  │
│  │    Impact: Losing delivery/takeout customers to competitors            │  │
│  │    Service: Online Ordering Integration                                 │  │
│  │    Budget: $200 - $400                                                  │  │
│  │                                                                         │  │
│  │ 3. NO TABLE RESERVATION                                Score: +15      │  │
│  │    Impact: Phone-only bookings = missed reservations                   │  │
│  │    Service: Reservation System                                          │  │
│  │    Budget: $100 - $200                                                  │  │
│  │                                                                         │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ ⚠️ WHAT'S WEAK (Medium Priority)                                       │  │
│  │ ─────────────────────────────────────────────────────────────────────  │  │
│  │                                                                         │  │
│  │ • Google My Business: Listed but incomplete (no menu, few photos)      │  │
│  │ • Social Media: Facebook page inactive for 6 months                    │  │
│  │ • Reviews: Not responding to customer reviews                          │  │
│  │                                                                         │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ 💰 SUGGESTED BUDGET                                                     │  │
│  │ ─────────────────────────────────────────────────────────────────────  │  │
│  │                                                                         │  │
│  │ Website Development ................... $400 - $800                    │  │
│  │ Online Ordering System ................ $200 - $400                    │  │
│  │ Reservation System .................... $100 - $200                    │  │
│  │ Google My Business Optimization ....... $100 - $150                    │  │
│  │ ─────────────────────────────────────────────────────                  │  │
│  │ TOTAL PROJECT VALUE ................... $800 - $1,550                  │  │
│  │                                                                         │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ 📧 AI-GENERATED PITCH                                                   │  │
│  │ ─────────────────────────────────────────────────────────────────────  │  │
│  │                                                                         │  │
│  │ Subject: Quick idea for Pizza Palace's online orders                   │  │
│  │                                                                         │  │
│  │ Hi there,                                                               │  │
│  │                                                                         │  │
│  │ I was craving pizza and searched "pizza near me" - Pizza Palace        │  │
│  │ showed up with great reviews (4.2 stars!), but I noticed               │  │
│  │ something that might be costing you customers...                        │  │
│  │                                                                         │  │
│  │ You don't have a website or online ordering. That means:               │  │
│  │ • Customers like me can't see your menu                                │  │
│  │ • You're losing delivery orders to Domino's and others                 │  │
│  │ • People searching online won't find you                               │  │
│  │                                                                         │  │
│  │ I help restaurants like yours get more orders with modern websites     │  │
│  │ and online ordering systems. One of my clients saw 40% more            │  │
│  │ orders in the first month.                                              │  │
│  │                                                                         │  │
│  │ Would you be open to a quick 10-minute chat?                           │  │
│  │                                                                         │  │
│  │ Best,                                                                   │  │
│  │ [Your Name]                                                             │  │
│  │                                                                         │  │
│  │ [🔄 Regenerate] [✏️ Edit] [📋 Copy]                                     │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│           [⏭️ Skip Business]  [➕ Add to Pipeline]  [📤 Send Pitch]          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Implementation Plan

### Phase 3.1: Places API Integration
**Timeline: Week 1**

```
Tasks:
├── [ ] Create lib/mapDiscovery/placesApi.js
│   ├── [ ] Geoapify integration (primary - FREE)
│   ├── [ ] HERE Places integration (secondary - FREE)
│   ├── [ ] Google Places integration (fallback - PAID)
│   └── [ ] Auto-provider selection logic
├── [ ] Create API key management
│   ├── [ ] Store in settings table (encrypted)
│   └── [ ] UI for entering API keys
└── [ ] Test all providers
```

### Phase 3.2: Auto-Discovery Engine
**Timeline: Week 2**

```
Tasks:
├── [ ] Create lib/mapDiscovery/autoDiscoveryEngine.js
│   ├── [ ] Main orchestration logic
│   ├── [ ] Batch processing
│   ├── [ ] Error handling & retry
│   └── [ ] Progress tracking
├── [ ] Connect to existing services
│   ├── [ ] → businessAnalyzerAI.js
│   ├── [ ] → emailGenerator.js
│   ├── [ ] → outreachQueue.js
│   └── [ ] → FreelancingContext.jsx
└── [ ] Create context/MapDiscoveryContext.jsx
```

### Phase 3.3: Database & Backend
**Timeline: Week 2-3**

```
Tasks:
├── [ ] Create database migrations
│   ├── [ ] map_discovery_settings table
│   ├── [ ] map_discovery_runs table
│   ├── [ ] map_discovered_businesses table
│   └── [ ] RLS policies & grants
├── [ ] Create Supabase functions
│   └── [ ] Background job for auto-discovery
└── [ ] Test all CRUD operations
```

### Phase 3.4: UI Components
**Timeline: Week 3-4**

```
Tasks:
├── [ ] Create components/mapDiscovery/
│   ├── [ ] MapDiscoveryPanel.jsx (main page)
│   ├── [ ] DiscoverySettings.jsx (settings form)
│   ├── [ ] BusinessSearchResults.jsx (results list)
│   ├── [ ] BusinessCard.jsx (single card)
│   ├── [ ] BusinessAnalysisModal.jsx (detailed view)
│   ├── [ ] DiscoveryProgress.jsx (progress bar)
│   ├── [ ] DiscoveryStats.jsx (dashboard)
│   └── [ ] DiscoveryQueue.jsx (queued items)
├── [ ] Create pages/MapDiscoveryPage.jsx
├── [ ] Add to Sidebar navigation
└── [ ] Mobile responsive design
```

### Phase 3.5: Testing & Polish
**Timeline: Week 4**

```
Tasks:
├── [ ] End-to-end testing
│   ├── [ ] Search → Analyze → Pitch → Send flow
│   ├── [ ] Rate limiting works correctly
│   ├── [ ] Reply detection works
│   └── [ ] Meeting booking works
├── [ ] Error handling
│   ├── [ ] API failures
│   ├── [ ] Network issues
│   └── [ ] User-friendly error messages
├── [ ] Performance optimization
│   ├── [ ] Batch API calls
│   ├── [ ] Caching
│   └── [ ] Lazy loading
└── [ ] Documentation
    ├── [ ] User guide
    └── [ ] API documentation
```

---

## API Integration Guide

### Geoapify Setup (FREE)

1. Go to https://www.geoapify.com/
2. Create free account
3. Get API key from dashboard
4. Add to app settings

```javascript
// Example Geoapify call
const searchBusinesses = async (location, category, radius) => {
  const response = await fetch(
    `https://api.geoapify.com/v2/places?` +
    `categories=${category}` +
    `&filter=circle:${location.lng},${location.lat},${radius * 1000}` +
    `&limit=100` +
    `&apiKey=${GEOAPIFY_KEY}`
  );
  return response.json();
};
```

### HERE Places Setup (FREE)

1. Go to https://developer.here.com/
2. Create free account
3. Create project and get API key
4. Add to app settings

```javascript
// Example HERE call
const searchBusinesses = async (location, category, radius) => {
  const response = await fetch(
    `https://discover.search.hereapi.com/v1/discover?` +
    `at=${location.lat},${location.lng}` +
    `&q=${category}` +
    `&limit=100` +
    `&apiKey=${HERE_KEY}`
  );
  return response.json();
};
```

---

## Security & Compliance

### API Key Security
- Store API keys encrypted in database
- Never expose in frontend code
- Use server-side calls for sensitive APIs

### Email Compliance
- Rate limiting prevents spam flags
- Warmup system protects sender reputation
- Include unsubscribe option in emails
- Don't send to opted-out contacts

### Data Privacy
- User data encrypted at rest
- RLS policies enforce user isolation
- No sharing of business data between users
- GDPR-compliant data handling

### Ethical Considerations
- Only pitch businesses that genuinely need help
- Don't spam businesses repeatedly
- Respect "not interested" responses
- Provide real value, not just sales

---

## Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Businesses discovered/day | 100+ | Auto-discovery runs |
| Opportunity score accuracy | 80%+ | Manual verification |
| Email open rate | 30%+ | Gmail tracking |
| Reply rate | 10%+ | Reply detection |
| Meeting conversion | 20%+ | From replies |
| Deal close rate | 25%+ | From meetings |
| Time saved | 90%+ | vs manual process |

---

## Changelog

| Date | Version | Changes |
|------|---------|---------|
| 2024-XX-XX | 0.1 | Initial planning document |

---

*Document Created: Phase 3 - Map Business Discovery*
*Last Updated: [Current Date]*
*Status: Planning*
*Author: AI Assistant*
