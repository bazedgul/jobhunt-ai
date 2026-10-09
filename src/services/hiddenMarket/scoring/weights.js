/**
 * Hidden Job Market - Scoring Configuration (Phase 3)
 * Pure config only: safe to import from both the browser UI and Node runners.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 3)
 */

// Scoring algorithm version, stored alongside every score + history row so
// scores stay interpretable across formula changes (spec 4.3 D/E, Phase 3).
export const MODEL_VERSION = 'hidden-market-score-v1'

// Starter weights: how strongly each signal type implies near-term hiring.
export const SIGNAL_WEIGHTS = {
  new_role_page: 0.5,
  careers_change: 0.3,
  funding: 0.35,
  gh_contrib_growth: 0.2,
  gh_new_repo: 0.1,
  hn_mention: 0.3,
  news_expansion: 0.2,
  exec_hire: 0.25,
}

// Fallback weight for unknown/custom signal types.
export const DEFAULT_SIGNAL_WEIGHT = 0.1

// Recency decay: a signal loses half its influence every 14 days.
export const HALF_LIFE_DAYS = 14

// How many plain-language reasons to surface with a score.
export const MAX_REASONS = 3

// Alert thresholds.
export const ALERT_THRESHOLD = 60 // Cross this score -> first alert.
export const ALERT_JUMP = 20      // Jump of +20 vs last alert -> alert again.
export const ALERT_COOLDOWN_DAYS = 1 // Minimum days between jump alerts.

// Plain-language labels for reasons templates.
export const SIGNAL_LABELS = {
  new_role_page: 'New job posting detected',
  careers_change: 'Careers page hiring expansion',
  funding: 'Recent funding round',
  gh_contrib_growth: 'Rising GitHub contributor activity',
  gh_new_repo: 'New public repository launched',
  hn_mention: 'Hacker News hiring mention',
  news_expansion: 'News expansion coverage',
  exec_hire: 'Executive hire / leadership change',
}

export default {
  MODEL_VERSION,
  SIGNAL_WEIGHTS,
  DEFAULT_SIGNAL_WEIGHT,
  HALF_LIFE_DAYS,
  MAX_REASONS,
  ALERT_THRESHOLD,
  ALERT_JUMP,
  ALERT_COOLDOWN_DAYS,
  SIGNAL_LABELS,
}
