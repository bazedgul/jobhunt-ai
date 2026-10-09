/**
 * The Muse API - US Tech & Corporate Jobs
 * Free, unlimited requests
 * Production-ready with timeouts
 * https://www.themuse.com/developers/api/v2
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout.js'

// Use CORS proxy for browser requests
const CORS_PROXY = 'https://api.allorigins.win/raw?url='
const BASE_URL = 'https://www.themuse.com/api/public/jobs'
const API_TIMEOUT = 15000 // 15 seconds

// Job categories mapping
const CATEGORIES = {
  'software-engineer': 'Software Engineer',
  'data-science': 'Data Science',
  'design': 'Design',
  'product': 'Product',
  'marketing': 'Marketing',
  'sales': 'Sales',
  'finance': 'Finance',
  'hr': 'Human Resources',
}

// Normalize job data to common format
const normalizeJob = (job) => ({
  id: `themuse_${job.id}`,
  source: 'themuse',
  title: job.name || 'Unknown Position',
  company: job.company?.name || 'Unknown Company',
  location: job.locations?.map(l => l.name).join(', ') || 'Unknown',
  remote: job.locations?.some(l => l.name?.toLowerCase().includes('remote')) || false,
  salary: null, // The Muse doesn't provide salary in free API
  salaryMin: null,
  salaryMax: null,
  description: job.contents || '',
  url: job.refs?.landing_page || `https://www.themuse.com/jobs/${job.id}`,
  applyUrl: job.refs?.landing_page,
  logo: job.company?.logo || null,
  tags: job.categories?.map(c => c.name) || [],
  postedAt: job.publication_date || new Date().toISOString(),
  visaSponsorship: false,
  relocation: false,
  level: job.levels?.map(l => l.name) || [],
  companySize: job.company?.size?.name || null,
})

/**
 * Fetch jobs from The Muse
 * @param {Object} options
 * @param {string} options.query - Search query (category)
 * @param {string} options.location - Location filter
 * @param {string} options.level - Experience level
 * @param {number} options.page - Page number
 * @param {number} options.limit - Max results
 */
export const fetchTheMuseJobs = async ({
  query = '',
  location = '',
  level = '',
  page = 0,
  limit = 50,
} = {}) => {
  try {
    const url = new URL(BASE_URL)
    url.searchParams.set('page', page)

    // Add category filter if query matches
    if (query) {
      url.searchParams.set('category', query)
    }

    // Add location filter
    if (location) {
      url.searchParams.set('location', location)
    }

    // Add level filter (Entry Level, Mid Level, Senior Level)
    if (level) {
      url.searchParams.set('level', level)
    }

    // Use CORS proxy with timeout
    const proxyUrl = `${CORS_PROXY}${encodeURIComponent(url.toString())}`
    const response = await fetchWithTimeout(proxyUrl, {}, API_TIMEOUT)

    if (!response.ok) {
      throw new Error(`The Muse API error: ${response.status}`)
    }

    const data = await response.json()
    let jobs = data.results || []

    // Additional query filtering (The Muse category filter is limited)
    if (query) {
      const q = query.toLowerCase()
      jobs = jobs.filter(job =>
        (job.name?.toLowerCase().includes(q)) ||
        (job.company?.name?.toLowerCase().includes(q)) ||
        (job.contents?.toLowerCase().includes(q)) ||
        (job.categories?.some(c => c.name?.toLowerCase().includes(q)))
      )
    }

    // Limit results
    jobs = jobs.slice(0, limit)

    // Normalize
    return jobs.map(normalizeJob)
  } catch (error) {
    console.error('The Muse API error:', error)
    throw error
  }
}

export default {
  fetchJobs: fetchTheMuseJobs,
  source: 'themuse',
  name: 'The Muse',
  tier: 'pro',
  features: ['company_info', 'levels'],
  categories: CATEGORIES,
}
