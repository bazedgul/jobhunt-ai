/**
 * Collector Utilities
 * Shared helpers for signal extraction, text sanitation, robots.txt compliance, and hashing.
 */

import crypto from 'crypto'

export const SIGNAL_BOT_USER_AGENT = 'JobHuntAI-SignalBot/1.0 (+https://jobhunt-ai.com/bot; signal-monitor)'

// In-memory cache for parsed robots.txt rules per origin
const robotsCache = new Map()

/**
 * Clean raw HTML into sanitized plain text for snapshot comparison
 * @param {string} html
 * @param {number} [maxChars=55000]
 * @returns {string}
 */
export function cleanHtmlText(html = '', maxChars = 55000) {
  if (!html || typeof html !== 'string') return ''

  let text = html
    // Remove scripts, styles, svg, and iframe contents
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, ' ')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    // Replace block tags with newline
    .replace(/<\/(p|div|h[1-6]|li|tr|br|section|article)>/gi, '\n')
    // Remove all remaining tags
    .replace(/<[^>]+>/g, ' ')
    // Decode common HTML entities
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    // Normalize consecutive whitespace
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()

  if (text.length > maxChars) {
    text = text.substring(0, maxChars)
  }

  return text
}

/**
 * Generate SHA-256 hash of a string
 * @param {string} content
 * @returns {string}
 */
export function sha256(content = '') {
  return crypto.createHash('sha256').update(String(content)).digest('hex')
}

/**
 * Generate a deterministic dedupe key for signals
 * @param {Array<string>} parts
 * @returns {string}
 */
export function generateDedupeKey(...parts) {
  const combined = parts.map(p => String(p || '').trim().toLowerCase()).join('::')
  return sha256(combined)
}

/**
 * Sleep helper for rate limiting
 * @param {number} ms
 * @returns {Promise<void>}
 */
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Per-domain rate limiter map
 */
const lastDomainRequestTime = new Map()

/**
 * Ensure minimum delay between requests to the same domain
 * @param {string} domain
 * @param {number} [minDelayMs=2000]
 * @returns {Promise<void>}
 */
export async function enforceDomainRateLimit(domain, minDelayMs = 2000) {
  if (!domain) return
  const now = Date.now()
  const lastTime = lastDomainRequestTime.get(domain) || 0
  const elapsed = now - lastTime

  if (elapsed < minDelayMs) {
    const waitTime = minDelayMs - elapsed
    await sleep(waitTime)
  }

  lastDomainRequestTime.set(domain, Date.now())
}

/**
 * Parse robots.txt content into disallow rules
 * @param {string} robotsContent
 * @param {string} [targetAgent='jobhuntai-signalbot']
 * @returns {Array<string>} list of disallowed path prefixes
 */
export function parseRobotsTxt(robotsContent = '', targetAgent = 'jobhuntai-signalbot') {
  if (!robotsContent || typeof robotsContent !== 'string') return []
  const lines = robotsContent.split(/\r?\n/)
  const wildcardDisallows = []
  const specificDisallows = []
  let currentAgents = []

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim()
    if (!line) continue

    const colonIdx = line.indexOf(':')
    if (colonIdx === -1) continue

    const key = line.substring(0, colonIdx).trim().toLowerCase()
    const value = line.substring(colonIdx + 1).trim()

    if (key === 'user-agent') {
      currentAgents.push(value.toLowerCase())
    } else if (key === 'disallow') {
      const pathPrefix = value
      if (!pathPrefix) continue // Empty disallow means allow all

      const appliesToWildcard = currentAgents.includes('*')
      const appliesToTarget = currentAgents.some(a => a === targetAgent || targetAgent.includes(a))

      if (appliesToTarget) {
        specificDisallows.push(pathPrefix)
      } else if (appliesToWildcard) {
        wildcardDisallows.push(pathPrefix)
      }
    }
  }

  return specificDisallows.length > 0 ? specificDisallows : wildcardDisallows
}

/**
 * Check if target URL path is allowed according to robots.txt
 * @param {string} targetUrl
 * @param {Object} [options]
 * @param {string} [options.robotsTxt] - Direct robots.txt content (for fixtures)
 * @param {Function} [options.fetchRobots] - Custom fetcher function
 * @returns {Promise<boolean>}
 */
export async function isUrlAllowedByRobots(targetUrl, options = {}) {
  try {
    const parsed = new URL(targetUrl)
    const origin = parsed.origin
    const pathname = parsed.pathname || '/'

    let disallowedPrefixes = []

    if (options.robotsTxt !== undefined) {
      disallowedPrefixes = parseRobotsTxt(options.robotsTxt)
    } else if (robotsCache.has(origin)) {
      disallowedPrefixes = robotsCache.get(origin)
    } else {
      const robotsUrl = `${origin}/robots.txt`
      let robotsContent = ''

      if (typeof options.fetchRobots === 'function') {
        robotsContent = await options.fetchRobots(robotsUrl)
      } else {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 5000)
        try {
          const res = await fetch(robotsUrl, {
            headers: { 'User-Agent': SIGNAL_BOT_USER_AGENT },
            signal: controller.signal,
          })
          if (res.ok) {
            robotsContent = await res.text()
          }
        } catch {
          // If robots.txt cannot be reached, default convention is allow
          robotsContent = ''
        } finally {
          clearTimeout(timeout)
        }
      }

      disallowedPrefixes = parseRobotsTxt(robotsContent)
      robotsCache.set(origin, disallowedPrefixes)
    }

    // Check if pathname starts with any disallowed prefix
    for (const prefix of disallowedPrefixes) {
      if (prefix === '/' || pathname.startsWith(prefix)) {
        return false // Disallowed!
      }
    }

    return true // Allowed
  } catch {
    return true
  }
}

export default {
  cleanHtmlText,
  sha256,
  generateDedupeKey,
  sleep,
  enforceDomainRateLimit,
  parseRobotsTxt,
  isUrlAllowedByRobots,
  SIGNAL_BOT_USER_AGENT,
}
