/**
 * Hidden Job Market - Watchlist Service
 * Handles target companies CRUD, domain normalization, imports, and tier checks.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 1)
 */

import { supabase } from '../../lib/supabase.js'

export const TIER_LIMITS = {
  free: 10,
  pro: 50,
  master: 200,
}

/**
 * Normalize any URL or raw domain input to clean lower-cased domain
 * e.g. "https://www.stripe.com/jobs" -> "stripe.com"
 * e.g. "HTTP://ACME.CO.UK/" -> "acme.co.uk"
 * e.g. "github.com/org" -> "github.com"
 * @param {string} input
 * @returns {string}
 */
export function normalizeDomain(input = '') {
  if (!input || typeof input !== 'string') return ''
  let clean = input.trim().toLowerCase()

  // Remove leading protocol
  clean = clean.replace(/^(?:https?:\/\/)?/i, '')

  // Remove user/pass authentication if present
  clean = clean.replace(/^[^/@]+@/, '')

  // Remove leading www.
  clean = clean.replace(/^www\./i, '')

  // Remove path, query string, hash, trailing slashes, and port
  clean = clean.split(/[/?#:]/)[0]

  return clean.trim()
}

/**
 * Get active subscription tier for user
 * @param {string} userId
 * @returns {Promise<string>} 'free' | 'pro' | 'master'
 */
export async function getUserPlan(userId) {
  if (!userId) return 'free'
  try {
    const { data, error } = await supabase
      .from('user_subscriptions')
      .select('plan')
      .eq('user_id', userId)
      .eq('status', 'active')
      .maybeSingle()

    if (error || !data) return 'free'
    return data.plan || 'free'
  } catch {
    return 'free'
  }
}

/**
 * Get current count of target companies for user
 * @param {string} userId
 * @returns {Promise<number>}
 */
export async function getCompanyCount(userId) {
  if (!userId) return 0
  try {
    const { count, error } = await supabase
      .from('target_companies')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (error || count === null) return 0
    return count
  } catch {
    return 0
  }
}

/**
 * Get target companies for a user
 * @param {string} userId
 * @param {Object} [options]
 * @param {string} [options.query] - Search query
 * @param {number} [options.priority] - Filter by priority (1-5)
 * @param {string} [options.source] - Filter by source
 * @returns {Promise<{ data: Array, error: Error | null }>}
 */
export async function getTargetCompanies(userId, options = {}) {
  if (!userId) return { data: [], error: new Error('User ID is required') }

  try {
    let query = supabase
      .from('target_companies')
      .select(`
        *,
        hiring_scores (score, reasons, computed_at)
      `)
      .eq('user_id', userId)
      .order('priority', { ascending: true })
      .order('created_at', { ascending: false })

    if (options.priority) {
      query = query.eq('priority', options.priority)
    }

    if (options.source) {
      query = query.eq('source', options.source)
    }

    if (options.query) {
      const q = options.query.trim().toLowerCase()
      query = query.or(`name.ilike.%${q}%,domain.ilike.%${q}%`)
    }

    const { data, error } = await query

    if (error) throw error

    // Flatten hiring_scores relation
    const formatted = (data || []).map(item => ({
      ...item,
      hiring_score: item.hiring_scores?.score ?? 0,
      hiring_reasons: item.hiring_scores?.reasons ?? [],
      hiring_scores: undefined,
    }))

    return { data: formatted, error: null }
  } catch (err) {
    console.error('[WatchlistService] getTargetCompanies error:', err)
    return { data: [], error: err }
  }
}

/**
 * Add a company to watchlist
 * Note: Careers URL is manually accepted in Phase 1 (no browser auto-guess)
 * @param {string} userId
 * @param {Object} companyData
 * @param {string} companyData.name
 * @param {string} [companyData.domain]
 * @param {string} [companyData.careers_url]
 * @param {string} [companyData.github_org]
 * @param {string} [companyData.source='manual']
 * @param {number} [companyData.priority=3]
 * @returns {Promise<{ data: Object | null, error: Error | null }>}
 */
export async function addCompany(userId, companyData = {}) {
  if (!userId) return { data: null, error: new Error('User ID is required') }
  if (!companyData.name || !companyData.name.trim()) {
    return { data: null, error: new Error('Company name is required') }
  }

  const normDomain = normalizeDomain(companyData.domain || companyData.name)

  // 1. Client-side UX pre-check for tier limits
  const plan = await getUserPlan(userId)
  const limit = TIER_LIMITS[plan] || 10
  const currentCount = await getCompanyCount(userId)

  if (currentCount >= limit) {
    const limitError = new Error(`Target company limit reached for tier ${plan} (limit: ${limit})`)
    limitError.code = 'P0001'
    return { data: null, error: limitError }
  }

  const payload = {
    user_id: userId,
    name: companyData.name.trim(),
    domain: normDomain || null,
    careers_url: companyData.careers_url ? companyData.careers_url.trim() : null,
    github_org: companyData.github_org ? companyData.github_org.trim() : null,
    source: companyData.source || 'manual',
    priority: Math.max(1, Math.min(5, parseInt(companyData.priority, 10) || 3)),
  }

  try {
    const { data, error } = await supabase
      .from('target_companies')
      .insert(payload)
      .select()
      .single()

    if (error) {
      // Friendly message for duplicate domains (unique_user_target_company_domain)
      if (error.code === '23505' || error.message?.includes('unique_user_target_company_domain')) {
        throw new Error(`Company with domain "${normDomain}" already exists in your watchlist.`)
      }
      // Friendly message for DB trigger tier limit error (P0001)
      if (error.code === 'P0001' || error.message?.includes('Target company limit reached')) {
        throw new Error(error.message || `Target company limit reached for tier ${plan} (limit: ${limit})`)
      }
      throw error
    }

    return { data, error: null }
  } catch (err) {
    console.error('[WatchlistService] addCompany error:', err)
    return { data: null, error: err }
  }
}

/**
 * Update an existing target company
 * @param {string} userId
 * @param {string} companyId
 * @param {Object} updates
 * @returns {Promise<{ data: Object | null, error: Error | null }>}
 */
export async function updateCompany(userId, companyId, updates = {}) {
  if (!userId || !companyId) return { data: null, error: new Error('User ID and Company ID are required') }

  const payload = { ...updates, updated_at: new Date().toISOString() }

  if (payload.domain) {
    payload.domain = normalizeDomain(payload.domain)
  }
  if (payload.priority) {
    payload.priority = Math.max(1, Math.min(5, parseInt(payload.priority, 10) || 3))
  }
  if (payload.careers_url) {
    payload.careers_url = payload.careers_url.trim()
  }

  try {
    const { data, error } = await supabase
      .from('target_companies')
      .update(payload)
      .eq('id', companyId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (err) {
    console.error('[WatchlistService] updateCompany error:', err)
    return { data: null, error: err }
  }
}

/**
 * Delete a company from watchlist
 * @param {string} userId
 * @param {string} companyId
 * @returns {Promise<{ success: boolean, error: Error | null }>}
 */
export async function deleteCompany(userId, companyId) {
  if (!userId || !companyId) return { success: false, error: new Error('User ID and Company ID are required') }

  try {
    const { error } = await supabase
      .from('target_companies')
      .delete()
      .eq('id', companyId)
      .eq('user_id', userId)

    if (error) throw error
    return { success: true, error: null }
  } catch (err) {
    console.error('[WatchlistService] deleteCompany error:', err)
    return { success: false, error: err }
  }
}

/**
 * Bulk add companies
 * @param {string} userId
 * @param {Array<Object>} companies
 * @param {string} [source='manual']
 * @returns {Promise<{ added: number, skipped: number, errors: Array }>}
 */
export async function bulkAddCompanies(userId, companies = [], source = 'manual') {
  if (!userId || !Array.isArray(companies)) {
    return { added: 0, skipped: 0, errors: ['Invalid input'] }
  }

  let added = 0
  let skipped = 0
  const errors = []

  // Deduplicate within the batch by domain
  const seenDomains = new Set()
  const uniqueBatch = []

  for (const item of companies) {
    if (!item || !item.name) continue
    const domain = normalizeDomain(item.domain || item.website || item.name)
    if (domain && seenDomains.has(domain)) {
      skipped++
      continue
    }
    if (domain) seenDomains.add(domain)

    uniqueBatch.push({
      ...item,
      domain,
      source: item.source || source,
    })
  }

  for (const comp of uniqueBatch) {
    const { data, error } = await addCompany(userId, comp)
    if (error) {
      errors.push({ name: comp.name, error: error.message })
      skipped++
    } else if (data) {
      added++
    }
  }

  return { added, skipped, errors }
}

/**
 * Import companies from Map Discovery businesses
 * @param {string} userId
 * @param {Array<Object>} businesses
 * @returns {Promise<{ added: number, skipped: number, errors: Array }>}
 */
export async function importFromMapDiscovery(userId, businesses = []) {
  const formatted = businesses.map(b => ({
    name: b.name || 'Unnamed Business',
    domain: normalizeDomain(b.website || b.domain || b.name),
    careers_url: null,
    source: 'map_discovery',
    priority: 3,
  }))

  return bulkAddCompanies(userId, formatted, 'map_discovery')
}

/**
 * Import companies from Saved or Applied jobs
 * @param {string} userId
 * @param {Array<Object>} jobs
 * @returns {Promise<{ added: number, skipped: number, errors: Array }>}
 */
export async function importFromJobs(userId, jobs = []) {
  const formatted = jobs.map(j => ({
    name: j.company || 'Unknown Company',
    domain: normalizeDomain(j.url || j.company),
    careers_url: j.url || null,
    source: 'job_board',
    priority: 3,
  }))

  return bulkAddCompanies(userId, formatted, 'job_board')
}

export default {
  normalizeDomain,
  getUserPlan,
  getCompanyCount,
  getTargetCompanies,
  addCompany,
  updateCompany,
  deleteCompany,
  bulkAddCompanies,
  importFromMapDiscovery,
  importFromJobs,
  TIER_LIMITS,
}
