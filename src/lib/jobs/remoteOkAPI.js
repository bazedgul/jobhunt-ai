/**
 * RemoteOK API - Remote Jobs
 * Free, unlimited requests
 * Production-ready with timeouts
 * https://remoteok.com/api
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout.js'
import { matchesJobQuery, matchesRegion } from './jobUtils.js'

// CORS proxies (fallback only)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
]

const BASE_URL = 'https://remoteok.com/api'
const API_TIMEOUT = 8000

// Normalize job data to common format
const normalizeJob = (job) => ({
  id: `remoteok_${job.id}`,
  source: 'remoteok',
  title: job.position || job.title || 'Unknown Position',
  company: job.company || 'Unknown Company',
  location: job.location || 'Worldwide Remote',
  candidateRequiredLocation: job.location || 'Worldwide',
  remote: true,
  salary: job.salary || null,
  salaryMin: parseSalary(job.salary_min),
  salaryMax: parseSalary(job.salary_max),
  description: job.description || '',
  url: job.url || job.apply_url || `https://remoteok.com/l/${job.id}`,
  applyUrl: job.apply_url || job.url,
  logo: job.company_logo || job.logo || null,
  tags: job.tags || [],
  postedAt: job.date ? new Date(job.date).toISOString() : new Date().toISOString(),
  visaSponsorship: false,
  relocation: false,
})

const parseSalary = (salary) => {
  if (!salary) return null
  const num = parseInt(salary.toString().replace(/[^0-9]/g, ''))
  return isNaN(num) ? null : num
}

/**
 * Fetch with direct attempt first, then CORS proxy fallback
 */
const fetchWithProxy = async (url) => {
  // 1. Try direct fetch first
  try {
    const response = await fetchWithTimeout(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    }, 6000)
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

  throw new Error('Failed to fetch RemoteOK jobs')
}

/**
 * Fetch jobs from RemoteOK
 * @param {Object} options
 * @param {string} options.query - Search query
 * @param {string[]} options.tags - Filter by tags
 * @param {number} options.limit - Max results
 * @param {string} options.location - Location or region
 * @param {string} options.region - Geographic region
 */
export const fetchRemoteOkJobs = async ({ query = '', tags = [], limit = 50, location = '', region = '' } = {}) => {
  try {
    const response = await fetchWithProxy(BASE_URL)
    let jobs = await response.json()

    // First item is usually legal info, skip it
    if (jobs[0]?.legal) {
      jobs = jobs.slice(1)
    }

    // Filter by query using intelligent matching
    if (query) {
      jobs = jobs.filter(job => matchesJobQuery(job, query))
    }

    // Filter by tags
    if (tags.length > 0) {
      jobs = jobs.filter(job =>
        tags.some(tag =>
          job.tags?.some(t => t.toLowerCase().includes(tag.toLowerCase()))
        )
      )
    }

    // Filter by region / location
    const targetRegion = region || location
    if (targetRegion && targetRegion !== 'all') {
      jobs = jobs.filter(job => matchesRegion(job.location, targetRegion))
    }

    // Limit results
    jobs = jobs.slice(0, limit)

    // Normalize
    return jobs.map(normalizeJob)
  } catch (error) {
    console.error('RemoteOK API error:', error)
    return []
  }
}

export default {
  fetchJobs: fetchRemoteOkJobs,
  source: 'remoteok',
  name: 'RemoteOK',
  tier: 'free',
}
