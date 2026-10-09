/**
 * AI Provider Daily Budget Guard
 * Tracks daily requests per provider and halts/skips a provider once it reaches ~80% of its daily quota
 */

import { supabase } from '../supabase.js'

// Estimated daily limits for free tiers
export const PROVIDER_DAILY_LIMITS = {
  groq: 8000,
  cerebras: 4000,
  gemini: 800,
  sambanova: 1600,
  deepseek: 1000,
  cohere: 160,
  openrouter: 35,
  together: 80,
  fireworks: 800,
  kimi: 400,
  huggingface: 80,
}

const BUDGET_SAFETY_MARGIN = 0.80 // Stop at 80% of daily limit

function getTodayKey() {
  return new Date().toISOString().split('T')[0]
}

/**
 * Check if a provider has reached its 80% daily safety cap
 * @param {string} providerId
 * @returns {boolean}
 */
export function isOverDailyBudget(providerId) {
  const limit = PROVIDER_DAILY_LIMITS[providerId] || 1000
  const maxAllowed = Math.floor(limit * BUDGET_SAFETY_MARGIN)
  const currentCount = getLocalDailyCount(providerId)

  if (currentCount >= maxAllowed) {
    console.warn(`[BudgetGuard] Provider "${providerId}" reached 80% limit (${currentCount}/${limit}). Skipping to fallback.`)
    return true
  }

  return false
}

/**
 * Record a request to a provider
 * @param {string} providerId
 * @param {number} [tokens=0]
 * @param {string} [userId=null]
 */
export async function recordProviderUsage(providerId, tokens = 0, userId = null) {
  incrementLocalDailyCount(providerId)

  if (supabase && userId) {
    const today = getTodayKey()
    try {
      // Upsert into Supabase provider_usage table
      await supabase.rpc('increment_provider_usage', {
        p_provider: providerId,
        p_user_id: userId,
        p_usage_date: today,
        p_tokens: tokens,
      }).catch(async () => {
        // Fallback standard insert/update if RPC does not exist
        const { data } = await supabase
          .from('provider_usage')
          .select('id, request_count, token_count')
          .eq('provider', providerId)
          .eq('usage_date', today)
          .eq('user_id', userId)
          .maybeSingle()

        if (data) {
          await supabase
            .from('provider_usage')
            .update({
              request_count: (data.request_count || 0) + 1,
              token_count: (data.token_count || 0) + tokens,
              updated_at: new Date().toISOString(),
            })
            .eq('id', data.id)
        } else {
          await supabase.from('provider_usage').insert({
            user_id: userId,
            provider: providerId,
            usage_date: today,
            request_count: 1,
            token_count: tokens,
          })
        }
      })
    } catch (e) {
      // Best effort; never fail the user request due to usage tracking
    }
  }
}

/**
 * Local storage tracking helpers
 */
function getLocalDailyCount(providerId) {
  try {
    const today = getTodayKey()
    const storageKey = `ai_budget_${today}_${providerId}`
    return parseInt(localStorage.getItem(storageKey) || '0', 10)
  } catch {
    return 0
  }
}

function incrementLocalDailyCount(providerId) {
  try {
    const today = getTodayKey()
    const storageKey = `ai_budget_${today}_${providerId}`
    const current = parseInt(localStorage.getItem(storageKey) || '0', 10)
    localStorage.setItem(storageKey, String(current + 1))
  } catch {
    // Ignore storage issues in test/restricted environments
  }
}

export default {
  isOverDailyBudget,
  recordProviderUsage,
  PROVIDER_DAILY_LIMITS,
}
