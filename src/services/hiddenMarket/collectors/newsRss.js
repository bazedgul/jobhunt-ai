/**
 * Collector 4: News RSS Collector
 * Queries Google News RSS for hiring, funding, expansion, and executive leadership announcements.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
 */

import { generateDedupeKey, enforceDomainRateLimit } from './collectorUtils.js'

/**
 * Collect signals from Google News RSS feed
 * @param {Object} company
 * @param {string} company.id
 * @param {string} company.name
 * @param {Object} [config={}]
 * @param {Function} [config.fetchXml] - Mock fetcher for testing fixtures
 * @returns {Promise<Array>}
 */
export async function collect(company, config = {}) {
  if (!company?.name) return []

  await enforceDomainRateLimit('news.google.com', config.rateLimitMs ?? 2000)

  const searchQuery = `"${company.name}" (funding OR hiring OR expansion OR launch OR "new office")`
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery)}&hl=en-US&gl=US&ceid=US:en`

  let xmlText = ''
  if (typeof config.fetchXml === 'function') {
    xmlText = await config.fetchXml(url)
  } else {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs || 10000)
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/rss+xml, application/xml, text/xml',
        },
      })
      if (response.ok) {
        xmlText = await response.text()
      }
    } catch {
      return []
    } finally {
      clearTimeout(timeout)
    }
  }

  if (!xmlText) return []

  // Parse RSS XML items using lightweight regex
  const items = parseRssItems(xmlText)
  const signals = []

  for (const item of items) {
    if (!item.title) continue

    const content = `${item.title} ${item.description || ''}`.toLowerCase()

    let signalType = 'news_expansion'
    let strength = 0.55

    if (/funding|raised \$|seed round|series [a-e]|venture capital|valuation/i.test(content)) {
      signalType = 'funding'
      strength = 0.85
    } else if (/appoints|hires|named as|chief|vp|head of engineering|director of/i.test(content)) {
      signalType = 'exec_hire'
      strength = 0.70
    }

    const publishedAt = item.pubDate && !Number.isNaN(new Date(item.pubDate).getTime())
      ? new Date(item.pubDate).toISOString()
      : null

    signals.push({
      type: signalType,
      strength,
      summary: item.title,
      evidence_url: item.link || url,
      dedupe_key: generateDedupeKey(signalType, company.id, item.link || item.title),
      detected_at: publishedAt || new Date().toISOString(),
      source_type: 'news_rss',
      source_published_at: publishedAt,
      collector_metadata: { collector: 'news_rss', feed: 'google_news_rss' },
    })
  }

  return signals.slice(0, 5) // Cap at top 5 recent news items
}

/**
 * Lightweight XML RSS parser without heavy external dependencies
 * @param {string} xml
 * @returns {Array<Object>}
 */
function parseRssItems(xml = '') {
  const items = []
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi
  let match

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemBlock = match[1]

    const titleMatch = /<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/i.exec(itemBlock)
    const linkMatch = /<link>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/link>/i.exec(itemBlock)
    const pubDateMatch = /<pubDate>(.*?)<\/pubDate>/i.exec(itemBlock)
    const descMatch = /<description>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/description>/i.exec(itemBlock)

    if (titleMatch) {
      items.push({
        title: unescapeHtml(titleMatch[1].trim()),
        link: linkMatch ? linkMatch[1].trim() : '',
        pubDate: pubDateMatch ? pubDateMatch[1].trim() : '',
        description: descMatch ? unescapeHtml(descMatch[1].trim()) : '',
      })
    }
  }

  return items
}

function unescapeHtml(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

export default {
  collect,
}
