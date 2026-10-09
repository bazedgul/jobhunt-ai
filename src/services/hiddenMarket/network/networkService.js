/**
 * Hidden Job Market - Network & Warm-Intro Service (Phase 4)
 * Browser-side read/write helpers for importing LinkedIn Connections.csv,
 * deduping re-imports, and persisting ranked warm-intro paths.
 *
 * Privacy:
 *  - Email addresses are never persisted.
 *  - Every query is user_id scoped (RLS enforced server-side as well).
 *  - "Delete my network data" removes all connections + intros for the user.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
 */

import { supabase } from '../../../lib/supabase.js'
import { normalizeCompanyName } from './normalizeCompany.js'

export const CONNECTION_BATCH_SIZE = 500

/**
 * Build a stable dedupe key for a connection.
 * Prefers the LinkedIn profile URL; falls back to name + company + date.
 * @param {Object} c
 * @returns {string}
 */
export function connectionKey(c = {}) {
  const url = String(c.profile_url || '').trim().toLowerCase()
  if (url) return `url:${url}`
  const name = String(c.full_name || '').trim().toLowerCase()
  const company = c.company_norm || normalizeCompanyName(c.company_raw || '')
  return `nc:${name}|${company}|${c.connected_on || ''}`
}

/**
 * Pure dedupe: keep only incoming rows not already in `existing`.
 * @param {Array<Object>} incoming
 * @param {Array<Object>} existing
 * @returns {{ fresh: Array<Object>, skipped: number }}
 */
export function dedupeConnections(incoming = [], existing = []) {
  const seen = new Set()
  for (const e of existing) seen.add(connectionKey(e))

  const fresh = []
  let skipped = 0
  for (const c of incoming) {
    const key = connectionKey(c)
    if (seen.has(key)) {
      skipped++
      continue
    }
    seen.add(key)
    fresh.push(c)
  }

  return { fresh, skipped }
}

/**
 * Map a parsed connection to a DB row (email dropped).
 * @param {string} userId
 * @param {Object} c
 * @returns {Object}
 */
export function buildConnectionRecord(userId, c = {}) {
  return {
    user_id: userId,
    full_name: c.full_name || [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Unknown',
    company_raw: c.company_raw || null,
    company_norm: normalizeCompanyName(c.company_raw || '') || null,
    position: c.position || null,
    connected_on: c.connected_on || null,
    profile_url: c.profile_url || null,
  }
}

/**
 * Fetch all connections for a user (minimal columns).
 * @param {string} userId
 * @returns {Promise<{ data: Array, error: Error|null }>}
 */
export async function getConnections(userId) {
  if (!userId) return { data: [], error: new Error('User ID is required') }
  try {
    const { data, error } = await supabase
      .from('network_connections')
      .select('id, full_name, company_raw, company_norm, position, connected_on, profile_url')
      .eq('user_id', userId)
      .order('imported_at', { ascending: false })
    if (error) throw error
    return { data: data || [], error: null }
  } catch (err) {
    console.error('[NetworkService] getConnections error:', err)
    return { data: [], error: err }
  }
}

/**
 * Import parsed connections, skipping duplicates and batching inserts.
 * @param {string} userId
 * @param {Array<Object>} rows - parsed connections
 * @param {Object} [options]
 * @param {Function} [options.onProgress]
 * @returns {Promise<{ inserted: number, skipped: number, total: number, error: Error|null }>}
 */
export async function importConnections(userId, rows = [], options = {}) {
  if (!userId) return { inserted: 0, skipped: 0, total: 0, error: new Error('User ID is required') }

  try {
    const { data: existing } = await getConnections(userId)
    const { fresh, skipped } = dedupeConnections(rows, existing || [])

    let inserted = 0
    for (let i = 0; i < fresh.length; i += CONNECTION_BATCH_SIZE) {
      const chunk = fresh
        .slice(i, i + CONNECTION_BATCH_SIZE)
        .map(c => buildConnectionRecord(userId, c))

      if (!chunk.length) continue

      const { data, error } = await supabase
        .from('network_connections')
        .insert(chunk)
        .select('id')

      if (error) throw error
      inserted += (data || []).length
      if (typeof options.onProgress === 'function') {
        options.onProgress({ inserted, total: fresh.length })
      }
    }

    return { inserted, skipped, total: rows.length, error: null }
  } catch (err) {
    console.error('[NetworkService] importConnections error:', err)
    return { inserted: 0, skipped: 0, total: rows.length, error: err }
  }
}

/**
 * Build the evidence columns persisted alongside a warm intro.
 * @param {Object} cand - output of introRanker.computeIntroRank
 * @param {string} [now]
 * @returns {Object}
 */
export function buildIntroEvidence(cand = {}, now = new Date().toISOString()) {
  return {
    relation_type: cand.relation_type,
    rank_score: cand.rank_score,
    match_reason: cand.reason || null,
    evidence_source: cand.evidence_source || null,
    confidence: typeof cand.confidence === 'number' ? cand.confidence : null,
    needs_confirmation: Boolean(cand.needs_confirmation),
    last_verified_at: now,
  }
}

/**
 * Persist ranked warm-intro candidates for a company.
 * Existing rows keep their status/draft; only relation, score and evidence are
 * refreshed. `needs_confirmation` is preserved once the user has confirmed or
 * rejected a fuzzy company match.
 * @param {string} userId
 * @param {string} companyId
 * @param {Array<Object>} candidates - output of introRanker.rankIntroCandidates
 * @returns {Promise<{ upserted: number, error: Error|null }>}
 */
export async function saveWarmIntros(userId, companyId, candidates = []) {
  if (!userId || !companyId) {
    return { upserted: 0, error: new Error('User ID and Company ID are required') }
  }

  try {
    const { data: existingRows } = await supabase
      .from('warm_intros')
      .select('id, connection_id, status, draft_message, needs_confirmation')
      .eq('user_id', userId)
      .eq('company_id', companyId)

    const existingByConnection = new Map(
      (existingRows || []).map(r => [r.connection_id, r])
    )

    const now = new Date().toISOString()
    const toInsert = []
    for (const cand of candidates) {
      const connectionId = cand.connection?.id
      if (!connectionId) continue
      const existing = existingByConnection.get(connectionId)
      const evidence = buildIntroEvidence(cand, now)

      if (existing) {
        await supabase
          .from('warm_intros')
          .update(evidence)
          .eq('id', existing.id)
          .eq('user_id', userId)
      } else {
        toInsert.push({
          user_id: userId,
          company_id: companyId,
          connection_id: connectionId,
          ...evidence,
          status: 'suggested',
        })
      }
    }

    if (toInsert.length) {
      const { error } = await supabase.from('warm_intros').insert(toInsert)
      if (error) throw error
    }

    return { upserted: toInsert.length, error: null }
  } catch (err) {
    console.error('[NetworkService] saveWarmIntros error:', err)
    return { upserted: 0, error: err }
  }
}

/**
 * Fetch warm intros (joined with connection) for a user / company.
 * @param {string} userId
 * @param {string} [companyId]
 * @returns {Promise<{ data: Array, error: Error|null }>}
 */
export async function getWarmIntros(userId, companyId) {
  if (!userId) return { data: [], error: new Error('User ID is required') }
  try {
    let query = supabase
      .from('warm_intros')
      .select(`
        id, company_id, connection_id, relation_type, rank_score, status, draft_message, created_at,
        match_reason, evidence_source, confidence, last_verified_at, needs_confirmation,
        network_connections (id, full_name, company_raw, position, connected_on, profile_url)
      `)
      .eq('user_id', userId)
      .order('rank_score', { ascending: false })

    if (companyId) query = query.eq('company_id', companyId)

    const { data, error } = await query
    if (error) throw error

    const formatted = (data || []).map(row => ({
      ...row,
      connection: row.network_connections || null,
      network_connections: undefined,
    }))

    return { data: formatted, error: null }
  } catch (err) {
    console.error('[NetworkService] getWarmIntros error:', err)
    return { data: [], error: err }
  }
}

/**
 * Update an intro's status and (optionally) saved draft.
 * @param {string} userId
 * @param {string} introId
 * @param {Object} updates - { status?, draft_message? }
 * @returns {Promise<{ error: Error|null }>}
 */
export async function updateIntroStatus(userId, introId, updates = {}) {
  if (!userId || !introId) return { error: new Error('User ID and Intro ID are required') }
  try {
    const payload = {}
    if (updates.status) payload.status = updates.status
    if (updates.draft_message !== undefined) payload.draft_message = updates.draft_message

    const { error } = await supabase
      .from('warm_intros')
      .update(payload)
      .eq('id', introId)
      .eq('user_id', userId)
    if (error) throw error
    return { error: null }
  } catch (err) {
    console.error('[NetworkService] updateIntroStatus error:', err)
    return { error: err }
  }
}

/**
 * Confirm or reject a fuzzy company match for a warm intro.
 * Confirming clears `needs_confirmation` so the intro can be drafted; rejecting
 * marks it `dismissed`. No draft may be generated until a fuzzy match is
 * confirmed (spec Phase 4).
 * @param {string} userId
 * @param {string} introId
 * @param {boolean} confirmed
 * @returns {Promise<{ error: Error|null }>}
 */
export async function confirmIntroMatch(userId, introId, confirmed) {
  if (!userId || !introId) return { error: new Error('User ID and Intro ID are required') }
  try {
    const payload = confirmed
      ? { needs_confirmation: false, last_verified_at: new Date().toISOString() }
      : { status: 'dismissed' }

    const { error } = await supabase
      .from('warm_intros')
      .update(payload)
      .eq('id', introId)
      .eq('user_id', userId)
    if (error) throw error
    return { error: null }
  } catch (err) {
    console.error('[NetworkService] confirmIntroMatch error:', err)
    return { error: err }
  }
}

/**
 * Delete ALL of the user's network data (connections + warm intros).
 * @param {string} userId
 * @returns {Promise<{ success: boolean, error: Error|null }>}
 */
export async function deleteAllNetworkData(userId) {
  if (!userId) return { success: false, error: new Error('User ID is required') }
  try {
    const { error: introErr } = await supabase
      .from('warm_intros')
      .delete()
      .eq('user_id', userId)
    if (introErr) throw introErr

    const { error: connErr } = await supabase
      .from('network_connections')
      .delete()
      .eq('user_id', userId)
    if (connErr) throw connErr

    return { success: true, error: null }
  } catch (err) {
    console.error('[NetworkService] deleteAllNetworkData error:', err)
    return { success: false, error: err }
  }
}

export default {
  CONNECTION_BATCH_SIZE,
  connectionKey,
  dedupeConnections,
  buildConnectionRecord,
  buildIntroEvidence,
  getConnections,
  importConnections,
  saveWarmIntros,
  getWarmIntros,
  updateIntroStatus,
  confirmIntroMatch,
  deleteAllNetworkData,
}
