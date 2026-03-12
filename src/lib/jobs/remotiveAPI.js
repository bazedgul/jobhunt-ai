/**
 * Remotive API - Remote Jobs
 * Free, no API key required
 * Production-ready with timeouts
 * https://remotive.com/api/remote-jobs
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout'

// CORS proxies (fallback chain)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
  'https://api.codetabs.com/v1/proxy?quest=',
]

const API_URL = 'https://remotive.com/api/remote-jobs'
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

const normalizeJob = (job) => ({
  id: `remotive_${job.id}`,
  source: 'Remotive',
  title: job.title || 'Unknown Position',
  company: job.company_name || 'Unknown Company',
  location: job.candidate_required_location || 'Remote',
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
export const fetchRemotiveJobs = async ({ query = '', limit = 50, category = '' } = {}) => {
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

    // Additional client-side filtering for better accuracy
    if (query) {
      const q = query.toLowerCase()
      jobs = jobs.filter(job =>
        (job.title?.toLowerCase().includes(q)) ||
        (job.company_name?.toLowerCase().includes(q)) ||
        (job.description?.toLowerCase().includes(q)) ||
        (job.tags?.some(tag => tag.toLowerCase().includes(q)))
      )
    }

    return jobs.slice(0, limit).map(normalizeJob)
  } catch (error) {
    console.error('Remotive API error:', error)
    throw error
  }
}

export default {
  fetchJobs: fetchRemotiveJobs,
  source: 'remotive',
  name: 'Remotive',
  tier: 'free',
}
