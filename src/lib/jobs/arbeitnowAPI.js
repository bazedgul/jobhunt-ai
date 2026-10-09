/**
 * Arbeitnow API - EU & Remote Jobs with Visa Sponsorship
 * Free, unlimited requests
 * Production-ready with timeouts
 * https://arbeitnow.com/api/job-board-api
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout.js'
import { matchesJobQuery, matchesRegion } from './jobUtils.js'

// CORS proxies (fallback only)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
]

const BASE_URL = 'https://arbeitnow.com/api/job-board-api'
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

  throw new Error('Failed to fetch Arbeitnow jobs')
}

// Normalize job data to common format
const normalizeJob = (job) => ({
  id: `arbeitnow_${job.slug}`,
  source: 'arbeitnow',
  title: job.title || 'Unknown Position',
  company: job.company_name || 'Unknown Company',
  location: job.location || (job.remote ? 'Remote (EU)' : 'Europe'),
  candidateRequiredLocation: job.remote ? 'Remote / EU' : (job.location || 'Europe'),
  remote: job.remote || false,
  salary: null, // Arbeitnow doesn't provide salary
  salaryMin: null,
  salaryMax: null,
  description: job.description || '',
  url: job.url || `https://arbeitnow.com/jobs/${job.slug}`,
  applyUrl: job.url,
  logo: job.company_logo || null,
  tags: job.tags || [],
  postedAt: job.created_at ? new Date(job.created_at * 1000).toISOString() : new Date().toISOString(),
  visaSponsorship: job.visa_sponsorship || false,
  relocation: job.visa_sponsorship || false, // Visa usually means relocation
  jobType: job.job_types || [],
})

/**
 * Fetch jobs from Arbeitnow
 * @param {Object} options
 * @param {string} options.query - Search query
 * @param {boolean} options.remote - Remote only
 * @param {boolean} options.visaSponsorship - Visa sponsorship jobs
 * @param {number} options.page - Page number
 * @param {number} options.limit - Max results
 * @param {string} options.location - Location or region
 * @param {string} options.region - Geographic region
 */
export const fetchArbeitnowJobs = async ({
  query = '',
  remote = false,
  visaSponsorship = false,
  page = 1,
  limit = 50,
  location = '',
  region = '',
} = {}) => {
  try {
    // Build URL with query params
    let apiUrl = BASE_URL
    if (page > 1) apiUrl += `?page=${page}`

    // Use CORS proxy with fallback
    const response = await fetchWithProxy(apiUrl)

    if (!response.ok) {
      throw new Error(`Arbeitnow API error: ${response.status}`)
    }

    const data = await response.json()
    let jobs = data.data || []

    // Filter by query using intelligent matching
    if (query) {
      jobs = jobs.filter(job => matchesJobQuery(job, query))
    }

    // Filter by remote
    if (remote) {
      jobs = jobs.filter(job => job.remote === true)
    }

    // Filter by visa sponsorship
    if (visaSponsorship) {
      jobs = jobs.filter(job => job.visa_sponsorship === true)
    }

    // Filter by region (Arbeitnow is EU/UK-centric)
    const targetRegion = region || location
    if (targetRegion && targetRegion !== 'all') {
      if (targetRegion === 'worldwide') {
        // Only return remote jobs or visa-sponsored jobs for worldwide users
        jobs = jobs.filter(job => job.remote === true || job.visa_sponsorship === true)
      } else {
        jobs = jobs.filter(job => matchesRegion(job.location, targetRegion))
      }
    }

    // Limit results
    jobs = jobs.slice(0, limit)

    // Normalize
    return jobs.map(normalizeJob)
  } catch (error) {
    console.error('Arbeitnow API error:', error)
    return []
  }
}

export default {
  fetchJobs: fetchArbeitnowJobs,
  source: 'arbeitnow',
  name: 'Arbeitnow',
  tier: 'free',
  features: ['visa_sponsorship', 'remote'],
}
