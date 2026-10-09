/**
 * Hidden Job Market - Alert Rules (Phase 3)
 * Pure decision function + deterministic anti-spam dedupe keys.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 3)
 */

import { ALERT_THRESHOLD, ALERT_JUMP, ALERT_COOLDOWN_DAYS } from './weights.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Deterministic, browser-safe dedupe key (no crypto dependency).
 * @param {...(string|number)} parts
 * @returns {string}
 */
function buildDedupeKey(...parts) {
  return parts.map(p => String(p ?? '').trim().toLowerCase()).join('::')
}

/**
 * Decide whether an alert should fire for a company's new score.
 *
 * Rules (spam-safe):
 *  - Threshold crossing: alert the first time score >= threshold.
 *  - Score jump: alert when score is >= `jump` higher than the last alerted score
 *    (or, if never alerted, the previous score), subject to a cooldown.
 *
 * @param {Object} input
 * @param {string} input.companyId
 * @param {number|null} [input.previousScore] - Score from the previous run.
 * @param {number} input.newScore - Score computed this run.
 * @param {number|null} [input.lastAlertScore] - Score recorded at the last alert.
 * @param {Date|string|null} [input.lastAlertAt] - Timestamp of the last alert.
 * @param {Date|string} [input.now]
 * @param {number} [input.threshold]
 * @param {number} [input.jump]
 * @param {number} [input.cooldownDays]
 * @returns {{ alert: boolean, reason: string|null, dedupeKey: string|null }}
 */
export function evaluateAlert({
  companyId,
  previousScore = null,
  newScore = 0,
  lastAlertScore = null,
  lastAlertAt = null,
  now = new Date(),
  threshold = ALERT_THRESHOLD,
  jump = ALERT_JUMP,
  cooldownDays = ALERT_COOLDOWN_DAYS,
} = {}) {
  const current = Number(newScore) || 0
  const prev = previousScore === null || previousScore === undefined ? null : Number(previousScore)
  const dayBucket = new Date(now).toISOString().slice(0, 10)

  // Rule 1: first crossing of the threshold.
  if (current >= threshold && (prev === null || prev < threshold)) {
    return {
      alert: true,
      reason: 'threshold_crossed',
      dedupeKey: buildDedupeKey('hiring_alert', companyId, 'threshold_crossed', dayBucket),
    }
  }

  // Rule 2: significant score jump vs the last alerted score.
  const baseline = lastAlertScore === null || lastAlertScore === undefined
    ? (prev ?? 0)
    : Number(lastAlertScore)
  const delta = Math.round((current - baseline) * 100) / 100

  if (delta >= jump) {
    if (lastAlertAt) {
      const daysSince = (new Date(now).getTime() - new Date(lastAlertAt).getTime()) / MS_PER_DAY
      if (daysSince < cooldownDays) {
        return { alert: false, reason: 'cooldown', dedupeKey: null }
      }
    }
    return {
      alert: true,
      reason: 'score_jump',
      dedupeKey: buildDedupeKey('hiring_alert', companyId, 'score_jump', dayBucket, Math.floor(current / jump)),
    }
  }

  return { alert: false, reason: null, dedupeKey: null }
}

export default { evaluateAlert }
