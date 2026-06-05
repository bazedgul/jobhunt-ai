/**
 * Tavily API Service
 * Web Research - Deep search for business info, contact pages, emails
 *
 * Features this API powers:
 * - Map Discovery: Find contact info from web
 * - Business Research: Company details
 * - Email Finding: Search for business emails
 *
 * API Docs: https://docs.tavily.com/
 */

const TAVILY_API_KEY = import.meta.env.VITE_TAVILY_API_KEY
const TAVILY_API_URL = 'https://api.tavily.com/search'

// API Status tracking
export const API_STATUS = {
  UNKNOWN: 'unknown',
  WORKING: 'working',
  ERROR: 'error',
  RATE_LIMITED: 'rate_limited',
  INVALID_KEY: 'invalid_key',
}

let currentStatus = API_STATUS.UNKNOWN
let lastError = null
let requestCount = 0

// =====================================================
// STATUS HELPERS
// =====================================================

export function getTavilyStatus() {
  return {
    status: currentStatus,
    lastError,
    requestCount,
    isConfigured: !!TAVILY_API_KEY,
  }
}

export function isTavilyAvailable() {
  return !!TAVILY_API_KEY
}

function updateStatus(status, error = null) {
  currentStatus = status
  lastError = error
  console.log(`[Tavily] Status: ${status}${error ? ` - ${error}` : ''}`)
}

// =====================================================
// SEARCH FUNCTIONS
// =====================================================

/**
 * Search the web using Tavily
 * @param {string} query - Search query
 * @param {Object} options - Search options
 * @returns {Promise<Object>} - Search results
 */
export async function search(query, options = {}) {
  const {
    searchDepth = 'basic', // 'basic' or 'advanced'
    maxResults = 5,
    includeAnswer = true,
    includeRawContent = false,
  } = options

  if (!isTavilyAvailable()) {
    return { success: false, error: 'Tavily API key not configured', status: API_STATUS.INVALID_KEY }
  }

  requestCount++

  try {
    const response = await fetch(TAVILY_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_key: TAVILY_API_KEY,
        query,
        search_depth: searchDepth,
        max_results: maxResults,
        include_answer: includeAnswer,
        include_raw_content: includeRawContent,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()

      if (response.status === 401 || response.status === 403) {
        updateStatus(API_STATUS.INVALID_KEY, 'Invalid API key')
        return { success: false, error: 'Invalid Tavily API key', status: API_STATUS.INVALID_KEY }
      }

      if (response.status === 429) {
        updateStatus(API_STATUS.RATE_LIMITED, 'Rate limited')
        return { success: false, error: 'Tavily rate limited', status: API_STATUS.RATE_LIMITED }
      }

      updateStatus(API_STATUS.ERROR, `Request failed: ${response.status}`)
      return { success: false, error: `Tavily error: ${response.status} - ${errorText}`, status: API_STATUS.ERROR }
    }

    const data = await response.json()
    updateStatus(API_STATUS.WORKING)

    return {
      success: true,
      answer: data.answer,
      results: data.results || [],
      status: API_STATUS.WORKING,
    }
  } catch (error) {
    updateStatus(API_STATUS.ERROR, error.message)
    return { success: false, error: error.message, status: API_STATUS.ERROR }
  }
}

/**
 * Search for business contact info
 * @param {string} businessName - Business name
 * @param {string} location - Business location
 * @returns {Promise<Object>} - Contact info found
 */
export async function searchBusinessContact(businessName, location = '') {
  const query = `"${businessName}" ${location} contact email phone owner`

  console.log(`[Tavily] Searching: ${query}`)

  const result = await search(query, {
    searchDepth: 'advanced',
    maxResults: 10,
    includeAnswer: true,
  })

  if (!result.success) {
    return result
  }

  // Extract contact info from results
  const contacts = extractContactsFromResults(result.results)

  return {
    success: true,
    query,
    answer: result.answer,
    results: result.results,
    contacts,
    status: API_STATUS.WORKING,
  }
}

/**
 * Search for business emails specifically
 * @param {string} businessName - Business name
 * @param {string} domain - Business website domain (optional)
 * @returns {Promise<Object>} - Emails found
 */
export async function searchBusinessEmails(businessName, domain = '') {
  let query = `"${businessName}" email contact`
  if (domain) {
    query = `site:${domain} email OR contact OR "@${domain}"`
  }

  console.log(`[Tavily] Email search: ${query}`)

  const result = await search(query, {
    searchDepth: 'advanced',
    maxResults: 10,
  })

  if (!result.success) {
    return result
  }

  // Extract emails from results
  const emails = extractEmailsFromResults(result.results)

  return {
    success: true,
    emails,
    results: result.results,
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

  const invalidEmails = ['example.com', 'domain.com', 'email.com', 'test.com', 'wix.com', 'google.com']

  for (const result of results) {
    const text = `${result.title || ''} ${result.content || ''} ${result.url || ''}`

    // Extract emails
    const emailMatches = text.match(EMAIL_REGEX) || []
    for (const email of emailMatches) {
      const emailLower = email.toLowerCase()
      if (!invalidEmails.some(inv => emailLower.includes(inv))) {
        emails.add(emailLower)
      }
    }

    // Extract phones
    const phoneMatches = text.match(PHONE_REGEX) || []
    for (const phone of phoneMatches) {
      const cleaned = phone.replace(/\s/g, '')
      if (cleaned.length >= 10 && cleaned.length <= 15) {
        phones.add(cleaned)
      }
    }

    // Extract social links
    const url = result.url || ''
    if (url.includes('facebook.com')) socialLinks.facebook = url
    if (url.includes('instagram.com')) socialLinks.instagram = url
    if (url.includes('linkedin.com')) socialLinks.linkedin = url
    if (url.includes('twitter.com') || url.includes('x.com')) socialLinks.twitter = url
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
function extractEmailsFromResults(results) {
  const emails = new Set()
  const invalidEmails = ['example.com', 'domain.com', 'email.com', 'test.com', 'wix.com', 'sentry.io', 'google.com']

  for (const result of results) {
    const text = `${result.title || ''} ${result.content || ''}`
    const emailMatches = text.match(EMAIL_REGEX) || []

    for (const email of emailMatches) {
      const emailLower = email.toLowerCase()
      if (!invalidEmails.some(inv => emailLower.includes(inv))) {
        if (!emailLower.includes('noreply') && !emailLower.includes('no-reply')) {
          emails.add(emailLower)
        }
      }
    }
  }

  return Array.from(emails)
}

// =====================================================
// TEST CONNECTION
// =====================================================

export async function testConnection() {
  if (!isTavilyAvailable()) {
    return { success: false, error: 'Tavily API key not configured', status: API_STATUS.INVALID_KEY }
  }

  const result = await search('test query', { maxResults: 1 })

  if (result.success) {
    return { success: true, message: 'Tavily connection successful', status: API_STATUS.WORKING }
  }

  return { success: false, error: result.error, status: result.status }
}

// =====================================================
// EXPORT
// =====================================================

export default {
  search,
  searchBusinessContact,
  searchBusinessEmails,
  getTavilyStatus,
  isTavilyAvailable,
  testConnection,
  API_STATUS,
}
