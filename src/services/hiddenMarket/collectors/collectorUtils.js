/**
 * Collector Utilities
 * Shared helpers for signal extraction, text sanitation, and hashing.
 */

import crypto from 'crypto'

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

export default {
  cleanHtmlText,
  sha256,
  generateDedupeKey,
  sleep,
  enforceDomainRateLimit,
}
