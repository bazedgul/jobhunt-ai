/**
 * Hidden Job Market - Event clustering (Phase 3)
 * Pure, browser-safe helpers that collapse repeated coverage of a single event
 * into one contribution and cap noisy sources.
 *
 * Spec: "Same underlying event (e.g. one funding news covered by many articles)
 * counts as 1 contribution." Official ATS postings are never clustered.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 3)
 */

import { CLUSTER_WINDOW_DAYS, COVERAGE_SIGNAL_TYPES, PER_TYPE_CAP } from './weights.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Canonicalize a URL for equality checks: drop the hash and tracking params,
 * lowercase the host, strip `www.`, and trim a trailing slash.
 * @param {string} raw
 * @returns {string|null}
 */
export function canonicalizeUrl(raw) {
  if (!raw || typeof raw !== 'string') return null
  try {
    const u = new URL(raw)
    u.hash = ''
    for (const key of Array.from(u.searchParams.keys())) {
      if (/^(utm_|gclid$|fbclid$|ref$|source$|mc_)/i.test(key)) u.searchParams.delete(key)
    }
    const host = u.hostname.toLowerCase().replace(/^www\./, '')
    const path = u.pathname.replace(/\/+$/, '')
    const query = u.searchParams.toString()
    return `${host}${path}${query ? `?${query}` : ''}`.toLowerCase() || null
  } catch {
    const fallback = String(raw).trim().toLowerCase()
    return fallback || null
  }
}

/**
 * Normalize a headline into a comparable token string.
 * @param {string} title
 * @returns {string}
 */
export function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Token-overlap (Jaccard) similarity between two normalized titles.
 * @param {string} a
 * @param {string} b
 * @returns {number} 0..1
 */
export function titleSimilarity(a, b) {
  const ta = new Set(normalizeTitle(a).split(' ').filter(w => w.length > 2))
  const tb = new Set(normalizeTitle(b).split(' ').filter(w => w.length > 2))
  if (ta.size === 0 || tb.size === 0) return 0
  let shared = 0
  for (const token of ta) if (tb.has(token)) shared++
  return shared / (ta.size + tb.size - shared)
}

function timestampOf(signal) {
  const t = signal?.detected_at ? new Date(signal.detected_at).getTime() : NaN
  return Number.isNaN(t) ? null : t
}

function strengthOf(signal) {
  const s = Number(signal?.strength)
  return Number.isFinite(s) ? s : 0.5
}

/**
 * Pick the strongest signal in a cluster (newest breaks ties) and annotate how
 * many raw signals it represents.
 * @param {Array<Object>} members
 * @returns {Object}
 */
function pickRepresentative(members) {
  const sorted = members.slice().sort((a, b) => {
    const diff = strengthOf(b) - strengthOf(a)
    if (diff !== 0) return diff
    return (timestampOf(b) || 0) - (timestampOf(a) || 0)
  })
  const rep = sorted[0]
  return { ...rep, clustered_count: members.length }
}

/**
 * Collapse repeated coverage into one contribution per event.
 *
 * Grouping rules:
 *  - Same canonical `evidence_url` (any type) => same event.
 *  - For coverage types, near-identical titles within `windowDays` => same event.
 *
 * @param {Array<Object>} signals
 * @param {Object} [options]
 * @param {number} [options.windowDays=CLUSTER_WINDOW_DAYS]
 * @param {Array<string>} [options.coverageTypes=COVERAGE_SIGNAL_TYPES]
 * @param {number} [options.similarityThreshold=0.7]
 * @returns {Array<Object>}
 */
export function clusterSignals(signals = [], options = {}) {
  const windowMs = (options.windowDays ?? CLUSTER_WINDOW_DAYS) * MS_PER_DAY
  const coverageTypes = options.coverageTypes ?? COVERAGE_SIGNAL_TYPES
  const threshold = options.similarityThreshold ?? 0.7

  if (!Array.isArray(signals) || signals.length === 0) return []

  const clusters = []

  for (const signal of signals) {
    if (!signal || !signal.type) continue

    const url = canonicalizeUrl(signal.evidence_url)
    const title = normalizeTitle(signal.summary)
    const ts = timestampOf(signal)
    let placed = false

    for (const cluster of clusters) {
      if (url && cluster.url && url === cluster.url) {
        cluster.members.push(signal)
        placed = true
        break
      }
      if (
        coverageTypes.includes(signal.type) &&
        cluster.type === signal.type &&
        title &&
        cluster.title &&
        titleSimilarity(title, cluster.title) >= threshold
      ) {
        const withinWindow =
          ts === null || cluster.ts === null || Math.abs(ts - cluster.ts) <= windowMs
        if (withinWindow) {
          cluster.members.push(signal)
          placed = true
          break
        }
      }
    }

    if (!placed) {
      clusters.push({ url, title, type: signal.type, ts, members: [signal] })
    }
  }

  return clusters.map(c => pickRepresentative(c.members))
}

/**
 * Cap the number of contributing signals per type, keeping the strongest (then
 * newest) within each type. Stabilizes the ordering before scoring.
 * @param {Array<Object>} signals
 * @param {number} [cap=PER_TYPE_CAP]
 * @returns {Array<Object>}
 */
export function applyPerTypeCap(signals = [], cap = PER_TYPE_CAP) {
  if (!Array.isArray(signals) || cap <= 0) return []
  const byType = new Map()
  for (const signal of signals) {
    if (!signal || !signal.type) continue
    if (!byType.has(signal.type)) byType.set(signal.type, [])
    byType.get(signal.type).push(signal)
  }
  const result = []
  for (const group of byType.values()) {
    group
      .sort((a, b) => {
        const diff = strengthOf(b) - strengthOf(a)
        if (diff !== 0) return diff
        return (timestampOf(b) || 0) - (timestampOf(a) || 0)
      })
      .slice(0, cap)
      .forEach(s => result.push(s))
  }
  return result
}

export default {
  canonicalizeUrl,
  normalizeTitle,
  titleSimilarity,
  clusterSignals,
  applyPerTypeCap,
}
