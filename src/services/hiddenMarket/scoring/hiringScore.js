/**
 * Hidden Job Market - Hiring-likelihood Score (Phase 3)
 * Pure, dependency-free function shared by the cron runner and the browser UI.
 *
 * Formula:
 *   score = 100 * (1 - PRODUCT(1 - w_type * strength * decay(age)))
 *   decay(age) = 0.5 ^ (age_days / HALF_LIFE_DAYS)   // 14-day half-life
 *
 * The product form bakes in diminishing returns: ten signals of the same type
 * score far less than ten times one signal, and never exceed 100.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 3)
 */

import {
  SIGNAL_WEIGHTS,
  DEFAULT_SIGNAL_WEIGHT,
  HALF_LIFE_DAYS,
  MAX_REASONS,
  SIGNAL_LABELS,
  CONTRIBUTION_CAP,
  MISSING_TIMESTAMP_DECAY,
} from './weights.js'
import { clusterSignals, applyPerTypeCap } from './eventClustering.js'
import { deriveSourceType } from './runHelpers.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000

function clamp01(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.min(1, Math.max(0, n))
}

function truncate(text, max = 140) {
  const s = String(text || '')
  return s.length > max ? `${s.slice(0, max - 1)}…` : s
}

/**
 * Exponential recency decay with a configurable half-life.
 * @param {number} ageDays
 * @param {number} [halfLifeDays=HALF_LIFE_DAYS]
 * @returns {number} 0..1
 */
export function decayFactor(ageDays, halfLifeDays = HALF_LIFE_DAYS) {
  const age = Math.max(0, Number(ageDays) || 0)
  const half = Number(halfLifeDays) > 0 ? Number(halfLifeDays) : HALF_LIFE_DAYS
  return Math.pow(0.5, age / half)
}

/**
 * Resolve the weight for a signal, allowing a per-signal override.
 * @param {Object} signal
 * @returns {number} 0..1
 */
export function getSignalWeight(signal) {
  if (signal && typeof signal.weight === 'number') return clamp01(signal.weight)
  return SIGNAL_WEIGHTS[signal?.type] ?? DEFAULT_SIGNAL_WEIGHT
}

/**
 * Build a short plain-language note for a reason entry.
 */
function buildReasonNote(contribution) {
  const label = SIGNAL_LABELS[contribution.signal_type] || 'Hiring signal'
  const freshness =
    contribution.ageKnown === false ? 'date unknown'
      : contribution.decay >= 0.85 ? 'recent'
        : contribution.decay >= 0.5 ? 'this month'
          : 'older'
  const summary = contribution.summary ? ` — ${truncate(contribution.summary)}` : ''
  return `${label} (${freshness})${summary}`
}

/**
 * Compute a 0..100 hiring-likelihood score with top reasons.
 * @param {Array<Object>} signals - [{ type, strength, detected_at, summary, evidence_url, source_type }]
 * @param {Object} [options]
 * @param {Date|string} [options.now] - Reference time (testing)
 * @param {number} [options.halfLifeDays]
 * @param {number} [options.maxReasons]
 * @returns {{ score: number, reasons: Array<Object> }}
 */
export function computeHiringScore(signals = [], options = {}) {
  const now = options.now ? new Date(options.now) : new Date()
  const halfLifeDays = options.halfLifeDays ?? HALF_LIFE_DAYS
  const maxReasons = options.maxReasons ?? MAX_REASONS

  if (!Array.isArray(signals) || signals.length === 0) {
    return { score: 0, reasons: [] }
  }

  // Phase 3 hardening: collapse repeated coverage of one event into a single
  // contribution, then cap the number of signals a single type can contribute.
  const clustered = clusterSignals(signals, { windowDays: options.clusterWindowDays })
  const deduped = applyPerTypeCap(clustered)

  let survival = 1 // runs as PRODUCT(1 - contribution)
  const contributions = []

  for (const signal of deduped) {
    if (!signal || !signal.type) continue

    const weight = getSignalWeight(signal)
    const strength = clamp01(signal.strength ?? 0.5)

    const parsed = signal.detected_at ? new Date(signal.detected_at) : null
    const ageKnown = parsed !== null && !Number.isNaN(parsed.getTime())
    let decay
    if (ageKnown) {
      const ageDays = Math.max(0, (now.getTime() - parsed.getTime()) / MS_PER_DAY)
      decay = decayFactor(ageDays, halfLifeDays)
    } else {
      // Safe behaviour: a missing/invalid timestamp is never treated as fresh.
      decay = MISSING_TIMESTAMP_DECAY
    }

    const contribution = Math.min(CONTRIBUTION_CAP, clamp01(weight * strength * decay))

    survival *= (1 - contribution)
    contributions.push({
      signal_type: signal.type,
      weight,
      strength,
      decay,
      ageKnown,
      contribution,
      summary: signal.summary || '',
      evidence_url: signal.evidence_url || null,
      source_type: signal.source_type || deriveSourceType(signal),
      inference: !signal.evidence_url,
      clustered_count: signal.clustered_count || 1,
    })
  }

  if (contributions.length === 0) {
    return { score: 0, reasons: [] }
  }

  const score = Math.round((1 - survival) * 100 * 100) / 100

  const reasons = contributions
    .slice()
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, maxReasons)
    .map(c => ({
      signal_type: c.signal_type,
      weight: Math.round(c.weight * 100) / 100,
      note: buildReasonNote(c),
      evidence_url: c.evidence_url,
      source_type: c.source_type,
      inference: c.inference,
      clustered_count: c.clustered_count,
    }))

  return { score, reasons }
}

export default {
  decayFactor,
  getSignalWeight,
  computeHiringScore,
}
