# Freelance Platform Agent - Implementation Plan

## Executive Summary

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    IMPLEMENTATION ROADMAP                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  PHASE 1        PHASE 2        PHASE 3        PHASE 4        PHASE 5       │
│  Foundation     Scrapers       AI Engine      Auto-Submit    Analytics      │
│                                                                              │
│  Week 1-2       Week 2-4       Week 4-5       Week 5-6       Week 6-8       │
│                                                                              │
│  ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐      │
│  │ Database│   │ 16+     │   │ Job     │   │ Proposal│   │ Unified │      │
│  │ Schema  │   │Platforms│   │ Analyzer│   │ Submit  │   │Dashboard│      │
│  │         │   │ Scrapers│   │         │   │         │   │         │      │
│  │ Context │   │         │   │ Proposal│   │ Queue   │   │ Intent  │      │
│  │ Setup   │   │ RSS     │   │Generator│   │ System  │   │ Merge   │      │
│  │         │   │ Parser  │   │         │   │         │   │         │      │
│  │ Basic   │   │         │   │ Scoring │   │ Rate    │   │ Reports │      │
│  │ UI      │   │ Scheduler   │ Engine  │   │ Limiter │   │         │      │
│  └─────────┘   └─────────┘   └─────────┘   └─────────┘   └─────────┘      │
│                                                                              │
│  ──────────────────────────────────────────────────────────────────────────│
│  INTEGRATION PHASE (Parallel with Phase 4-5)                                │
│  - Chrome Extension for manual job save                                     │
│  - WhatsApp/Email notifications for hot jobs                                │
│  - Intent System cross-reference                                            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Phase 1: Foundation (Week 1-2)

### 1.1 Database Setup
**Status:** Ready (SQL file created)

```bash
# Run the SQL file
psql -d your_database -f database/phase3_freelance_platform_agent.sql
```

**Tables Created:**
- [x] `freelance_platforms` - 16 platforms configured
- [x] `user_platform_credentials` - OAuth/API keys storage
- [x] `user_freelance_profile` - Skills, rates, preferences
- [x] `freelance_jobs` - Scraped jobs with scores
- [x] `freelance_proposals` - Generated proposals
- [x] `freelance_proposal_templates` - Reusable templates
- [x] `freelance_daily_stats` - Analytics
- [x] `freelance_scraper_runs` - Monitoring
- [x] `freelance_saved_searches` - Alert configs
- [x] `freelance_client_list` - Blacklist/favorites
- [x] `freelance_intent_links` - Intent system integration

### 1.2 React Context Setup

**File:** `dashboard/src/context/FreelancePlatformContext.jsx`

```javascript
// Context state structure
{
  // Profile
  profile: {
    skills: [],
    rates: { hourly_min, hourly_preferred },
    preferences: { categories, duration, budget_min },
    portfolio: [],
    auto_apply_settings: {}
  },

  // Platforms
  platforms: [], // All available platforms
  connectedPlatforms: [], // User's connected platforms

  // Jobs
  jobs: [],
  jobFilters: { platform, status, score_min, posted_within },
  jobStats: { total, qualified, disqualified, proposed },

  // Proposals
  proposals: [],
  proposalQueue: [], // Pending review/submit

  // Analytics
  stats: {
    today: {},
    week: {},
    month: {},
    byPlatform: {},
    bySkill: {}
  },

  // Scrapers
  scraperStatus: {}, // Per platform status
  lastScraperRun: {},

  // Loading states
  isLoading: false,
  isScraping: false,
  isSubmitting: false
}
```

### 1.3 Basic UI Components

**Files to create:**

```
dashboard/src/pages/
├── FreelanceDashboard.jsx      # Main overview
├── FreelanceJobsPage.jsx       # Job listings
├── FreelanceProposalsPage.jsx  # Proposal management
├── FreelanceProfilePage.jsx    # Profile/settings
└── FreelanceAnalyticsPage.jsx  # Stats & reports

dashboard/src/components/freelancePlatform/
├── PlatformCard.jsx            # Platform connection card
├── JobCard.jsx                 # Job listing card
├── JobDetailModal.jsx          # Full job details
├── ProposalEditor.jsx          # Edit/create proposal
├── ProposalPreview.jsx         # Preview before submit
├── SkillsManager.jsx           # Manage skills
├── PortfolioManager.jsx        # Manage portfolio
├── ReviewQueue.jsx             # Review before submit
└── StatsCard.jsx               # Analytics cards
```

### 1.4 Tasks Checklist

- [ ] Run database migrations
- [ ] Create `FreelancePlatformContext.jsx`
- [ ] Create `FreelanceDashboard.jsx` (basic layout)
- [ ] Create `PlatformCard.jsx` component
- [ ] Create `JobCard.jsx` component
- [ ] Add routes to `App.jsx`
- [ ] Add sidebar navigation items
- [ ] Create basic Supabase service functions

---

## Phase 2: Platform Scrapers (Week 2-4)

### 2.1 Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                      SCRAPER ARCHITECTURE                           │
├────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    SCRAPER SCHEDULER                         │   │
│  │                                                              │   │
│  │  - Cron-based scheduling (every 15-60 min per platform)     │   │
│  │  - Respects platform rate limits                            │   │
│  │  - Handles retries and failures                             │   │
│  │  - Logs all runs to freelance_scraper_runs                  │   │
│  │                                                              │   │
│  └──────────────────────────┬──────────────────────────────────┘   │
│                              │                                      │
│         ┌────────────────────┼────────────────────┐                │
│         │                    │                    │                │
│         ▼                    ▼                    ▼                │
│  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐          │
│  │ API-based   │     │ RSS-based   │     │ HTML-based  │          │
│  │ Scrapers    │     │ Scrapers    │     │ Scrapers    │          │
│  │             │     │             │     │             │          │
│  │ - Upwork    │     │ - RemoteOK  │     │ - Fiverr    │          │
│  │ - Freelancer│     │ - WWRemotely│     │ - FlexJobs  │          │
│  │             │     │ - WorkNomads│     │ - Guru      │          │
│  └─────────────┘     └─────────────┘     └─────────────┘          │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

### 2.2 Scraper Implementation Order

| Priority | Platform | Method | Complexity | File |
|----------|----------|--------|------------|------|
| 1 | **Upwork** | API + RSS | Medium | `upworkScraper.js` |
| 2 | **RemoteOK** | JSON API | Easy | `remoteOkScraper.js` |
| 3 | **We Work Remotely** | RSS | Easy | `rssScraper.js` |
| 4 | **Working Nomads** | RSS | Easy | `rssScraper.js` |
| 5 | **Fiverr** | HTML Scraper | Hard | `fiverrScraper.js` |
| 6 | **FlexJobs** | HTML + RSS | Medium | `flexjobsScraper.js` |
| 7 | **Freelancer.com** | API | Medium | `freelancerScraper.js` |
| 8 | **Guru** | HTML Scraper | Medium | `guruScraper.js` |
| 9 | **PeoplePerHour** | HTML Scraper | Medium | `pphScraper.js` |
| 10 | **LinkedIn Jobs** | HTML Scraper | Hard | `linkedinScraper.js` |
| 11 | **Toptal** | HTML Scraper | Hard | `toptalScraper.js` |
| 12 | **Arc.dev** | HTML Scraper | Medium | `arcdevScraper.js` |
| 13 | **Contra** | HTML Scraper | Medium | `contraScraper.js` |
| 14 | **99designs** | HTML Scraper | Medium | `99designsScraper.js` |
| 15 | **SimplyHired** | RSS + HTML | Medium | `simplyhiredScraper.js` |
| 16 | **Remote.co** | RSS + HTML | Easy | `remotecoScraper.js` |

### 2.3 Base Scraper Class

**File:** `dashboard/src/lib/freelancePlatform/scrapers/baseScraper.js`

```javascript
export class BaseScraper {
  constructor(platform, userId) {
    this.platform = platform;
    this.userId = userId;
    this.runId = null;
  }

  // Must be implemented by each scraper
  async scrape(searchCriteria) {
    throw new Error('scrape() must be implemented');
  }

  // Common methods
  async startRun() {
    // Create scraper_run record
  }

  async endRun(stats) {
    // Update scraper_run with results
  }

  async saveJob(jobData) {
    // Upsert to freelance_jobs
  }

  async checkRateLimit() {
    // Check if we're rate limited
  }

  normalizeJob(rawJob) {
    // Convert platform-specific format to our schema
  }

  extractSkills(text) {
    // Extract skills from description
  }

  detectUrgency(text) {
    // Detect urgency keywords
  }
}
```

### 2.4 RSS Scraper (Generic)

**File:** `dashboard/src/lib/freelancePlatform/scrapers/rssScraper.js`

```javascript
import Parser from 'rss-parser';

export async function scrapeRSS(platform, feedUrl, userId) {
  const parser = new Parser();
  const feed = await parser.parseURL(feedUrl);

  const jobs = feed.items.map(item => ({
    platform_job_id: extractId(item.link),
    title: item.title,
    description: item.contentSnippet || item.content,
    url: item.link,
    posted_at: new Date(item.pubDate),
    // ... normalize other fields
  }));

  return jobs;
}
```

### 2.5 Upwork Scraper (Priority 1)

**File:** `dashboard/src/lib/freelancePlatform/scrapers/upworkScraper.js`

```javascript
// Upwork has both RSS and API
// RSS for discovery, API for details

const UPWORK_RSS_BASE = 'https://www.upwork.com/ab/feed/jobs/rss';

export async function scrapeUpwork(userId, credentials, searchCriteria) {
  // 1. Build RSS URL with search params
  const rssUrl = buildUpworkRssUrl(searchCriteria);

  // 2. Fetch RSS feed
  const jobs = await fetchRSS(rssUrl);

  // 3. For each job, fetch additional details via API (if needed)
  for (const job of jobs) {
    if (credentials.oauth_token) {
      const details = await fetchJobDetails(job.platform_job_id, credentials);
      Object.assign(job, details);
    }
  }

  // 4. Extract client info, skills, budget
  const normalizedJobs = jobs.map(normalizeUpworkJob);

  return normalizedJobs;
}

function buildUpworkRssUrl(criteria) {
  const params = new URLSearchParams({
    q: criteria.keywords?.join(' ') || '',
    sort: 'recency',
    paging: '0;50', // First 50 results
  });

  if (criteria.category) params.append('category2', criteria.category);
  if (criteria.budget_min) params.append('budget', `${criteria.budget_min}-`);
  if (criteria.experience_level) params.append('contractor_tier', criteria.experience_level);

  return `${UPWORK_RSS_BASE}?${params.toString()}`;
}

function normalizeUpworkJob(rawJob) {
  return {
    platform_job_id: rawJob.ciphertext || extractJobId(rawJob.link),
    title: rawJob.title,
    description: rawJob.description,
    url: rawJob.link,

    budget_type: rawJob.budget?.includes('/hr') ? 'hourly' : 'fixed',
    budget_min: parseFloat(rawJob.budget?.match(/\$(\d+)/)?.[1]) || null,
    budget_max: parseFloat(rawJob.budget?.match(/\$\d+-\$?(\d+)/)?.[1]) || null,

    skills_required: rawJob.skills || extractSkillsFromText(rawJob.description),
    experience_level: rawJob.contractor_tier,

    client_country: rawJob.client?.country,
    client_rating: rawJob.client?.rating,
    client_total_spent: parseFloat(rawJob.client?.total_spent?.replace(/[^0-9.]/g, '')),
    client_hire_rate: parseInt(rawJob.client?.hire_rate),
    client_payment_verified: rawJob.client?.payment_verified === 'Yes',

    proposals_count: parseInt(rawJob.proposals) || 0,

    posted_at: new Date(rawJob.published || rawJob.date),
    connects_required: parseInt(rawJob.connects) || 2,
  };
}
```

### 2.6 Scheduler Service

**File:** `dashboard/src/lib/freelancePlatform/scraperScheduler.js`

```javascript
const SCRAPE_INTERVALS = {
  upwork: 15 * 60 * 1000,       // 15 min
  fiverr: 30 * 60 * 1000,       // 30 min
  remoteok: 30 * 60 * 1000,     // 30 min
  weworkremotely: 60 * 60 * 1000, // 1 hour
  flexjobs: 60 * 60 * 1000,     // 1 hour
  freelancer: 15 * 60 * 1000,   // 15 min
  // ... etc
};

export class ScraperScheduler {
  constructor(userId) {
    this.userId = userId;
    this.intervals = {};
    this.isRunning = false;
  }

  async start() {
    this.isRunning = true;

    // Get user's connected platforms
    const connectedPlatforms = await getConnectedPlatforms(this.userId);

    for (const platform of connectedPlatforms) {
      this.scheduleForPlatform(platform);
    }
  }

  scheduleForPlatform(platform) {
    const interval = SCRAPE_INTERVALS[platform.name] || 60 * 60 * 1000;

    // Run immediately
    this.runScraper(platform);

    // Then schedule recurring
    this.intervals[platform.name] = setInterval(() => {
      this.runScraper(platform);
    }, interval);
  }

  async runScraper(platform) {
    const scraper = getScraper(platform.name);
    const credentials = await getCredentials(this.userId, platform.id);
    const searchCriteria = await getSearchCriteria(this.userId);

    try {
      const jobs = await scraper.scrape(credentials, searchCriteria);
      await saveJobs(this.userId, platform.id, jobs);

      // Trigger job analysis
      await analyzeNewJobs(this.userId);

    } catch (error) {
      await logScraperError(this.userId, platform.id, error);
    }
  }

  stop() {
    this.isRunning = false;
    Object.values(this.intervals).forEach(clearInterval);
    this.intervals = {};
  }
}
```

### 2.7 Tasks Checklist

- [ ] Create `baseScraper.js` with common methods
- [ ] Create `rssScraper.js` for RSS platforms
- [ ] Implement `upworkScraper.js`
- [ ] Implement `remoteOkScraper.js`
- [ ] Implement `fiverrScraper.js`
- [ ] Implement `flexjobsScraper.js`
- [ ] Implement `freelancerScraper.js`
- [ ] Create `scraperScheduler.js`
- [ ] Create scraper run logging
- [ ] Add scraper status UI component
- [ ] Test each scraper individually

---

## Phase 3: AI Analysis Engine (Week 4-5)

### 3.1 Scoring Pipeline

```
┌────────────────────────────────────────────────────────────────────┐
│                    AI SCORING PIPELINE                              │
├────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  RAW JOB DATA                                                       │
│       │                                                             │
│       ▼                                                             │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ PARALLEL SCORING                                             │   │
│  │                                                              │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │   │
│  │  │  SKILL   │ │  CLIENT  │ │  VALUE   │ │   WIN    │       │   │
│  │  │  MATCH   │ │  QUALITY │ │  SCORE   │ │   PROB   │       │   │
│  │  │          │ │          │ │          │ │          │       │   │
│  │  │  40%     │ │   25%    │ │   15%    │ │   10%    │       │   │
│  │  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘       │   │
│  │       │            │            │            │              │   │
│  │  ┌────┴────┐  ┌────┴────┐  ┌────┴────┐  ┌────┴────┐        │   │
│  │  │ 0-100   │  │ 0-100   │  │ 0-100   │  │ 0-100   │        │   │
│  │  └────┬────┘  └────┬────┘  └────┬────┘  └────┬────┘        │   │
│  │       │            │            │            │              │   │
│  │       └────────────┴────────────┴────────────┘              │   │
│  │                          │                                   │   │
│  │                          ▼                                   │   │
│  │                 COMPOSITE SCORE (0-100)                      │   │
│  │                                                              │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                              │                                      │
│                              ▼                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ QUALIFICATION                                                │   │
│  │                                                              │   │
│  │  Score >= 75  →  AUTO-QUALIFY (green)                       │   │
│  │  Score 50-74  →  REVIEW (yellow)                            │   │
│  │  Score < 50   →  DISQUALIFY (red)                           │   │
│  │                                                              │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

### 3.2 Skill Matcher

**File:** `dashboard/src/lib/freelancePlatform/analyzers/skillMatcher.js`

```javascript
// Skill synonyms for better matching
const SKILL_SYNONYMS = {
  'react': ['reactjs', 'react.js', 'react js'],
  'node': ['nodejs', 'node.js', 'node js'],
  'python': ['python3', 'python 3'],
  'javascript': ['js', 'ecmascript', 'es6', 'es2015'],
  'typescript': ['ts'],
  'postgresql': ['postgres', 'psql', 'pg'],
  'mongodb': ['mongo'],
  'aws': ['amazon web services', 'amazon aws'],
  'gcp': ['google cloud', 'google cloud platform'],
  'docker': ['containerization', 'containers'],
  'kubernetes': ['k8s'],
  'graphql': ['graph ql'],
  'rest': ['restful', 'rest api', 'restful api'],
  'css': ['css3', 'stylesheet'],
  'html': ['html5'],
  'vue': ['vuejs', 'vue.js'],
  'angular': ['angularjs', 'angular.js'],
  'nextjs': ['next.js', 'next js'],
  'tailwind': ['tailwindcss', 'tailwind css'],
  'mysql': ['mariadb'],
  'redis': ['redis cache'],
  'elasticsearch': ['elastic search', 'es'],
  'figma': ['figma design'],
  'photoshop': ['adobe photoshop', 'ps'],
};

// Related skills (if you know X, you likely know Y)
const RELATED_SKILLS = {
  'react': ['javascript', 'jsx', 'redux', 'hooks'],
  'vue': ['javascript', 'vuex'],
  'angular': ['typescript', 'rxjs'],
  'node': ['javascript', 'express', 'npm'],
  'django': ['python'],
  'flask': ['python'],
  'rails': ['ruby'],
  'laravel': ['php'],
  'spring': ['java'],
  'nextjs': ['react', 'javascript'],
  'nuxt': ['vue', 'javascript'],
};

export function calculateSkillMatch(jobSkills, userSkills, userExperience = {}) {
  const normalizedJobSkills = jobSkills.map(s => normalizeSkill(s));
  const normalizedUserSkills = userSkills.map(s => normalizeSkill(s.name || s));

  let exactMatches = [];
  let synonymMatches = [];
  let relatedMatches = [];
  let missingSkills = [];

  for (const jobSkill of normalizedJobSkills) {
    // Check exact match
    if (normalizedUserSkills.includes(jobSkill)) {
      exactMatches.push(jobSkill);
      continue;
    }

    // Check synonyms
    const synonymMatch = findSynonymMatch(jobSkill, normalizedUserSkills);
    if (synonymMatch) {
      synonymMatches.push({ job: jobSkill, user: synonymMatch });
      continue;
    }

    // Check related skills
    const relatedMatch = findRelatedMatch(jobSkill, normalizedUserSkills);
    if (relatedMatch) {
      relatedMatches.push({ job: jobSkill, user: relatedMatch });
      continue;
    }

    missingSkills.push(jobSkill);
  }

  // Calculate score
  const totalRequired = normalizedJobSkills.length;
  const exactScore = (exactMatches.length / totalRequired) * 100;
  const synonymScore = (synonymMatches.length / totalRequired) * 50; // Half credit
  const relatedScore = (relatedMatches.length / totalRequired) * 25; // Quarter credit

  // Experience bonus
  let expBonus = 0;
  for (const skill of exactMatches) {
    const exp = userExperience[skill];
    if (exp >= 5) expBonus += 2;
    else if (exp >= 3) expBonus += 1;
  }

  const finalScore = Math.min(100, exactScore + synonymScore + relatedScore + expBonus);

  return {
    score: Math.round(finalScore),
    exactMatches,
    synonymMatches,
    relatedMatches,
    missingSkills,
    matchPercentage: ((exactMatches.length + synonymMatches.length) / totalRequired * 100).toFixed(0)
  };
}

function normalizeSkill(skill) {
  return skill.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
}

function findSynonymMatch(skill, userSkills) {
  for (const [canonical, synonyms] of Object.entries(SKILL_SYNONYMS)) {
    const allVariants = [canonical, ...synonyms].map(normalizeSkill);
    if (allVariants.includes(skill)) {
      return userSkills.find(us => allVariants.includes(us));
    }
  }
  return null;
}

function findRelatedMatch(skill, userSkills) {
  for (const [primary, related] of Object.entries(RELATED_SKILLS)) {
    if (normalizeSkill(primary) === skill) {
      return userSkills.find(us => related.map(normalizeSkill).includes(us));
    }
  }
  return null;
}
```

### 3.3 Client Quality Analyzer

**File:** `dashboard/src/lib/freelancePlatform/analyzers/clientAnalyzer.js`

```javascript
export function calculateClientQuality(client) {
  let score = 50; // Base score
  const factors = [];

  // Payment verification (+15 max)
  if (client.payment_verified) {
    score += 15;
    factors.push({ name: 'Payment Verified', impact: '+15' });
  }

  // Hire rate (+15 max)
  if (client.hire_rate >= 80) {
    score += 15;
    factors.push({ name: 'High Hire Rate', value: `${client.hire_rate}%`, impact: '+15' });
  } else if (client.hire_rate >= 60) {
    score += 10;
    factors.push({ name: 'Good Hire Rate', value: `${client.hire_rate}%`, impact: '+10' });
  } else if (client.hire_rate >= 40) {
    score += 5;
    factors.push({ name: 'Moderate Hire Rate', value: `${client.hire_rate}%`, impact: '+5' });
  } else if (client.hire_rate < 20) {
    score -= 10;
    factors.push({ name: 'Low Hire Rate', value: `${client.hire_rate}%`, impact: '-10', warning: true });
  }

  // Rating (+10 max)
  if (client.rating >= 4.8) {
    score += 10;
    factors.push({ name: 'Excellent Rating', value: client.rating, impact: '+10' });
  } else if (client.rating >= 4.5) {
    score += 7;
    factors.push({ name: 'Good Rating', value: client.rating, impact: '+7' });
  } else if (client.rating >= 4.0) {
    score += 4;
    factors.push({ name: 'Fair Rating', value: client.rating, impact: '+4' });
  } else if (client.rating && client.rating < 3.5) {
    score -= 10;
    factors.push({ name: 'Poor Rating', value: client.rating, impact: '-10', warning: true });
  }

  // Total spent (+10 max)
  if (client.total_spent >= 100000) {
    score += 10;
    factors.push({ name: 'Big Spender', value: `$${client.total_spent.toLocaleString()}`, impact: '+10' });
  } else if (client.total_spent >= 50000) {
    score += 7;
    factors.push({ name: 'Regular Spender', value: `$${client.total_spent.toLocaleString()}`, impact: '+7' });
  } else if (client.total_spent >= 10000) {
    score += 4;
    factors.push({ name: 'Moderate Spender', value: `$${client.total_spent.toLocaleString()}`, impact: '+4' });
  } else if (client.total_spent < 1000) {
    score -= 5;
    factors.push({ name: 'New Client', value: `$${client.total_spent?.toLocaleString() || 0}`, impact: '-5', warning: true });
  }

  // Experience on platform (+5 max)
  if (client.member_since) {
    const years = getYearsSince(client.member_since);
    if (years >= 3) {
      score += 5;
      factors.push({ name: 'Veteran Client', value: `${years} years`, impact: '+5' });
    } else if (years >= 1) {
      score += 3;
      factors.push({ name: 'Established Client', value: `${years} years`, impact: '+3' });
    }
  }

  // Jobs posted history (+5 max)
  if (client.jobs_posted >= 50) {
    score += 5;
    factors.push({ name: 'Frequent Poster', value: `${client.jobs_posted} jobs`, impact: '+5' });
  } else if (client.jobs_posted >= 20) {
    score += 3;
    factors.push({ name: 'Regular Poster', value: `${client.jobs_posted} jobs`, impact: '+3' });
  }

  // Red flags
  if (!client.payment_verified && client.total_spent < 100) {
    score -= 15;
    factors.push({ name: 'Unverified New Client', impact: '-15', warning: true });
  }

  return {
    score: Math.min(100, Math.max(0, score)),
    factors,
    recommendation: getClientRecommendation(score)
  };
}

function getClientRecommendation(score) {
  if (score >= 80) return { level: 'excellent', text: 'Highly recommended client' };
  if (score >= 65) return { level: 'good', text: 'Good client to work with' };
  if (score >= 50) return { level: 'moderate', text: 'Proceed with caution' };
  if (score >= 35) return { level: 'risky', text: 'Several warning signs' };
  return { level: 'avoid', text: 'Consider skipping this job' };
}

function getYearsSince(date) {
  const memberDate = new Date(date);
  const now = new Date();
  return Math.floor((now - memberDate) / (365.25 * 24 * 60 * 60 * 1000));
}
```

### 3.4 Proposal Generator

**File:** `dashboard/src/lib/freelancePlatform/proposalGenerator.js`

```javascript
import { callGroqAPI } from '../services/aiService';

const PROPOSAL_SYSTEM_PROMPT = `You are an expert freelance proposal writer with a proven track record of winning high-value contracts. Your proposals have a 40%+ response rate.

WRITING STYLE:
- Conversational but professional
- Confident without being arrogant
- Specific, not generic
- Show genuine understanding of their problem
- No filler words or clichés

STRUCTURE:
1. Hook (2 sentences max) - Reference something specific from their job post
2. Understanding - Show you get their exact problem
3. Solution - Brief approach (not full scope)
4. Credibility - 1-2 relevant examples/metrics
5. Call to Action - Ask a smart question or propose next step

ABSOLUTELY AVOID:
- "I am excited to..." or "I would love to..."
- "I am confident that..." or "I believe..."
- Generic openings like "Dear Hiring Manager"
- Listing all your skills
- Talking about yourself too much
- Being too salesy or desperate`;

export async function generateProposal(job, userProfile, options = {}) {
  const {
    tone = 'professional', // professional, friendly, technical
    length = 'medium', // short, medium, long
    focusOn = null, // specific aspect to emphasize
  } = options;

  // Get relevant portfolio items
  const relevantPortfolio = findRelevantPortfolio(userProfile.portfolio_items, job.skills_required);

  // Build context
  const context = {
    job: {
      title: job.title,
      description: job.description,
      skills: job.skills_required,
      budget: job.budget_type === 'hourly'
        ? `$${job.budget_min}-${job.budget_max}/hr`
        : `$${job.budget_min}-${job.budget_max} fixed`,
      duration: job.duration,
      client_name: job.client_name,
      client_country: job.client_country,
    },
    me: {
      name: userProfile.display_name,
      title: userProfile.title,
      relevant_skills: userProfile.skills.filter(s =>
        job.skills_required.some(js =>
          normalizeSkill(js) === normalizeSkill(s.name)
        )
      ),
      experience_years: calculateTotalExperience(userProfile.skills),
      hourly_rate: userProfile.hourly_rate_preferred,
      portfolio: relevantPortfolio.slice(0, 2),
    }
  };

  const userPrompt = `
Write a winning freelance proposal for this job:

JOB:
Title: ${context.job.title}
Description: ${context.job.description}
Required Skills: ${context.job.skills.join(', ')}
Budget: ${context.job.budget}
Duration: ${context.job.duration}
Client: ${context.job.client_name || 'Not specified'} (${context.job.client_country || 'Unknown'})

MY BACKGROUND:
Name: ${context.me.name}
Title: ${context.me.title}
Matching Skills: ${context.me.relevant_skills.map(s => `${s.name} (${s.years}y)`).join(', ')}
Rate: $${context.me.hourly_rate}/hr

RELEVANT PORTFOLIO:
${context.me.portfolio.map(p => `- ${p.title}: ${p.description}`).join('\n')}

REQUIREMENTS:
- Tone: ${tone}
- Length: ${length} (${length === 'short' ? '100-150' : length === 'medium' ? '150-250' : '250-350'} words)
${focusOn ? `- Focus on: ${focusOn}` : ''}

Return ONLY a JSON object with this structure:
{
  "hook": "First 2 sentences that grab attention",
  "body": "Main proposal body",
  "questions": ["Smart question 1", "Smart question 2"],
  "full_proposal": "Complete proposal text ready to submit",
  "personalization_used": ["List of specific things from job post referenced"],
  "confidence_score": 0-100
}`;

  try {
    const response = await callGroqAPI(PROPOSAL_SYSTEM_PROMPT, userPrompt);
    const result = JSON.parse(cleanJsonResponse(response));

    return {
      success: true,
      proposal: result,
      context_used: context,
    };

  } catch (error) {
    // Fallback to template-based generation
    return {
      success: false,
      proposal: generateTemplateProposal(context, tone),
      error: error.message,
    };
  }
}

function findRelevantPortfolio(portfolio, requiredSkills) {
  return portfolio
    .map(item => ({
      ...item,
      relevance: item.skills?.filter(s =>
        requiredSkills.some(rs => normalizeSkill(rs) === normalizeSkill(s))
      ).length || 0
    }))
    .sort((a, b) => b.relevance - a.relevance);
}

function generateTemplateProposal(context, tone) {
  // Fallback template-based proposal
  const templates = {
    professional: `Hi${context.job.client_name ? ` ${context.job.client_name}` : ''},

I noticed you're looking for help with ${context.job.title.toLowerCase()}. Based on your requirements, I believe my ${context.me.relevant_skills[0]?.name || 'development'} expertise would be a great fit.

I've worked on similar projects involving ${context.job.skills.slice(0, 3).join(', ')}. ${context.me.portfolio[0] ? `For example, ${context.me.portfolio[0].title} where I ${context.me.portfolio[0].result || 'delivered excellent results'}.` : ''}

My approach would be to first understand your specific needs, then deliver a solution that meets your timeline and budget.

A few quick questions:
1. What's your ideal timeline for this project?
2. Are there any existing systems this needs to integrate with?

Looking forward to discussing this further.

Best,
${context.me.name}`,
    // Add friendly and technical templates...
  };

  return {
    full_proposal: templates[tone] || templates.professional,
    personalization_used: [context.job.title, context.job.skills[0]],
    confidence_score: 60
  };
}
```

### 3.5 Tasks Checklist

- [ ] Create `skillMatcher.js` with synonym support
- [ ] Create `clientAnalyzer.js` with scoring factors
- [ ] Create `budgetAnalyzer.js`
- [ ] Create `competitionAnalyzer.js`
- [ ] Create `compositeScorer.js`
- [ ] Create `proposalGenerator.js`
- [ ] Add AI analysis to job processing pipeline
- [ ] Create score visualization components
- [ ] Test scoring accuracy with sample jobs

---

## Phase 4: Auto-Submit System (Week 5-6)

### 4.1 Submission Pipeline

```
┌────────────────────────────────────────────────────────────────────┐
│                    AUTO-SUBMIT PIPELINE                             │
├────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  QUALIFIED JOBS (Score >= threshold)                                │
│          │                                                          │
│          ▼                                                          │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ GENERATE PROPOSAL                                            │   │
│  │                                                              │   │
│  │ - Call AI generator                                          │   │
│  │ - Apply template if AI fails                                 │   │
│  │ - Attach portfolio items                                     │   │
│  │ - Answer screening questions                                 │   │
│  └──────────────────────────┬──────────────────────────────────┘   │
│                              │                                      │
│                              ▼                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ REVIEW QUEUE (if require_review = true)                      │   │
│  │                                                              │   │
│  │ Status: pending_review                                       │   │
│  │                                                              │   │
│  │ User can:                                                    │   │
│  │ - Approve as-is → queued                                     │   │
│  │ - Edit & approve → queued                                    │   │
│  │ - Reject → skipped                                           │   │
│  └──────────────────────────┬──────────────────────────────────┘   │
│                              │                                      │
│                              ▼                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ SUBMIT QUEUE                                                 │   │
│  │                                                              │   │
│  │ - Check rate limits (daily, hourly)                          │   │
│  │ - Check sending window (9am-5pm)                             │   │
│  │ - Respect platform-specific limits                           │   │
│  │ - Handle connects (Upwork)                                   │   │
│  └──────────────────────────┬──────────────────────────────────┘   │
│                              │                                      │
│                              ▼                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ PLATFORM SUBMITTER                                           │   │
│  │                                                              │   │
│  │ - API submission (Upwork, Freelancer)                        │   │
│  │ - Form automation (Fiverr, Guru, etc.)                       │   │
│  │ - Retry on failure (max 3 attempts)                          │   │
│  │ - Log all attempts                                           │   │
│  └──────────────────────────┬──────────────────────────────────┘   │
│                              │                                      │
│                              ▼                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ TRACKING                                                     │   │
│  │                                                              │   │
│  │ - Update proposal status → submitted                         │   │
│  │ - Store platform_proposal_id                                 │   │
│  │ - Update daily stats                                         │   │
│  │ - Monitor for responses                                      │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

### 4.2 Submit Handler

**File:** `dashboard/src/lib/freelancePlatform/submitHandler.js`

```javascript
const SUBMIT_CONFIG = {
  maxRetries: 3,
  retryDelayMs: 5000,
  maxDailySubmits: 20,
  maxHourlySubmits: 5,
  sendWindowStart: 9, // 9 AM
  sendWindowEnd: 18, // 6 PM
  minDelayBetweenSubmits: 60 * 1000, // 1 minute
};

export class SubmitHandler {
  constructor(userId) {
    this.userId = userId;
  }

  async processQueue() {
    // Get all queued proposals
    const queued = await this.getQueuedProposals();

    if (queued.length === 0) {
      return { processed: 0, message: 'No proposals in queue' };
    }

    // Check rate limits
    const limits = await this.checkLimits();
    if (!limits.canSubmit) {
      return { processed: 0, message: limits.reason };
    }

    let processed = 0;
    let remaining = limits.remaining;

    for (const proposal of queued) {
      if (remaining <= 0) break;

      // Check if within sending window
      if (!this.isWithinSendingWindow()) {
        return { processed, message: 'Outside sending window' };
      }

      try {
        await this.submitProposal(proposal);
        processed++;
        remaining--;

        // Delay between submissions
        await sleep(SUBMIT_CONFIG.minDelayBetweenSubmits);

      } catch (error) {
        await this.handleSubmitError(proposal, error);
      }
    }

    return { processed, remaining };
  }

  async submitProposal(proposal) {
    const job = await getJob(proposal.job_id);
    const credentials = await getCredentials(this.userId, job.platform_id);
    const platform = await getPlatform(job.platform_id);

    // Update status
    await updateProposal(proposal.id, { status: 'submitting' });

    // Get platform-specific submitter
    const submitter = getSubmitter(platform.name);

    try {
      const result = await submitter.submit(proposal, job, credentials);

      await updateProposal(proposal.id, {
        status: 'submitted',
        submitted_at: new Date(),
        platform_proposal_id: result.proposalId,
        connects_used: result.connectsUsed || 0,
      });

      // Update job status
      await updateJob(job.id, { status: 'proposed' });

      // Update daily stats
      await incrementDailyStat(this.userId, 'proposals_submitted');

      return result;

    } catch (error) {
      await updateProposal(proposal.id, {
        status: 'failed',
        submit_error: error.message,
        submit_attempt_count: proposal.submit_attempt_count + 1,
      });

      if (proposal.submit_attempt_count < SUBMIT_CONFIG.maxRetries) {
        // Re-queue for retry
        await updateProposal(proposal.id, { status: 'queued' });
      }

      throw error;
    }
  }

  async checkLimits() {
    const today = await getTodayStats(this.userId);
    const hourStats = await getHourStats(this.userId);

    if (today.proposals_submitted >= SUBMIT_CONFIG.maxDailySubmits) {
      return { canSubmit: false, reason: 'Daily limit reached', remaining: 0 };
    }

    if (hourStats.submitted >= SUBMIT_CONFIG.maxHourlySubmits) {
      return { canSubmit: false, reason: 'Hourly limit reached', remaining: 0 };
    }

    return {
      canSubmit: true,
      remaining: Math.min(
        SUBMIT_CONFIG.maxDailySubmits - today.proposals_submitted,
        SUBMIT_CONFIG.maxHourlySubmits - hourStats.submitted
      )
    };
  }

  isWithinSendingWindow() {
    const now = new Date();
    const hour = now.getHours();
    return hour >= SUBMIT_CONFIG.sendWindowStart && hour < SUBMIT_CONFIG.sendWindowEnd;
  }
}
```

### 4.3 Platform-Specific Submitters

**File:** `dashboard/src/lib/freelancePlatform/submitters/upworkSubmitter.js`

```javascript
// Upwork uses OAuth API for proposal submission
export async function submitToUpwork(proposal, job, credentials) {
  // Check if we have enough connects
  if (credentials.connects_available < job.connects_required) {
    throw new Error(`Not enough connects. Need: ${job.connects_required}, Have: ${credentials.connects_available}`);
  }

  // Build proposal payload
  const payload = {
    jobKey: job.platform_job_id,
    coverLetter: proposal.cover_letter,
    chargedAmount: proposal.proposed_rate,
    earnedAmount: calculateEarnedAmount(proposal.proposed_rate),
    milestones: proposal.milestones || [],
    attachments: proposal.attachments || [],
    screeningQuestions: proposal.screening_answers || [],
  };

  // If boosted
  if (proposal.boosted) {
    payload.boostBid = {
      type: 'FEATURED',
    };
  }

  // Submit via Upwork API
  const response = await fetch('https://www.upwork.com/api/proposals/v1/proposals', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${credentials.oauth_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to submit proposal');
  }

  const result = await response.json();

  // Update connects
  await updateCredentials(credentials.id, {
    connects_available: credentials.connects_available - job.connects_required,
  });

  return {
    success: true,
    proposalId: result.proposalId,
    connectsUsed: job.connects_required,
  };
}

function calculateEarnedAmount(chargedAmount) {
  // Upwork fee structure: 20% up to $500, 10% $500-$10k, 5% above $10k
  if (chargedAmount <= 500) {
    return chargedAmount * 0.8;
  } else if (chargedAmount <= 10000) {
    return 500 * 0.8 + (chargedAmount - 500) * 0.9;
  } else {
    return 500 * 0.8 + 9500 * 0.9 + (chargedAmount - 10000) * 0.95;
  }
}
```

### 4.4 Tasks Checklist

- [ ] Create `submitHandler.js` with queue processing
- [ ] Create `upworkSubmitter.js`
- [ ] Create `fiverrSubmitter.js`
- [ ] Create `freelancerSubmitter.js`
- [ ] Create review queue UI
- [ ] Add approval workflow
- [ ] Implement rate limiting
- [ ] Add retry logic
- [ ] Create submission logs UI

---

## Phase 5: Analytics & Intent Integration (Week 6-8)

### 5.1 Analytics Dashboard

```
┌────────────────────────────────────────────────────────────────────┐
│                    ANALYTICS COMPONENTS                             │
├────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ OVERVIEW STATS                                               │   │
│  │                                                              │   │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐    │   │
│  │  │ Jobs   │ │Proposals│ │Response│ │  Win   │ │ Revenue│    │   │
│  │  │ Found  │ │  Sent   │ │  Rate  │ │  Rate  │ │        │    │   │
│  │  │  156   │ │   34    │ │  35%   │ │  12%   │ │ $4,500 │    │   │
│  │  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘    │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ CHARTS                                                       │   │
│  │                                                              │   │
│  │  - Daily proposals/responses (line chart)                    │   │
│  │  - Win rate by platform (bar chart)                          │   │
│  │  - Revenue over time (area chart)                            │   │
│  │  - Top performing skills (horizontal bar)                    │   │
│  │  - Proposal funnel (sankey/funnel chart)                     │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ INSIGHTS                                                     │   │
│  │                                                              │   │
│  │  - Best performing proposal template                         │   │
│  │  - Optimal time to submit                                    │   │
│  │  - Skills with highest win rate                              │   │
│  │  - Client types with best outcomes                           │   │
│  │  - Budget ranges with highest success                        │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

### 5.2 Intent System Integration

**File:** `dashboard/src/lib/freelancePlatform/intentIntegration.js`

```javascript
// Cross-reference freelance jobs with intent companies
export async function linkJobsToIntentCompanies(userId) {
  // Get all freelance jobs with client info
  const jobs = await supabase
    .from('freelance_jobs')
    .select('*')
    .eq('user_id', userId)
    .is('intent_linked', false);

  // Get all intent companies
  const { data: intentCompanies } = await supabase
    .from('intent_companies')
    .select('id, name, domain, linkedin_url')
    .eq('user_id', userId);

  for (const job of jobs.data) {
    const match = findIntentMatch(job, intentCompanies);

    if (match) {
      // Create link
      await supabase.from('freelance_intent_links').insert({
        user_id: userId,
        freelance_job_id: job.id,
        intent_company_id: match.company.id,
        match_type: match.type,
        match_confidence: match.confidence,
      });

      // Calculate cross-source boost
      const boost = calculateCrossSourceBoost(job, match.company);

      // Update job's composite score
      await supabase.from('freelance_jobs')
        .update({
          composite_score: job.composite_score + boost,
          intent_linked: true,
        })
        .eq('id', job.id);
    }
  }
}

function findIntentMatch(job, intentCompanies) {
  for (const company of intentCompanies) {
    // Match by company name
    if (job.client_company && company.name) {
      const similarity = stringSimilarity(job.client_company, company.name);
      if (similarity > 0.8) {
        return { company, type: 'company_name', confidence: Math.round(similarity * 100) };
      }
    }

    // Match by client name
    if (job.client_name && company.name) {
      const similarity = stringSimilarity(job.client_name, company.name);
      if (similarity > 0.85) {
        return { company, type: 'client_name', confidence: Math.round(similarity * 100) };
      }
    }

    // Match by domain (from client website if available)
    if (job.client_website && company.domain) {
      const jobDomain = extractDomain(job.client_website);
      if (jobDomain === company.domain) {
        return { company, type: 'domain', confidence: 100 };
      }
    }
  }

  return null;
}

function calculateCrossSourceBoost(job, intentCompany) {
  let boost = 10; // Base boost for any match

  // If intent company has high score, bigger boost
  if (intentCompany.current_score >= 80) boost += 15;
  else if (intentCompany.current_score >= 60) boost += 10;
  else if (intentCompany.current_score >= 40) boost += 5;

  // If intent company has recent signals
  if (intentCompany.last_signal_at) {
    const daysSinceSignal = daysBetween(intentCompany.last_signal_at, new Date());
    if (daysSinceSignal <= 7) boost += 10;
    else if (daysSinceSignal <= 30) boost += 5;
  }

  return boost;
}
```

### 5.3 Unified Lead Dashboard

**File:** `dashboard/src/pages/UnifiedLeadDashboard.jsx`

```jsx
// Combined view of all lead sources
export default function UnifiedLeadDashboard() {
  const { companies: intentCompanies } = useIntentPrediction();
  const { jobs: freelanceJobs } = useFreelancePlatform();
  const { clients: directClients } = useClientHunter();

  // Merge and rank all opportunities
  const allOpportunities = useMemo(() => {
    const opportunities = [
      ...intentCompanies.map(c => ({
        id: c.id,
        type: 'intent',
        name: c.name,
        score: c.current_score,
        source: 'Intent Prediction',
        action: 'Outreach',
        signals: c.signals,
      })),
      ...freelanceJobs.filter(j => j.status === 'qualified').map(j => ({
        id: j.id,
        type: 'freelance',
        name: j.title,
        score: j.composite_score,
        source: j.platform_name,
        action: 'Apply',
        budget: j.budget_max,
      })),
      ...directClients.filter(c => c.pipeline_stage === 'lead').map(c => ({
        id: c.id,
        type: 'direct',
        name: c.company_name,
        score: c.lead_score,
        source: 'Direct Outreach',
        action: 'Contact',
      })),
    ];

    // Sort by score
    return opportunities.sort((a, b) => b.score - a.score);
  }, [intentCompanies, freelanceJobs, directClients]);

  return (
    <div className="unified-dashboard">
      <h1>Today's Hot Opportunities</h1>

      <div className="opportunities-list">
        {allOpportunities.slice(0, 20).map(opp => (
          <OpportunityCard
            key={`${opp.type}-${opp.id}`}
            opportunity={opp}
            onAction={handleAction}
          />
        ))}
      </div>

      <div className="source-breakdown">
        <SourceStats
          intent={intentCompanies.length}
          freelance={freelanceJobs.length}
          direct={directClients.length}
        />
      </div>
    </div>
  );
}
```

### 5.4 Tasks Checklist

- [ ] Create analytics service
- [ ] Build overview stats component
- [ ] Create charts (proposals, revenue, win rate)
- [ ] Build insights generator
- [ ] Create `intentIntegration.js`
- [ ] Build unified lead dashboard
- [ ] Add cross-source scoring
- [ ] Create combined notifications
- [ ] Build weekly report generator

---

## File Structure Summary

```
dashboard/src/
├── lib/
│   └── freelancePlatform/
│       ├── index.js
│       │
│       ├── scrapers/
│       │   ├── baseScraper.js
│       │   ├── rssScraper.js
│       │   ├── upworkScraper.js
│       │   ├── fiverrScraper.js
│       │   ├── flexjobsScraper.js
│       │   ├── freelancerScraper.js
│       │   ├── guruScraper.js
│       │   ├── pphScraper.js
│       │   ├── remoteOkScraper.js
│       │   ├── linkedinScraper.js
│       │   └── scraperScheduler.js
│       │
│       ├── analyzers/
│       │   ├── skillMatcher.js
│       │   ├── clientAnalyzer.js
│       │   ├── budgetAnalyzer.js
│       │   ├── competitionAnalyzer.js
│       │   └── compositeScorer.js
│       │
│       ├── submitters/
│       │   ├── baseSubmitter.js
│       │   ├── upworkSubmitter.js
│       │   ├── fiverrSubmitter.js
│       │   └── freelancerSubmitter.js
│       │
│       ├── proposalGenerator.js
│       ├── submitHandler.js
│       ├── responseTracker.js
│       ├── analyticsEngine.js
│       └── intentIntegration.js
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
│   ├── FreelanceProfilePage.jsx
│   ├── FreelanceAnalyticsPage.jsx
│   └── UnifiedLeadDashboard.jsx
│
└── components/
    └── freelancePlatform/
        ├── PlatformCard.jsx
        ├── PlatformConnector.jsx
        ├── JobCard.jsx
        ├── JobDetailModal.jsx
        ├── JobFilters.jsx
        ├── ProposalEditor.jsx
        ├── ProposalPreview.jsx
        ├── ProposalTemplates.jsx
        ├── ReviewQueue.jsx
        ├── SkillsManager.jsx
        ├── PortfolioManager.jsx
        ├── StatsOverview.jsx
        ├── AnalyticsCharts.jsx
        └── OpportunityCard.jsx
```

---

## Success Metrics

| Metric | Week 2 | Week 4 | Week 6 | Week 8 |
|--------|--------|--------|--------|--------|
| Platforms Connected | 3 | 8 | 12 | 16 |
| Jobs Scraped/Day | 100 | 300 | 500 | 800+ |
| Auto-Proposals/Day | 5 | 10 | 15 | 20 |
| Response Rate | - | 20% | 30% | 40% |
| Win Rate | - | 5% | 10% | 15% |
| Time Saved/Week | 2 hrs | 5 hrs | 8 hrs | 12+ hrs |

---

## Next Steps

1. **Immediate:** Run database migrations
2. **This Week:** Complete Phase 1 (Foundation)
3. **Parallel:** Start scraper development (Priority: Upwork, RemoteOK)
4. **Review:** Weekly progress check and adjustments

---

## Questions to Discuss

1. Which platforms are highest priority for you?
2. Do you want auto-apply or review-first workflow?
3. What's your daily proposal limit preference?
4. Should we integrate with your existing email system?
5. Do you want WhatsApp alerts for hot jobs?

---

*Document Version: 1.0*
*Last Updated: Phase 3 Planning*
