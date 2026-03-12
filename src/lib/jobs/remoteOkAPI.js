/**
 * RemoteOK API - Remote Jobs
 * Free, unlimited requests
 * Production-ready with timeouts
 * https://remoteok.com/api
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout'

// CORS proxies (fallback chain)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
  'https://api.codetabs.com/v1/proxy?quest=',
]

const BASE_URL = 'https://remoteok.com/api'
const API_TIMEOUT = 15000 // 15 seconds per proxy attempt

// Normalize job data to common format
const normalizeJob = (job) => ({
  id: `remoteok_${job.id}`,
  source: 'remoteok',
  title: job.position || job.title || 'Unknown Position',
  company: job.company || 'Unknown Company',
  location: job.location || 'Remote',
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

/**
 * Fetch jobs from RemoteOK
 * @param {Object} options
 * @param {string} options.query - Search query
 * @param {string[]} options.tags - Filter by tags
 * @param {number} options.limit - Max results
 */
export const fetchRemoteOkJobs = async ({ query = '', tags = [], limit = 50 } = {}) => {
  try {
    const response = await fetchWithProxy(BASE_URL)
    let jobs = await response.json()

    // First item is usually legal info, skip it
    if (jobs[0]?.legal) {
      jobs = jobs.slice(1)
    }

    // Filter by query
    if (query) {
      const q = query.toLowerCase()
      jobs = jobs.filter(job =>
        (job.position?.toLowerCase().includes(q)) ||
        (job.company?.toLowerCase().includes(q)) ||
        (job.description?.toLowerCase().includes(q)) ||
        (job.tags?.some(tag => tag.toLowerCase().includes(q)))
      )
    }

    // Filter by tags
    if (tags.length > 0) {
      jobs = jobs.filter(job =>
        tags.some(tag =>
          job.tags?.some(t => t.toLowerCase().includes(tag.toLowerCase()))
        )
      )
    }

    // Limit results
    jobs = jobs.slice(0, limit)

    // Normalize
    return jobs.map(normalizeJob)
  } catch (error) {
    console.error('RemoteOK API error:', error)
    throw error
  }
}

export default {
  fetchJobs: fetchRemoteOkJobs,
  source: 'remoteok',
  name: 'RemoteOK',
  tier: 'free',
}
