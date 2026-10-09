/**
 * Collector 6: ATS Sources Collector (Phase 2b)
 * Detects common Applicant Tracking Systems (Greenhouse, Lever, Ashby) from a
 * company's careers URL and reads their OFFICIAL PUBLIC JSON job board endpoints.
 *
 * Rules:
 *  - Only public, documented JSON endpoints. No login, no scraping outside them.
 *  - Respects robots.txt for the API host (graceful allow when unreachable).
 *  - Per-domain rate limiting (>= 2000ms).
 *  - Emits `new_role_page` signals using the same generateDedupeKey scheme.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2b)
 */

import {
  generateDedupeKey,
  enforceDomainRateLimit,
  isUrlAllowedByRobots,
  SIGNAL_BOT_USER_AGENT,
} from './collectorUtils.js'

/**
 * Detect the ATS provider and public board coordinates from a careers URL.
 * @param {string} careersUrl
 * @returns {{ provider: string, boardToken: string, apiUrl: string, jobsUrl: string } | null}
 */
export function detectAts(careersUrl) {
  if (!careersUrl || typeof careersUrl !== 'string') return null

  let url
  try {
    url = new URL(careersUrl)
  } catch {
    return null
  }

  const host = url.hostname.toLowerCase()
  const token = url.pathname.split('/').filter(Boolean)[0]?.toLowerCase()
  if (!token) return null

  // Greenhouse: boards.greenhouse.io/<token> or job-boards.greenhouse.io/<token>
  if (/(^|\.)greenhouse\.io$/.test(host)) {
    return {
      provider: 'greenhouse',
      boardToken: token,
      apiUrl: `https://boards-api.greenhouse.io/v1/boards/${token}/jobs?content=false`,
      jobsUrl: `https://job-boards.greenhouse.io/${token}`,
    }
  }

  // Lever: jobs.lever.co/<token>
  if (/(^|\.)lever\.co$/.test(host)) {
    return {
      provider: 'lever',
      boardToken: token,
      apiUrl: `https://api.lever.co/v0/postings/${token}?mode=json`,
      jobsUrl: `https://jobs.lever.co/${token}`,
    }
  }

  // Ashby: jobs.ashbyhq.com/<org>
  if (/(^|\.)ashbyhq\.com$/.test(host)) {
    return {
      provider: 'ashby',
      boardToken: token,
      apiUrl: `https://api.ashbyhq.com/posting-api/job-board/${token}`,
      jobsUrl: `https://jobs.ashbyhq.com/${token}`,
    }
  }

  return null
}

/**
 * Normalize a provider payload into a uniform list of roles.
 * @param {string} provider
 * @param {any} payload
 * @param {{ jobsUrl: string }} ats
 * @returns {Array<{ title: string, url: string }>}
 */
function normalizeJobs(provider, payload, ats) {
  const jobs = []

  if (provider === 'greenhouse') {
    for (const job of payload?.jobs || []) {
      if (job?.title) jobs.push({ title: job.title, url: job.absolute_url || ats.jobsUrl })
    }
  } else if (provider === 'lever') {
    const list = Array.isArray(payload) ? payload : []
    for (const job of list) {
      if (job?.text) jobs.push({ title: job.text, url: job.hostedUrl || ats.jobsUrl })
    }
  } else if (provider === 'ashby') {
    for (const job of payload?.jobs || []) {
      if (job?.title) jobs.push({ title: job.title, url: job.jobUrl || ats.jobsUrl })
    }
  }

  return jobs
}

/**
 * Collect roles from a detected ATS board.
 * @param {Object} company
 * @param {string} company.id
 * @param {string} company.name
 * @param {string} [company.careers_url]
 * @param {Object} [config={}]
 * @param {Function} [config.fetchJson] - Mock fetcher for testing fixtures
 * @param {string} [config.robotsTxt] - Direct robots.txt content for testing
 * @param {Function} [config.fetchRobots] - Custom robots fetcher for testing
 * @param {number} [config.rateLimitMs=2000]
 * @returns {Promise<Array>}
 */
export async function collect(company, config = {}) {
  const ats = detectAts(company?.careers_url)
  if (!ats) return []

  // 1. robots.txt compliance for the API host
  const isAllowed = await isUrlAllowedByRobots(ats.apiUrl, {
    robotsTxt: config.robotsTxt,
    fetchRobots: config.fetchRobots,
  })
  if (!isAllowed) {
    console.warn(`[ATS] API "${ats.apiUrl}" is disallowed by robots.txt. Crawling skipped.`)
    return []
  }

  // 2. Per-domain rate limiting
  const apiDomain = new URL(ats.apiUrl).hostname
  await enforceDomainRateLimit(apiDomain, config.rateLimitMs ?? 2000)

  // 3. Fetch public JSON board
  let payload = null
  if (typeof config.fetchJson === 'function') {
    const res = await config.fetchJson(ats.apiUrl)
    payload = res?.data !== undefined ? res.data : res
  } else {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs || 10000)
    try {
      const response = await fetch(ats.apiUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': SIGNAL_BOT_USER_AGENT,
          'Accept': 'application/json',
        },
      })
      if (response.ok) {
        payload = await response.json()
      } else {
        return []
      }
    } catch {
      return []
    } finally {
      clearTimeout(timeout)
    }
  }

  const jobs = normalizeJobs(ats.provider, payload, ats)

  // 4. Build signals with stable dedupe keys so a role is only ever signaled once.
  const signals = []
  for (const job of jobs) {
    const title = String(job.title).trim()
    if (title.length < 3 || title.length > 120) continue

    signals.push({
      type: 'new_role_page',
      strength: 0.9, // Official ATS listing = strong, structured hiring signal
      summary: `New position detected at ${company.name}: "${title}"`,
      evidence_url: job.url,
      dedupe_key: generateDedupeKey('new_role_page', company.id, ats.provider, title),
      detected_at: new Date().toISOString(),
    })
  }

  return signals
}

export default {
  detectAts,
  collect,
}
