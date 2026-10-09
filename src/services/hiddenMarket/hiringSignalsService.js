/**
 * Hidden Job Market - Signals & Alerts Service (Phase 3)
 * Browser-side read/write helpers for the ranked companies view, signals feed,
 * in-app alerts, and per-user alert settings. Every query is user_id scoped.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 3)
 */

import { supabase } from '../../lib/supabase.js'

/**
 * Companies ranked by their latest hiring score (descending).
 * @param {string} userId
 * @returns {Promise<{ data: Array, error: Error|null }>}
 */
export async function getRankedCompanies(userId) {
  if (!userId) return { data: [], error: new Error('User ID is required') }

  try {
    const { data, error } = await supabase
      .from('target_companies')
      .select('id, name, domain, careers_url, priority, hiring_scores(score, reasons, computed_at)')
      .eq('user_id', userId)

    if (error) throw error

    const ranked = (data || [])
      .map(row => ({
        id: row.id,
        name: row.name,
        domain: row.domain,
        careers_url: row.careers_url,
        priority: row.priority,
        hiring_score: row.hiring_scores?.score ?? 0,
        hiring_reasons: row.hiring_scores?.reasons ?? [],
        computed_at: row.hiring_scores?.computed_at ?? null,
      }))
      .sort((a, b) => b.hiring_score - a.hiring_score)

    return { data: ranked, error: null }
  } catch (err) {
    console.error('[SignalsService] getRankedCompanies error:', err)
    return { data: [], error: err }
  }
}

/**
 * Recent signals across the user's watchlist (Signals feed).
 * @param {string} userId
 * @param {Object} [options]
 * @param {number} [options.limit=50]
 * @returns {Promise<{ data: Array, error: Error|null }>}
 */
export async function getSignalsFeed(userId, options = {}) {
  if (!userId) return { data: [], error: new Error('User ID is required') }

  const limit = options.limit ?? 50

  try {
    const { data, error } = await supabase
      .from('company_signals')
      .select('id, type, strength, summary, evidence_url, detected_at, source_type, source_published_at, first_seen_at, last_seen_at, company_id, target_companies(name, domain)')
      .eq('user_id', userId)
      .order('detected_at', { ascending: false })
      .limit(limit)

    if (error) throw error

    const formatted = (data || []).map(row => ({
      ...row,
      company_name: row.target_companies?.name || 'Unknown company',
      company_domain: row.target_companies?.domain || null,
      target_companies: undefined,
    }))

    return { data: formatted, error: null }
  } catch (err) {
    console.error('[SignalsService] getSignalsFeed error:', err)
    return { data: [], error: err }
  }
}

/**
 * In-app hiring alerts for the user.
 * @param {string} userId
 * @param {Object} [options]
 * @param {number} [options.limit=20]
 * @param {boolean} [options.unreadOnly=false]
 * @returns {Promise<{ data: Array, error: Error|null }>}
 */
export async function getHiringAlerts(userId, options = {}) {
  if (!userId) return { data: [], error: new Error('User ID is required') }

  try {
    let query = supabase
      .from('hiring_alerts')
      .select('id, alert_type, score, previous_score, reasons, is_read, feedback, created_at, company_id, target_companies(name, domain)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(options.limit ?? 20)

    if (options.unreadOnly) query = query.eq('is_read', false)

    const { data, error } = await query
    if (error) throw error

    const formatted = (data || []).map(row => ({
      ...row,
      company_name: row.target_companies?.name || 'Unknown company',
      target_companies: undefined,
    }))

    return { data: formatted, error: null }
  } catch (err) {
    console.error('[SignalsService] getHiringAlerts error:', err)
    return { data: [], error: err }
  }
}

/**
 * Mark a single alert as read.
 */
export async function markAlertRead(userId, alertId) {
  if (!userId || !alertId) return { error: new Error('User ID and alert ID are required') }
  try {
    const { error } = await supabase
      .from('hiring_alerts')
      .update({ is_read: true })
      .eq('id', alertId)
      .eq('user_id', userId)
    if (error) throw error
    return { error: null }
  } catch (err) {
    return { error: err }
  }
}

/**
 * Record whether an alert was useful ('useful' | 'not_useful' | null to clear).
 * Feeds the spec 4.3 I feedback loop so alert quality can be tuned.
 * @param {string} userId
 * @param {string} alertId
 * @param {'useful'|'not_useful'|null} feedback
 */
export async function setAlertFeedback(userId, alertId, feedback) {
  if (!userId || !alertId) return { error: new Error('User ID and alert ID are required') }
  if (feedback !== null && feedback !== 'useful' && feedback !== 'not_useful') {
    return { error: new Error('Invalid feedback value') }
  }
  try {
    const { error } = await supabase
      .from('hiring_alerts')
      .update({ feedback })
      .eq('id', alertId)
      .eq('user_id', userId)
    if (error) throw error
    return { error: null }
  } catch (err) {
    return { error: err }
  }
}

/**
 * Get per-user hidden-market settings (defaults when no row exists).
 * @returns {Promise<{ alerts_enabled: boolean, email_digest_enabled: boolean }>}
 */
export async function getHiddenMarketSettings(userId) {
  const defaults = { alerts_enabled: true, email_digest_enabled: false }
  if (!userId) return defaults
  try {
    const { data, error } = await supabase
      .from('hidden_market_settings')
      .select('alerts_enabled, email_digest_enabled')
      .eq('user_id', userId)
      .maybeSingle()
    if (error || !data) return defaults
    return { ...defaults, ...data }
  } catch {
    return defaults
  }
}

/**
 * Upsert per-user hidden-market settings.
 */
export async function updateHiddenMarketSettings(userId, updates = {}) {
  if (!userId) return { error: new Error('User ID is required') }
  try {
    const payload = {
      user_id: userId,
      ...updates,
      updated_at: new Date().toISOString(),
    }
    const { error } = await supabase
      .from('hidden_market_settings')
      .upsert(payload, { onConflict: 'user_id' })
    if (error) throw error
    return { error: null }
  } catch (err) {
    return { error: err }
  }
}

export default {
  getRankedCompanies,
  getSignalsFeed,
  getHiringAlerts,
  markAlertRead,
  setAlertFeedback,
  getHiddenMarketSettings,
  updateHiddenMarketSettings,
}
