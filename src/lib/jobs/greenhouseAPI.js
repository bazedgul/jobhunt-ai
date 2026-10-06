/**
 * Greenhouse Jobs API Fetcher
 * Fetches public job postings from Greenhouse job boards
 * Endpoint: https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs?content=true
 */

import { generateJobFingerprint } from './jobUtils.js'

const GREENHOUSE_BASE = 'https://boards-api.greenhouse.io/v1/boards'

/**
 * Fetch jobs from a single Greenhouse board
 * @param {string} boardToken - Company token (e.g., 'stripe', 'figma', 'airbnb')
 * @param {Object} [options]
 * @param {boolean} [options.content=true] - Include full HTML content
 * @param {number} [options.timeout=10000] - Request timeout in ms
 * @returns {Promise<Array>} Normalized job list
 */
export async function fetchGreenhouseJobs(boardToken, options = {}) {
  const { content = true, timeout = 10000 } = options
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)

  try {
    const url = `${GREENHOUSE_BASE}/${encodeURIComponent(boardToken)}/jobs?content=${content}`
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
      },
    })

    if (!response.ok) {
      if (response.status === 404) {
        console.warn(`[Greenhouse] Board token "${boardToken}" not found (404)`)
        return []
      }
      throw new Error(`Greenhouse API error (${response.status}) for board: ${boardToken}`)
    }

    const data = await response.json()
    const rawJobs = Array.isArray(data.jobs) ? data.jobs : []

    return rawJobs.map(job => normalizeGreenhouseJob(job, boardToken))
  } catch (err) {
    if (err.name === 'AbortError') {
      console.warn(`[Greenhouse] Request timed out for board: ${boardToken}`)
    } else {
      console.error(`[Greenhouse] Fetch error for ${boardToken}:`, err.message)
    }
    return []
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Fetch jobs from multiple Greenhouse boards concurrently
 * @param {string[]} boardTokens - Array of company tokens
 * @param {Object} [options]
 */
export async function fetchAllGreenhouseBoards(boardTokens = [], options = {}) {
  const settled = await Promise.allSettled(
    boardTokens.map(token => fetchGreenhouseJobs(token, options))
  )

  const allJobs = []
  settled.forEach((res, i) => {
    if (res.status === 'fulfilled') {
      allJobs.push(...res.value)
    } else {
      console.warn(`[Greenhouse] Failed to fetch board ${boardTokens[i]}:`, res.reason)
    }
  })

  return allJobs
}

/**
 * Normalize raw Greenhouse job into standard JobHunt AI shape
 */
function normalizeGreenhouseJob(raw, boardToken) {
  const companyName = capitalizeFirst(boardToken)
  const title = (raw.title || '').trim()
  const location = raw.location?.name || 'Remote / Unspecified'
  const descriptionHtml = raw.content || ''
  const descriptionPlain = stripHtml(descriptionHtml)
  const isRemote = isRemoteLocation(location, descriptionPlain)

  const fingerprint = generateJobFingerprint(companyName, title, location)

  return {
    id: `gh_${raw.id}`,
    external_id: String(raw.id),
    source: 'greenhouse',
    company: companyName,
    title,
    location,
    remote: isRemote,
    remote_type: isRemote ? 'remote' : 'onsite',
    description: descriptionPlain,
    description_html: descriptionHtml,
    url: raw.absolute_url || `https://boards.greenhouse.io/${boardToken}/jobs/${raw.id}`,
    posted_at: raw.updated_at ? new Date(raw.updated_at).toISOString() : new Date().toISOString(),
    fetched_at: new Date().toISOString(),
    tags: extractDepartments(raw),
    fingerprint,
    metadata: {
      board_token: boardToken,
      departments: raw.departments || [],
      offices: raw.offices || [],
    },
  }
}

function extractDepartments(raw) {
  const tags = []
  if (Array.isArray(raw.departments)) {
    raw.departments.forEach(d => d.name && tags.push(d.name))
  }
  if (Array.isArray(raw.offices)) {
    raw.offices.forEach(o => o.name && tags.push(o.name))
  }
  return [...new Set(tags)]
}

function isRemoteLocation(loc, desc) {
  const text = `${loc} ${desc.slice(0, 500)}`.toLowerCase()
  return text.includes('remote') || text.includes('anywhere') || text.includes('work from home') || text.includes('wfh')
}

function stripHtml(html) {
  if (!html) return ''
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

function capitalizeFirst(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export default {
  fetchGreenhouseJobs,
  fetchAllGreenhouseBoards,
}
