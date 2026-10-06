/**
 * Hiring Cafe Platform API & Normalizer
 * Supports fetching jobs and syncing listings discovered on hiring.cafe
 *
 * HiringCafe indexes thousands of direct company career pages.
 * Direct server fetch can be subject to Cloudflare challenge, so this module
 * supports both direct API querying and browser/extension sync payload normalization.
 */

import { generateJobFingerprint, stripHtmlTags } from './jobUtils.js'

const HIRING_CAFE_API_URL = 'https://hiring.cafe/api/search-jobs'

/**
 * Fetch jobs from Hiring Cafe search endpoint
 * @param {Object} [params]
 * @param {string} [params.query='']
 * @param {string} [params.workplaceType='remote'] - 'remote', 'hybrid', 'onsite'
 * @param {number} [params.page=0]
 * @param {number} [params.limit=25]
 * @returns {Promise<Array>} Normalized job list
 */
export async function fetchHiringCafeJobs(params = {}) {
  const { query = '', workplaceType = 'remote', page = 0, limit = 25 } = params

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)

  try {
    const payload = {
      search_state: {
        query: query || undefined,
        workplace_types: workplaceType ? [workplaceType] : undefined,
        page,
        size: limit,
      },
    }

    const response = await fetch(HIRING_CAFE_API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      if (response.status === 403) {
        console.warn('[HiringCafe] 403 Cloudflare protection active. Use Extension to save jobs from hiring.cafe directly.')
        return []
      }
      throw new Error(`Hiring Cafe API error: ${response.status}`)
    }

    const data = await response.json()
    const rawJobs = Array.isArray(data.jobs) ? data.jobs : Array.isArray(data.results) ? data.results : []

    return rawJobs.map(normalizeHiringCafeJob)
  } catch (err) {
    if (err.name === 'AbortError') {
      console.warn('[HiringCafe] Search request timed out')
    } else {
      console.warn('[HiringCafe] Fetch notice:', err.message)
    }
    return []
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Normalize raw Hiring Cafe job object (from API or Extension)
 */
export function normalizeHiringCafeJob(raw) {
  const company = (raw.company_name || raw.company || 'Unknown Company').trim()
  const title = (raw.job_title || raw.title || '').trim()
  const location = raw.location || raw.job_location || 'Remote'
  const description = raw.job_description || raw.description || ''
  const cleanDescription = stripHtmlTags(description)
  const url = raw.job_url || raw.apply_url || raw.url || `https://hiring.cafe/jobs/${raw.id || ''}`
  const isRemote = (raw.workplace_type === 'remote') || location.toLowerCase().includes('remote')

  const fingerprint = generateJobFingerprint(company, title, location)

  return {
    id: `hc_${raw.id || raw.job_id || Math.random().toString(36).substring(2, 9)}`,
    external_id: String(raw.id || raw.job_id || ''),
    source: 'hiringcafe',
    company,
    title,
    location,
    remote: isRemote,
    remote_type: isRemote ? 'remote' : (raw.workplace_type || 'onsite'),
    description: cleanDescription,
    url,
    apply_url: raw.apply_url || url,
    salary_min: raw.salary_min || raw.min_salary || null,
    salary_max: raw.salary_max || raw.max_salary || null,
    posted_at: raw.posted_at || raw.created_at || new Date().toISOString(),
    fetched_at: new Date().toISOString(),
    tags: Array.isArray(raw.skills) ? raw.skills : Array.isArray(raw.tags) ? raw.tags : [],
    fingerprint,
    metadata: {
      original_source: raw.source || 'hiring.cafe',
      ats_type: raw.ats_type || null,
    },
  }
}

export default {
  fetchHiringCafeJobs,
  normalizeHiringCafeJob,
}
