/**
 * Jobicy API - Remote Jobs
 * Free, no API key required
 * Production-ready with timeouts
 * https://jobicy.com/api/v2/remote-jobs
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout.js'
import { matchesJobQuery, matchesRegion } from './jobUtils.js'

// CORS proxies (fallback only)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
]

const API_URL = 'https://jobicy.com/api/v2/remote-jobs'
const API_TIMEOUT = 8000

/**
 * Fetch with direct attempt first, then CORS proxy fallback
 */
const fetchWithProxy = async (url) => {
  // 1. Try direct fetch first
  try {
    const response = await fetchWithTimeout(url, {}, 6000)
    if (response.ok) {
      return response
    }
  } catch (e) {
    // Direct fetch failed, fallback to proxies
  }

  // 2. Try proxy fallback
  for (const proxy of CORS_PROXIES) {
    try {
      const proxyUrl = `${proxy}${encodeURIComponent(url)}`
      const response = await fetchWithTimeout(proxyUrl, {}, API_TIMEOUT)
      if (response.ok) {
        return response
      }
    } catch (e) {
      console.log(`Proxy ${proxy} failed:`, e.message)
    }
  }

  throw new Error('Failed to fetch Jobicy jobs')
}

const normalizeJob = (job) => ({
  id: `jobicy_${job.id}`,
  source: 'Jobicy',
  title: job.jobTitle || 'Unknown Position',
  company: job.companyName || 'Unknown Company',
  location: job.jobGeo || 'Worldwide Remote',
  candidateRequiredLocation: job.jobGeo || 'Worldwide',
  remote: true,
  salary: job.annualSalaryMin && job.annualSalaryMax
    ? `$${job.annualSalaryMin.toLocaleString()} - $${job.annualSalaryMax.toLocaleString()}`
    : null,
  salaryMin: job.annualSalaryMin || null,
  salaryMax: job.annualSalaryMax || null,
  description: job.jobDescription || '',
  url: job.url || '',
  applyUrl: job.url,
  logo: job.companyLogo || null,
  tags: job.jobIndustry ? [job.jobIndustry] : [],
  postedAt: job.pubDate ? new Date(job.pubDate).toISOString() : new Date().toISOString(),
  visaSponsorship: false,
  relocation: false,
  category: job.jobIndustry || '',
  jobType: job.jobType || 'full-time',
  jobLevel: job.jobLevel || '',
})

/**
 * Fetch jobs from Jobicy
 */
export const fetchJobicyJobs = async ({ query = '', limit = 50, location = '', region = '' } = {}) => {
  try {
    const params = new URLSearchParams()
    params.append('count', Math.min(limit, 50).toString())

    const targetRegion = (region || location || '').toLowerCase().trim()

    // Map region to Jobicy geo parameter if applicable
    if (targetRegion === 'worldwide' || targetRegion === 'anywhere') {
      params.append('geo', 'anywhere')
    } else if (targetRegion === 'us' || targetRegion === 'usa') {
      params.append('geo', 'usa')
    } else if (targetRegion === 'europe') {
      params.append('geo', 'europe')
    } else if (targetRegion === 'uk') {
      params.append('geo', 'uk')
    } else if (targetRegion === 'apac' || targetRegion === 'asia') {
      params.append('geo', 'apac')
    } else if (targetRegion === 'latam') {
      params.append('geo', 'latam')
    } else if (targetRegion === 'canada') {
      params.append('geo', 'canada')
    }

    // Jobicy supports tag-based search (best with single keyword)
    if (query) {
      const stopWords = new Set(['developer', 'engineer', 'lead', 'senior', 'junior', 'remote', 'manager', 'specialist'])
      const words = query.toLowerCase().split(/[\s,+/]+/).filter(w => w.length > 1)
      const tagCandidate = words.find(w => !stopWords.has(w)) || words[0]
      if (tagCandidate) {
        params.append('tag', tagCandidate)
      }
    }

    const fullUrl = `${API_URL}?${params.toString()}`
    const response = await fetchWithProxy(fullUrl)

    if (!response.ok) {
      throw new Error(`Jobicy API error: ${response.status}`)
    }

    const data = await response.json()
    let jobs = data.jobs || []

    // Filter using intelligent matching
    if (query) {
      jobs = jobs.filter(job => matchesJobQuery(job, query))
    }

    // Filter by geographical region to prevent regional restrictions
    if (targetRegion && targetRegion !== 'all') {
      jobs = jobs.filter(job => matchesRegion(job.jobGeo, targetRegion))
    }

    return jobs.slice(0, limit).map(normalizeJob)
  } catch (error) {
    console.error('Jobicy API error:', error)
    return []
  }
}

export default {
  fetchJobs: fetchJobicyJobs,
  source: 'jobicy',
  name: 'Jobicy',
  tier: 'free',
}
