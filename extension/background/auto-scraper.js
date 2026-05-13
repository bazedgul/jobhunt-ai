/**
 * Auto Scraper Background Service
 * Automatically scrapes jobs from MULTIPLE platforms without manual intervention
 */

// =====================================================
// PLATFORM CONFIGURATIONS
// =====================================================

const PLATFORMS = {
  // RemoteOK - Free API
  remoteok: {
    name: 'RemoteOK',
    type: 'api',
    url: 'https://remoteok.com/api',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://remoteok.com/api', {
          headers: { 'User-Agent': 'JobHuntAI/1.0' }
        })
        if (!response.ok) return []
        const data = await response.json()
        // First item is metadata, skip it
        return data.slice(1).map(job => ({
          id: `remoteok_${job.id}`,
          title: job.position || job.title || '',
          company: job.company || '',
          location: job.location || 'Remote',
          description: job.description || '',
          url: job.url || `https://remoteok.com/remote-jobs/${job.slug || job.id}`,
          salary_min: job.salary_min,
          salary_max: job.salary_max,
          skills: job.tags || [],
          source: 'RemoteOK',
          posted_at: job.date,
          logo: job.logo
        }))
      } catch (e) {
        console.error('[AutoScraper] RemoteOK error:', e)
        return []
      }
    }
  },

  // Arbeitnow - Free API
  arbeitnow: {
    name: 'Arbeitnow',
    type: 'api',
    url: 'https://www.arbeitnow.com/api/job-board-api',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://www.arbeitnow.com/api/job-board-api')
        if (!response.ok) return []
        const data = await response.json()
        return (data.data || []).map(job => ({
          id: `arbeitnow_${job.slug}`,
          title: job.title || '',
          company: job.company_name || '',
          location: job.location || 'Remote',
          description: job.description || '',
          url: job.url || `https://www.arbeitnow.com/view/${job.slug}`,
          skills: job.tags || [],
          source: 'Arbeitnow',
          posted_at: job.created_at,
          remote: job.remote
        }))
      } catch (e) {
        console.error('[AutoScraper] Arbeitnow error:', e)
        return []
      }
    }
  },

  // Jobicy - Free RSS/API
  jobicy: {
    name: 'Jobicy',
    type: 'api',
    url: 'https://jobicy.com/api/v2/remote-jobs',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://jobicy.com/api/v2/remote-jobs?count=50')
        if (!response.ok) return []
        const data = await response.json()
        return (data.jobs || []).map(job => ({
          id: `jobicy_${job.id}`,
          title: job.jobTitle || '',
          company: job.companyName || '',
          location: job.jobGeo || 'Remote',
          description: job.jobDescription || '',
          url: job.url || '',
          salary_min: job.annualSalaryMin,
          salary_max: job.annualSalaryMax,
          skills: [],
          source: 'Jobicy',
          posted_at: job.pubDate,
          job_type: job.jobType
        }))
      } catch (e) {
        console.error('[AutoScraper] Jobicy error:', e)
        return []
      }
    }
  },

  // Himalayas - Free API
  himalayas: {
    name: 'Himalayas',
    type: 'api',
    url: 'https://himalayas.app/jobs/api',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://himalayas.app/jobs/api?limit=50')
        if (!response.ok) return []
        const data = await response.json()
        return (data.jobs || []).map(job => ({
          id: `himalayas_${job.id}`,
          title: job.title || '',
          company: job.companyName || '',
          location: job.locationRestrictions?.join(', ') || 'Remote',
          description: job.description || '',
          url: job.applicationLink || job.companyUrl || '',
          salary_min: job.minSalary,
          salary_max: job.maxSalary,
          skills: job.skills || [],
          source: 'Himalayas',
          posted_at: job.pubDate
        }))
      } catch (e) {
        console.error('[AutoScraper] Himalayas error:', e)
        return []
      }
    }
  },

  // FindWork.dev - Developer jobs API
  findwork: {
    name: 'FindWork',
    type: 'api',
    url: 'https://findwork.dev/api/jobs/',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://findwork.dev/api/jobs/?search=remote')
        if (!response.ok) return []
        const data = await response.json()
        return (data.results || []).map(job => ({
          id: `findwork_${job.id}`,
          title: job.role || '',
          company: job.company_name || '',
          location: job.location || 'Remote',
          description: job.text || '',
          url: job.url || '',
          skills: job.keywords || [],
          source: 'FindWork',
          posted_at: job.date_posted,
          remote: job.remote
        }))
      } catch (e) {
        console.error('[AutoScraper] FindWork error:', e)
        return []
      }
    }
  },

  // GitHub Jobs (via alternative)
  github: {
    name: 'GitHub Jobs',
    type: 'api',
    url: 'https://jobs.github.com/positions.json',
    enabled: false, // API deprecated, keeping for reference
    fetchJobs: async () => []
  },

  // Crypto Jobs List
  cryptojobs: {
    name: 'CryptoJobsList',
    type: 'api',
    url: 'https://cryptojobslist.com/api/jobs',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://cryptojobslist.com/api/jobs?limit=50')
        if (!response.ok) return []
        const data = await response.json()
        return (data.jobs || data || []).slice(0, 50).map(job => ({
          id: `crypto_${job.id || job.slug}`,
          title: job.title || job.position || '',
          company: job.company?.name || job.company || '',
          location: job.location || 'Remote',
          description: job.description || '',
          url: job.url || job.applyUrl || '',
          skills: job.tags || job.skills || [],
          source: 'CryptoJobs',
          posted_at: job.postedAt || job.created_at
        }))
      } catch (e) {
        console.error('[AutoScraper] CryptoJobs error:', e)
        return []
      }
    }
  },

  // Web3 Career
  web3career: {
    name: 'Web3Career',
    type: 'api',
    url: 'https://web3.career/api/v1/jobs',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://web3.career/api/v1/jobs?limit=50')
        if (!response.ok) return []
        const data = await response.json()
        return (data.jobs || data || []).slice(0, 50).map(job => ({
          id: `web3_${job.id || Date.now()}`,
          title: job.title || '',
          company: job.company || '',
          location: job.location || 'Remote',
          description: job.description || '',
          url: job.url || job.apply_url || '',
          salary_min: job.salary_min,
          salary_max: job.salary_max,
          skills: job.tags || [],
          source: 'Web3Career',
          posted_at: job.posted_at
        }))
      } catch (e) {
        console.error('[AutoScraper] Web3Career error:', e)
        return []
      }
    }
  },

  // JoBoard (tech jobs)
  joboard: {
    name: 'JoBoard',
    type: 'api',
    url: 'https://joboard.io/api/jobs',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://joboard.io/api/jobs')
        if (!response.ok) return []
        const data = await response.json()
        return (data || []).slice(0, 50).map(job => ({
          id: `joboard_${job.id}`,
          title: job.title || '',
          company: job.company || '',
          location: job.location || 'Remote',
          description: job.description || '',
          url: job.url || '',
          skills: job.tags || [],
          source: 'JoBoard',
          posted_at: job.created_at
        }))
      } catch (e) {
        console.error('[AutoScraper] JoBoard error:', e)
        return []
      }
    }
  },

  // 4DayWeek - 4 day work week jobs
  fourDayWeek: {
    name: '4DayWeek',
    type: 'api',
    url: 'https://4dayweek.io/api/jobs',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://4dayweek.io/api/jobs')
        if (!response.ok) return []
        const data = await response.json()
        return (data.jobs || data || []).slice(0, 50).map(job => ({
          id: `4day_${job.id || job.slug}`,
          title: job.title || '',
          company: job.company || '',
          location: job.location || 'Remote',
          description: job.description || '',
          url: job.url || '',
          skills: job.tags || [],
          source: '4DayWeek',
          posted_at: job.posted_at
        }))
      } catch (e) {
        console.error('[AutoScraper] 4DayWeek error:', e)
        return []
      }
    }
  },

  // Dynamite Jobs
  dynamite: {
    name: 'DynamiteJobs',
    type: 'api',
    url: 'https://dynamitejobs.com/api/jobs',
    enabled: true,
    fetchJobs: async () => {
      try {
        const response = await fetch('https://dynamitejobs.com/api/jobs?limit=50')
        if (!response.ok) return []
        const data = await response.json()
        return (data.jobs || data || []).slice(0, 50).map(job => ({
          id: `dynamite_${job.id}`,
          title: job.title || '',
          company: job.company || '',
          location: job.location || 'Remote',
          description: job.description || '',
          url: job.url || '',
          salary_min: job.salary_min,
          salary_max: job.salary_max,
          skills: job.skills || [],
          source: 'DynamiteJobs',
          posted_at: job.posted_at
        }))
      } catch (e) {
        console.error('[AutoScraper] DynamiteJobs error:', e)
        return []
      }
    }
  }
}

// =====================================================
// SCORING & FILTERING
// =====================================================

function calculateMatchScore(job, userSkills = []) {
  const jobText = `${job.title} ${job.description} ${(job.skills || []).join(' ')}`.toLowerCase()

  let matchCount = 0
  const normalizedUserSkills = userSkills.map(s => s.toLowerCase())

  normalizedUserSkills.forEach(skill => {
    if (jobText.includes(skill)) matchCount++
  })

  // Base score + skill matches
  const baseScore = 50
  const skillBonus = Math.min(matchCount * 8, 40)

  // Bonus for salary info
  const salaryBonus = (job.salary_min || job.salary_max) ? 5 : 0

  // Bonus for remote
  const remoteBonus = job.location?.toLowerCase().includes('remote') ? 3 : 0

  return Math.min(baseScore + skillBonus + salaryBonus + remoteBonus, 100)
}

function filterJobs(jobs, preferences = {}) {
  const {
    minScore = 50,
    keywords = [],
    excludeKeywords = [],
    minSalary = 0
  } = preferences

  return jobs.filter(job => {
    if (!job.title) return false

    const jobText = `${job.title} ${job.description || ''}`.toLowerCase()

    // Exclude certain keywords
    if (excludeKeywords.length > 0 && excludeKeywords.some(kw => kw && jobText.includes(kw.toLowerCase()))) {
      return false
    }

    // Must include at least one keyword if specified
    if (keywords.length > 0 && keywords.some(kw => kw)) {
      if (!keywords.some(kw => kw && jobText.includes(kw.toLowerCase()))) {
        return false
      }
    }

    // Salary filter
    if (minSalary > 0 && job.salary_max && job.salary_max < minSalary) {
      return false
    }

    return true
  })
}

// =====================================================
// MAIN AUTO-SCRAPE FUNCTION
// =====================================================

async function autoScrapeJobs() {
  console.log('[AutoScraper] Starting multi-platform auto-scrape...')

  try {
    // Get user settings
    const storage = await chrome.storage.local.get([
      'authUser',
      'autoScrapeEnabled',
      'autoScrapeSkills',
      'autoScrapeKeywords',
      'autoScrapeExclude',
      'autoScrapeMinScore',
      'lastAutoScrape',
      'autoScrapePlatforms'
    ])

    if (!storage.authUser) {
      console.log('[AutoScraper] No user logged in, skipping')
      return { success: false, reason: 'no_user' }
    }

    if (storage.autoScrapeEnabled === false) {
      console.log('[AutoScraper] Auto-scrape disabled')
      return { success: false, reason: 'disabled' }
    }

    const userSkills = storage.autoScrapeSkills || ['javascript', 'react', 'node', 'python', 'typescript', 'php', 'laravel', 'vue', 'angular', 'mongodb', 'sql', 'aws']
    const preferences = {
      keywords: storage.autoScrapeKeywords || [],
      excludeKeywords: storage.autoScrapeExclude || [],
      minScore: storage.autoScrapeMinScore || 50
    }
    const enabledPlatforms = storage.autoScrapePlatforms || Object.keys(PLATFORMS)

    let allJobs = []
    let platformResults = {}

    // Fetch from all enabled platforms in parallel
    console.log('[AutoScraper] Fetching from platforms:', enabledPlatforms.join(', '))

    const fetchPromises = Object.entries(PLATFORMS)
      .filter(([key, platform]) => platform.enabled && enabledPlatforms.includes(key))
      .map(async ([key, platform]) => {
        try {
          console.log(`[AutoScraper] Fetching ${platform.name}...`)
          const jobs = await platform.fetchJobs()
          platformResults[key] = { success: true, count: jobs.length }
          console.log(`[AutoScraper] ${platform.name}: ${jobs.length} jobs`)
          return jobs
        } catch (e) {
          console.error(`[AutoScraper] ${platform.name} failed:`, e)
          platformResults[key] = { success: false, error: e.message }
          return []
        }
      })

    const results = await Promise.all(fetchPromises)
    allJobs = results.flat()

    console.log(`[AutoScraper] Total jobs fetched: ${allJobs.length}`)

    if (allJobs.length === 0) {
      console.log('[AutoScraper] No jobs fetched from any platform')
      return { success: true, newJobs: 0, totalFetched: 0, platformResults }
    }

    // Score jobs
    const scoredJobs = allJobs.map(job => ({
      ...job,
      match_score: calculateMatchScore(job, userSkills)
    }))

    // Filter jobs
    const filteredJobs = filterJobs(scoredJobs, preferences)
      .filter(job => job.match_score >= preferences.minScore)
      .sort((a, b) => b.match_score - a.match_score) // Sort by score descending

    console.log(`[AutoScraper] ${filteredJobs.length} jobs passed filters (score >= ${preferences.minScore})`)

    // Get existing saved jobs to avoid duplicates
    const universalKey = 'jobHuntAI_savedJobs'
    const existing = await chrome.storage.local.get(universalKey)
    const existingJobs = existing[universalKey] || []
    const existingUrls = new Set(existingJobs.map(j => j.url))
    const existingIds = new Set(existingJobs.map(j => j.id))

    // Filter out already saved jobs
    const newJobs = filteredJobs.filter(job =>
      !existingUrls.has(job.url) && !existingIds.has(job.id)
    )

    console.log(`[AutoScraper] ${newJobs.length} NEW jobs (not duplicates)`)

    if (newJobs.length > 0) {
      // Add to saved jobs
      const jobsToSave = newJobs.map(job => ({
        ...job,
        user_id: storage.authUser.id,
        status: 'new',
        savedAt: new Date().toISOString(),
        autoScraped: true
      }))

      // Keep only last 500 jobs to prevent storage bloat
      const updatedJobs = [...jobsToSave, ...existingJobs].slice(0, 500)
      await chrome.storage.local.set({ [universalKey]: updatedJobs })

      // Also save to user-specific key
      const userKey = `savedJobs_${storage.authUser.id}`
      const userExisting = await chrome.storage.local.get(userKey)
      const userJobs = userExisting[userKey] || []
      await chrome.storage.local.set({ [userKey]: [...jobsToSave, ...userJobs].slice(0, 500) })

      // Show notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: '../icons/icon128.png',
        title: `🎯 ${newJobs.length} New Jobs Found!`,
        message: `From ${Object.keys(platformResults).filter(k => platformResults[k].success).length} platforms. Open dashboard to view.`,
        priority: 2
      })
    }

    // Update last scrape time
    await chrome.storage.local.set({
      lastAutoScrape: new Date().toISOString(),
      lastAutoScrapeCount: newJobs.length,
      lastAutoScrapeTotalFetched: allJobs.length,
      lastAutoScrapePlatformResults: platformResults
    })

    console.log('[AutoScraper] Complete!', {
      totalFetched: allJobs.length,
      passedFilters: filteredJobs.length,
      newJobs: newJobs.length
    })

    return {
      success: true,
      newJobs: newJobs.length,
      totalFetched: allJobs.length,
      passedFilters: filteredJobs.length,
      platformResults
    }

  } catch (error) {
    console.error('[AutoScraper] Error:', error)
    return { success: false, error: error.message }
  }
}

// =====================================================
// SCHEDULING
// =====================================================

function scheduleAutoScrape() {
  // Run every 30 minutes
  chrome.alarms.create('autoScrapeJobs', {
    periodInMinutes: 30
  })
  console.log('[AutoScraper] Scheduled to run every 30 minutes')
}

// Get list of available platforms
function getAvailablePlatforms() {
  return Object.entries(PLATFORMS).map(([key, platform]) => ({
    key,
    name: platform.name,
    type: platform.type,
    enabled: platform.enabled,
    url: platform.url
  }))
}

// Export for use in service worker
self.autoScrapeJobs = autoScrapeJobs
self.scheduleAutoScrape = scheduleAutoScrape
self.getAvailablePlatforms = getAvailablePlatforms
self.PLATFORMS = PLATFORMS
