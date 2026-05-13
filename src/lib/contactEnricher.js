/**
 * Contact Enrichment Service
 * Finds missing contact info (email, phone, social media) for clients
 * Uses: Website Scraping, ZoomInfo, Google Search
 */

// =====================================================
// REGEX PATTERNS
// =====================================================
const PATTERNS = {
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  phone: /(?:\+?[\d\s\-\(\)]{10,})/g,

  // Social Media Patterns
  facebook: /(?:https?:\/\/)?(?:www\.)?facebook\.com\/[a-zA-Z0-9._-]+/gi,
  instagram: /(?:https?:\/\/)?(?:www\.)?instagram\.com\/[a-zA-Z0-9._-]+/gi,
  twitter: /(?:https?:\/\/)?(?:www\.)?(?:twitter|x)\.com\/[a-zA-Z0-9._-]+/gi,
  linkedin: /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9._-]+/gi,
  youtube: /(?:https?:\/\/)?(?:www\.)?youtube\.com\/(?:c\/|channel\/|@)?[a-zA-Z0-9._-]+/gi,
  tiktok: /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[a-zA-Z0-9._-]+/gi,
}

// Common contact page paths
const CONTACT_PATHS = [
  '/contact',
  '/contact-us',
  '/kontakt',
  '/contacto',
  '/impressum',
  '/about',
]

// CORS Proxies (fallback list)
const CORS_PROXIES = [
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
]

// Emails to filter out (not useful)
const INVALID_EMAILS = [
  'example.com',
  'domain.com',
  'email.com',
  'yourcompany.com',
  'company.com',
  'test.com',
  'sample.com',
  'wixpress.com',
  'sentry.io',
  'google.com',
  'facebook.com',
  'twitter.com',
  'instagram.com',
]

// =====================================================
// OPTION A: WEBSITE CONTACT SCRAPER
// =====================================================

// URLs that should NOT be scraped (social media, etc.)
const SKIP_DOMAINS = [
  'facebook.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'linkedin.com',
  'youtube.com',
  'tiktok.com',
  'pinterest.com',
  'google.com',
  'maps.google',
]

/**
 * Check if URL is a social media or skip domain
 */
const shouldSkipUrl = (url) => {
  const urlLower = url.toLowerCase()
  return SKIP_DOMAINS.some(domain => urlLower.includes(domain))
}

/**
 * Fetch URL with multiple CORS proxy fallbacks
 */
const fetchWithProxy = async (url, timeout = 8000) => {
  for (let i = 0; i < CORS_PROXIES.length; i++) {
    const proxyUrl = CORS_PROXIES[i](url)
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), timeout)

      const response = await fetch(proxyUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Accept': 'text/html' },
      })

      clearTimeout(timeoutId)

      if (response.ok) {
        const text = await response.text()
        if (text && text.length > 100) { // Ensure we got actual content
          return text
        }
      }
    } catch (err) {
      // Try next proxy
      console.log(`Proxy ${i + 1} failed for ${url}`)
    }
  }
  return null
}

/**
 * Scrape contact info from a website
 * @param {string} websiteUrl - The website URL to scrape
 * @returns {Promise<Object>} - Extracted contact info
 */
export const scrapeWebsiteContacts = async (websiteUrl) => {
  if (!websiteUrl) {
    return { success: false, error: 'No website URL provided' }
  }

  // Check if it's a social media URL - don't scrape these
  if (shouldSkipUrl(websiteUrl)) {
    return {
      success: false,
      error: 'Cannot scrape social media URLs. Use Google Search instead.',
      isSocialMedia: true
    }
  }

  try {
    // Normalize URL
    let baseUrl = websiteUrl.trim()
    if (!baseUrl.startsWith('http')) {
      baseUrl = 'https://' + baseUrl
    }
    baseUrl = baseUrl.replace(/\/$/, '') // Remove trailing slash

    const results = {
      emails: new Set(),
      phones: new Set(),
      social: {
        facebook: null,
        instagram: null,
        twitter: null,
        linkedin: null,
        youtube: null,
        tiktok: null,
      },
      scrapedPages: [],
    }

    // Pages to scrape (homepage first, then contact pages)
    const pagesToScrape = [
      baseUrl,
      ...CONTACT_PATHS.map(path => baseUrl + path)
    ]

    // Scrape pages sequentially with timeout
    for (const pageUrl of pagesToScrape.slice(0, 4)) { // Limit to 4 pages
      try {
        const html = await fetchWithProxy(pageUrl)

        if (!html) continue

        results.scrapedPages.push(pageUrl)

        // Extract emails
        const emails = html.match(PATTERNS.email) || []
        emails.forEach(email => {
          const emailLower = email.toLowerCase()
          // Filter out invalid emails
          if (!INVALID_EMAILS.some(invalid => emailLower.includes(invalid))) {
            results.emails.add(emailLower)
          }
        })

        // Extract social media links
        for (const [platform, pattern] of Object.entries(PATTERNS)) {
          if (platform === 'email' || platform === 'phone') continue

          const matches = html.match(pattern) || []
          if (matches.length > 0 && !results.social[platform]) {
            // Clean up the URL
            let url = matches[0]
            if (!url.startsWith('http')) {
              url = 'https://' + url
            }
            results.social[platform] = url
          }
        }

        // Extract phone numbers from tel: links
        const telLinks = html.match(/href=["']tel:([^"']+)["']/gi) || []
        telLinks.forEach(tel => {
          const phone = tel.replace(/href=["']tel:|["']/gi, '').trim()
          if (phone.length >= 7) {
            results.phones.add(phone)
          }
        })

        // Also look for phone patterns in text (common formats)
        const phonePatterns = html.match(/(?:\+\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/g) || []
        phonePatterns.forEach(phone => {
          const cleaned = phone.replace(/\s/g, '')
          if (cleaned.length >= 9 && cleaned.length <= 15) {
            results.phones.add(phone.trim())
          }
        })

        // If we found good data, we can stop early
        if (results.emails.size > 0 && (results.phones.size > 0 || Object.values(results.social).some(Boolean))) {
          break
        }

      } catch (err) {
        // Page not found or error, continue to next
        console.log(`Could not scrape ${pageUrl}`)
      }
    }

    return {
      success: true,
      data: {
        emails: Array.from(results.emails),
        phones: Array.from(results.phones).slice(0, 3), // Limit phones
        social: results.social,
        scrapedPages: results.scrapedPages,
        source: 'website_scraper',
      }
    }

  } catch (error) {
    console.error('Website scraping error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// =====================================================
// OPTION B: ZOOMINFO INTEGRATION (via MCP)
// =====================================================

/**
 * Note: ZoomInfo integration requires MCP tools to be available
 * This function prepares the query for ZoomInfo
 */
export const prepareZoomInfoQuery = (client) => {
  return {
    companySearch: {
      companyName: client.company_name,
      location: client.location,
      industry: client.industry,
    },
    contactSearch: {
      companyName: client.company_name,
      jobTitle: ['Owner', 'CEO', 'Founder', 'Manager', 'Director'],
    }
  }
}

/**
 * Parse ZoomInfo results into our format
 */
export const parseZoomInfoResults = (zoomInfoData) => {
  if (!zoomInfoData) return null

  const result = {
    emails: [],
    phones: [],
    contacts: [],
    companyInfo: {},
    source: 'zoominfo',
  }

  // Parse company data
  if (zoomInfoData.company) {
    result.companyInfo = {
      name: zoomInfoData.company.name,
      website: zoomInfoData.company.website,
      phone: zoomInfoData.company.phone,
      employees: zoomInfoData.company.employeeCount,
      revenue: zoomInfoData.company.revenue,
      industry: zoomInfoData.company.industry,
    }
    if (zoomInfoData.company.phone) {
      result.phones.push(zoomInfoData.company.phone)
    }
  }

  // Parse contacts
  if (zoomInfoData.contacts && Array.isArray(zoomInfoData.contacts)) {
    zoomInfoData.contacts.forEach(contact => {
      result.contacts.push({
        name: `${contact.firstName || ''} ${contact.lastName || ''}`.trim(),
        title: contact.jobTitle,
        email: contact.email,
        phone: contact.phone,
        linkedin: contact.linkedInUrl,
      })
      if (contact.email) result.emails.push(contact.email)
      if (contact.phone) result.phones.push(contact.phone)
    })
  }

  return result
}

// =====================================================
// OPTION C: GOOGLE SEARCH
// =====================================================

/**
 * Build Google search queries to find contact info
 * @param {Object} client - Client data
 * @returns {Array} - Search queries to try
 */
export const buildContactSearchQueries = (client) => {
  const companyName = client.company_name || ''
  const location = client.location || ''

  return [
    `"${companyName}" email contact`,
    `"${companyName}" ${location} email`,
    `"${companyName}" contact us`,
    `"${companyName}" phone number`,
    `site:facebook.com "${companyName}"`,
    `site:instagram.com "${companyName}"`,
  ]
}

/**
 * Extract contact info from search results text
 * @param {string} text - Search result text
 * @returns {Object} - Extracted contacts
 */
export const extractContactsFromText = (text) => {
  if (!text) return { emails: [], phones: [], social: {} }

  const emails = new Set()
  const phones = new Set()
  const social = {}

  // Extract emails
  const emailMatches = text.match(PATTERNS.email) || []
  emailMatches.forEach(email => {
    const emailLower = email.toLowerCase()
    if (!INVALID_EMAILS.some(invalid => emailLower.includes(invalid))) {
      emails.add(emailLower)
    }
  })

  // Extract social media
  for (const [platform, pattern] of Object.entries(PATTERNS)) {
    if (platform === 'email' || platform === 'phone') continue
    const matches = text.match(pattern) || []
    if (matches.length > 0) {
      social[platform] = matches[0].startsWith('http') ? matches[0] : 'https://' + matches[0]
    }
  }

  return {
    emails: Array.from(emails),
    phones: Array.from(phones),
    social,
  }
}

// =====================================================
// COMBINED ENRICHMENT FUNCTION
// =====================================================

/**
 * Enrich client data using all available methods
 * @param {Object} client - Client data
 * @param {Object} options - Options for enrichment
 * @returns {Promise<Object>} - Enriched data
 */
export const enrichClientContacts = async (client, options = {}) => {
  const {
    useWebsiteScraper = true,
    useZoomInfo = false, // Requires MCP
    useGoogleSearch = false, // Requires WebSearch tool
  } = options

  const results = {
    emails: new Set(),
    phones: new Set(),
    social: {
      facebook: null,
      instagram: null,
      twitter: null,
      linkedin: null,
      youtube: null,
      tiktok: null,
    },
    contacts: [], // From ZoomInfo
    sources: [],
    errors: [],
  }

  // OPTION A: Website Scraper
  if (useWebsiteScraper && client.website) {
    try {
      const websiteResult = await scrapeWebsiteContacts(client.website)
      if (websiteResult.success) {
        websiteResult.data.emails.forEach(e => results.emails.add(e))
        websiteResult.data.phones.forEach(p => results.phones.add(p))

        // Merge social media
        for (const [platform, url] of Object.entries(websiteResult.data.social)) {
          if (url && !results.social[platform]) {
            results.social[platform] = url
          }
        }

        results.sources.push('website_scraper')
      } else {
        results.errors.push({ source: 'website_scraper', error: websiteResult.error })
      }
    } catch (err) {
      results.errors.push({ source: 'website_scraper', error: err.message })
    }
  }

  // Convert Sets to Arrays
  return {
    success: true,
    data: {
      emails: Array.from(results.emails),
      phones: Array.from(results.phones),
      social: results.social,
      contacts: results.contacts,
      sources: results.sources,
      errors: results.errors,
    }
  }
}

// =====================================================
// HELPER: Merge enriched data into client
// =====================================================

/**
 * Merge enriched contact data into client object
 * @param {Object} client - Original client data
 * @param {Object} enrichedData - Data from enrichment
 * @returns {Object} - Updates to apply to client
 */
export const mergeEnrichedData = (client, enrichedData) => {
  const updates = {}

  // Add email if missing
  if (!client.email && enrichedData.emails?.length > 0) {
    updates.email = enrichedData.emails[0]
  }

  // Add phone if missing
  if (!client.phone && enrichedData.phones?.length > 0) {
    updates.phone = enrichedData.phones[0]
  }

  // Build social media links string or object
  const socialLinks = []
  for (const [platform, url] of Object.entries(enrichedData.social || {})) {
    if (url) {
      socialLinks.push(`${platform}: ${url}`)
    }
  }

  // Store additional data in notes or a new field
  if (socialLinks.length > 0) {
    const socialText = '\n\n--- Social Media ---\n' + socialLinks.join('\n')
    updates.notes = (client.notes || '') + socialText
  }

  // Note: all_emails and decision_makers columns may not exist
  // Store extra emails in notes instead
  if (enrichedData.emails?.length > 1) {
    const otherEmails = enrichedData.emails.slice(1).join(', ')
    const emailNote = `\n\nOther emails found: ${otherEmails}`
    if (!updates.notes?.includes(otherEmails)) {
      updates.notes = (updates.notes || client.notes || '') + emailNote
    }
  }

  return updates
}

export default {
  scrapeWebsiteContacts,
  prepareZoomInfoQuery,
  parseZoomInfoResults,
  buildContactSearchQueries,
  extractContactsFromText,
  enrichClientContacts,
  mergeEnrichedData,
}
