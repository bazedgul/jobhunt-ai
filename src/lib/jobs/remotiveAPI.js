/**
 * Remotive API - Remote Jobs
 * Free, no API key required
 * Production-ready with timeouts
 * https://remotive.com/api/remote-jobs
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout.js'
import { matchesJobQuery, matchesRegion } from './jobUtils.js'

// CORS proxies (fallback only)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
]

const API_URL = 'https://remotive.com/api/remote-jobs'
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

  throw new Error('Failed to fetch Remotive jobs')
}

const normalizeJob = (job) => ({
  id: `remotive_${job.id}`,
  source: 'Remotive',
  title: job.title || 'Unknown Position',
  company: job.company_name || 'Unknown Company',
  location: job.candidate_required_location || 'Worldwide Remote',
  candidateRequiredLocation: job.candidate_required_location || 'Worldwide',
  remote: true,
  salary: job.salary || null,
  salaryMin: null,
  salaryMax: null,
  description: job.description || '',
  url: job.url || '',
  applyUrl: job.url,
  logo: job.company_logo || null,
  tags: job.tags || [],
  postedAt: job.publication_date ? new Date(job.publication_date).toISOString() : new Date().toISOString(),
  visaSponsorship: false,
  relocation: false,
  category: job.category || '',
  jobType: job.job_type || 'full_time',
})

/**
 * Fetch jobs from Remotive
 */
export const fetchRemotiveJobs = async ({ query = '', limit = 50, category = '', location = '', region = '' } = {}) => {
  try {
    let url = API_URL
    const params = new URLSearchParams()

    if (query) {
      params.append('search', query)
    }
    if (category) {
      params.append('category', category)
    }
    params.append('limit', limit.toString())

    const fullUrl = `${url}?${params.toString()}`
    const response = await fetchWithProxy(fullUrl)

    if (!response.ok) {
      throw new Error(`Remotive API error: ${response.status}`)
    }

    const data = await response.json()
    let jobs = data.jobs || []

    // Filter using intelligent matching
    if (query) {
      jobs = jobs.filter(job => matchesJobQuery(job, query))
    }

    // Filter by geographical region to prevent 'Not available in your region' errors
    const targetRegion = region || location
    if (targetRegion && targetRegion !== 'all') {
      jobs = jobs.filter(job => matchesRegion(job.candidate_required_location, targetRegion))
    }

    return jobs.slice(0, limit).map(normalizeJob)
  } catch (error) {
    console.error('Remotive API error:', error)
    return []
  }
}

export default {
  fetchJobs: fetchRemotiveJobs,
  source: 'remotive',
  name: 'Remotive',
  tier: 'free',
}
