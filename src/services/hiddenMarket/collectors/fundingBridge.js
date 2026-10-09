/**
 * Collector 5: Funding Bridge Collector
 * Bridges funding, growth, and leadership events from Feature #17 (Intent Prediction)
 * into standardized company_signals schema for the Hidden Job Market Engine.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
 */

import { generateDedupeKey } from './collectorUtils.js'

/**
 * Map Feature #17 signals into Hidden Market format
 * @param {Object} company
 * @param {string} company.id
 * @param {string} company.name
 * @param {string} [company.domain]
 * @param {Object} [config={}]
 * @param {Array} [config.intentEvents] - Direct intent events list for testing/in-memory bridge
 * @param {Object} [config.supabase] - Supabase client (service role) to fetch intent_signals
 * @returns {Promise<Array>}
 */
export async function collect(company, config = {}) {
  if (!company?.id) return []

  let events = []

  // 1. Fetch from provided array or query database
  if (Array.isArray(config.intentEvents)) {
    events = config.intentEvents
  } else if (config.supabase) {
    try {
      // Find matching company in intent_companies by domain or name
      const { data: intentComp } = await config.supabase
        .from('intent_companies')
        .select('id, name')
        .or(`domain.eq.${company.domain || ''},name.ilike.%${company.name}%`)
        .maybeSingle()

      if (intentComp?.id) {
        const { data: rawSignals } = await config.supabase
          .from('intent_signals')
          .select('*')
          .eq('company_id', intentComp.id)
          .order('detected_at', { ascending: false })
          .limit(10)

        events = rawSignals || []
      }
    } catch {
      events = []
    }
  }

  if (!events || events.length === 0) {
    return []
  }

  const signals = []

  for (const event of events) {
    const rawType = (event.signal_type || event.type || '').toLowerCase()
    const title = event.title || event.summary || event.description || ''
    const date = event.detected_at || event.created_at || new Date().toISOString()

    let mappedType = null
    let strength = 0.60

    if (rawType.includes('seed') || rawType.includes('series') || rawType.includes('funding')) {
      mappedType = 'funding'
      strength = 0.85
    } else if (rawType.includes('exec') || rawType.includes('leadership') || rawType.includes('hire')) {
      mappedType = 'exec_hire'
      strength = 0.70
    } else if (rawType.includes('expansion') || rawType.includes('growth') || rawType.includes('surge')) {
      mappedType = 'news_expansion'
      strength = 0.65
    }

    if (mappedType) {
      signals.push({
        type: mappedType,
        strength: typeof event.strength === 'number' && event.strength <= 1 ? event.strength : strength,
        summary: title || `Funding/Growth milestone reported for ${company.name}`,
        evidence_url: event.source_url || event.evidence_url || null,
        dedupe_key: generateDedupeKey(mappedType, company.id, date.slice(0, 10), title),
        detected_at: new Date(date).toISOString(),
      })
    }
  }

  return signals
}

export default {
  collect,
}
