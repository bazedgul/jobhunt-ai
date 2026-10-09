/**
 * Phase 4 network/warm-intro tier configuration.
 * Kept in one place so limits are easy to tune / feature-flag later.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4) + tier pattern.
 */

export const NETWORK_TIER_CONFIG = {
  free: {
    maxConnections: 1000,
    draftVariants: ['advice'],
    canImport: true,
  },
  pro: {
    maxConnections: 5000,
    draftVariants: ['advice', 'professional', 'casual'],
    canImport: true,
  },
  master: {
    maxConnections: Infinity,
    draftVariants: ['advice', 'professional', 'casual'],
    canImport: true,
  },
}

/**
 * Resolve config for a plan (defaults to free).
 * @param {string} plan
 * @returns {Object}
 */
export function getNetworkTierConfig(plan = 'free') {
  const key = String(plan || 'free').toLowerCase()
  return NETWORK_TIER_CONFIG[key] || NETWORK_TIER_CONFIG.free
}

export default {
  NETWORK_TIER_CONFIG,
  getNetworkTierConfig,
}
