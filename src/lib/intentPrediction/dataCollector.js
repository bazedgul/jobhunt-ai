/**
 * Data Collector Service
 * Collects data from various sources for intent prediction
 * LinkedIn, Job Boards, Funding News
 */

import { supabase } from '../supabase'
import { processJobPosting, processFundingNews, saveSignals } from './signalProcessor'

// API configurations (to be set via environment variables)
const API_CONFIG = {
  adzuna: {
    baseUrl: 'https://api.adzuna.com/v1/api/jobs',
    appId: import.meta.env.VITE_ADZUNA_APP_ID || '',
    apiKey: import.meta.env.VITE_ADZUNA_API_KEY || '',
  },
  remoteOk: {
    baseUrl: 'https://remoteok.com/api',
  },
  newsApi: {
    baseUrl: 'https://newsapi.org/v2',
    apiKey: import.meta.env.VITE_NEWS_API_KEY || '',
  },
}

/**
 * Search for job postings from Adzuna API
 * @param {Object} params - Search parameters
 * @returns {Array} - Job postings
 */
export async function searchAdzunaJobs(params = {}) {
  const { keywords = '', location = 'us', page = 1 } = params

  if (!API_CONFIG.adzuna.appId || !API_CONFIG.adzuna.apiKey) {
    console.warn('Adzuna API credentials not configured')
    return []
  }

  try {
    const url = new URL(`${API_CONFIG.adzuna.baseUrl}/${location}/search/${page}`)
    url.searchParams.set('app_id', API_CONFIG.adzuna.appId)
    url.searchParams.set('app_key', API_CONFIG.adzuna.apiKey)
    url.searchParams.set('results_per_page', '50')
    if (keywords) url.searchParams.set('what', keywords)

    const response = await fetch(url.toString())
    if (!response.ok) throw new Error(`Adzuna API error: ${response.status}`)

    const data = await response.json()
    return (data.results || []).map(job => ({
      id: job.id,
      title: job.title,
      company_name: job.company?.display_name,
      description: job.description,
      location: job.location?.display_name,
      salary: job.salary_min ? `${job.salary_min} - ${job.salary_max}` : null,
      url: job.redirect_url,
      posted_date: job.created,
      source: 'adzuna',
    }))
  } catch (err) {
    console.error('Adzuna search error:', err)
    return []
  }
}

/**
 * Search for remote jobs from RemoteOK
 * @param {Object} params - Search parameters
 * @returns {Array} - Job postings
 */
export async function searchRemoteOkJobs(params = {}) {
  const { keywords = '' } = params

  try {
    const url = keywords
      ? `${API_CONFIG.remoteOk.baseUrl}?tag=${encodeURIComponent(keywords)}`
      : API_CONFIG.remoteOk.baseUrl

    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' }
    })

    if (!response.ok) throw new Error(`RemoteOK API error: ${response.status}`)

    const data = await response.json()
    // First item is metadata, skip it
    return data.slice(1).map(job => ({
      id: job.id,
      title: job.position,
      company_name: job.company,
      description: job.description,
      location: job.location || 'Remote',
      salary: job.salary,
      url: job.url,
      posted_date: job.date,
      source: 'remoteok',
      tags: job.tags || [],
    }))
  } catch (err) {
    console.error('RemoteOK search error:', err)
    return []
  }
}

/**
 * Search funding news from Google News / NewsAPI
 * @param {Object} params - Search parameters
 * @returns {Array} - News articles
 */
export async function searchFundingNews(params = {}) {
  const { company = '', keywords = 'startup funding raised series' } = params

  if (!API_CONFIG.newsApi.apiKey) {
    console.warn('News API key not configured')
    return []
  }

  try {
    const query = company ? `${company} ${keywords}` : keywords
    const url = new URL(`${API_CONFIG.newsApi.baseUrl}/everything`)
    url.searchParams.set('q', query)
    url.searchParams.set('apiKey', API_CONFIG.newsApi.apiKey)
    url.searchParams.set('language', 'en')
    url.searchParams.set('sortBy', 'publishedAt')
    url.searchParams.set('pageSize', '50')

    const response = await fetch(url.toString())
    if (!response.ok) throw new Error(`News API error: ${response.status}`)

    const data = await response.json()
    return (data.articles || []).map(article => ({
      id: article.url,
      title: article.title,
      description: article.description,
      content: article.content,
      source: article.source?.name || 'news',
      url: article.url,
      published_date: article.publishedAt,
      image_url: article.urlToImage,
    }))
  } catch (err) {
    console.error('News search error:', err)
    return []
  }
}

/**
 * Search for company on LinkedIn (via scraping proxy or API)
 * Note: Direct LinkedIn API requires partnership. This is a placeholder.
 * @param {Object} params - Search parameters
 * @returns {Object} - Company data
 */
export async function searchLinkedInCompany(params = {}) {
  // Placeholder - requires LinkedIn API access or scraping service
  console.warn('LinkedIn API not implemented - requires API access')
  return null
}

/**
 * Aggregate jobs from multiple sources
 * @param {Object} params - Search parameters
 * @returns {Array} - Combined job listings
 */
export async function aggregateJobs(params = {}) {
  const { keywords = '', technologies = [] } = params

  // Create search queries from technologies
  const searchQueries = technologies.length > 0
    ? technologies.slice(0, 3) // Limit to prevent too many requests
    : [keywords]

  const allJobs = []

  for (const query of searchQueries) {
    if (!query) continue

    // Search in parallel
    const [adzunaJobs, remoteOkJobs] = await Promise.all([
      searchAdzunaJobs({ keywords: query }),
      searchRemoteOkJobs({ keywords: query }),
    ])

    allJobs.push(...adzunaJobs, ...remoteOkJobs)
  }

  // Deduplicate by company name and title
  const seen = new Set()
  const uniqueJobs = allJobs.filter(job => {
    const key = `${job.company_name?.toLowerCase()}_${job.title?.toLowerCase()}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return uniqueJobs
}

/**
 * Find companies matching user's ICP
 * @param {Object} icpConfig - User's ICP configuration
 * @returns {Array} - Discovered companies
 */
export async function discoverCompanies(icpConfig) {
  if (!icpConfig || !icpConfig.technologies?.length) {
    return []
  }

  const discoveries = []

  // Search for jobs matching user's tech stack
  const jobs = await aggregateJobs({
    technologies: icpConfig.technologies,
  })

  // Group by company
  const companiesMap = new Map()
  jobs.forEach(job => {
    if (!job.company_name) return

    const key = job.company_name.toLowerCase()
    if (!companiesMap.has(key)) {
      companiesMap.set(key, {
        company_name: job.company_name,
        jobs: [],
        tech_stack: new Set(),
        sources: new Set(),
      })
    }

    const company = companiesMap.get(key)
    company.jobs.push(job)
    company.sources.add(job.source)

    // Extract tech from job tags or description
    if (job.tags) {
      job.tags.forEach(tag => company.tech_stack.add(tag))
    }
    icpConfig.technologies.forEach(tech => {
      if (job.description?.toLowerCase().includes(tech.toLowerCase())) {
        company.tech_stack.add(tech)
      }
    })
  })

  // Score and filter companies
  companiesMap.forEach((company, key) => {
    const techMatch = [...company.tech_stack].filter(t =>
      icpConfig.technologies.some(ut => ut.toLowerCase() === t.toLowerCase())
    ).length

    // Calculate ICP match score
    const techScore = (techMatch / icpConfig.technologies.length) * 100
    const jobCountScore = Math.min(company.jobs.length * 10, 30)
    const icpMatchScore = Math.round((techScore * 0.7) + jobCountScore)

    if (icpMatchScore >= 50) { // Only include good matches
      discoveries.push({
        company_name: company.company_name,
        tech_stack: [...company.tech_stack],
        icp_match_score: icpMatchScore,
        intent_score: Math.min(company.jobs.length * 15, 70), // Based on job activity
        combined_score: Math.round((icpMatchScore * 0.4) + (Math.min(company.jobs.length * 15, 70) * 0.6)),
        discovery_reason: `Hiring for: ${company.jobs.slice(0, 3).map(j => j.title).join(', ')}`,
        discovery_signals: company.jobs.map(j => ({
          type: 'job_posting',
          title: j.title,
          source: j.source,
        })),
      })
    }
  })

  // Sort by combined score
  discoveries.sort((a, b) => b.combined_score - a.combined_score)

  return discoveries.slice(0, 50) // Limit to top 50
}

/**
 * Collect and process signals for a specific company
 * @param {Object} company - Company object
 * @param {Object} icpConfig - User's ICP configuration
 * @param {string} userId - User ID
 * @returns {Object} - Collection results
 */
export async function collectCompanySignals(company, icpConfig, userId) {
  const results = {
    jobSignals: [],
    fundingSignals: [],
    errors: [],
  }

  try {
    // Search for job postings
    const jobs = await aggregateJobs({
      keywords: company.company_name,
    })

    // Filter to only this company
    const companyJobs = jobs.filter(job =>
      job.company_name?.toLowerCase().includes(company.company_name.toLowerCase())
    )

    // Process job signals
    for (const job of companyJobs) {
      const signals = processJobPosting(job, icpConfig.technologies || [])
      results.jobSignals.push(...signals)
    }

    // Search for funding news
    const news = await searchFundingNews({
      company: company.company_name,
      keywords: 'funding raised investment series',
    })

    // Process funding signals
    for (const article of news) {
      if (article.title?.toLowerCase().includes(company.company_name.toLowerCase())) {
        const signal = processFundingNews(article)
        results.fundingSignals.push(signal)
      }
    }

    // Save signals to database
    const allSignals = [...results.jobSignals, ...results.fundingSignals]
    if (allSignals.length > 0 && company.id) {
      const { error } = await saveSignals(company.id, userId, allSignals)
      if (error) results.errors.push(error)
    }

  } catch (err) {
    console.error('Error collecting company signals:', err)
    results.errors.push(err.message)
  }

  return results
}

/**
 * Save discoveries to database
 * @param {Array} discoveries - Array of discovered companies
 * @param {string} userId - User ID
 */
export async function saveDiscoveries(discoveries, userId) {
  if (!discoveries || discoveries.length === 0) return { data: [], error: null }

  const discoveriesToInsert = discoveries.map(d => ({
    user_id: userId,
    company_name: d.company_name,
    domain: d.domain,
    linkedin_url: d.linkedin_url,
    website: d.website,
    industry: d.industry,
    company_size: d.company_size,
    location: d.location,
    tech_stack: d.tech_stack || [],
    icp_match_score: d.icp_match_score,
    intent_score: d.intent_score,
    combined_score: d.combined_score,
    discovery_reason: d.discovery_reason,
    discovery_signals: d.discovery_signals || [],
    status: 'new',
    discovered_at: new Date().toISOString(),
  }))

  try {
    const { data, error } = await supabase
      .from('intent_discoveries')
      .insert(discoveriesToInsert)
      .select()

    if (error) throw error
    return { data, error: null }
  } catch (err) {
    console.error('Error saving discoveries:', err)
    return { data: null, error: err.message }
  }
}

/**
 * Run auto-discovery for a user
 * @param {Object} icpConfig - User's ICP configuration
 * @param {string} userId - User ID
 */
export async function runAutoDiscovery(icpConfig, userId) {
  if (!icpConfig?.auto_discovery_enabled) {
    return { discoveries: [], error: null }
  }

  try {
    // Discover companies
    const discoveries = await discoverCompanies(icpConfig)

    // Filter out already discovered or in watchlist
    const { data: existingDiscoveries } = await supabase
      .from('intent_discoveries')
      .select('company_name')
      .eq('user_id', userId)

    const { data: existingCompanies } = await supabase
      .from('intent_companies')
      .select('company_name')
      .eq('user_id', userId)

    const existingNames = new Set([
      ...(existingDiscoveries || []).map(d => d.company_name.toLowerCase()),
      ...(existingCompanies || []).map(c => c.company_name.toLowerCase()),
    ])

    const newDiscoveries = discoveries.filter(d =>
      !existingNames.has(d.company_name.toLowerCase())
    )

    // Limit to max per day
    const limit = icpConfig.max_discoveries_per_day || 20
    const limitedDiscoveries = newDiscoveries.slice(0, limit)

    // Save to database
    if (limitedDiscoveries.length > 0) {
      await saveDiscoveries(limitedDiscoveries, userId)
    }

    return { discoveries: limitedDiscoveries, error: null }
  } catch (err) {
    console.error('Auto-discovery error:', err)
    return { discoveries: [], error: err.message }
  }
}

export default {
  searchAdzunaJobs,
  searchRemoteOkJobs,
  searchFundingNews,
  aggregateJobs,
  discoverCompanies,
  collectCompanySignals,
  saveDiscoveries,
  runAutoDiscovery,
}
