/**
 * Collector 6: ATS Sources Collector (Phase 2b)
 * Detects common Applicant Tracking Systems (Greenhouse, Lever, Ashby) from a
 * company's careers URL and reads their OFFICIAL PUBLIC JSON job board endpoints.
 *
 * Rules:
 *  - Only public, documented JSON endpoints. No login, no scraping outside them.
 *  - Respects robots.txt for the API host (graceful allow when unreachable).
 *  - Per-domain rate limiting (>= 2000ms).
 *  - First scan per company = baseline (zero signals); only genuinely new
 *    roles emit `new_role_page` signals on subsequent scans.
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
 * @returns {Array<{ id: string, title: string, url: string }>}
 */
function normalizeJobs(provider, payload, ats) {
  const jobs = []

  if (provider === 'greenhouse') {
    for (const job of payload?.jobs || []) {
      if (job?.title) jobs.push({ id: job.id != null ? String(job.id) : '', title: job.title, url: job.absolute_url || ats.jobsUrl })
    }
  } else if (provider === 'lever') {
    const list = Array.isArray(payload) ? payload : []
    for (const job of list) {
      if (job?.text) jobs.push({ id: job.id != null ? String(job.id) : '', title: job.text, url: job.hostedUrl || ats.jobsUrl })
    }
  } else if (provider === 'ashby') {
    for (const job of payload?.jobs || []) {
      if (job?.title) jobs.push({ id: job.id != null ? String(job.id) : '', title: job.title, url: job.jobUrl || ats.jobsUrl })
    }
  }

  return jobs
}

/**
 * Stable identity for a role within a company's board. Prefers the provider's
 * own job id (stable across title edits); falls back to a normalized title.
 * @param {string} provider
 * @param {{ id: string, title: string }} job
 * @returns {string}
 */
function roleIdentity(provider, job) {
  const normalizedTitle = String(job.title || '').trim().toLowerCase().replace(/\s+/g, ' ')
  return job.id ? `${provider}:id:${job.id}` : `${provider}:title:${normalizedTitle}`
}

/**
 * Empty collector result when there is no ATS board to read.
 * @param {string|null} provider
 * @param {Array<string>} seenRoleIds
 * @returns {Object}
 */
function emptyResult(provider, seenRoleIds) {
  return {
    provider,
    isBaseline: false,
    signals: [],
    currentRoleIds: [],
    newRoleIds: [],
    seenRoleIds: Array.isArray(seenRoleIds) ? seenRoleIds : [],
    totalRoles: 0,
  }
}

/**
 * Collect roles from a detected ATS board.
 *
 * Baseline semantics:
 *  - `config.seenRoleIds` undefined => FIRST scan for this company. The board is
 *    recorded as the baseline and ZERO `new_role_page` signals are emitted.
 *  - `config.seenRoleIds` provided (array; may be empty) => diff against the
 *    cumulative set of role identities ever seen. Only genuinely new roles emit.
 *  - Role identities are cumulative, so a role removed and later re-added never
 *    re-alerts.
 *
 * @param {Object} company
 * @param {string} company.id
 * @param {string} company.name
 * @param {string} [company.careers_url]
 * @param {Object} [config={}]
 * @param {Function} [config.fetchJson] - Mock fetcher for testing fixtures.
 *   Receives `(url, requestInit)` so fixtures can verify request headers.
 * @param {string} [config.robotsTxt] - Direct robots.txt content for testing
 * @param {Function} [config.fetchRobots] - Custom robots fetcher for testing
 * @param {Array<string>} [config.seenRoleIds] - Cumulative role identities from prior scans
 * @param {number} [config.rateLimitMs=2000]
 * @returns {Promise<{
 *   provider: string|null,
 *   isBaseline: boolean,
 *   signals: Array,
 *   currentRoleIds: Array<string>,
 *   newRoleIds: Array<string>,
 *   seenRoleIds: Array<string>,
 *   totalRoles: number,
 * }>}
 */
export async function collect(company, config = {}) {
  const ats = detectAts(company?.careers_url)
  if (!ats) return emptyResult(null, config.seenRoleIds)

  // 1. robots.txt compliance for the API host
  const isAllowed = await isUrlAllowedByRobots(ats.apiUrl, {
    robotsTxt: config.robotsTxt,
    fetchRobots: config.fetchRobots,
  })
  if (!isAllowed) {
    console.warn(`[ATS] API "${ats.apiUrl}" is disallowed by robots.txt. Crawling skipped.`)
    return emptyResult(ats.provider, config.seenRoleIds)
  }

  // 2. Per-domain rate limiting
  const apiDomain = new URL(ats.apiUrl).hostname
  await enforceDomainRateLimit(apiDomain, config.rateLimitMs ?? 2000)

  // 3. Fetch public JSON board
  const requestInit = {
    headers: {
      'User-Agent': SIGNAL_BOT_USER_AGENT,
      'Accept': 'application/json',
    },
  }

  let payload = null
  if (typeof config.fetchJson === 'function') {
    const res = await config.fetchJson(ats.apiUrl, requestInit)
    payload = res?.data !== undefined ? res.data : res
  } else {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs || 10000)
    try {
      const response = await fetch(ats.apiUrl, {
        signal: controller.signal,
        ...requestInit,
      })
      if (response.ok) {
        payload = await response.json()
      } else {
        return emptyResult(ats.provider, config.seenRoleIds)
      }
    } catch {
      return emptyResult(ats.provider, config.seenRoleIds)
    } finally {
      clearTimeout(timeout)
    }
  }

  const jobs = normalizeJobs(ats.provider, payload, ats)

  // 4. Resolve current roles + their stable identities.
  const currentRoleIds = []
  const currentSignals = []
  for (const job of jobs) {
    const title = String(job.title).trim()
    if (title.length < 3 || title.length > 120) continue

    const roleId = roleIdentity(ats.provider, job)
    currentRoleIds.push(roleId)
    currentSignals.push({
      roleId,
      signal: {
        type: 'new_role_page',
        strength: 0.9, // Official ATS listing = strong, structured hiring signal
        summary: `New position detected at ${company.name}: "${title}"`,
        evidence_url: job.url,
        dedupe_key: generateDedupeKey('new_role_page', company.id, ats.provider, title),
        detected_at: new Date().toISOString(),
        source_type: 'ats',
        source_published_at: null,
        collector_metadata: { collector: 'ats', provider: ats.provider, official_listing: true },
      },
    })
  }

  // 5. Diff against the cumulative seen set (baseline => no signals).
  const priorSeen = config.seenRoleIds
  const isBaseline = !Array.isArray(priorSeen)
  const seenSet = new Set(isBaseline ? [] : priorSeen)

  const newRoleIds = []
  const signals = []
  if (!isBaseline) {
    for (const { roleId, signal } of currentSignals) {
      if (!seenSet.has(roleId)) {
        newRoleIds.push(roleId)
        signals.push(signal)
      }
    }
  }

  // Cumulative union keeps removed-then-readded roles from re-alerting.
  const mergedSeen = Array.from(new Set([...seenSet, ...currentRoleIds]))

  return {
    provider: ats.provider,
    isBaseline,
    signals,
    currentRoleIds,
    newRoleIds,
    seenRoleIds: mergedSeen,
    totalRoles: currentRoleIds.length,
  }
}

export default {
  detectAts,
  collect,
}
