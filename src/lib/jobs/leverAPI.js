/**
 * Lever Jobs API Fetcher
 * Fetches public job postings from Lever postings API
 * Endpoint: https://api.lever.co/v0/postings/{company}?mode=json
 */

import { generateJobFingerprint, stripHtmlTags } from './jobUtils.js'

const LEVER_BASE = 'https://api.lever.co/v0/postings'

/**
 * Fetch jobs from a single Lever company
 * @param {string} company - Company handle (e.g. 'palantir', 'atlassian', 'shopify')
 * @param {Object} [options]
 * @param {number} [options.timeout=10000]
 * @returns {Promise<Array>} Normalized job list
 */
export async function fetchLeverJobs(company, options = {}) {
  const { timeout = 15000 } = options
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)

  try {
    const url = `${LEVER_BASE}/${encodeURIComponent(company)}?mode=json`
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
      },
    })

    if (!response.ok) {
      if (response.status === 404) {
        console.warn(`[Lever] Company "${company}" not found (404)`)
        return []
      }
      throw new Error(`Lever API error (${response.status}) for: ${company}`)
    }

    const data = await response.json()
    const rawJobs = Array.isArray(data) ? data : []

    return rawJobs.map(job => normalizeLeverJob(job, company))
  } catch (err) {
    if (err.name === 'AbortError') {
      console.warn(`[Lever] Request timed out for company: ${company}`)
    } else {
      console.error(`[Lever] Fetch error for ${company}:`, err.message)
    }
    return []
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Fetch jobs from multiple Lever companies concurrently
 * @param {string[]} companies - Array of company handles
 * @param {Object} [options]
 */
export async function fetchAllLeverCompanies(companies = [], options = {}) {
  const settled = await Promise.allSettled(
    companies.map(c => fetchLeverJobs(c, options))
  )

  const allJobs = []
  settled.forEach((res, i) => {
    if (res.status === 'fulfilled') {
      allJobs.push(...res.value)
    } else {
      console.warn(`[Lever] Failed to fetch company ${companies[i]}:`, res.reason)
    }
  })

  return allJobs
}

/**
 * Normalize raw Lever job into standard JobHunt AI shape
 */
function normalizeLeverJob(raw, companyHandle) {
  const companyName = capitalizeFirst(companyHandle)
  const title = (raw.text || '').trim()
  const location = raw.categories?.location || 'Remote / Unspecified'
  const descriptionPlain = raw.descriptionPlain || stripHtmlTags(raw.description || '')
  const commitment = raw.categories?.commitment || '' // Full-time, etc.
  const isRemote = isRemoteJob(location, descriptionPlain, raw.workplaceType)

  const fingerprint = generateJobFingerprint(companyName, title, location)

  return {
    id: `lever_${raw.id}`,
    external_id: String(raw.id),
    source: 'lever',
    company: companyName,
    title,
    location,
    remote: isRemote,
    remote_type: isRemote ? 'remote' : (raw.workplaceType || 'onsite'),
    description: descriptionPlain,
    description_html: raw.description || '',
    url: raw.hostedUrl || `https://jobs.lever.co/${companyHandle}/${raw.id}`,
    apply_url: raw.applyUrl || raw.hostedUrl,
    posted_at: raw.createdAt ? new Date(raw.createdAt).toISOString() : new Date().toISOString(),
    fetched_at: new Date().toISOString(),
    tags: [raw.categories?.team, raw.categories?.department, commitment].filter(Boolean),
    fingerprint,
    metadata: {
      company_handle: companyHandle,
      commitment,
      workplaceType: raw.workplaceType,
    },
  }
}

function isRemoteJob(loc, desc, workplaceType) {
  if (workplaceType && workplaceType.toLowerCase() === 'remote') return true
  const text = `${loc} ${desc.slice(0, 500)}`.toLowerCase()
  return text.includes('remote') || text.includes('anywhere') || text.includes('work from home')
}

function capitalizeFirst(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export default {
  fetchLeverJobs,
  fetchAllLeverCompanies,
}
