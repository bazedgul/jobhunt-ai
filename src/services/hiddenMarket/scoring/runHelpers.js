/**
 * Hidden Job Market - Runner helpers (Phase 3 retrofit)
 * Pure, browser-safe mapping functions shared by the Node collector runner and
 * the test suite. No Supabase / Node-only dependencies.
 *
 * Responsibilities:
 *  - Map a raw collector signal onto the persisted `company_signals` shape,
 *    including the spec 4.3 B provenance columns (source_type,
 *    source_published_at, first_seen_at, last_seen_at, collector_metadata).
 *  - Build an append-only `hiring_score_history` row.
 *  - Pick the previous score from score history so alert transitions are
 *    derived from persisted history rather than an in-memory value.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (4.3 B, 4.3 E, Phase 3)
 */

import { MODEL_VERSION } from './weights.js'

// Best-effort source_type derivation from a signal type. Collectors may pass an
// explicit `source_type` which always wins.
export const SOURCE_TYPE_BY_SIGNAL = {
  new_role_page: 'ats',
  careers_change: 'careers',
  funding: 'news_rss',
  news_expansion: 'news_rss',
  exec_hire: 'news_rss',
  gh_contrib_growth: 'github',
  gh_new_repo: 'github',
  hn_mention: 'hn',
}

/**
 * Resolve the canonical source_type for a signal.
 * @param {{ type?: string, source_type?: string }} signal
 * @returns {string}
 */
export function deriveSourceType(signal) {
  if (signal?.source_type) return String(signal.source_type)
  return SOURCE_TYPE_BY_SIGNAL[signal?.type] || 'unknown'
}

/**
 * Normalize an arbitrary timestamp to ISO-8601, or null when invalid/missing.
 * @param {string|Date|null|undefined} value
 * @returns {string|null}
 */
export function toIsoOrNull(value) {
  if (value === null || value === undefined || value === '') return null
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}

/**
 * Map a raw collector signal onto the `company_signals` insert row, filling the
 * provenance columns. `first_seen_at`/`last_seen_at` default to the run time;
 * the runner explicitly touches `last_seen_at` on deduped rows afterwards.
 * @param {{ id: string, user_id?: string }} company
 * @param {Object} signal
 * @param {Date|string} [now]
 * @returns {Object}
 */
export function buildSignalRow(company, signal, now = new Date()) {
  const iso = toIsoOrNull(now) || new Date().toISOString()
  const sourceType = deriveSourceType(signal)
  return {
    company_id: company.id,
    user_id: company.user_id,
    type: signal.type,
    strength: signal.strength,
    summary: signal.summary,
    evidence_url: signal.evidence_url ?? null,
    dedupe_key: signal.dedupe_key,
    detected_at: toIsoOrNull(signal.detected_at) || iso,
    source_type: sourceType,
    source_published_at: toIsoOrNull(signal.source_published_at),
    first_seen_at: toIsoOrNull(signal.first_seen_at) || iso,
    last_seen_at: iso,
    collector_metadata: signal.collector_metadata || { collector: sourceType },
  }
}

/**
 * Build an append-only score-history row.
 * @param {{ id: string, user_id?: string }} company
 * @param {{ score: number, reasons: Array }} result
 * @param {Date|string} [now]
 * @param {string} [modelVersion]
 * @returns {Object}
 */
export function buildScoreHistoryRow(company, result, now = new Date(), modelVersion = MODEL_VERSION) {
  const iso = toIsoOrNull(now) || new Date().toISOString()
  return {
    company_id: company.id,
    user_id: company.user_id,
    score: Number(result?.score) || 0,
    reasons: Array.isArray(result?.reasons) ? result.reasons : [],
    model_version: modelVersion,
    computed_at: iso,
  }
}

/**
 * Previous score derived from score history.
 * Rows may be in any order; returns the score of the most recent row whose
 * `computed_at` is strictly before `beforeTs` (or the overall latest when no
 * cutoff is given). Returns null when history is empty.
 * @param {Array<{ score: number, computed_at: string }>} rows
 * @param {Date|string|null} [beforeTs]
 * @returns {number|null}
 */
export function latestHistoryScore(rows, beforeTs = null) {
  if (!Array.isArray(rows) || rows.length === 0) return null
  const cutoff = beforeTs ? new Date(beforeTs).getTime() : null

  let best = null
  for (const row of rows) {
    if (!row || row.score === undefined || row.score === null) continue
    const t = row.computed_at ? new Date(row.computed_at).getTime() : 0
    if (cutoff !== null && !(t < cutoff)) continue
    if (best === null || t > best.t) {
      best = { t, score: Number(row.score) }
    }
  }
  return best ? best.score : null
}

/**
 * Extract the dedupe keys from a batch of `company_signals` insert rows.
 * @param {Array<{ dedupe_key?: string }>} rows
 * @returns {Array<string>}
 */
export function dedupeKeysOf(rows) {
  return (rows || []).map(r => r?.dedupe_key).filter(Boolean)
}

export default {
  SOURCE_TYPE_BY_SIGNAL,
  deriveSourceType,
  toIsoOrNull,
  buildSignalRow,
  buildScoreHistoryRow,
  latestHistoryScore,
  dedupeKeysOf,
}
