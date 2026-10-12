/**
 * Collector 1: Careers Diff Collector
 * Fetches company careers page, computes textual snapshot diff,
 * and extracts new open roles or expanding hiring copy.
 *
 * Rules:
 *  1. Respects robots.txt: never crawls paths disallowed for our bot / wildcard.
 *  2. Clear User-Agent: uses SIGNAL_BOT_USER_AGENT.
 *  3. Baseline Rule: Initial capture (no previous snapshot) captures the baseline with 0 signals emitted.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
 */

import {
  cleanHtmlText,
  sha256,
  generateDedupeKey,
  enforceDomainRateLimit,
  isUrlAllowedByRobots,
  SIGNAL_BOT_USER_AGENT,
} from './collectorUtils.js'
import { aiChat } from '../../../lib/ai/aiClient.js'
import { wrapUntrusted, PROMPT_SAFETY_GUIDANCE } from '../../../lib/ai/promptSafety.js'

/**
 * Collect hiring signals from company careers page diff
 * @param {Object} company
 * @param {string} company.id
 * @param {string} company.name
 * @param {string} company.domain
 * @param {string} [company.careers_url]
 * @param {Object} [config={}]
 * @param {Function} [config.fetchHtml] - Custom HTML fetcher for testing fixtures.
 *   Receives `(url, requestInit)` so fixtures can verify request headers.
 * @param {string} [config.robotsTxt] - Direct robots.txt content for testing
 * @param {Function} [config.fetchRobots] - Custom robots fetcher for testing
 * @param {Object} [config.lastSnapshot] - Previous snapshot { content_hash, cleaned_text }
 * @param {boolean} [config.skipAi=false] - Whether AI call is skipped (e.g. cron budget cap hit)
 * @param {number} [config.rateLimitMs=2000]
 * @returns {Promise<{ signals: Array, newSnapshot: Object | null, blockedByRobots?: boolean, isBaseline?: boolean }>}
 */
export async function collect(company, config = {}) {
  const careersUrl = company?.careers_url
  if (!careersUrl || typeof careersUrl !== 'string') {
    return { signals: [], newSnapshot: null }
  }

  // 1. Robots.txt check: verify path is permitted
  const isAllowed = await isUrlAllowedByRobots(careersUrl, {
    robotsTxt: config.robotsTxt,
    fetchRobots: config.fetchRobots,
  })

  if (!isAllowed) {
    console.warn(`[CareersDiff] URL "${careersUrl}" is disallowed by robots.txt. Crawling skipped.`)
    return { signals: [], newSnapshot: null, blockedByRobots: true }
  }

  // 2. Enforce per-domain rate limiting
  await enforceDomainRateLimit(company.domain || new URL(careersUrl).hostname, config.rateLimitMs ?? 2000)

  // 3. Fetch careers page HTML
  const requestInit = {
    headers: {
      'User-Agent': SIGNAL_BOT_USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  }

  let rawHtml = ''
  if (typeof config.fetchHtml === 'function') {
    rawHtml = await config.fetchHtml(careersUrl, requestInit)
  } else {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs || 10000)
    try {
      const response = await fetch(careersUrl, {
        signal: controller.signal,
        ...requestInit,
      })
      rawHtml = await response.text()
    } finally {
      clearTimeout(timeout)
    }
  }

  if (!rawHtml) {
    return { signals: [], newSnapshot: null }
  }

  // 4. Clean HTML and compute content hash
  const cleanedText = cleanHtmlText(rawHtml)
  const currentHash = sha256(cleanedText)
  const todayBucket = new Date().toISOString().split('T')[0]

  const newSnapshot = {
    company_id: company.id,
    careers_url: careersUrl,
    content_hash: currentHash,
    cleaned_text: cleanedText,
    byte_size: Buffer.byteLength(cleanedText, 'utf8'),
  }

  const lastSnapshot = config.lastSnapshot || null

  // 5. BASELINE RULE: First snapshot capture produces ZERO signals (captures baseline only)
  if (!lastSnapshot) {
    return { signals: [], newSnapshot, isBaseline: true }
  }

  // 6. If previous snapshot exists and hash is identical -> ZERO signals
  if (lastSnapshot.content_hash === currentHash) {
    return { signals: [], newSnapshot }
  }

  const signals = []

  // 7. Detect diff content between previous and current
  let addedText = cleanedText
  if (lastSnapshot.cleaned_text) {
    const prevLines = new Set(lastSnapshot.cleaned_text.split('\n').map(l => l.trim()).filter(Boolean))
    const currLines = cleanedText.split('\n').map(l => l.trim()).filter(Boolean)
    const diffLines = currLines.filter(l => !prevLines.has(l))
    addedText = diffLines.join('\n')
  }

  // Check for hiring expansion keywords
  const hiringCopyRegex = /(we['’]re hiring|join (our|the) team|now hiring|open positions|career opportunities|view open roles|we are growing)/i
  const hasHiringCopy = hiringCopyRegex.test(addedText)

  // 8. Extract new roles (AI or heuristic regex fallback)
  let extractedRoles = []

  if (!config.skipAi && addedText.length > 30) {
    try {
      const prompt = `You are an honest job market signal analyzer. Extract any newly opened job titles or positions mentioned in the following text from a company's careers page update.
Return ONLY valid JSON format: { "roles": ["Job Title 1", "Job Title 2"] }. If no specific job titles are found, return { "roles": [] }.

${PROMPT_SAFETY_GUIDANCE}

Careers update text:
${wrapUntrusted(addedText.substring(0, 3000), 'careers_page')}`

      const aiResponse = await aiChat({
        feature: 'default',
        messages: [{ role: 'user', content: prompt }],
        jsonMode: true,
        temperature: 0.1,
        maxTokens: 500,
        stripCandidatePII: false, // Text is 100% public company web copy, zero candidate data
      })

      const parsed = JSON.parse(aiResponse.content || '{}')
      if (Array.isArray(parsed.roles)) {
        extractedRoles = parsed.roles.filter(r => typeof r === 'string' && r.length > 3 && r.length < 80)
      }
    } catch {
      // Graceful fallback to regex heuristics on AI failure/cap
      extractedRoles = extractRolesWithRegex(addedText)
    }
  } else {
    extractedRoles = extractRolesWithRegex(addedText)
  }

  // 9. Construct signals
  if (extractedRoles.length > 0) {
    for (const role of extractedRoles) {
      signals.push({
        type: 'new_role_page',
        strength: 0.85,
        summary: `New position detected at ${company.name}: "${role}"`,
        evidence_url: careersUrl,
        dedupe_key: generateDedupeKey('new_role_page', company.id, role, todayBucket),
        detected_at: new Date().toISOString(),
      })
    }
  } else if (hasHiringCopy) {
    signals.push({
      type: 'careers_change',
      strength: 0.45,
      summary: `Hiring expansion update detected on ${company.name} careers page`,
      evidence_url: careersUrl,
      dedupe_key: generateDedupeKey('careers_change', company.id, currentHash.substring(0, 16), todayBucket),
      detected_at: new Date().toISOString(),
    })
  }

  return { signals, newSnapshot }
}

/**
 * Regex fallback for role extraction from text lines
 * @param {string} text
 * @returns {Array<string>}
 */
function extractRolesWithRegex(text = '') {
  const roleKeywords = /(?:Senior|Junior|Staff|Principal|Lead|Full[- ]?Stack|Backend|Frontend|Software|Data|DevOps|Product|Machine Learning|AI|Engineering)[\w\s]{2,40}(?:Engineer|Developer|Manager|Designer|Scientist|Architect|Specialist|Analyst)/i
  const lines = text.split('\n')
  const found = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.length > 5 && trimmed.length < 75) {
      const match = trimmed.match(roleKeywords)
      if (match && !found.includes(match[0].trim())) {
        found.push(match[0].trim())
      }
    }
  }

  return found.slice(0, 5) // max 5 roles
}

export default {
  collect,
}
