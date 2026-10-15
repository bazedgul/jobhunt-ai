/**
 * Pure support logic for Phase 5 public team-page retrieval.
 * Page text returned by `sanitizeHtmlToText` is untrusted external content;
 * callers must never treat it as instructions.
 */

import { assertAllowedUrl } from './safeFetch.js'

export const TEAM_PAGE_PATHS = ['/team', '/about', '/about-us', '/leadership', '/company', '/people']
export const TEAM_PAGE_CACHE_MAX_BYTES = 200000
export const DEFAULT_CACHE_TTL_DAYS = 7
export const DEFAULT_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000
export const DEFAULT_RATE_LIMIT_MAX = 5

function asDate(value) {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function sha256Hex(value) {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value))).then(buffer =>
    Array.from(new Uint8Array(buffer)).map(byte => byte.toString(16).padStart(2, '0')).join('')
  )
}

/** Decide whether an edge_rate_limits row permits the next request. */
export function decideRateLimit(row, {
  now = new Date(),
  windowMs = DEFAULT_RATE_LIMIT_WINDOW_MS,
  max = DEFAULT_RATE_LIMIT_MAX,
} = {}) {
  const current = asDate(now) || new Date()
  const limit = Math.max(1, Number(max) || DEFAULT_RATE_LIMIT_MAX)
  const duration = Math.max(1, Number(windowMs) || DEFAULT_RATE_LIMIT_WINDOW_MS)
  const windowStart = asDate(row?.window_start)
  const count = Math.max(0, Number(row?.count) || 0)
  const expired = !windowStart || current.getTime() - windowStart.getTime() >= duration

  if (!row || expired) {
    return {
      allowed: true,
      operation: row ? 'reset' : 'insert',
      nextCount: 1,
      windowStart: current.toISOString(),
      retryAfterSeconds: 0,
    }
  }
  if (count >= limit) {
    return {
      allowed: false,
      operation: 'none',
      nextCount: count,
      windowStart: windowStart.toISOString(),
      retryAfterSeconds: Math.max(1, Math.ceil((duration - (current.getTime() - windowStart.getTime())) / 1000)),
    }
  }
  return {
    allowed: true,
    operation: 'increment',
    nextCount: count + 1,
    windowStart: windowStart.toISOString(),
    retryAfterSeconds: 0,
  }
}

/** Normalize the atomic RPC row before an Edge handler uses it. */
export function interpretRateLimitRpc(row) {
  if (!row || typeof row.allowed !== 'boolean' || !Number.isFinite(Number(row.current_count))) {
    return { valid: false, allowed: false, retryAfterSeconds: 0 }
  }
  return {
    valid: true,
    allowed: row.allowed,
    currentCount: Number(row.current_count),
    retryAfterSeconds: Math.max(0, Number(row.retry_after_seconds) || 0),
  }
}

/** Decide whether a team_page_cache row can be reused without a network call. */
export function decideCache(row, { now = new Date() } = {}) {
  if (!row?.cleaned_text || !row?.content_hash) return { hit: false, reason: 'cache_miss' }
  const checkedAt = asDate(row.last_verified_at || row.fetched_at)
  const ttlDays = Number(row.ttl_days)
  const ttlMs = (Number.isFinite(ttlDays) && ttlDays > 0 ? ttlDays : DEFAULT_CACHE_TTL_DAYS) * 24 * 60 * 60 * 1000
  const current = asDate(now) || new Date()
  if (!checkedAt || current.getTime() - checkedAt.getTime() >= ttlMs) return { hit: false, reason: 'cache_expired' }
  return { hit: true, reason: 'cache_hit', row }
}

function decodeHtmlEntities(value) {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)))
}

/** Remove active HTML content and bound the resulting UTF-8 text for cache storage. */
export function sanitizeHtmlToText(html, { maxBytes = TEAM_PAGE_CACHE_MAX_BYTES } = {}) {
  const limit = Math.max(1, Math.min(Number(maxBytes) || TEAM_PAGE_CACHE_MAX_BYTES, TEAM_PAGE_CACHE_MAX_BYTES))
  const text = decodeHtmlEntities(String(html || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg|iframe)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|tr|br|section|article|main|header|footer)>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim())
  const encoded = new TextEncoder().encode(text)
  const truncated = encoded.byteLength > limit
  const bounded = truncated ? new TextDecoder().decode(encoded.slice(0, limit)).trim() : text
  return { cleanedText: bounded, byteSize: new TextEncoder().encode(bounded).byteLength, truncated }
}

/** Build only same-company public page candidates; no path supplied by users is retained. */
export function buildTeamPageUrls(domain) {
  const raw = String(domain || '').trim()
  if (!raw) return []
  try {
    const candidate = new URL(raw.includes('://') ? raw : `https://${raw}`)
    const root = candidate.hostname
    assertAllowedUrl(`https://${root}/`, root)
    return TEAM_PAGE_PATHS.map(path => `https://${root}${path}`)
  } catch {
    return []
  }
}

export function isOwnedCompany(company, userId) {
  return Boolean(company?.id && userId && company.user_id === userId)
}

/** Create the DB-shaped, size-bounded cache record expected by migration 019. */
export async function buildCacheRecord({ userId, companyId, url, cleanedText, httpStatus, extractedJson = {}, ttlDays = DEFAULT_CACHE_TTL_DAYS }) {
  const sanitized = sanitizeHtmlToText(cleanedText)
  return {
    user_id: userId,
    company_id: companyId,
    url,
    url_hash: await sha256Hex(url),
    content_hash: await sha256Hex(sanitized.cleanedText),
    cleaned_text: sanitized.cleanedText,
    extracted_json: extractedJson,
    http_status: httpStatus,
    fetched_at: new Date().toISOString(),
    last_verified_at: new Date().toISOString(),
    ttl_days: Math.max(1, Math.floor(Number(ttlDays) || DEFAULT_CACHE_TTL_DAYS)),
    byte_size: sanitized.byteSize,
  }
}
