/**
 * Adzuna API - Global Jobs (50+ countries)
 * Free tier: 250 requests/month
 * Production-ready with timeouts
 * https://developer.adzuna.com/
 *
 * Requires: VITE_ADZUNA_APP_ID and VITE_ADZUNA_API_KEY
 */

import { fetchWithTimeout } from '../utils/fetchWithTimeout.js'

// Use CORS proxy for browser requests
const CORS_PROXY = 'https://api.allorigins.win/raw?url='
const API_BASE = 'https://api.adzuna.com/v1/api/jobs'
const API_TIMEOUT = 15000 // 15 seconds

// Supported countries
const COUNTRIES = {
  us: 'United States',
  gb: 'United Kingdom',
  ca: 'Canada',
  au: 'Australia',
  de: 'Germany',
  fr: 'France',
  in: 'India',
  nl: 'Netherlands',
  pl: 'Poland',
  za: 'South Africa',
  nz: 'New Zealand',
  sg: 'Singapore',
  at: 'Austria',
  ch: 'Switzerland',
  be: 'Belgium',
  br: 'Brazil',
  mx: 'Mexico',
  it: 'Italy',
  es: 'Spain',
  ru: 'Russia',
}

// Normalize job data to common format
const normalizeJob = (job, country) => ({
  id: `adzuna_${job.id}`,
  source: 'adzuna',
  title: job.title || 'Unknown Position',
  company: job.company?.display_name || 'Unknown Company',
  location: job.location?.display_name || job.location?.area?.[0] || 'Unknown',
  remote: job.title?.toLowerCase().includes('remote') ||
          job.description?.toLowerCase().includes('remote') || false,
  salary: formatSalary(job.salary_min, job.salary_max),
  salaryMin: job.salary_min || null,
  salaryMax: job.salary_max || null,
  description: job.description || '',
  url: job.redirect_url || `https://www.adzuna.com/details/${job.id}`,
  applyUrl: job.redirect_url,
  logo: null, // Adzuna doesn't provide logos
  tags: [job.category?.label].filter(Boolean),
  postedAt: job.created || new Date().toISOString(),
  visaSponsorship: false, // Can be inferred from description
  relocation: job.description?.toLowerCase().includes('relocation') || false,
  country: COUNTRIES[country] || country,
  category: job.category?.label || null,
  contractType: job.contract_type || null,
})

const formatSalary = (min, max) => {
  if (!min && !max) return null
  if (min && max) return `$${Math.round(min/1000)}k - $${Math.round(max/1000)}k`
  if (min) return `$${Math.round(min/1000)}k+`
  if (max) return `Up to $${Math.round(max/1000)}k`
  return null
}

/**
 * Fetch jobs from Adzuna
 * @param {Object} options
 * @param {string} options.query - Search query
 * @param {string} options.country - Country code (us, gb, etc.)
 * @param {string} options.location - Location within country
 * @param {number} options.salaryMin - Minimum salary
 * @param {number} options.salaryMax - Maximum salary
 * @param {boolean} options.fullTime - Full time only
 * @param {boolean} options.permanent - Permanent only
 * @param {number} options.page - Page number
 * @param {number} options.limit - Max results
 */
export const fetchAdzunaJobs = async ({
  query = '',
  country = 'us',
  location = '',
  salaryMin = null,
  salaryMax = null,
  fullTime = false,
  permanent = false,
  page = 1,
  limit = 50,
} = {}) => {
  const appId = import.meta.env.VITE_ADZUNA_APP_ID
  const apiKey = import.meta.env.VITE_ADZUNA_API_KEY

  if (!appId || !apiKey) {
    console.warn('Adzuna API credentials not configured')
    return []
  }

  try {
    const url = new URL(`${API_BASE}/${country}/search/${page}`)
    url.searchParams.set('app_id', appId)
    url.searchParams.set('app_key', apiKey)
    url.searchParams.set('results_per_page', Math.min(limit, 50))
    url.searchParams.set('content-type', 'application/json')

    if (query) url.searchParams.set('what', query)
    if (location) url.searchParams.set('where', location)
    if (salaryMin) url.searchParams.set('salary_min', salaryMin)
    if (salaryMax) url.searchParams.set('salary_max', salaryMax)
    if (fullTime) url.searchParams.set('full_time', '1')
    if (permanent) url.searchParams.set('permanent', '1')

    // Use CORS proxy with timeout
    const proxyUrl = `${CORS_PROXY}${encodeURIComponent(url.toString())}`
    const response = await fetchWithTimeout(proxyUrl, {}, API_TIMEOUT)

    if (!response.ok) {
      throw new Error(`Adzuna API error: ${response.status}`)
    }

    const data = await response.json()
    const jobs = data.results || []

    // Normalize
    return jobs.map(job => normalizeJob(job, country))
  } catch (error) {
    console.error('Adzuna API error:', error)
    throw error
  }
}

// Check if Adzuna is configured
export const isAdzunaConfigured = () => {
  return !!(import.meta?.env?.VITE_ADZUNA_APP_ID && import.meta?.env?.VITE_ADZUNA_API_KEY)
}

export default {
  fetchJobs: fetchAdzunaJobs,
  source: 'adzuna',
  name: 'Adzuna',
  tier: 'master',
  features: ['salary', 'global', 'filters'],
  countries: COUNTRIES,
  isConfigured: isAdzunaConfigured,
}
