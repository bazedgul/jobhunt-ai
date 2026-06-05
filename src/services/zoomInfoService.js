/**
 * ZoomInfo API Service
 * B2B Contact Data - Verified emails, direct phone numbers, decision makers
 *
 * Features this API powers:
 * - Map Discovery: Enrich business contacts
 * - Contact Enricher: Get verified emails/phones
 * - Business Analyzer: Company data enrichment
 *
 * API Status: ORG API - Usage tracked
 */

// =====================================================
// CONFIG
// =====================================================

const ZOOMINFO_CLIENT_ID = import.meta.env.VITE_ZOOMINFO_CLIENT_ID
const ZOOMINFO_CLIENT_SECRET = import.meta.env.VITE_ZOOMINFO_CLIENT_SECRET
const ZOOMINFO_AUTH_URL = 'https://api.zoominfo.com/authenticate'
const ZOOMINFO_API_BASE = 'https://api.zoominfo.com'

// Cache for access token
let accessToken = null
let tokenExpiry = null

// API Status tracking
export const API_STATUS = {
  UNKNOWN: 'unknown',
  WORKING: 'working',
  ERROR: 'error',
  RATE_LIMITED: 'rate_limited',
  INVALID_CREDENTIALS: 'invalid_credentials',
  QUOTA_EXCEEDED: 'quota_exceeded',
}

let currentStatus = API_STATUS.UNKNOWN
let lastError = null
let requestCount = 0
let lastRequestTime = null

// =====================================================
// STATUS HELPERS
// =====================================================

/**
 * Get current API status
 */
export function getZoomInfoStatus() {
  return {
    status: currentStatus,
    lastError,
    requestCount,
    lastRequestTime,
    isConfigured: !!(ZOOMINFO_CLIENT_ID && ZOOMINFO_CLIENT_SECRET),
    hasValidToken: !!(accessToken && tokenExpiry && Date.now() < tokenExpiry),
  }
}

/**
 * Check if ZoomInfo is available
 */
export function isZoomInfoAvailable() {
  return !!(ZOOMINFO_CLIENT_ID && ZOOMINFO_CLIENT_SECRET)
}

/**
 * Update status
 */
function updateStatus(status, error = null) {
  currentStatus = status
  lastError = error
  lastRequestTime = new Date().toISOString()

  // Log for debugging
  console.log(`[ZoomInfo] Status: ${status}${error ? ` - ${error}` : ''}`)
}

// =====================================================
// AUTHENTICATION
// =====================================================

/**
 * Get access token (with caching)
 */
async function getAccessToken() {
  // Return cached token if valid
  if (accessToken && tokenExpiry && Date.now() < tokenExpiry) {
    return accessToken
  }

  if (!ZOOMINFO_CLIENT_ID || !ZOOMINFO_CLIENT_SECRET) {
    updateStatus(API_STATUS.INVALID_CREDENTIALS, 'Missing ZoomInfo credentials')
    throw new Error('ZoomInfo credentials not configured')
  }

  try {
    const response = await fetch(ZOOMINFO_AUTH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: ZOOMINFO_CLIENT_ID,
        password: ZOOMINFO_CLIENT_SECRET,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()

      if (response.status === 401 || response.status === 403) {
        updateStatus(API_STATUS.INVALID_CREDENTIALS, 'Invalid credentials')
        throw new Error('ZoomInfo: Invalid credentials')
      }

      if (response.status === 429) {
        updateStatus(API_STATUS.RATE_LIMITED, 'Rate limited')
        throw new Error('ZoomInfo: Rate limited')
      }

      updateStatus(API_STATUS.ERROR, `Auth failed: ${response.status}`)
      throw new Error(`ZoomInfo auth failed: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    accessToken = data.jwt
    // Token typically valid for 1 hour, we'll refresh at 50 minutes
    tokenExpiry = Date.now() + (50 * 60 * 1000)

    updateStatus(API_STATUS.WORKING)
    return accessToken
  } catch (error) {
    if (!error.message.includes('ZoomInfo')) {
      updateStatus(API_STATUS.ERROR, error.message)
    }
    throw error
  }
}

// =====================================================
// API REQUESTS
// =====================================================

/**
 * Make authenticated request to ZoomInfo
 */
async function zoomInfoRequest(endpoint, body = null, method = 'POST') {
  const token = await getAccessToken()
  requestCount++

  try {
    const options = {
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }

    if (body && method !== 'GET') {
      options.body = JSON.stringify(body)
    }

    const response = await fetch(`${ZOOMINFO_API_BASE}${endpoint}`, options)

    if (!response.ok) {
      const errorText = await response.text()

      if (response.status === 401) {
        // Token expired, clear and retry
        accessToken = null
        tokenExpiry = null
        updateStatus(API_STATUS.ERROR, 'Token expired')
        throw new Error('ZoomInfo: Token expired, please retry')
      }

      if (response.status === 429) {
        updateStatus(API_STATUS.RATE_LIMITED, 'Rate limited')
        throw new Error('ZoomInfo: Rate limited - try again later')
      }

      if (response.status === 402 || response.status === 403) {
        updateStatus(API_STATUS.QUOTA_EXCEEDED, 'Quota exceeded or forbidden')
        throw new Error('ZoomInfo: Quota exceeded or access forbidden')
      }

      updateStatus(API_STATUS.ERROR, `Request failed: ${response.status}`)
      throw new Error(`ZoomInfo request failed: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    updateStatus(API_STATUS.WORKING)
    return data
  } catch (error) {
    if (!error.message.includes('ZoomInfo')) {
      updateStatus(API_STATUS.ERROR, error.message)
    }
    throw error
  }
}

// =====================================================
// COMPANY SEARCH & ENRICHMENT
// =====================================================

/**
 * Search for a company by name
 * @param {string} companyName - Company name to search
 * @param {Object} options - Search options
 * @returns {Promise<Object>} - Company data with contacts
 */
export async function searchCompany(companyName, options = {}) {
  const { city, country, limit = 5 } = options

  if (!isZoomInfoAvailable()) {
    return { success: false, error: 'ZoomInfo not configured', status: API_STATUS.INVALID_CREDENTIALS }
  }

  try {
    const searchParams = {
      companyName: companyName,
      rpp: limit, // Results per page
    }

    if (city) searchParams.city = city
    if (country) searchParams.country = country

    const data = await zoomInfoRequest('/search/company', searchParams)

    return {
      success: true,
      companies: data.data || [],
      totalResults: data.totalResults || 0,
      status: API_STATUS.WORKING,
    }
  } catch (error) {
    return {
      success: false,
      error: error.message,
      status: currentStatus,
    }
  }
}

/**
 * Get company details by ZoomInfo company ID
 * @param {string} companyId - ZoomInfo company ID
 * @returns {Promise<Object>} - Detailed company info
 */
export async function getCompanyDetails(companyId) {
  if (!isZoomInfoAvailable()) {
    return { success: false, error: 'ZoomInfo not configured', status: API_STATUS.INVALID_CREDENTIALS }
  }

  try {
    const data = await zoomInfoRequest('/enrich/company', {
      companyId: companyId,
    })

    return {
      success: true,
      company: data.data?.[0] || null,
      status: API_STATUS.WORKING,
    }
  } catch (error) {
    return {
      success: false,
      error: error.message,
      status: currentStatus,
    }
  }
}

// =====================================================
// CONTACT SEARCH & ENRICHMENT
// =====================================================

/**
 * Search for contacts at a company
 * @param {string} companyName - Company name
 * @param {Object} options - Search options (titles, seniority, etc)
 * @returns {Promise<Object>} - Contacts with emails and phones
 */
export async function searchContacts(companyName, options = {}) {
  const {
    jobTitles = ['Owner', 'CEO', 'Founder', 'Manager', 'Director'],
    limit = 10,
    city,
    country,
  } = options

  if (!isZoomInfoAvailable()) {
    return { success: false, error: 'ZoomInfo not configured', status: API_STATUS.INVALID_CREDENTIALS }
  }

  try {
    const searchParams = {
      companyName: companyName,
      jobTitle: jobTitles,
      rpp: limit,
    }

    if (city) searchParams.city = city
    if (country) searchParams.country = country

    const data = await zoomInfoRequest('/search/contact', searchParams)

    // Extract contacts with verified info
    const contacts = (data.data || []).map(contact => ({
      id: contact.id,
      firstName: contact.firstName,
      lastName: contact.lastName,
      fullName: `${contact.firstName || ''} ${contact.lastName || ''}`.trim(),
      email: contact.email,
      emailVerified: contact.emailVerificationStatus === 'Verified',
      phone: contact.phone,
      directPhone: contact.directPhoneNumber,
      mobilePhone: contact.mobilePhone,
      jobTitle: contact.jobTitle,
      department: contact.managementLevel,
      linkedin: contact.linkedInUrl,
      company: contact.companyName,
      companyId: contact.companyId,
    }))

    return {
      success: true,
      contacts,
      totalResults: data.totalResults || 0,
      status: API_STATUS.WORKING,
    }
  } catch (error) {
    return {
      success: false,
      error: error.message,
      status: currentStatus,
    }
  }
}

/**
 * Enrich a contact by email
 * @param {string} email - Email to enrich
 * @returns {Promise<Object>} - Enriched contact data
 */
export async function enrichContactByEmail(email) {
  if (!isZoomInfoAvailable()) {
    return { success: false, error: 'ZoomInfo not configured', status: API_STATUS.INVALID_CREDENTIALS }
  }

  try {
    const data = await zoomInfoRequest('/enrich/contact', {
      emailAddress: email,
    })

    const contact = data.data?.[0]
    if (!contact) {
      return { success: false, error: 'No contact found', status: API_STATUS.WORKING }
    }

    return {
      success: true,
      contact: {
        id: contact.id,
        firstName: contact.firstName,
        lastName: contact.lastName,
        fullName: `${contact.firstName || ''} ${contact.lastName || ''}`.trim(),
        email: contact.email,
        emailVerified: contact.emailVerificationStatus === 'Verified',
        phone: contact.phone,
        directPhone: contact.directPhoneNumber,
        mobilePhone: contact.mobilePhone,
        jobTitle: contact.jobTitle,
        linkedin: contact.linkedInUrl,
        company: contact.companyName,
      },
      status: API_STATUS.WORKING,
    }
  } catch (error) {
    return {
      success: false,
      error: error.message,
      status: currentStatus,
    }
  }
}

// =====================================================
// MAP DISCOVERY INTEGRATION
// =====================================================

/**
 * Enrich a business from Map Discovery with ZoomInfo data
 * @param {Object} business - Business object from Map Discovery
 * @returns {Promise<Object>} - Enriched business data
 */
export async function enrichMapBusiness(business) {
  if (!isZoomInfoAvailable()) {
    return {
      success: false,
      error: 'ZoomInfo not configured',
      status: API_STATUS.INVALID_CREDENTIALS,
      business: business // Return original
    }
  }

  const companyName = business.business_name || business.name
  const city = business.city
  const country = business.country

  console.log(`[ZoomInfo] Enriching: ${companyName}`)

  try {
    // Step 1: Search for contacts at this company
    const contactsResult = await searchContacts(companyName, {
      city,
      country,
      limit: 5,
      jobTitles: ['Owner', 'CEO', 'Founder', 'President', 'Manager', 'Director', 'Partner'],
    })

    if (!contactsResult.success || contactsResult.contacts.length === 0) {
      // Try company search as fallback
      const companyResult = await searchCompany(companyName, { city, country, limit: 1 })

      if (companyResult.success && companyResult.companies.length > 0) {
        const company = companyResult.companies[0]
        return {
          success: true,
          enriched: true,
          business: {
            ...business,
            zoominfo_company_id: company.id,
            zoominfo_enriched: true,
            website: business.website || company.website,
            phone: business.phone || company.phone,
            employee_count: company.employeeCount,
            revenue: company.revenue,
            industry: company.industry,
            enrichment_source: 'zoominfo_company',
          },
          contacts: [],
          status: API_STATUS.WORKING,
        }
      }

      return {
        success: false,
        error: 'No data found',
        business: business,
        status: API_STATUS.WORKING,
      }
    }

    // Find best contact (owner/CEO preferred)
    const bestContact = contactsResult.contacts.find(c =>
      c.jobTitle?.toLowerCase().includes('owner') ||
      c.jobTitle?.toLowerCase().includes('ceo') ||
      c.jobTitle?.toLowerCase().includes('founder')
    ) || contactsResult.contacts[0]

    return {
      success: true,
      enriched: true,
      business: {
        ...business,
        // Add verified contact info
        email: bestContact.email || business.email,
        email_verified: bestContact.emailVerified,
        phone: bestContact.directPhone || bestContact.phone || business.phone,
        contact_name: bestContact.fullName,
        contact_title: bestContact.jobTitle,
        contact_linkedin: bestContact.linkedin,
        // All contacts for reference
        zoominfo_contacts: contactsResult.contacts,
        zoominfo_enriched: true,
        enrichment_source: 'zoominfo_contact',
      },
      contacts: contactsResult.contacts,
      bestContact,
      status: API_STATUS.WORKING,
    }
  } catch (error) {
    console.error('[ZoomInfo] Enrichment error:', error)
    return {
      success: false,
      error: error.message,
      business: business,
      status: currentStatus,
    }
  }
}

// =====================================================
// TEST CONNECTION
// =====================================================

/**
 * Test ZoomInfo connection
 * @returns {Promise<Object>} - Connection status
 */
export async function testConnection() {
  if (!isZoomInfoAvailable()) {
    return {
      success: false,
      error: 'ZoomInfo credentials not configured',
      status: API_STATUS.INVALID_CREDENTIALS,
    }
  }

  try {
    // Just try to get a token
    await getAccessToken()

    return {
      success: true,
      message: 'ZoomInfo connection successful',
      status: API_STATUS.WORKING,
    }
  } catch (error) {
    return {
      success: false,
      error: error.message,
      status: currentStatus,
    }
  }
}

// =====================================================
// EXPORT
// =====================================================

export default {
  // Status
  getZoomInfoStatus,
  isZoomInfoAvailable,
  testConnection,
  API_STATUS,

  // Company
  searchCompany,
  getCompanyDetails,

  // Contacts
  searchContacts,
  enrichContactByEmail,

  // Map Discovery
  enrichMapBusiness,
}
