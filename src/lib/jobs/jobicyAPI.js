/**
 * Jobicy API - Remote Jobs
 * Free, no API key required
 * Production-ready with timeouts
 * https://jobicy.com/api/v2/remote-jobs
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout'

// CORS proxies (fallback chain)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
  'https://api.codetabs.com/v1/proxy?quest=',
]

const API_URL = 'https://jobicy.com/api/v2/remote-jobs'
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
  id: `jobicy_${job.id}`,
  source: 'Jobicy',
  title: job.jobTitle || 'Unknown Position',
  company: job.companyName || 'Unknown Company',
  location: job.jobGeo || 'Remote',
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
export const fetchJobicyJobs = async ({ query = '', limit = 50 } = {}) => {
  try {
    const params = new URLSearchParams()
    params.append('count', Math.min(limit, 50).toString())

    // Jobicy supports tag-based search
    if (query) {
      params.append('tag', query)
    }

    const fullUrl = `${API_URL}?${params.toString()}`
    const response = await fetchWithProxy(fullUrl)

    if (!response.ok) {
      throw new Error(`Jobicy API error: ${response.status}`)
    }

    const data = await response.json()
    let jobs = data.jobs || []

    // Additional client-side filtering
    if (query) {
      const q = query.toLowerCase()
      jobs = jobs.filter(job =>
        (job.jobTitle?.toLowerCase().includes(q)) ||
        (job.companyName?.toLowerCase().includes(q)) ||
        (job.jobDescription?.toLowerCase().includes(q)) ||
        (job.jobIndustry?.toLowerCase().includes(q))
      )
    }

    return jobs.slice(0, limit).map(normalizeJob)
  } catch (error) {
    console.error('Jobicy API error:', error)
    throw error
  }
}

export default {
  fetchJobs: fetchJobicyJobs,
  source: 'jobicy',
  name: 'Jobicy',
  tier: 'free',
}
