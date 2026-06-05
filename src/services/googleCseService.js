/**
 * Google Custom Search Engine (CSE) Service
 * Search for business contact pages, emails, social profiles
 *
 * Features this API powers:
 * - Map Discovery: Find contact pages
 * - Email Finding: Search for business emails
 * - Social Discovery: Find social media profiles
 *
 * API Docs: https://developers.google.com/custom-search/v1/overview
 */

const GOOGLE_CSE_API_KEY = import.meta.env.VITE_GOOGLE_CSE_API_KEY
const GOOGLE_CSE_ENGINE_ID = import.meta.env.VITE_GOOGLE_CSE_ENGINE_ID
const GOOGLE_CSE_URL = 'https://www.googleapis.com/customsearch/v1'

// API Status tracking
export const API_STATUS = {
  UNKNOWN: 'unknown',
  WORKING: 'working',
  ERROR: 'error',
  RATE_LIMITED: 'rate_limited',
  INVALID_KEY: 'invalid_key',
  QUOTA_EXCEEDED: 'quota_exceeded',
}

let currentStatus = API_STATUS.UNKNOWN
let lastError = null
let requestCount = 0

// =====================================================
// STATUS HELPERS
// =====================================================

export function getGoogleCseStatus() {
  return {
    status: currentStatus,
    lastError,
    requestCount,
    isConfigured: !!(GOOGLE_CSE_API_KEY && GOOGLE_CSE_ENGINE_ID),
  }
}

export function isGoogleCseAvailable() {
  return !!(GOOGLE_CSE_API_KEY && GOOGLE_CSE_ENGINE_ID)
}

function updateStatus(status, error = null) {
  currentStatus = status
  lastError = error
  console.log(`[GoogleCSE] Status: ${status}${error ? ` - ${error}` : ''}`)
}

// =====================================================
// SEARCH FUNCTIONS
// =====================================================

/**
 * Search using Google Custom Search
 * @param {string} query - Search query
 * @param {Object} options - Search options
 * @returns {Promise<Object>} - Search results
 */
export async function search(query, options = {}) {
  const {
    num = 10, // Results per page (1-10)
    start = 1, // Start index
    siteSearch = null, // Limit to specific site
    exactTerms = null, // Exact phrase
  } = options

  if (!isGoogleCseAvailable()) {
    return { success: false, error: 'Google CSE not configured', status: API_STATUS.INVALID_KEY }
  }

  requestCount++

  try {
    const params = new URLSearchParams({
      key: GOOGLE_CSE_API_KEY,
      cx: GOOGLE_CSE_ENGINE_ID,
      q: query,
      num: num.toString(),
      start: start.toString(),
    })

    if (siteSearch) params.append('siteSearch', siteSearch)
    if (exactTerms) params.append('exactTerms', exactTerms)

    const response = await fetch(`${GOOGLE_CSE_URL}?${params.toString()}`)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))

      if (response.status === 401 || response.status === 403) {
        updateStatus(API_STATUS.INVALID_KEY, 'Invalid API key')
        return { success: false, error: 'Invalid Google CSE API key', status: API_STATUS.INVALID_KEY }
      }

      if (response.status === 429) {
        updateStatus(API_STATUS.QUOTA_EXCEEDED, 'Quota exceeded')
        return { success: false, error: 'Google CSE quota exceeded', status: API_STATUS.QUOTA_EXCEEDED }
      }

      updateStatus(API_STATUS.ERROR, `Request failed: ${response.status}`)
      return {
        success: false,
        error: errorData.error?.message || `Google CSE error: ${response.status}`,
        status: API_STATUS.ERROR
      }
    }

    const data = await response.json()
    updateStatus(API_STATUS.WORKING)

    return {
      success: true,
      results: data.items || [],
      totalResults: data.searchInformation?.totalResults || 0,
      status: API_STATUS.WORKING,
    }
  } catch (error) {
    updateStatus(API_STATUS.ERROR, error.message)
    return { success: false, error: error.message, status: API_STATUS.ERROR }
  }
}

/**
 * Search for business contact page
 * @param {string} businessName - Business name
 * @param {string} location - Business location
 * @returns {Promise<Object>} - Contact info found
 */
export async function searchContactPage(businessName, location = '') {
  const query = `"${businessName}" ${location} contact email phone`

  console.log(`[GoogleCSE] Searching: ${query}`)

  const result = await search(query, { num: 10 })

  if (!result.success) {
    return result
  }

  // Extract contact info from results
  const contacts = extractContactsFromResults(result.results)

  return {
    success: true,
    query,
    results: result.results,
    contacts,
    status: API_STATUS.WORKING,
  }
}

/**
 * Search for business emails on their website
 * @param {string} domain - Business website domain
 * @returns {Promise<Object>} - Emails found
 */
export async function searchSiteEmails(domain) {
  // Clean domain
  const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]

  const query = `site:${cleanDomain} email OR contact OR "@${cleanDomain}"`

  console.log(`[GoogleCSE] Site email search: ${query}`)

  const result = await search(query, { num: 10 })

  if (!result.success) {
    return result
  }

  // Extract emails
  const emails = extractEmailsFromResults(result.results, cleanDomain)

  return {
    success: true,
    domain: cleanDomain,
    emails,
    results: result.results,
    status: API_STATUS.WORKING,
  }
}

/**
 * Search for business social media profiles
 * @param {string} businessName - Business name
 * @param {string} location - Business location
 * @returns {Promise<Object>} - Social profiles found
 */
export async function searchSocialProfiles(businessName, location = '') {
  const queries = [
    `site:facebook.com "${businessName}" ${location}`,
    `site:instagram.com "${businessName}" ${location}`,
    `site:linkedin.com/company "${businessName}"`,
  ]

  console.log(`[GoogleCSE] Social search: ${businessName}`)

  const social = {}

  for (const query of queries) {
    const result = await search(query, { num: 3 })

    if (result.success && result.results.length > 0) {
      const url = result.results[0].link

      if (url.includes('facebook.com')) social.facebook = url
      else if (url.includes('instagram.com')) social.instagram = url
      else if (url.includes('linkedin.com')) social.linkedin = url
    }

    // Small delay to avoid rate limiting
    await new Promise(r => setTimeout(r, 200))
  }

  return {
    success: true,
    social,
    status: API_STATUS.WORKING,
  }
}

// =====================================================
// EXTRACTION HELPERS
// =====================================================

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
const PHONE_REGEX = /(?:\+?[\d\s\-\(\)]{10,})/g

/**
 * Extract contact info from search results
 */
function extractContactsFromResults(results) {
  const emails = new Set()
  const phones = new Set()
  const socialLinks = {}

  const invalidEmails = ['example.com', 'domain.com', 'email.com', 'test.com', 'wix.com', 'google.com', 'gstatic.com']

  for (const result of results) {
    const text = `${result.title || ''} ${result.snippet || ''} ${result.link || ''}`

    // Extract emails
    const emailMatches = text.match(EMAIL_REGEX) || []
    for (const email of emailMatches) {
      const emailLower = email.toLowerCase()
      if (!invalidEmails.some(inv => emailLower.includes(inv))) {
        if (!emailLower.includes('noreply') && !emailLower.includes('no-reply')) {
          emails.add(emailLower)
        }
      }
    }

    // Extract phones from snippet
    const phoneMatches = text.match(PHONE_REGEX) || []
    for (const phone of phoneMatches) {
      const cleaned = phone.replace(/\s/g, '')
      if (cleaned.length >= 10 && cleaned.length <= 15) {
        phones.add(cleaned)
      }
    }

    // Capture social links
    const url = result.link || ''
    if (url.includes('facebook.com') && !socialLinks.facebook) socialLinks.facebook = url
    if (url.includes('instagram.com') && !socialLinks.instagram) socialLinks.instagram = url
    if (url.includes('linkedin.com') && !socialLinks.linkedin) socialLinks.linkedin = url
    if ((url.includes('twitter.com') || url.includes('x.com')) && !socialLinks.twitter) socialLinks.twitter = url
  }

  return {
    emails: Array.from(emails),
    phones: Array.from(phones),
    social: socialLinks,
  }
}

/**
 * Extract emails from search results
 */
function extractEmailsFromResults(results, preferDomain = null) {
  const emails = new Set()
  const invalidEmails = ['example.com', 'domain.com', 'email.com', 'test.com', 'wix.com', 'sentry.io', 'google.com']

  for (const result of results) {
    const text = `${result.title || ''} ${result.snippet || ''}`
    const emailMatches = text.match(EMAIL_REGEX) || []

    for (const email of emailMatches) {
      const emailLower = email.toLowerCase()

      // Skip invalid
      if (invalidEmails.some(inv => emailLower.includes(inv))) continue
      if (emailLower.includes('noreply') || emailLower.includes('no-reply')) continue

      // Prefer emails from the business domain
      if (preferDomain && emailLower.includes(preferDomain)) {
        emails.add(emailLower)
      } else if (!preferDomain) {
        emails.add(emailLower)
      }
    }
  }

  return Array.from(emails)
}

// =====================================================
// TEST CONNECTION
// =====================================================

export async function testConnection() {
  if (!isGoogleCseAvailable()) {
    return { success: false, error: 'Google CSE not configured', status: API_STATUS.INVALID_KEY }
  }

  const result = await search('test', { num: 1 })

  if (result.success) {
    return { success: true, message: 'Google CSE connection successful', status: API_STATUS.WORKING }
  }

  return { success: false, error: result.error, status: result.status }
}

// =====================================================
// EXPORT
// =====================================================

export default {
  search,
  searchContactPage,
  searchSiteEmails,
  searchSocialProfiles,
  getGoogleCseStatus,
  isGoogleCseAvailable,
  testConnection,
  API_STATUS,
}
