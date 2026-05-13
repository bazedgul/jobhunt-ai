/**
 * Arbeitnow API - EU & Remote Jobs with Visa Sponsorship
 * Free, unlimited requests
 * Production-ready with timeouts
 * https://arbeitnow.com/api/job-board-api
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout'

// CORS proxies (fallback chain)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
  'https://api.codetabs.com/v1/proxy?quest=',
]

const BASE_URL = 'https://arbeitnow.com/api/job-board-api'
const API_TIMEOUT = 15000 // 15 seconds per proxy attempt

/**
 * Fetch with CORS proxy fallback and timeout
 */
const fetchWithProxy = async (url) => {
  let lastError = null

  for (const proxy of CORS_PROXIES) {
    try {
      const proxyUrl = `${proxy}${encodeURIComponent(url)}`
      const response = await fetchWithTimeout(proxyUrl, {}, API_TIMEOUT)
      if (response.ok) {
        return response
      }
    } catch (e) {
      lastError = e
      console.log(`Proxy ${proxy} failed:`, e.message)
    }
  }

  throw new Error(lastError?.message || 'All CORS proxies failed')
}

// Normalize job data to common format
const normalizeJob = (job) => ({
  id: `arbeitnow_${job.slug}`,
  source: 'arbeitnow',
  title: job.title || 'Unknown Position',
  company: job.company_name || 'Unknown Company',
  location: job.location || 'Remote',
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
 */
export const fetchArbeitnowJobs = async ({
  query = '',
  remote = false,
  visaSponsorship = false,
  page = 1,
  limit = 50,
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

    // Filter by query
    if (query) {
      const q = query.toLowerCase()
      jobs = jobs.filter(job =>
        (job.title?.toLowerCase().includes(q)) ||
        (job.company_name?.toLowerCase().includes(q)) ||
        (job.description?.toLowerCase().includes(q)) ||
        (job.tags?.some(tag => tag.toLowerCase().includes(q)))
      )
    }

    // Filter by remote
    if (remote) {
      jobs = jobs.filter(job => job.remote === true)
    }

    // Filter by visa sponsorship
    if (visaSponsorship) {
      jobs = jobs.filter(job => job.visa_sponsorship === true)
    }

    // Limit results
    jobs = jobs.slice(0, limit)

    // Normalize
    return jobs.map(normalizeJob)
  } catch (error) {
    console.error('Arbeitnow API error:', error)
    throw error
  }
}

export default {
  fetchJobs: fetchArbeitnowJobs,
  source: 'arbeitnow',
  name: 'Arbeitnow',
  tier: 'free',
  features: ['visa_sponsorship', 'remote'],
}
