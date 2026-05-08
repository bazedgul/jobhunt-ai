# Client Intent Prediction - Coming Soon

> **Status:** Planning Complete | **Priority:** High | **Target:** Future Release

## Overview

AI-powered system that predicts which companies will need freelance services BEFORE they post jobs or reach out. This gives freelancers first-mover advantage with zero competition.

---

## Problem Statement

### Current Reality (Without This Feature)
```
Company posts job ──► 100+ freelancers apply ──► Price war ──► Race to bottom
```

**Pain Points:**
- Late entry when job is already posted (50-100 competitors)
- No leverage - you're just one option among many
- Price competition leads to lower rates
- Cold outreach has 2-3% response rate
- 90% of leads are unqualified (no budget, no intent)

### Solution (With Client Intent Prediction)
```
AI detects signals ──► Predict need ──► Reach FIRST ──► Premium pricing
```

**Benefits:**
- Reach companies BEFORE they know they need help
- Zero competition (you're the only one reaching out)
- Premium pricing (trusted advisor vs commodity)
- 15-25% response rate on warm outreach
- 70%+ qualified leads

---

## Configuration Decided

| Setting | Value |
|---------|-------|
| **Scope** | Global Companies |
| **Data Sources** | LinkedIn + Job Boards + Funding News |
| **Alert Channels** | In-App + WhatsApp |
| **Discovery Mode** | Manual Watchlist + Auto-Discovery |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     CLIENT INTENT PREDICTION SYSTEM                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                         DATA COLLECTION LAYER                        │    │
│  ├─────────────────┬─────────────────┬─────────────────────────────────┤    │
│  │   LINKEDIN      │   JOB BOARDS    │      FUNDING NEWS               │    │
│  │   • Jobs API    │   • Indeed      │      • Crunchbase API           │    │
│  │   • Company     │   • LinkedIn    │      • TechCrunch               │    │
│  │   • People      │   • Glassdoor   │      • Google News API          │    │
│  │   • Posts       │   • Remote OK   │      • PR Newswire              │    │
│  │   • Activity    │   • Adzuna API  │      • AngelList                │    │
│  └────────┬────────┴────────┬────────┴─────────────────┬───────────────┘    │
│           │                 │                          │                     │
│           ▼                 ▼                          ▼                     │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                      SIGNAL PROCESSING ENGINE                         │   │
│  │  Signal Extractor ─► Entity Matcher ─► Intent Scorer ─► Trend Detector│   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                                    ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                         INTENT DATABASE                               │   │
│  │   Companies │ Signals │ Scores │ Contacts │ History │ Predictions    │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│           ┌────────────────────────┼────────────────────────┐               │
│           ▼                        ▼                        ▼               │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐         │
│  │   AUTO          │    │   ALERT         │    │   DASHBOARD     │         │
│  │   DISCOVERY     │    │   SYSTEM        │    │   & REPORTS     │         │
│  │   ENGINE        │    │  • In-App       │    │  • Real-time    │         │
│  │                 │    │  • WhatsApp     │    │  • Analytics    │         │
│  └─────────────────┘    └─────────────────┘    └─────────────────┘         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Sources

### 1. LinkedIn Data

#### Job Postings
| Data Point | Signal Extracted |
|------------|------------------|
| Job title | Tech stack requirements |
| Required skills | Skill matching |
| Experience level | Seniority hiring |
| Salary range | Budget indicators |
| Posted date | Time-on-market (unfilled duration) |
| Applicant count | Competition level |
| Job description | Urgency, project type |

#### Company Profiles
| Data Point | Signal Extracted |
|------------|------------------|
| Employee count | Growth stage |
| Industry | Tech focus areas |
| Headquarters | Geographic targeting |
| Recent updates | Company activity level |
| Follower growth | Expansion indicators |

#### Key People Tracking
| Data Point | Signal Extracted |
|------------|------------------|
| Decision makers (CTO, VP Eng) | Contact targets |
| Recent job changes | Leadership changes |
| Posts and activity | Pain point mentions |
| Connections | Warm intro opportunities |

**Collection Method:** LinkedIn API + Browser Extension Scraping
**Frequency:** Real-time (extension) + Daily batch (API)

---

### 2. Job Boards Data

#### Supported Platforms

**Global Job Boards:**
- Indeed (API available)
- Glassdoor (scraping)
- LinkedIn Jobs
- ZipRecruiter
- Google Jobs (aggregator)

**Tech-Specific:**
- Stack Overflow Jobs (API)
- GitHub Jobs (API)
- AngelList/Wellfound (startups)
- Dice (tech focused)
- HackerNews Who's Hiring

**Remote-Focused:**
- RemoteOK (API available)
- We Work Remotely
- FlexJobs
- Remote.co

**Freelance Platforms (competitor monitoring):**
- Upwork (company job posts)
- Toptal (company needs)
- Fiverr Business

**Already Integrated:**
- Adzuna API (16+ countries aggregated)

#### Signal Extraction

| Signal | Weight | Detection Method |
|--------|--------|------------------|
| Hiring Urgency | High | "Urgent" "ASAP" in description |
| Budget Available | High | Salary range mentioned |
| Tech Stack Match | High | Skills in requirements |
| Long Unfilled | Medium | Posted 30+ days ago |
| Multiple Similar Roles | High | 3+ same tech jobs |
| Contract/Freelance | High | Job type = contract |
| Agency Mentioned | Medium | "Agency" in description |
| Project-Based Language | High | "Project" "engagement" keywords |

**Collection Frequency:** Every 6 hours

---

### 3. Funding News Data

#### Data Sources

**Primary Sources:**
- Crunchbase API (most comprehensive)
- PitchBook (if available)
- CB Insights

**Free/News Sources:**
- TechCrunch (RSS + scraping)
- VentureBeat
- Google News API (funding keywords)
- PR Newswire / BusinessWire
- Company blogs/press releases
- Twitter/X announcements

**Startup Databases:**
- AngelList/Wellfound
- Dealroom (Europe focused)
- Tracxn (Asia focused)
- F6S (global startups)

#### News Signals

| Category | Signal | Intent Level |
|----------|--------|--------------|
| Funding Rounds | Seed, Series A/B/C | Very High |
| Acquisitions | Company acquired | High |
| Product Launch | New product/feature | High |
| Geographic Expansion | New office/market | Medium |
| Partnership | Tech partnership | Medium |
| Leadership Change | New C-level hired | High |
| IPO/Exit | Going public | Very High |
| Layoffs (competitor) | Competitor struggles | Opportunity |
| Tech Migration | "Moving to cloud" | High |
| Security Incident | Breach/hack news | Immediate |

#### Keyword Monitoring

**Funding Keywords:**
```
"raised" "funding" "series" "seed round" "investment"
"venture" "backed" "million" "valuation"
```

**Growth Keywords:**
```
"expansion" "launch" "hiring" "growing team" "scaling"
"new office" "new market" "international"
```

**Pain Point Keywords:**
```
"struggling" "challenges" "looking for" "need help"
"technical debt" "legacy system" "migration"
```

**Opportunity Keywords:**
```
"RFP" "seeking vendors" "agency search" "contractor"
"freelance" "consulting" "outsourcing"
```

**Collection Frequency:** Real-time (webhooks) + Hourly batch

---

## Signal Categories & Weights

### 1. Hiring Signals (Weight: 25%)

| Signal | What It Means | Intent Score Contribution |
|--------|---------------|---------------------------|
| Job posted for your tech stack | Budget available, need exists | +15 to +25 |
| Multiple similar roles posted | Large project, team augmentation | +20 to +30 |
| Job open 30+ days | Struggling to hire, freelancer option | +15 to +20 |
| "Urgent" language | Immediate need | +10 to +15 |
| Contract/freelance job type | Direct opportunity | +25 to +35 |

### 2. Funding Signals (Weight: 20%)

| Signal | What It Means | Intent Score Contribution |
|--------|---------------|---------------------------|
| Seed funding | Early stage, building team | +15 to +20 |
| Series A | Growth mode, scaling | +20 to +30 |
| Series B+ | Major expansion | +25 to +35 |
| Acquisition | Integration work needed | +15 to +25 |

### 3. Technology Signals (Weight: 20%)

| Signal | What It Means | Intent Score Contribution |
|--------|---------------|---------------------------|
| Tech stack matches yours | Relevant opportunity | +10 to +20 |
| Tech migration mentioned | Major project | +20 to +30 |
| Technical debt discussed | Refactoring need | +15 to +25 |
| New tech adoption | Expertise gap | +15 to +25 |

### 4. Vendor Dissatisfaction Signals (Weight: 20%)

| Signal | What It Means | Intent Score Contribution |
|--------|---------------|---------------------------|
| Negative vendor reviews | Looking for alternatives | +20 to +35 |
| In-house hiring after agency | Agency failed | +15 to +25 |
| Social complaints | Frustration = opportunity | +15 to +30 |
| Frequent contractor turnover | Need reliable partner | +10 to +20 |

### 5. Timing Signals (Weight: 15%)

| Signal | What It Means | Intent Score Contribution |
|--------|---------------|---------------------------|
| Fiscal year end approaching | Budget spending deadline | +10 to +15 |
| Q4 planning season | New year projects scoping | +10 to +15 |
| New CTO/VP Eng hired | New initiatives coming | +15 to +25 |
| Competitor launched feature | Reactive development needed | +10 to +20 |

---

## Intent Scoring Algorithm

### Formula
```
Intent Score = Σ (Signal Weight × Signal Strength × Recency Factor)

Where:
- Signal Weight: Category importance (defined above)
- Signal Strength: Individual signal power (1-10)
- Recency Factor: Time decay (newer = higher, 0.5 to 1.0)

Final Score: 0-100
```

### Score Categories
```
┌─────────────────────────────────────────────────────────┐
│ 0-30:   Cold Lead     │ Monitor only, no action        │
│ 31-50:  Warm Lead     │ Nurture, add to watchlist      │
│ 51-70:  Hot Lead      │ Reach out within 7 days        │
│ 71-85:  Very Hot      │ Reach out within 48 hours      │
│ 86-100: On Fire       │ Immediate action required      │
└─────────────────────────────────────────────────────────┘
```

### Example Calculation
```
Company: "TechCorp Inc"

Signals Detected:
┌─────────────────────────────────────────────────────────────┐
│ Signal                      │ Weight │ Strength │ Recency  │
├─────────────────────────────┼────────┼──────────┼──────────┤
│ Series B Funding ($10M)     │  0.20  │    9     │   0.95   │ = 17.1
│ React Dev job (30 days old) │  0.25  │    7     │   0.80   │ = 14.0
│ New CTO hired (2 weeks)     │  0.15  │    8     │   0.90   │ = 10.8
│ "Scaling issues" tweet      │  0.20  │    6     │   0.85   │ = 10.2
│ Tech stack shows React      │  0.20  │    8     │   1.00   │ = 16.0
├─────────────────────────────┴────────┴──────────┴──────────┤
│ TOTAL INTENT SCORE                                  = 68.1 │
│ Category: HOT LEAD                                         │
│ Recommendation: Reach out within 7 days                    │
└─────────────────────────────────────────────────────────────┘
```

---

## Auto-Discovery Engine

### Ideal Client Profile (ICP) Setup

User defines once during setup:

```
┌─────────────────────────────────────────────────────────┐
│ Technologies I Work With:                               │
│ [React] [Node.js] [TypeScript] [PostgreSQL] [AWS]       │
│                                                         │
│ Industries I Prefer:                                    │
│ [SaaS] [FinTech] [E-commerce] [HealthTech]              │
│                                                         │
│ Company Size:                                           │
│ ○ Startup (1-10)  ● Scaleup (11-100)  ○ Mid (100-500)  │
│ ○ Enterprise (500+)                                     │
│                                                         │
│ Budget Range:                                           │
│ Min: [$2,000]  Max: [$50,000]                           │
│                                                         │
│ Geographic Preference:                                  │
│ [x] USA  [x] UK  [x] Europe  [x] Canada  [ ] Asia       │
│                                                         │
│ Project Type:                                           │
│ [x] New Development  [x] Migration  [ ] Maintenance     │
│ [x] Performance Optimization  [x] Team Augmentation     │
│                                                         │
│ Excluded (Blacklist):                                   │
│ [Gambling] [Adult] [Crypto scams]                       │
└─────────────────────────────────────────────────────────┘
```

### Discovery Process

```
Step 1: SCAN
├── Scan all data sources continuously
├── Filter by ICP criteria (tech, industry, size)
└── Identify companies showing buying signals

Step 2: SCORE
├── Calculate ICP match score (0-100)
├── Calculate Intent score (0-100)
└── Combined Discovery Score = (ICP × 0.4) + (Intent × 0.6)

Step 3: RANK
├── Rank by Discovery Score
├── Filter out already in watchlist
├── Filter out blacklisted industries
└── Filter out previously dismissed

Step 4: PRESENT
├── Show top discoveries in dashboard
├── Send alerts for high-score discoveries (80+)
└── Weekly discovery digest email
```

### Discovery Dashboard Output

```
🆕 NEW DISCOVERIES THIS WEEK (47 found)

Company         │ICP Match│Intent│Combined│ Why Discovered
────────────────┼─────────┼──────┼────────┼─────────────────
TechFlow Inc    │   92%   │  85  │   88   │ $4M funding + 3 React jobs
PayStack Ltd    │   88%   │  78  │   82   │ Series A + Node migration
ShopifyPlus     │   85%   │  72  │   77   │ E-com + scaling issues
```

**Discovery Frequency:** Continuous (real-time) + Daily digest

---

## Alert System

### WhatsApp Integration

#### Setup Options
1. **WhatsApp Business API** (Official) - ~$0.005/message
2. **Twilio WhatsApp API** - ~$0.005-0.01/message
3. **WhatsApp Cloud API (Meta)** - Free tier: 1000 conversations/month (Recommended)

#### User Setup Flow
1. Enable WhatsApp Alerts in Settings
2. Enter WhatsApp number
3. Receive & enter verification code
4. Configure alert preferences

#### Alert Preferences
```
[x] Hot Lead Alert (Score 80+)       - Instant
[x] New High-Value Discovery         - Instant
[x] Intent Score Spike (15+ jump)    - Instant
[ ] Daily Digest Summary             - 9:00 AM
[x] Funding Announcements            - Instant
[ ] Weekly Report                    - Monday 9:00 AM

Quiet Hours: [10:00 PM] to [8:00 AM]
Max alerts per day: [10]
```

#### WhatsApp Message Formats

**Hot Lead Alert:**
```
🔥 *HOT LEAD ALERT*

*TechFlow Inc* just hit score *85/100*

📍 San Francisco, USA
🏢 SaaS | 50-100 employees

*Signals:*
• $4M Series A funding (2 days ago)
• 3 React developer jobs open
• New VP Engineering joined

👤 *Contact:* Sarah Chen (VP Eng)

💡 *AI Tip:* Mention their recent funding and offer
to help scale their frontend team

[View Details] [Start Outreach]
```

**New Discovery Alert:**
```
🆕 *NEW DISCOVERY*

*PayStack Ltd* matches your ICP
ICP Match: 92% | Intent: 78

🏢 FinTech | London, UK
💰 Raised $2M last week
🔧 Tech: Node.js, React, PostgreSQL

[Add to Watchlist] [View Company]
```

**Intent Spike Alert:**
```
📈 *INTENT SPIKE*

*ShopEasy* score jumped from 45 → 72

*What changed:*
• New job posting: Senior React Developer
• CTO posted about scaling challenges

⏰ Best time to reach out: NOW

[View Details] [Compose Outreach]
```

**Funding Alert:**
```
💰 *FUNDING ALERT*

*DataSync Corp* raised $10M Series B

🏢 SaaS | 100-200 employees
📍 Austin, Texas
🔧 Tech stack matches your skills

💡 Post-funding = hiring sprint incoming

[Add to Watchlist] [Research Company]
```

---

### In-App Notifications

#### Notification Center (Header Bell Icon)
```
🔔 Notifications (7 new)                    [Mark all read]
─────────────────────────────────────────────────────────────

🔥 HOT LEAD                              2 mins ago    ● NEW
TechFlow Inc hit score 85 - Reach out now!
[View] [Dismiss]
─────────────────────────────────────────────────────────────

🆕 DISCOVERY                              15 mins ago   ● NEW
PayStack Ltd matches your ICP (92% match)
[Add to Watchlist] [Dismiss]
─────────────────────────────────────────────────────────────

💰 FUNDING                                1 hour ago   ● NEW
DataSync raised $10M Series B
[View Company] [Dismiss]
```

#### Real-Time Toast Notifications
- Bottom-right corner popups
- Auto-dismiss after 10 seconds
- Click to expand
- Optional sound notification

#### Notification Settings
```
Alert Type             │ Toast │ Bell │ Sound │
───────────────────────┼───────┼──────┼───────┤
Hot Lead (80+ score)   │  ✓    │  ✓   │  ✓    │
New Discovery          │  ✓    │  ✓   │  ○    │
Score Spike            │  ✓    │  ✓   │  ○    │
Funding News           │  ○    │  ✓   │  ○    │
New Signal             │  ○    │  ✓   │  ○    │
Daily Digest           │  ○    │  ✓   │  ○    │

Browser Push: [Enabled]
Do Not Disturb: [10 PM - 8 AM]
```

---

## User Interface

### Main Dashboard

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ☰ JobHunt AI          Intent Prediction          🔔 7  👤 User      ⚙️       │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                        📊 INTENT OVERVIEW                                │ │
│  │  ┌───────────┬───────────┬───────────┬───────────┬───────────────────┐  │ │
│  │  │  🔥 HOT   │  🌡️ WARM  │  ❄️ COLD  │  📈 RISING │  🆕 DISCOVERED   │  │ │
│  │  │    12     │    28     │    45     │     7      │     47 (new)     │  │ │
│  │  │  Leads    │  Leads    │  Leads    │  This Week │   This Week      │  │ │
│  │  └───────────┴───────────┴───────────┴───────────┴───────────────────┘  │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │  🔥 ACTION REQUIRED - HOT LEADS (Score 70+)                     [View All]│ │
│  │                                                                          │ │
│  │  ┌────────────────────────────────────────────────────────────────────┐ │ │
│  │  │ 🏢 TechFlow Inc                              Score: 85 🔥🔥🔥        │ │ │
│  │  │ SaaS | San Francisco, USA | 50-100 employees                       │ │ │
│  │  │                                                                     │ │ │
│  │  │ Latest Signals:                                                     │ │ │
│  │  │ • 💰 $4M Series A funding (2 days ago)                              │ │ │
│  │  │ • 👥 3 React developer positions open (15 days)                     │ │ │
│  │  │ • 👤 New VP Engineering hired (1 week ago)                          │ │ │
│  │  │                                                                     │ │ │
│  │  │ 👤 Key Contact: Sarah Chen (VP Engineering)                         │ │ │
│  │  │                                                                     │ │ │
│  │  │ [View Details]  [Start Outreach]  [Add Note]  [Snooze]              │ │ │
│  │  └────────────────────────────────────────────────────────────────────┘ │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                               │
│  ┌──────────────────────────────────┬──────────────────────────────────────┐ │
│  │ 📈 RISING INTENT (This Week)     │ 🆕 NEW DISCOVERIES                    │ │
│  │                                  │                                       │ │
│  │ ShopEasy      45 → 72  (+27) ⬆️  │ CloudNine Tech   ICP: 92%  Int: 78   │ │
│  │ DataSync      38 → 61  (+23) ⬆️  │ [Add] [View] [Dismiss]                │ │
│  │ MobileFirst   42 → 58  (+16) ⬆️  │                                       │ │
│  │                                  │ RetailHub        ICP: 88%  Int: 71   │ │
│  │ [View All Rising]                │ [Add] [View] [Dismiss]                │ │
│  └──────────────────────────────────┴──────────────────────────────────────┘ │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │  💰 RECENT FUNDING ALERTS                                                │ │
│  │                                                                          │ │
│  │  Today:                                                                  │ │
│  │  • DataSync Corp - $10M Series B (Austin, TX)                           │ │
│  │  • FinFlow - $3M Seed (New York)                                        │ │
│  │                                                                          │ │
│  │  This Week:                                                              │ │
│  │  • TechFlow Inc - $4M Series A (San Francisco)                          │ │
│  │  • CloudBase - $15M Series B (Seattle)                                  │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Company Deep Dive View

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    COMPANY INTENT ANALYSIS                                    │
│                    ShopEasy Inc                                               │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  INTENT SCORE: 82/100 🔥🔥🔥                                                  │
│  ████████████████████░░░░                                                    │
│                                                                               │
│  📊 SIGNAL BREAKDOWN                                                          │
│                                                                               │
│  Funding Signals      ████████████████████  85%                              │
│  └─ $5M Series A (2 weeks ago)                                               │
│                                                                               │
│  Hiring Signals       ██████████████░░░░░░  70%                              │
│  └─ 3 React positions open (25 days)                                         │
│  └─ Senior Node.js (40 days, still open)                                     │
│                                                                               │
│  Tech Signals         ████████████████░░░░  80%                              │
│  └─ Tech stack: React, Node, PostgreSQL                                      │
│  └─ GitHub: 15 active repos, frequent commits                                │
│                                                                               │
│  Timing Signals       ██████████████████░░  90%                              │
│  └─ New VP Engineering (3 weeks ago)                                         │
│  └─ Q1 planning season                                                       │
│                                                                               │
│  Dissatisfaction      ████████░░░░░░░░░░░░  40%                              │
│  └─ No negative signals detected                                             │
│                                                                               │
│  📰 RECENT SIGNALS (Timeline)                                                 │
│  ─────────────────────────────────────────────────────────────────────────── │
│  2 days ago  │ CTO posted about Q1 roadmap priorities                        │
│  5 days ago  │ New React Developer job posted                                │
│  2 weeks ago │ Series A announced - $5M raised                               │
│  3 weeks ago │ VP Engineering joined from Stripe                             │
│                                                                               │
│  👥 KEY CONTACTS                                                              │
│  Sarah Chen     │ VP Engineering │ Joined 3 weeks ago                        │
│  Mike Johnson   │ CTO            │ Decision maker                            │
│  Lisa Park      │ Tech Lead      │ Technical evaluator                       │
│                                                                               │
│  🎯 AI RECOMMENDATION                                                         │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ REACH OUT NOW                                                           │  │
│  │                                                                         │  │
│  │ Best angle: Reference their scaling challenges post-funding             │  │
│  │ Target: Sarah Chen (new, wants to make impact)                          │  │
│  │ Timing: This week (before they finalize Q1 vendors)                     │  │
│  │ Pitch: Team augmentation for React development                          │  │
│  │                                                                         │  │
│  │ [Generate Outreach Email] [Add to Campaign] [Set Reminder]              │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│                                                                               │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Watchlist Management

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ☰ JobHunt AI          Watchlist (85 Companies)          🔔 7  👤      ⚙️     │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  + Add Company   🔍 Search watchlist...    Filter: [All ▼] Sort: [Score ▼]   │
│                                                                               │
│  ☐  Company          │ Industry │ Location  │ Score │ Signals │ Status      │
│  ─────────────────────────────────────────────────────────────────────────── │
│  ☐  TechFlow Inc     │ SaaS     │ USA       │ 85 🔥 │ 5 new   │ Hot         │
│  ☐  PayStack         │ FinTech  │ UK        │ 78 🔥 │ 3 new   │ Hot         │
│  ☐  ShopEasy         │ E-comm   │ Canada    │ 72 🔥 │ 2 new   │ Hot         │
│  ☐  DataSync         │ SaaS     │ USA       │ 61 🌡️ │ 1 new   │ Warm        │
│  ☐  MobileFirst      │ Mobile   │ Germany   │ 58 🌡️ │ 2 new   │ Warm        │
│  ☐  CloudBase        │ Cloud    │ USA       │ 45 🌡️ │ 0 new   │ Warm        │
│  ☐  RetailHub        │ E-comm   │ Australia │ 38 ❄️ │ 0 new   │ Cold        │
│                                                                               │
│  Bulk Actions: [Remove Selected] [Export CSV] [Add to Campaign]              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Feature Modules

### Module 1: ICP Setup
- Services definition
- Industry preferences
- Company size filters
- Geographic targeting
- Budget range
- Blacklist management

### Module 2: Data Collection
- LinkedIn integration (jobs, companies, people)
- Job boards aggregation (10+ sources)
- Funding news monitoring (Crunchbase, news APIs)
- Data refresh scheduling
- Data quality scoring

### Module 3: Signal Processing
- Signal extraction (NLP)
- Entity matching (company deduplication)
- Signal categorization
- Recency weighting
- Signal strength calculation

### Module 4: Intent Scoring
- Multi-factor scoring algorithm
- Category weights configuration
- Score normalization (0-100)
- Trend detection (rising/falling)
- Score history tracking

### Module 5: Auto-Discovery
- ICP matching engine
- New company identification
- Discovery scoring
- Duplicate detection
- Discovery recommendations

### Module 6: Watchlist Management
- Manual company addition
- Bulk import (CSV, LinkedIn)
- Company grouping/tagging
- Notes and activity log
- Export functionality

### Module 7: Alerts & Notifications
- In-app notification center
- Real-time toast notifications
- WhatsApp integration
- Alert rules configuration
- Quiet hours / DND settings

### Module 8: Dashboard & Analytics
- Intent overview dashboard
- Company deep-dive view
- Signal timeline
- Conversion tracking
- ROI analytics

### Module 9: Outreach Integration
- One-click outreach trigger
- AI email generation with context
- Contact extraction
- Follow-up scheduling

---

## Implementation Phases

### Phase 1: Foundation
- [ ] Database schema for companies, signals, scores
- [ ] ICP setup UI
- [ ] Basic watchlist management
- [ ] Manual company addition

### Phase 2: Data Collection
- [ ] LinkedIn job scraping integration
- [ ] Job boards API integration (Adzuna, RemoteOK)
- [ ] Funding news API (Crunchbase/Google News)
- [ ] Data refresh scheduling (cron jobs)

### Phase 3: Intelligence
- [ ] Signal extraction (NLP processing)
- [ ] Intent scoring algorithm
- [ ] Trend detection
- [ ] Company matching/deduplication

### Phase 4: Auto-Discovery
- [ ] ICP matching engine
- [ ] New company identification
- [ ] Discovery recommendations
- [ ] Discovery dashboard

### Phase 5: Notifications
- [ ] In-app notification system
- [ ] WhatsApp API integration
- [ ] Alert rules engine
- [ ] Notification preferences

### Phase 6: Dashboard & Polish
- [ ] Intent prediction dashboard
- [ ] Company deep-dive views
- [ ] Analytics and reporting
- [ ] Outreach integration

---

## Database Schema (Proposed)

### Tables Required

```sql
-- Companies being tracked
intent_companies (
  id, user_id, company_name, domain, linkedin_url,
  industry, size, location, tech_stack,
  current_score, previous_score, score_updated_at,
  icp_match_score, status, added_via,
  created_at, updated_at
)

-- Signals detected for companies
intent_signals (
  id, company_id, signal_type, signal_category,
  signal_source, signal_data, signal_strength,
  detected_at, expires_at
)

-- User's ICP configuration
user_icp_config (
  id, user_id, technologies, industries,
  company_sizes, locations, budget_min, budget_max,
  project_types, blacklist_industries,
  created_at, updated_at
)

-- Score history for trend tracking
intent_score_history (
  id, company_id, score, signals_snapshot,
  recorded_at
)

-- WhatsApp notification settings
whatsapp_settings (
  id, user_id, phone_number, verified,
  alert_types, quiet_hours_start, quiet_hours_end,
  max_daily_alerts, created_at
)

-- Notification logs
intent_notifications (
  id, user_id, company_id, notification_type,
  channel, content, sent_at, read_at
)

-- Auto-discovery results
intent_discoveries (
  id, user_id, company_id, icp_match_score,
  intent_score, combined_score, discovery_reason,
  status, discovered_at, actioned_at
)
```

---

## API Integrations Required

| Service | Purpose | Type | Cost |
|---------|---------|------|------|
| LinkedIn | Jobs, Companies, People | Scraping/API | Variable |
| Adzuna | Job aggregation | API | Free tier available |
| RemoteOK | Remote jobs | API | Free |
| Crunchbase | Funding data | API | Paid ($99+/mo) |
| Google News | News monitoring | API | Free tier |
| WhatsApp Cloud | Notifications | API | 1000 free/month |

---

## Expected Results

| Metric | Without Feature | With Feature |
|--------|-----------------|--------------|
| Response Rate | 2-3% | 15-25% |
| Competition | 50+ freelancers | First mover (0) |
| Lead Quality | 10% qualified | 70%+ qualified |
| Pricing | Race to bottom | Premium rates |
| Approach | Reactive | Proactive |
| Monthly Conversations | 1-2 | 5-8 qualified |

---

## Notes

- This feature requires admin-only access (freelancing section)
- WhatsApp integration needs Meta Business verification
- LinkedIn scraping should respect rate limits
- Consider caching for frequently accessed company data
- Implement proper error handling for API failures

---

**Document Version:** 1.0
**Created:** 2024
**Status:** Approved for Development
**Priority:** High
