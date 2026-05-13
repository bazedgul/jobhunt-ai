# Freelance Platform Agent - Complete Documentation

## Overview

**Freelance Platform Agent** is a fully automated AI-powered system that discovers, analyzes, and applies to freelance opportunities across multiple platforms, integrated with the existing Intent Prediction system.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     FREELANCE PLATFORM AGENT                                 │
│                                                                              │
│   "Apka AI Assistant jo 24/7 freelance opportunities dhundhta hai"          │
│                                                                              │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │  SUPPORTED PLATFORMS                                                 │   │
│   │                                                                      │   │
│   │  💼 Upwork        🎨 Fiverr         🏠 FlexJobs                     │   │
│   │  🌍 Remotely      💻 Toptal         🚀 We Work Remotely             │   │
│   │  📱 Freelancer    🔧 Guru           ⭐ PeoplePerHour                 │   │
│   │  🎯 99designs     📊 SimplyHired    🏢 Remote.co                    │   │
│   │  💡 Contra        🌐 Arc.dev        📝 Working Nomads               │   │
│   │                                                                      │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## System Architecture

### High-Level Flow

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                          COMPLETE AUTOMATION FLOW                             │
└──────────────────────────────────────────────────────────────────────────────┘

     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
     │   SCRAPE    │ ──▶ │   ANALYZE   │ ──▶ │   MATCH     │
     │  All Jobs   │     │  Each Job   │     │  To Skills  │
     └─────────────┘     └─────────────┘     └─────────────┘
            │                   │                   │
            ▼                   ▼                   ▼
     ┌─────────────────────────────────────────────────────┐
     │                    JOB DATABASE                      │
     │           (Scored, Ranked, Ready for Action)         │
     └─────────────────────────────────────────────────────┘
                              │
                              ▼
     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
     │  GENERATE   │ ──▶ │   REVIEW    │ ──▶ │   SUBMIT    │
     │  Proposal   │     │   Queue     │     │   Apply     │
     └─────────────┘     └─────────────┘     └─────────────┘
                              │
                              ▼
     ┌─────────────────────────────────────────────────────┐
     │                  TRACKING & FOLLOWUP                 │
     │     (Responses, Interviews, Contracts, Revenue)      │
     └─────────────────────────────────────────────────────┘
```

---

## Module 1: Platform Scrapers

### Supported Platforms

| Platform | Method | API Available | Frequency |
|----------|--------|---------------|-----------|
| **Upwork** | RSS + Scraper | Yes (OAuth) | Every 15 min |
| **Fiverr** | Buyer Requests Scraper | No | Every 30 min |
| **FlexJobs** | RSS + Scraper | No | Every 1 hour |
| **Remotely** | RSS Feed | No | Every 1 hour |
| **We Work Remotely** | RSS Feed | No | Every 1 hour |
| **Toptal** | Scraper | No (Invite Only) | Daily |
| **Freelancer.com** | API | Yes | Every 15 min |
| **Guru** | Scraper | No | Every 1 hour |
| **PeoplePerHour** | Scraper | No | Every 1 hour |
| **99designs** | Scraper | No | Every 2 hours |
| **SimplyHired** | RSS + Scraper | No | Every 1 hour |
| **Remote.co** | RSS Feed | No | Every 1 hour |
| **Contra** | Scraper | No | Every 1 hour |
| **Arc.dev** | Scraper | No | Every 2 hours |
| **Working Nomads** | RSS Feed | No | Every 1 hour |
| **RemoteOK** | JSON API | Yes (Free) | Every 30 min |
| **LinkedIn Jobs** | Scraper | No | Every 30 min |

### Data Model Per Job

```javascript
{
  // Basic Info
  id: "uuid",
  platform: "upwork",
  platform_job_id: "~01abc123",
  title: "Full Stack Developer Needed",
  description: "Looking for experienced developer...",
  url: "https://upwork.com/jobs/~01abc123",

  // Client Info
  client: {
    name: "TechStartup Inc",
    country: "United States",
    payment_verified: true,
    total_spent: "$50,000+",
    hire_rate: 75,
    jobs_posted: 45,
    rating: 4.8,
    reviews_count: 32,
    member_since: "2020-01-15"
  },

  // Job Details
  budget: {
    type: "fixed", // or "hourly"
    min: 500,
    max: 1500,
    currency: "USD"
  },

  duration: "1-3 months",
  experience_level: "intermediate", // entry, intermediate, expert

  // Requirements
  skills_required: ["React", "Node.js", "PostgreSQL", "AWS"],

  // Posting Info
  posted_at: "2024-01-15T10:30:00Z",
  proposals_count: 15,
  interviews_count: 3,
  invites_sent: 2,

  // AI Analysis
  match_score: 85,
  win_probability: 72,
  client_quality_score: 88,
  urgency_score: 75,
  competition_score: 60, // lower = less competition = better

  // Status
  status: "new", // new, analyzed, proposed, interviewing, won, lost, expired

  // Our Actions
  proposal_sent: false,
  proposal_sent_at: null,
  proposal_id: null,

  // Timestamps
  scraped_at: "2024-01-15T10:35:00Z",
  analyzed_at: "2024-01-15T10:36:00Z",
  created_at: "2024-01-15T10:35:00Z",
  updated_at: "2024-01-15T10:36:00Z"
}
```

---

## Module 2: AI Job Analyzer

### Analysis Pipeline

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                           AI JOB ANALYSIS PIPELINE                            │
└──────────────────────────────────────────────────────────────────────────────┘

                    RAW JOB DATA
                         │
          ┌──────────────┼──────────────┐
          │              │              │
          ▼              ▼              ▼
    ┌──────────┐  ┌──────────┐  ┌──────────┐
    │  SKILL   │  │  CLIENT  │  │  BUDGET  │
    │  MATCH   │  │  QUALITY │  │  ANALYSIS│
    └────┬─────┘  └────┬─────┘  └────┬─────┘
         │             │             │
         ▼             ▼             ▼
    Match Score   Quality Score  Value Score
      (0-100)       (0-100)       (0-100)
         │             │             │
         └─────────────┼─────────────┘
                       │
                       ▼
              ┌────────────────┐
              │   COMPOSITE    │
              │   JOB SCORE    │
              │   (0-100)      │
              └───────┬────────┘
                      │
          ┌───────────┼───────────┐
          │           │           │
          ▼           ▼           ▼
    ┌──────────┐ ┌──────────┐ ┌──────────┐
    │   WIN    │ │ URGENCY  │ │COMPETITION│
    │PROBABILITY│ │  DETECT  │ │ ANALYSIS │
    └──────────┘ └──────────┘ └──────────┘
```

### Scoring Algorithms

#### 1. Skill Match Score (40% weight)

```javascript
calculateSkillMatchScore(jobSkills, userSkills, userExperience) {
  // Exact matches
  const exactMatches = jobSkills.filter(s => userSkills.includes(s));
  const exactScore = (exactMatches.length / jobSkills.length) * 100;

  // Similar skills (React ≈ React Native, Python ≈ Django)
  const similarMatches = findSimilarSkills(jobSkills, userSkills);
  const similarScore = similarMatches.length * 10;

  // Experience level bonus
  const expBonus = calculateExperienceBonus(userExperience, jobSkills);

  return Math.min(100, exactScore * 0.7 + similarScore * 0.2 + expBonus * 0.1);
}
```

#### 2. Client Quality Score (25% weight)

```javascript
calculateClientQualityScore(client) {
  let score = 50; // Base score

  // Payment verification
  if (client.payment_verified) score += 15;

  // Hire rate
  if (client.hire_rate >= 80) score += 15;
  else if (client.hire_rate >= 60) score += 10;
  else if (client.hire_rate >= 40) score += 5;

  // Rating
  if (client.rating >= 4.8) score += 10;
  else if (client.rating >= 4.5) score += 7;
  else if (client.rating >= 4.0) score += 4;

  // Total spent
  if (client.total_spent >= 100000) score += 10;
  else if (client.total_spent >= 50000) score += 7;
  else if (client.total_spent >= 10000) score += 4;

  // Experience on platform
  const years = getYearsSince(client.member_since);
  if (years >= 3) score += 5;
  else if (years >= 1) score += 3;

  return Math.min(100, score);
}
```

#### 3. Budget/Value Score (20% weight)

```javascript
calculateValueScore(budget, userMinRate, projectComplexity) {
  // Calculate effective hourly rate
  const estimatedHours = estimateProjectHours(projectComplexity);
  const effectiveRate = budget.max / estimatedHours;

  // Compare to user's minimum rate
  const rateRatio = effectiveRate / userMinRate;

  if (rateRatio >= 2.0) return 100;      // 2x your rate
  if (rateRatio >= 1.5) return 85;       // 1.5x your rate
  if (rateRatio >= 1.2) return 70;       // 1.2x your rate
  if (rateRatio >= 1.0) return 55;       // Meets your rate
  if (rateRatio >= 0.8) return 35;       // Slightly below
  return 20;                              // Significantly below
}
```

#### 4. Win Probability Score (15% weight)

```javascript
calculateWinProbability(job, userProfile) {
  let probability = 50; // Base

  // Competition analysis
  if (job.proposals_count <= 5) probability += 20;
  else if (job.proposals_count <= 15) probability += 10;
  else if (job.proposals_count <= 30) probability += 0;
  else probability -= 10;

  // Freshness bonus (apply early)
  const hoursOld = getHoursOld(job.posted_at);
  if (hoursOld <= 1) probability += 15;
  else if (hoursOld <= 6) probability += 10;
  else if (hoursOld <= 24) probability += 5;

  // Profile strength bonus
  probability += userProfile.job_success_score * 0.2;

  // Invite bonus
  if (job.was_invited) probability += 25;

  return Math.min(100, Math.max(0, probability));
}
```

---

## Module 3: AI Proposal Generator

### Proposal Strategy Engine

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                        PROPOSAL GENERATION FLOW                               │
└──────────────────────────────────────────────────────────────────────────────┘

                          JOB + CLIENT DATA
                                 │
                                 ▼
                    ┌────────────────────────┐
                    │   ANALYZE CLIENT NEEDS  │
                    │   (Pain Points, Goals)  │
                    └───────────┬────────────┘
                                │
                                ▼
                    ┌────────────────────────┐
                    │   MATCH YOUR PORTFOLIO  │
                    │   (Relevant Projects)   │
                    └───────────┬────────────┘
                                │
                                ▼
                    ┌────────────────────────┐
                    │   SELECT TONE & STYLE   │
                    │   (Based on Client)     │
                    └───────────┬────────────┘
                                │
                                ▼
                    ┌────────────────────────┐
                    │   GENERATE PROPOSAL     │
                    │   (AI-Powered)          │
                    └───────────┬────────────┘
                                │
                                ▼
                    ┌────────────────────────┐
                    │   ADD PERSONAL TOUCH    │
                    │   (Questions, Timeline) │
                    └───────────┬────────────┘
                                │
                                ▼
                         FINAL PROPOSAL
```

### Proposal Templates by Category

#### Web Development Proposal

```markdown
## Hook (First 2 Lines - Most Important)
Hi [Client Name],

I noticed you need [specific requirement from job]. I recently completed a similar
project for [relevant client] where I [specific achievement with metrics].

## Understanding
Based on your requirements, I understand you need:
- [Requirement 1]
- [Requirement 2]
- [Requirement 3]

## Solution
Here's how I'd approach this:
1. [Phase 1] - [Timeline]
2. [Phase 2] - [Timeline]
3. [Phase 3] - [Timeline]

## Relevant Work
I've attached my portfolio showing similar projects:
- [Project 1]: [Brief description + result]
- [Project 2]: [Brief description + result]

## Why Me?
- [X] years of experience with [relevant tech]
- [Y]% job success score on [platform]
- [Z] similar projects completed

## Next Steps
I have a few questions to ensure I deliver exactly what you need:
1. [Clarifying question 1]
2. [Clarifying question 2]

Looking forward to discussing this further!

Best,
[Your Name]
```

### AI Prompt for Proposal Generation

```javascript
const PROPOSAL_PROMPT = `
You are an expert freelance proposal writer with a 90%+ win rate.

JOB DETAILS:
Title: {job_title}
Description: {job_description}
Budget: {budget}
Required Skills: {skills}
Client Info: {client_info}

MY PROFILE:
Skills: {user_skills}
Experience: {user_experience}
Relevant Projects: {portfolio_items}
Success Rate: {job_success_score}%

INSTRUCTIONS:
1. Start with a personalized hook referencing something specific from the job post
2. Show you understand their exact problem
3. Propose a clear solution with timeline
4. Reference 1-2 highly relevant portfolio pieces
5. End with 2 smart questions that show expertise
6. Keep it under 250 words
7. Use conversational but professional tone
8. DO NOT use generic phrases like "I am confident" or "I am excited"

OUTPUT FORMAT:
{
  "hook": "First 2 attention-grabbing sentences",
  "understanding": "Show you get their problem",
  "solution": "Your approach with timeline",
  "portfolio_mention": "1-2 relevant projects",
  "questions": ["Question 1", "Question 2"],
  "full_proposal": "Complete proposal text"
}
`;
```

---

## Module 4: Auto-Submit System

### Submission Flow

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                           AUTO-SUBMIT PIPELINE                                │
└──────────────────────────────────────────────────────────────────────────────┘

  QUALIFIED JOBS                    REVIEW QUEUE                    SUBMITTED
  (Score >= 70)                     (Optional)                      (Tracking)
       │                                 │                              │
       ▼                                 ▼                              ▼
  ┌─────────┐                      ┌─────────┐                    ┌─────────┐
  │ Job A   │──── Auto Mode ──────▶│ Submit  │                    │ Sent ✓  │
  │ Score:85│                      │ Queue   │                    │         │
  └─────────┘                      └────┬────┘                    └─────────┘
                                        │
  ┌─────────┐                           │                         ┌─────────┐
  │ Job B   │──── Review Mode ─────────▶│                         │ Pending │
  │ Score:72│                           │                         │         │
  └─────────┘                           ▼                         └─────────┘
                                  ┌─────────┐
                                  │ User    │
                                  │ Reviews │
                                  └────┬────┘
                                       │
                          ┌────────────┼────────────┐
                          │            │            │
                          ▼            ▼            ▼
                      Approve       Edit        Reject
```

### Rate Limiting per Platform

```javascript
const PLATFORM_LIMITS = {
  upwork: {
    daily_connects_limit: 100,
    proposals_per_day: 20,
    min_delay_minutes: 5,
    boost_allowed: true
  },
  fiverr: {
    buyer_requests_per_day: 10,
    min_delay_minutes: 15,
    custom_offers_per_day: 20
  },
  freelancer: {
    bids_per_day: 50,
    min_delay_minutes: 3,
    membership_tier_limits: {
      free: 8,
      basic: 50,
      plus: 100,
      professional: 300
    }
  },
  guru: {
    quotes_per_day: 30,
    min_delay_minutes: 5
  },
  peopleperhour: {
    proposals_per_day: 15,
    min_delay_minutes: 10
  }
};
```

---

## Module 5: Integration with Intent System

### Unified Lead Dashboard

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                        UNIFIED LEAD DASHBOARD                                 │
└──────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  LEAD SOURCES                                                                │
│                                                                              │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐             │
│  │ 🎯 INTENT       │  │ 💼 FREELANCE    │  │ 🌐 DIRECT       │             │
│  │ PREDICTION      │  │ PLATFORMS       │  │ OUTREACH        │             │
│  │                 │  │                 │  │                 │             │
│  │ Companies with  │  │ Active jobs on  │  │ Scraped from    │             │
│  │ buying signals  │  │ Upwork, Fiverr  │  │ LinkedIn, Maps  │             │
│  │                 │  │ FlexJobs, etc   │  │                 │             │
│  │ Score: 0-100    │  │ Score: 0-100    │  │ Score: 0-100    │             │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘             │
│           │                    │                    │                       │
│           └────────────────────┼────────────────────┘                       │
│                                │                                            │
│                                ▼                                            │
│                    ┌───────────────────────┐                                │
│                    │   UNIFIED SCORING     │                                │
│                    │   & RANKING ENGINE    │                                │
│                    └───────────┬───────────┘                                │
│                                │                                            │
│                                ▼                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                      TODAY'S HOT OPPORTUNITIES                        │  │
│  │                                                                       │  │
│  │  🔥 1. [Upwork] React Developer - $5,000    Score: 92   [Apply Now]  │  │
│  │  🔥 2. [Intent] TechCorp - Series A Funded  Score: 88   [Outreach]   │  │
│  │  🔥 3. [Fiverr] API Development Request     Score: 85   [Respond]    │  │
│  │  📈 4. [FlexJobs] Remote Full Stack Role    Score: 82   [Apply Now]  │  │
│  │  📈 5. [LinkedIn] StartupXYZ Hiring Signal  Score: 78   [Contact]    │  │
│  │                                                                       │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Cross-Source Signal Boosting

```javascript
// When same company appears in multiple sources, boost score
calculateCrossSourceBoost(company, sources) {
  const sourceWeights = {
    'intent': 1.0,
    'upwork': 0.9,
    'linkedin_job': 0.8,
    'fiverr': 0.7,
    'direct_outreach': 0.6
  };

  let boost = 0;

  // Multiple source bonus
  if (sources.length >= 3) boost += 20;
  else if (sources.length >= 2) boost += 10;

  // Intent + Freelance combo (company actively hiring + posted job)
  if (sources.includes('intent') && sources.includes('upwork')) {
    boost += 15; // High intent + active job = very qualified
  }

  return boost;
}
```

---

## Module 6: Analytics & Reporting

### Key Metrics Dashboard

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                         ANALYTICS DASHBOARD                                   │
└──────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  THIS WEEK'S PERFORMANCE                                                     │
│                                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │    JOBS      │  │  PROPOSALS   │  │  RESPONSES   │  │   REVENUE    │    │
│  │   FOUND      │  │    SENT      │  │   RECEIVED   │  │    WON       │    │
│  │              │  │              │  │              │  │              │    │
│  │    156       │  │     34       │  │     12       │  │   $4,500     │    │
│  │   ↑ 23%      │  │    ↑ 15%     │  │    ↑ 8%      │  │   ↑ 45%      │    │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  WIN RATE BY PLATFORM                                                        │
│                                                                              │
│  Upwork      ████████████████████░░░░░░░░░░  42%  (Best)                    │
│  Fiverr      ██████████████░░░░░░░░░░░░░░░░  28%                            │
│  FlexJobs   ████████████████████████░░░░░░  48%                            │
│  Freelancer  ████████░░░░░░░░░░░░░░░░░░░░░░  16%                            │
│  LinkedIn    ██████████████████░░░░░░░░░░░░  36%                            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  PROPOSAL PERFORMANCE                                                        │
│                                                                              │
│  Average Response Rate:     35%                                              │
│  Average Time to Response:  18 hours                                         │
│  Interview Rate:            22%                                              │
│  Conversion Rate:           12%                                              │
│  Average Project Value:     $1,250                                           │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  TOP PERFORMING SKILLS                                                       │
│                                                                              │
│  1. React.js        - 45% win rate  - Avg $2,500/project                    │
│  2. Node.js         - 38% win rate  - Avg $1,800/project                    │
│  3. Python          - 42% win rate  - Avg $2,200/project                    │
│  4. AWS             - 52% win rate  - Avg $3,500/project                    │
│  5. PostgreSQL      - 35% win rate  - Avg $1,500/project                    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### New Tables Required

```sql
-- =====================================================
-- FREELANCE PLATFORM AGENT TABLES
-- =====================================================

-- 1. Supported Platforms Configuration
CREATE TABLE freelance_platforms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  base_url VARCHAR(255) NOT NULL,
  api_available BOOLEAN DEFAULT FALSE,
  scraper_available BOOLEAN DEFAULT TRUE,
  rss_available BOOLEAN DEFAULT FALSE,
  rss_url VARCHAR(500),
  logo_url VARCHAR(500),
  daily_limit INTEGER DEFAULT 20,
  min_delay_minutes INTEGER DEFAULT 5,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. User Platform Credentials
CREATE TABLE user_platform_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_id UUID REFERENCES freelance_platforms(id),
  username VARCHAR(255),
  api_key VARCHAR(500),
  api_secret VARCHAR(500),
  oauth_token TEXT,
  oauth_refresh_token TEXT,
  oauth_expires_at TIMESTAMPTZ,
  cookies_json TEXT, -- For scraper-based auth
  profile_url VARCHAR(500),
  connects_available INTEGER, -- Upwork specific
  membership_tier VARCHAR(50),
  is_connected BOOLEAN DEFAULT FALSE,
  last_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, platform_id)
);

-- 3. Scraped Jobs
CREATE TABLE freelance_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_id UUID REFERENCES freelance_platforms(id),
  platform_job_id VARCHAR(255) NOT NULL,

  -- Job Details
  title VARCHAR(500) NOT NULL,
  description TEXT,
  url VARCHAR(1000) NOT NULL,
  category VARCHAR(255),
  subcategory VARCHAR(255),

  -- Budget
  budget_type VARCHAR(20), -- fixed, hourly
  budget_min DECIMAL(12,2),
  budget_max DECIMAL(12,2),
  budget_currency VARCHAR(10) DEFAULT 'USD',

  -- Requirements
  skills_required JSONB DEFAULT '[]',
  experience_level VARCHAR(50), -- entry, intermediate, expert
  duration VARCHAR(100),

  -- Client Info
  client_name VARCHAR(255),
  client_country VARCHAR(100),
  client_payment_verified BOOLEAN,
  client_total_spent DECIMAL(15,2),
  client_hire_rate INTEGER,
  client_jobs_posted INTEGER,
  client_rating DECIMAL(3,2),
  client_reviews_count INTEGER,
  client_member_since DATE,

  -- Competition
  proposals_count INTEGER DEFAULT 0,
  interviews_count INTEGER DEFAULT 0,
  invites_sent INTEGER DEFAULT 0,
  is_invite BOOLEAN DEFAULT FALSE,

  -- Scores (AI Calculated)
  match_score INTEGER DEFAULT 0, -- 0-100
  client_quality_score INTEGER DEFAULT 0, -- 0-100
  value_score INTEGER DEFAULT 0, -- 0-100
  win_probability INTEGER DEFAULT 0, -- 0-100
  urgency_score INTEGER DEFAULT 0, -- 0-100
  competition_score INTEGER DEFAULT 0, -- 0-100 (lower = better)
  composite_score INTEGER DEFAULT 0, -- Final weighted score

  -- Status
  status VARCHAR(50) DEFAULT 'new', -- new, analyzed, queued, proposed, interviewing, won, lost, expired, skipped
  skip_reason VARCHAR(255),

  -- Timestamps
  posted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  scraped_at TIMESTAMPTZ DEFAULT NOW(),
  analyzed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, platform_id, platform_job_id)
);

-- 4. Proposals
CREATE TABLE freelance_proposals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID REFERENCES freelance_jobs(id) ON DELETE CASCADE,

  -- Proposal Content
  cover_letter TEXT NOT NULL,
  proposed_rate DECIMAL(10,2),
  rate_type VARCHAR(20), -- fixed, hourly
  estimated_duration VARCHAR(100),
  milestones JSONB DEFAULT '[]',
  attachments JSONB DEFAULT '[]', -- portfolio items, files

  -- AI Generation Info
  ai_generated BOOLEAN DEFAULT TRUE,
  ai_model VARCHAR(100),
  generation_prompt TEXT,

  -- Submission
  status VARCHAR(50) DEFAULT 'draft', -- draft, queued, submitted, viewed, responded, interviewing, won, lost
  platform_proposal_id VARCHAR(255),
  submitted_at TIMESTAMPTZ,
  connects_used INTEGER, -- Upwork specific
  boosted BOOLEAN DEFAULT FALSE,

  -- Response Tracking
  viewed_at TIMESTAMPTZ,
  view_count INTEGER DEFAULT 0,
  response_received BOOLEAN DEFAULT FALSE,
  response_at TIMESTAMPTZ,
  response_type VARCHAR(50), -- interview, question, rejection, offer
  response_message TEXT,

  -- Interview
  interview_scheduled_at TIMESTAMPTZ,
  interview_notes TEXT,

  -- Outcome
  outcome VARCHAR(50), -- won, lost, cancelled, expired
  outcome_at TIMESTAMPTZ,
  contract_value DECIMAL(12,2),
  feedback_received TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. User Skills & Profile for Matching
CREATE TABLE user_freelance_profile (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,

  -- Skills
  skills JSONB DEFAULT '[]', -- [{name, level, years}]
  primary_skills JSONB DEFAULT '[]', -- Top 5 skills

  -- Rates
  hourly_rate_min DECIMAL(8,2),
  hourly_rate_preferred DECIMAL(8,2),
  fixed_rate_min DECIMAL(10,2),

  -- Preferences
  preferred_project_types JSONB DEFAULT '[]', -- web, mobile, api, etc.
  preferred_duration JSONB DEFAULT '[]', -- short, medium, long
  preferred_client_budget_min DECIMAL(10,2),
  excluded_categories JSONB DEFAULT '[]',
  excluded_keywords JSONB DEFAULT '[]',

  -- Portfolio
  portfolio_items JSONB DEFAULT '[]', -- [{title, url, description, skills, image_url}]

  -- Auto-Apply Settings
  auto_apply_enabled BOOLEAN DEFAULT FALSE,
  auto_apply_score_threshold INTEGER DEFAULT 75,
  auto_apply_daily_limit INTEGER DEFAULT 10,
  require_review BOOLEAN DEFAULT TRUE,

  -- Statistics
  total_proposals_sent INTEGER DEFAULT 0,
  total_interviews INTEGER DEFAULT 0,
  total_projects_won INTEGER DEFAULT 0,
  total_revenue DECIMAL(15,2) DEFAULT 0,
  average_win_rate DECIMAL(5,2) DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Analytics/Stats
CREATE TABLE freelance_daily_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,

  -- Scraping Stats
  jobs_found INTEGER DEFAULT 0,
  jobs_matched INTEGER DEFAULT 0,
  jobs_skipped INTEGER DEFAULT 0,

  -- Proposal Stats
  proposals_generated INTEGER DEFAULT 0,
  proposals_submitted INTEGER DEFAULT 0,
  proposals_viewed INTEGER DEFAULT 0,
  proposals_responded INTEGER DEFAULT 0,

  -- Outcome Stats
  interviews_scheduled INTEGER DEFAULT 0,
  projects_won INTEGER DEFAULT 0,
  projects_lost INTEGER DEFAULT 0,

  -- Revenue
  revenue_won DECIMAL(12,2) DEFAULT 0,
  connects_spent INTEGER DEFAULT 0,

  -- Platform Breakdown
  stats_by_platform JSONB DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- 7. Proposal Templates
CREATE TABLE freelance_proposal_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  name VARCHAR(255) NOT NULL,
  category VARCHAR(100), -- web_dev, mobile, design, writing, etc.

  template_content TEXT NOT NULL,
  variables JSONB DEFAULT '[]', -- [{name, description, default_value}]

  is_active BOOLEAN DEFAULT TRUE,
  use_count INTEGER DEFAULT 0,
  win_rate DECIMAL(5,2),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Scraper Runs (for monitoring)
CREATE TABLE freelance_scraper_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_id UUID REFERENCES freelance_platforms(id),

  status VARCHAR(50), -- running, completed, failed
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,

  jobs_found INTEGER DEFAULT 0,
  jobs_new INTEGER DEFAULT 0,
  jobs_updated INTEGER DEFAULT 0,

  error_message TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_freelance_jobs_user ON freelance_jobs(user_id);
CREATE INDEX idx_freelance_jobs_status ON freelance_jobs(status);
CREATE INDEX idx_freelance_jobs_composite_score ON freelance_jobs(composite_score DESC);
CREATE INDEX idx_freelance_jobs_posted_at ON freelance_jobs(posted_at DESC);
CREATE INDEX idx_freelance_proposals_user ON freelance_proposals(user_id);
CREATE INDEX idx_freelance_proposals_status ON freelance_proposals(status);
CREATE INDEX idx_freelance_daily_stats_user_date ON freelance_daily_stats(user_id, date);

-- RLS Policies
ALTER TABLE freelance_platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_platform_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_freelance_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_proposal_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_scraper_runs ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view their own credentials" ON user_platform_credentials
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own jobs" ON freelance_jobs
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own proposals" ON freelance_proposals
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own profile" ON user_freelance_profile
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own stats" ON freelance_daily_stats
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own templates" ON freelance_proposal_templates
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own scraper runs" ON freelance_scraper_runs
  FOR ALL USING (auth.uid() = user_id);

-- Everyone can view platforms
CREATE POLICY "Everyone can view platforms" ON freelance_platforms
  FOR SELECT USING (true);
```

---

## Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Database schema setup
- [ ] Platform configuration
- [ ] User profile & skills setup
- [ ] Basic UI components

### Phase 2: Scrapers (Week 2-3)
- [ ] Upwork RSS/API scraper
- [ ] Fiverr scraper
- [ ] FlexJobs scraper
- [ ] Generic RSS scraper (for RSS-enabled platforms)
- [ ] Scraper scheduling system

### Phase 3: AI Analysis (Week 3-4)
- [ ] Skill matching algorithm
- [ ] Client quality scoring
- [ ] Win probability calculator
- [ ] Composite score engine
- [ ] Job recommendation system

### Phase 4: Proposal Generator (Week 4-5)
- [ ] AI proposal generation
- [ ] Template system
- [ ] Portfolio matching
- [ ] Proposal customization UI

### Phase 5: Auto-Submit (Week 5-6)
- [ ] Review queue
- [ ] Platform-specific submission handlers
- [ ] Rate limiting
- [ ] Error handling & retry

### Phase 6: Tracking & Analytics (Week 6-7)
- [ ] Response tracking
- [ ] Win/loss recording
- [ ] Analytics dashboard
- [ ] Performance reports

### Phase 7: Intent Integration (Week 7-8)
- [ ] Unified lead dashboard
- [ ] Cross-source scoring
- [ ] Combined notifications
- [ ] Single outreach queue

---

## API Endpoints

```javascript
// Platform Management
GET    /api/freelance/platforms
GET    /api/freelance/platforms/:id
POST   /api/freelance/platforms/:id/connect
DELETE /api/freelance/platforms/:id/disconnect

// Jobs
GET    /api/freelance/jobs
GET    /api/freelance/jobs/:id
POST   /api/freelance/jobs/scrape
PUT    /api/freelance/jobs/:id/skip
PUT    /api/freelance/jobs/:id/status

// Proposals
GET    /api/freelance/proposals
GET    /api/freelance/proposals/:id
POST   /api/freelance/proposals/generate
PUT    /api/freelance/proposals/:id
POST   /api/freelance/proposals/:id/submit
DELETE /api/freelance/proposals/:id

// Profile
GET    /api/freelance/profile
PUT    /api/freelance/profile
PUT    /api/freelance/profile/skills
PUT    /api/freelance/profile/portfolio

// Templates
GET    /api/freelance/templates
POST   /api/freelance/templates
PUT    /api/freelance/templates/:id
DELETE /api/freelance/templates/:id

// Analytics
GET    /api/freelance/analytics/overview
GET    /api/freelance/analytics/daily
GET    /api/freelance/analytics/by-platform
GET    /api/freelance/analytics/by-skill

// Auto-Apply Settings
GET    /api/freelance/settings/auto-apply
PUT    /api/freelance/settings/auto-apply
```

---

## File Structure

```
dashboard/src/
├── lib/
│   └── freelancePlatform/
│       ├── index.js
│       ├── scrapers/
│       │   ├── baseScraper.js
│       │   ├── upworkScraper.js
│       │   ├── fiverrScraper.js
│       │   ├── flexjobsScraper.js
│       │   ├── remotelyScraper.js
│       │   ├── freelancerScraper.js
│       │   ├── guruScraper.js
│       │   ├── remoteOkScraper.js
│       │   └── rssScraper.js
│       ├── analyzers/
│       │   ├── skillMatcher.js
│       │   ├── clientAnalyzer.js
│       │   ├── budgetAnalyzer.js
│       │   ├── competitionAnalyzer.js
│       │   └── compositeScorer.js
│       ├── proposalGenerator.js
│       ├── submitHandler.js
│       ├── responseTracker.js
│       └── analyticsEngine.js
│
├── services/
│   └── freelanceService.js
│
├── context/
│   └── FreelancePlatformContext.jsx
│
├── pages/
│   ├── FreelanceDashboard.jsx
│   ├── FreelanceJobsPage.jsx
│   ├── FreelanceProposalsPage.jsx
│   ├── FreelanceAnalyticsPage.jsx
│   └── FreelanceSettingsPage.jsx
│
└── components/
    └── freelancePlatform/
        ├── JobCard.jsx
        ├── JobDetailModal.jsx
        ├── ProposalEditor.jsx
        ├── ProposalPreview.jsx
        ├── PlatformConnector.jsx
        ├── SkillsManager.jsx
        ├── PortfolioManager.jsx
        ├── ReviewQueue.jsx
        ├── StatsOverview.jsx
        └── AnalyticsCharts.jsx
```

---

## Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Jobs Scraped Daily | 500+ | Scraper runs |
| Match Rate | 30%+ | Matched/Total |
| Proposal Win Rate | 15%+ | Won/Submitted |
| Response Rate | 40%+ | Responded/Submitted |
| Time Saved | 10+ hrs/week | Manual vs Auto |
| Revenue Increase | 50%+ | Month over Month |

---

## Conclusion

Freelance Platform Agent ek **game-changer** feature hai jo:

1. **24/7 Job Discovery** - Har platform pe nazar
2. **Smart Matching** - Sirf relevant jobs dikhaye
3. **AI Proposals** - High win-rate proposals
4. **Auto Apply** - Time save kare
5. **Full Tracking** - Har cheez ka record
6. **Intent Integration** - Unified lead system

Is feature se aap **10+ hours/week save** kar sakte hain aur **win rate 2x** kar sakte hain.
