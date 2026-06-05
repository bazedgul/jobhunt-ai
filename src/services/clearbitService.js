/**
 * Company Enrichment Service
 * Uses Apollo.io API for company data (free tier: 50/month)
 * Falls back to logo APIs and mock data
 */

const APOLLO_API_BASE = 'https://api.apollo.io/v1'
const CACHE_KEY_PREFIX = 'company_enrichment_'
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24 hours in milliseconds

/**
 * Get cached company data from localStorage
 * @param {string} domain - Company domain
 * @returns {Object|null} - Cached data or null if not found/expired
 */
export function getCachedCompany(domain) {
  if (!domain) return null

  try {
    const cacheKey = CACHE_KEY_PREFIX + domain.toLowerCase()
    const cached = localStorage.getItem(cacheKey)

    if (!cached) return null

    const { data, timestamp } = JSON.parse(cached)
    const now = Date.now()

    // Check if cache is expired
    if (now - timestamp > CACHE_DURATION) {
      localStorage.removeItem(cacheKey)
      return null
    }

    return data
  } catch (error) {
    console.error('Error reading Clearbit cache:', error)
    return null
  }
}

/**
 * Cache company data to localStorage
 * @param {string} domain - Company domain
 * @param {Object} data - Company data to cache
 */
export function cacheCompany(domain, data) {
  if (!domain || !data) return

  try {
    const cacheKey = CACHE_KEY_PREFIX + domain.toLowerCase()
    const cacheEntry = {
      data,
      timestamp: Date.now()
    }
    localStorage.setItem(cacheKey, JSON.stringify(cacheEntry))
  } catch (error) {
    console.error('Error caching Clearbit data:', error)
  }
}

/**
 * Extract domain from company name (best guess)
 * @param {string} companyName - Company name
 * @returns {string} - Guessed domain
 */
export function extractDomainFromCompany(companyName) {
  if (!companyName) return null

  // Clean company name
  let domain = companyName
    .toLowerCase()
    .trim()
    // Remove common suffixes
    .replace(/\s*(inc\.?|llc\.?|ltd\.?|corp\.?|corporation|company|co\.?|limited|gmbh|pvt\.?|private)$/gi, '')
    .trim()
    // Replace spaces and special chars with nothing
    .replace(/[\s&+,.'"-]+/g, '')
    // Remove non-alphanumeric
    .replace(/[^a-z0-9]/g, '')

  // Add .com
  return domain + '.com'
}

/**
 * Format employee count for display
 * @param {number} employees - Employee count
 * @param {string} employeesRange - Employee range string
 * @returns {string} - Formatted string
 */
function formatEmployeeCount(employees, employeesRange) {
  if (employees) {
    if (employees >= 1000) {
      return `${(employees / 1000).toFixed(1)}k employees`
    }
    return `${employees} employees`
  }
  if (employeesRange) {
    return employeesRange + ' employees'
  }
  return 'Unknown size'
}

/**
 * Format funding for display
 * @param {number} raised - Amount raised
 * @returns {string} - Formatted funding string
 */
function formatFunding(raised) {
  if (!raised) return null

  if (raised >= 1000000000) {
    return `$${(raised / 1000000000).toFixed(1)}B raised`
  }
  if (raised >= 1000000) {
    return `$${(raised / 1000000).toFixed(0)}M raised`
  }
  if (raised >= 1000) {
    return `$${(raised / 1000).toFixed(0)}K raised`
  }
  return `$${raised} raised`
}

/**
 * Get company logo URL
 * Tries multiple free sources
 * @param {string} domain - Company domain
 * @returns {string|null} - Logo URL or null
 */
function getLogoUrl(domain) {
  if (!domain) return null
  // Use Clearbit's logo API (still free) or Google's favicon service
  return `https://logo.clearbit.com/${domain}`
}

/**
 * Enrich company data using Apollo.io API
 * @param {string} domain - Company domain (e.g., stripe.com)
 * @param {string} apiKey - Apollo API key (optional, uses env if not provided)
 * @returns {Promise<Object>} - Enriched company data
 */
export async function enrichCompany(domain, apiKey = null) {
  if (!domain) {
    return { success: false, error: 'No domain provided', data: null }
  }

  // Clean domain
  const cleanDomain = domain.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]

  // Check cache first
  const cached = getCachedCompany(cleanDomain)
  if (cached) {
    return { success: true, data: cached, fromCache: true }
  }

  // Get API key - use Apollo.io
  const key = apiKey || import.meta.env.VITE_APOLLO_API_KEY

  if (!key) {
    return { success: false, error: 'Apollo API key not configured', data: null }
  }

  try {
    const response = await fetch(`${APOLLO_API_BASE}/organizations/enrich`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
      },
      body: JSON.stringify({
        api_key: key,
        domain: cleanDomain,
      }),
    })

    if (!response.ok) {
      if (response.status === 401) {
        return { success: false, error: 'Invalid Apollo API key', data: null }
      }
      if (response.status === 404) {
        return { success: false, error: 'Company not found', data: null }
      }
      if (response.status === 429) {
        return { success: false, error: 'Apollo rate limit reached', data: null }
      }
      return { success: false, error: `Apollo API error: ${response.status}`, data: null }
    }

    const data = await response.json()
    const org = data.organization

    if (!org) {
      return { success: false, error: 'Company not found in Apollo', data: null }
    }

    // Transform Apollo response to our format
    const enrichedData = {
      // Basic info
      name: org.name || cleanDomain,
      domain: org.primary_domain || cleanDomain,
      logo: org.logo_url || getLogoUrl(cleanDomain),
      description: org.short_description || org.seo_description || null,

      // Industry & category
      industry: org.industry || null,
      sector: org.industry || null,
      subIndustry: org.subindustry || null,
      tags: org.keywords || [],

      // Size & metrics
      employees: org.estimated_num_employees || null,
      employeesRange: org.employee_count_range || null,
      employeeCount: formatEmployeeCount(org.estimated_num_employees, org.employee_count_range),
      raised: org.total_funding || null,
      fundingFormatted: formatFunding(org.total_funding),
      annualRevenue: org.annual_revenue || null,
      estimatedAnnualRevenue: org.estimated_annual_revenue || null,

      // Location
      location: [org.city, org.state, org.country].filter(Boolean).join(', ') || null,
      city: org.city || null,
      state: org.state || null,
      country: org.country || null,
      countryCode: org.country_code || null,

      // Tech stack
      techStack: org.technologies || [],

      // Social & links
      linkedinUrl: org.linkedin_url || null,
      twitterUrl: org.twitter_url || null,
      facebookUrl: org.facebook_url || null,
      crunchbaseUrl: org.crunchbase_url || null,
      websiteUrl: org.website_url || `https://${cleanDomain}`,

      // Company info
      founded: org.founded_year || null,
      type: org.ownership_type || null, // private, public, etc.
      legalName: org.legal_name || null,

      // Phone
      phone: org.phone || null,

      // Extra Apollo fields
      alexaRanking: org.alexa_ranking || null,
      fundingStage: org.latest_funding_stage || null,
      fundingRoundDate: org.latest_funding_round_date || null,

      // Raw data for debugging
      _raw: org,
      _source: 'apollo',
      _fetchedAt: new Date().toISOString(),
    }

    // Cache the result
    cacheCompany(cleanDomain, enrichedData)

    return { success: true, data: enrichedData, fromCache: false }

  } catch (error) {
    console.error('Apollo enrichment error:', error)
    return { success: false, error: error.message || 'Failed to fetch company data', data: null }
  }
}

/**
 * Check if company has cached Clearbit data
 * @param {string} domain - Company domain
 * @returns {boolean} - True if cached data exists
 */
export function hasEnrichedData(domain) {
  return getCachedCompany(domain) !== null
}

/**
 * Clear all Clearbit cache
 */
export function clearCache() {
  try {
    const keysToRemove = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(CACHE_KEY_PREFIX)) {
        keysToRemove.push(key)
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key))
  } catch (error) {
    console.error('Error clearing Clearbit cache:', error)
  }
}

export default {
  enrichCompany,
  extractDomainFromCompany,
  getCachedCompany,
  cacheCompany,
  hasEnrichedData,
  clearCache,
}
