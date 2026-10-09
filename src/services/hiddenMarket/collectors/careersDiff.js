/**
 * Collector 1: Careers Diff Collector
 * Fetches company careers page, computes textual snapshot diff,
 * and extracts new open roles or expanding hiring copy.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
 */

import { cleanHtmlText, sha256, generateDedupeKey, enforceDomainRateLimit } from './collectorUtils.js'
import { aiChat } from '../../../lib/ai/aiClient.js'

/**
 * Collect hiring signals from company careers page diff
 * @param {Object} company
 * @param {string} company.id
 * @param {string} company.name
 * @param {string} company.domain
 * @param {string} [company.careers_url]
 * @param {Object} [config={}]
 * @param {Function} [config.fetchHtml] - Custom HTML fetcher for testing fixtures
 * @param {Object} [config.lastSnapshot] - Previous snapshot { content_hash, cleaned_text }
 * @param {boolean} [config.skipAi=false] - Whether AI call is skipped (e.g. cron budget cap hit)
 * @param {number} [config.rateLimitMs=2000]
 * @returns {Promise<{ signals: Array, newSnapshot: Object | null }>}
 */
export async function collect(company, config = {}) {
  const careersUrl = company?.careers_url
  if (!careersUrl || typeof careersUrl !== 'string') {
    return { signals: [], newSnapshot: null }
  }

  // 1. Enforce per-domain rate limiting
  await enforceDomainRateLimit(company.domain || new URL(careersUrl).hostname, config.rateLimitMs ?? 2000)

  // 2. Fetch careers page HTML
  let rawHtml = ''
  if (typeof config.fetchHtml === 'function') {
    rawHtml = await config.fetchHtml(careersUrl)
  } else {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs || 10000)
    try {
      const response = await fetch(careersUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      })
      rawHtml = await response.text()
    } finally {
      clearTimeout(timeout)
    }
  }

  if (!rawHtml) {
    return { signals: [], newSnapshot: null }
  }

  // 3. Clean HTML and compute content hash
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

  // 4. If previous snapshot exists and hash is identical -> 0 new signals
  if (lastSnapshot && lastSnapshot.content_hash === currentHash) {
    return { signals: [], newSnapshot }
  }

  const signals = []

  // 5. Detect diff content
  let addedText = cleanedText
  if (lastSnapshot && lastSnapshot.cleaned_text) {
    // Basic text diff heuristic: lines in current that were not in previous
    const prevLines = new Set(lastSnapshot.cleaned_text.split('\n').map(l => l.trim()).filter(Boolean))
    const currLines = cleanedText.split('\n').map(l => l.trim()).filter(Boolean)
    const diffLines = currLines.filter(l => !prevLines.has(l))
    addedText = diffLines.join('\n')
  }

  // Check for hiring expansion keywords
  const hiringCopyRegex = /(we['’]re hiring|join (our|the) team|now hiring|open positions|career opportunities|view open roles|we are growing)/i
  const hasHiringCopy = hiringCopyRegex.test(addedText)

  // 6. Extract new roles (AI or heuristic regex fallback)
  let extractedRoles = []

  if (!config.skipAi && addedText.length > 30) {
    try {
      const prompt = `You are an honest job market signal analyzer. Extract any newly opened job titles or positions mentioned in the following text from a company's careers page update.
Return ONLY valid JSON format: { "roles": ["Job Title 1", "Job Title 2"] }. If no specific job titles are found, return { "roles": [] }.

Careers update text:
"""
${addedText.substring(0, 3000)}
"""`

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
    } catch (aiErr) {
      // Graceful fallback to regex heuristics on AI failure/cap
      extractedRoles = extractRolesWithRegex(addedText)
    }
  } else {
    extractedRoles = extractRolesWithRegex(addedText)
  }

  // 7. Construct signals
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
