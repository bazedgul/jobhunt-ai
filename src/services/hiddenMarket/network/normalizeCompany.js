/**
 * Company Name Normalization & Fuzzy Matching (Phase 4)
 * Pure, dependency-free helpers used by the warm-intro finder to link
 * LinkedIn-export companies to watchlist companies.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
 */

// Legal / entity suffixes removed before matching (kept intentionally narrow to
// avoid collapsing genuinely different brands).
const LEGAL_SUFFIXES = new Set([
  'inc', 'llc', 'ltd', 'limited', 'pvt', 'private', 'corp', 'corporation',
  'gmbh', 'plc', 'llp', 'co', 'company', 'technologies', 'technology', 'tech',
  'holdings', 'holding', 'group', 'international', 'intl', 'sa', 'sas', 'bv',
  'nv', 'ag', 'oy', 'ab', 'srl', 'spa', 'pte', 'pty', 'lp', 'kk',
])

// Common alias map (normalized form -> canonical normalized form).
const ALIAS_MAP = {
  'meta platforms': 'meta',
  'facebook': 'meta',
  'google': 'google',
  'alphabet': 'google',
  'amazon web services': 'aws',
  'microsoft corporation': 'microsoft',
  'international business machines': 'ibm',
  'apple computer': 'apple',
}

/**
 * Normalize a raw company name for comparison.
 * Lowercases, strips punctuation, removes legal/entity suffixes, collapses spaces.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeCompanyName(raw = '') {
  if (!raw || typeof raw !== 'string') return ''

  let name = raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!name) return ''

  const tokens = name.split(' ').filter(Boolean)
  const filtered = tokens.filter(t => !LEGAL_SUFFIXES.has(t))
  // If every token was a suffix, keep the original tokens.
  name = (filtered.length ? filtered : tokens).join(' ')

  return ALIAS_MAP[name] || name
}

/**
 * Jaro similarity (0..1).
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function jaro(a = '', b = '') {
  if (a === b) return 1
  if (!a.length || !b.length) return 0

  const matchDistance = Math.floor(Math.max(a.length, b.length) / 2) - 1
  const aMatches = new Array(a.length).fill(false)
  const bMatches = new Array(b.length).fill(false)
  let matches = 0

  for (let i = 0; i < a.length; i++) {
    const start = Math.max(0, i - matchDistance)
    const end = Math.min(i + matchDistance + 1, b.length)
    for (let j = start; j < end; j++) {
      if (bMatches[j]) continue
      if (a[i] !== b[j]) continue
      aMatches[i] = true
      bMatches[j] = true
      matches++
      break
    }
  }

  if (matches === 0) return 0

  let transpositions = 0
  let k = 0
  for (let i = 0; i < a.length; i++) {
    if (!aMatches[i]) continue
    while (!bMatches[k]) k++
    if (a[i] !== b[k]) transpositions++
    k++
  }
  transpositions /= 2

  return (matches / a.length + matches / b.length + (matches - transpositions) / matches) / 3
}

/**
 * Jaro-Winkler similarity (0..1) with standard prefix scaling.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function jaroWinkler(a = '', b = '') {
  const j = jaro(a, b)
  if (j <= 0.7) return j

  let prefix = 0
  const maxPrefix = Math.min(4, a.length, b.length)
  for (let i = 0; i < maxPrefix; i++) {
    if (a[i] === b[i]) prefix++
    else break
  }

  return j + prefix * 0.1 * (1 - j)
}

/**
 * Generic fuzzy match on two already-normalized-ish strings.
 * Short strings (<= 3 chars) require exact equality to avoid false positives.
 * @param {string} a
 * @param {string} b
 * @param {number} [threshold=0.88]
 * @returns {boolean}
 */
export function fuzzyMatch(a = '', b = '', threshold = 0.88) {
  const na = String(a || '').toLowerCase().trim()
  const nb = String(b || '').toLowerCase().trim()
  if (!na || !nb) return false
  if (na === nb) return true
  if (na.length <= 3 || nb.length <= 3) return false
  return jaroWinkler(na, nb) >= threshold
}

/**
 * Decide whether a connection's company matches a target company name/domain.
 * @param {string} connectionCompany
 * @param {string} targetName
 * @param {number} [threshold=0.88]
 * @returns {boolean}
 */
export function companiesMatch(connectionCompany, targetName, threshold = 0.88) {
  const a = normalizeCompanyName(connectionCompany)
  const b = normalizeCompanyName(targetName)
  if (!a || !b) return false
  if (a === b) return true
  if (a.length <= 3 || b.length <= 3) return false
  return jaroWinkler(a, b) >= threshold
}

/**
 * Detailed company match with a confidence score and an "ambiguous" flag.
 *
 * `ambiguous` is true when a fuzzy company name passes the match threshold but
 * is NOT confident enough to auto-trust, so the UI must ask the user to confirm
 * before treating it as a real connection (spec Phase 4).
 *
 * @param {string} connectionCompany
 * @param {string} targetName
 * @param {Object} [options]
 * @param {number} [options.threshold=0.88]
 * @param {number} [options.confirmThreshold=0.93]
 * @returns {{ matched: boolean, confidence: number, ambiguous: boolean, score: number }}
 */
export function companiesMatchDetailed(connectionCompany, targetName, options = {}) {
  const threshold = options.threshold ?? 0.88
  const confirmThreshold = options.confirmThreshold ?? 0.93
  const a = normalizeCompanyName(connectionCompany)
  const b = normalizeCompanyName(targetName)

  if (!a || !b) return { matched: false, confidence: 0, ambiguous: false, score: 0 }
  if (a === b) return { matched: true, confidence: 1, ambiguous: false, score: 1 }
  if (a.length <= 3 || b.length <= 3) return { matched: false, confidence: 0, ambiguous: false, score: 0 }

  const score = jaroWinkler(a, b)
  const matched = score >= threshold
  return {
    matched,
    confidence: Math.round(score * 1000) / 1000,
    ambiguous: matched && score < confirmThreshold,
    score,
  }
}

export default {
  normalizeCompanyName,
  jaro,
  jaroWinkler,
  fuzzyMatch,
  companiesMatch,
  companiesMatchDetailed,
}
