/**
 * Collector 3: Hacker News "Who is Hiring" Collector
 * Queries Algolia HN Search API for monthly hiring thread comments mentioning watchlist companies.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
 */

import { generateDedupeKey, enforceDomainRateLimit } from './collectorUtils.js'

/**
 * Collect signals from HN Who is Hiring threads
 * @param {Object} company
 * @param {string} company.id
 * @param {string} company.name
 * @param {string} [company.domain]
 * @param {Object} [config={}]
 * @param {Function} [config.fetchJson] - Mock fetcher for testing
 * @returns {Promise<Array>}
 */
export async function collect(company, config = {}) {
  if (!company?.name) return []

  await enforceDomainRateLimit('hn.algolia.com', config.rateLimitMs ?? 1500)

  // 1. Search for recent "Ask HN: Who is hiring?" comments mentioning company name
  const query = encodeURIComponent(`"${company.name}"`)
  const url = `https://hn.algolia.com/api/v1/search?query=${query}&tags=comment&numericFilters=created_at_i>${Math.floor((Date.now() - 45 * 24 * 60 * 60 * 1000) / 1000)}&hitsPerPage=10`

  let hits = []
  if (typeof config.fetchJson === 'function') {
    const res = await config.fetchJson(url)
    hits = res.hits || []
  } else {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs || 10000)
    try {
      const response = await fetch(url, { signal: controller.signal })
      if (response.ok) {
        const data = await response.json()
        hits = data.hits || []
      }
    } catch {
      return []
    } finally {
      clearTimeout(timeout)
    }
  }

  if (!Array.isArray(hits) || hits.length === 0) {
    return []
  }

  const signals = []
  const nameRegex = new RegExp(`\\b${escapeRegExp(company.name)}\\b`, 'i')

  for (const hit of hits) {
    const text = hit.comment_text || ''
    // Must be in a "Who is hiring" thread or mention hiring/seeking
    const isHiringContext = /who is hiring|hiring|remote|visa|contract|full[- ]time/i.test(hit.story_title || '') ||
                            /hiring|role|position|engineer|apply/i.test(text)

    if (nameRegex.test(text) && isHiringContext) {
      const snippet = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 150)
      const storyTitle = hit.story_title || 'HN Hiring Thread'

      signals.push({
        type: 'hn_mention',
        strength: 0.70,
        summary: `Hacker News mention in "${storyTitle}": "${snippet}..."`,
        evidence_url: `https://news.ycombinator.com/item?id=${hit.objectID}`,
        dedupe_key: generateDedupeKey('hn_mention', company.id, String(hit.objectID)),
        detected_at: new Date(hit.created_at || Date.now()).toISOString(),
      })
    }
  }

  return signals
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export default {
  collect,
}
