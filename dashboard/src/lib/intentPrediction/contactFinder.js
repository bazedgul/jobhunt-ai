/**
 * Contact Finder Service
 * Finds decision-maker contacts for companies using Hunter.io and Apollo APIs
 * Part of Intent Prediction Phase 2: AI Outbound Agent
 */

import { supabase } from '../supabase'

// API Keys from environment variables
const HUNTER_API_KEY = import.meta.env.VITE_HUNTER_API_KEY
const APOLLO_API_KEY = import.meta.env.VITE_APOLLO_API_KEY
const SNOV_USER_ID = import.meta.env.VITE_SNOV_USER_ID
const SNOV_API_SECRET = import.meta.env.VITE_SNOV_API_SECRET
const ROCKETREACH_API_KEY = import.meta.env.VITE_ROCKETREACH_API_KEY
const PROSPEO_API_KEY = import.meta.env.VITE_PROSPEO_API_KEY

// Target roles in priority order - Decision makers & Hiring managers
const TARGET_ROLES = [
  // C-Level
  'CEO',
  'Chief Executive Officer',
  'CTO',
  'Chief Technology Officer',
  'COO',
  'Chief Operating Officer',
  'CFO',
  'Chief Financial Officer',
  'CMO',
  'Chief Marketing Officer',
  // Founders
  'Founder',
  'Co-Founder',
  'Owner',
  'Partner',
  // VP Level
  'VP Engineering',
  'VP of Engineering',
  'Vice President Engineering',
  'VP Technology',
  'VP Product',
  'VP Operations',
  // Directors
  'Director of Engineering',
  'Technical Director',
  'Engineering Director',
  'Director of Technology',
  'IT Director',
  'Director of Product',
  // Heads
  'Head of Engineering',
  'Head of Technology',
  'Head of Product',
  'Head of Development',
  // Managers
  'Engineering Manager',
  'Technical Manager',
  'Development Manager',
  'Project Manager',
  'Product Manager',
  // HR & Talent Acquisition
  'HR Manager',
  'HR Director',
  'Head of HR',
  'Human Resources',
  'Talent Acquisition',
  'Technical Recruiter',
  'Recruiter',
  'Hiring Manager',
  'People Operations',
  // Technical Leads
  'Tech Lead',
  'Lead Engineer',
  'Senior Engineer',
  'Principal Engineer',
  'Staff Engineer',
  'Architect',
  'Software Architect',
]

/**
 * Find contacts for a company using Hunter.io or Apollo
 * @param {Object} company - Company object with website/linkedin_url
 * @param {string} userId - User ID
 * @param {string} apiKey - Optional API key (uses env var if not provided)
 */
export async function findContactsForCompany(company, userId, apiKey = null) {
  // Use provided key or fall back to environment variable
  const hunterKey = apiKey || HUNTER_API_KEY
  const apolloKey = APOLLO_API_KEY

  const domain = extractDomain(company.website || company.linkedin_url)
  if (!domain) {
    return { success: false, error: 'No domain found for company' }
  }

  try {
    let emails = []
    let source = 'unknown'

    // Step 1: Try Hunter.io first (if key available)
    if (hunterKey) {
      const hunterResult = await hunterDomainSearch(domain, hunterKey)
      if (hunterResult.success && hunterResult.data?.emails?.length > 0) {
        emails = hunterResult.data.emails
        source = 'hunter'
      }
    }

    // Step 2: Try Apollo.io as fallback (if Hunter failed and Apollo key available)
    if (emails.length === 0 && apolloKey) {
      const apolloResult = await apolloDomainSearch(domain, apolloKey)
      if (apolloResult.success && apolloResult.contacts?.length > 0) {
        emails = apolloResult.contacts.map(c => ({
          value: c.email,
          first_name: c.first_name,
          last_name: c.last_name,
          position: c.title,
          linkedin: c.linkedin_url,
          confidence: c.email_status === 'verified' ? 90 : 50,
        }))
        source = 'apollo'
      }
    }

    // Step 3: Try Snov.io as fallback
    if (emails.length === 0 && SNOV_USER_ID && SNOV_API_SECRET) {
      const snovResult = await snovDomainSearch(domain)
      if (snovResult.success && snovResult.emails?.length > 0) {
        emails = snovResult.emails.map(e => ({
          value: e.email,
          first_name: e.firstName || '',
          last_name: e.lastName || '',
          position: e.position || '',
          linkedin: e.sourcePage || '',
          confidence: e.emailStatus === 'valid' ? 90 : 60,
        }))
        source = 'snov'
      }
    }

    // Step 4: Try RocketReach as fallback
    if (emails.length === 0 && ROCKETREACH_API_KEY) {
      const rocketResult = await rocketReachSearch(domain, company.company_name)
      if (rocketResult.success && rocketResult.contacts?.length > 0) {
        emails = rocketResult.contacts.map(c => ({
          value: c.email || c.emails?.[0],
          first_name: c.first_name || '',
          last_name: c.last_name || '',
          position: c.current_title || c.title || '',
          linkedin: c.linkedin_url || '',
          confidence: 85,
        })).filter(e => e.value)
        source = 'rocketreach'
      }
    }

    // Step 5: Try Prospeo as fallback
    if (emails.length === 0 && PROSPEO_API_KEY) {
      const prospeoResult = await prospeoSearch(domain)
      if (prospeoResult.success && prospeoResult.emails?.length > 0) {
        emails = prospeoResult.emails.map(e => ({
          value: e.email,
          first_name: e.first_name || '',
          last_name: e.last_name || '',
          position: e.title || '',
          linkedin: e.linkedin || '',
          confidence: e.confidence || 80,
        }))
        source = 'prospeo'
      }
    }

    // Step 6: Fallback to email pattern guess
    if (emails.length === 0) {
      return await guessEmailPattern(company, domain, userId)
    }

    // Step 4: Filter by target roles
    const decisionMakers = filterByRole(emails, TARGET_ROLES)

    if (decisionMakers.length === 0 && emails.length > 0) {
      // No decision makers found, try to find anyone
      decisionMakers.push(emails[0])
    }

    // Step 5: Verify and save contacts
    const savedContacts = []
    for (const contact of decisionMakers.slice(0, 3)) { // Max 3 contacts per company
      let verified = { success: false, data: { status: 'unknown' } }

      // Only verify with Hunter if we have the key
      if (hunterKey) {
        verified = await verifyEmail(contact.value, hunterKey)
      }

      const savedContact = await saveContact({
        companyId: company.id,
        userId,
        name: `${contact.first_name || ''} ${contact.last_name || ''}`.trim(),
        email: contact.value,
        emailVerified: verified.success && verified.data.status === 'valid',
        emailVerificationStatus: verified.data?.status || 'unknown',
        jobTitle: contact.position || null,
        linkedinUrl: contact.linkedin || null,
        phone: contact.phone_number || null,
        source: source, // 'hunter' or 'apollo'
        sourceConfidence: contact.confidence || 50,
        isPrimary: savedContacts.length === 0, // First one is primary
      })

      if (savedContact) {
        savedContacts.push(savedContact)
      }
    }

    return {
      success: true,
      contacts: savedContacts,
      totalFound: emails.length,
      decisionMakersFound: decisionMakers.length,
    }

  } catch (error) {
    console.error('Contact finder error:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Hunter.io Domain Search API
 */
async function hunterDomainSearch(domain, apiKey) {
  try {
    const url = `https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(domain)}&api_key=${apiKey}`

    const response = await fetch(url)
    const data = await response.json()

    if (data.errors) {
      return { success: false, error: data.errors[0]?.details || 'API error' }
    }

    return { success: true, data: data.data }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Apollo.io Domain Search API
 */
async function apolloDomainSearch(domain, apiKey) {
  try {
    const response = await fetch('https://api.apollo.io/v1/mixed_people/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'X-Api-Key': apiKey,
      },
      body: JSON.stringify({
        q_organization_domains: domain,
        page: 1,
        per_page: 10,
        person_titles: TARGET_ROLES,
      }),
    })

    const data = await response.json()

    if (data.error) {
      return { success: false, error: data.error }
    }

    return {
      success: true,
      contacts: data.people || [],
      totalFound: data.pagination?.total_entries || 0,
    }
  } catch (error) {
    console.error('Apollo API error:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Apollo.io Person Enrichment
 */
export async function apolloEnrichPerson(email, apiKey = APOLLO_API_KEY) {
  if (!apiKey) {
    return { success: false, error: 'Apollo API key not configured' }
  }

  try {
    const response = await fetch('https://api.apollo.io/v1/people/match', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'X-Api-Key': apiKey,
      },
      body: JSON.stringify({ email }),
    })

    const data = await response.json()

    if (data.error) {
      return { success: false, error: data.error }
    }

    return {
      success: true,
      person: data.person,
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Snov.io API - Get Access Token
 */
async function getSnovAccessToken() {
  try {
    const response = await fetch('https://api.snov.io/v1/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: SNOV_USER_ID,
        client_secret: SNOV_API_SECRET,
      }),
    })

    const data = await response.json()
    if (data.access_token) {
      return { success: true, token: data.access_token }
    }
    return { success: false, error: 'Failed to get Snov.io token' }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Snov.io Domain Search API
 */
async function snovDomainSearch(domain) {
  try {
    // First get access token
    const tokenResult = await getSnovAccessToken()
    if (!tokenResult.success) {
      return { success: false, error: tokenResult.error }
    }

    const response = await fetch('https://api.snov.io/v2/domain-emails-with-info', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenResult.token}`,
      },
      body: JSON.stringify({
        domain: domain,
        type: 'all',
        limit: 10,
      }),
    })

    const data = await response.json()

    if (data.success === false) {
      return { success: false, error: data.message || 'Snov.io API error' }
    }

    return {
      success: true,
      emails: data.emails || [],
      totalFound: data.result || 0,
    }
  } catch (error) {
    console.error('Snov.io API error:', error)
    return { success: false, error: error.message }
  }
}

/**
 * RocketReach Search API
 */
async function rocketReachSearch(domain, companyName) {
  try {
    const response = await fetch('https://api.rocketreach.co/v2/api/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Api-Key': ROCKETREACH_API_KEY,
      },
      body: JSON.stringify({
        query: {
          current_employer: [companyName],
          current_title: TARGET_ROLES.slice(0, 20), // Top 20 roles
        },
        start: 1,
        page_size: 10,
      }),
    })

    const data = await response.json()

    if (data.detail || data.error) {
      return { success: false, error: data.detail || data.error }
    }

    // RocketReach returns profiles, need to fetch emails separately
    const profiles = data.profiles || []
    const contactsWithEmails = []

    for (const profile of profiles.slice(0, 5)) { // Limit to 5 to save API credits
      if (profile.emails && profile.emails.length > 0) {
        contactsWithEmails.push({
          first_name: profile.first_name,
          last_name: profile.last_name,
          email: profile.emails[0],
          emails: profile.emails,
          current_title: profile.current_title,
          linkedin_url: profile.linkedin_url,
        })
      }
    }

    return {
      success: true,
      contacts: contactsWithEmails,
      totalFound: data.pagination?.total || 0,
    }
  } catch (error) {
    console.error('RocketReach API error:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Prospeo Domain Search API
 */
async function prospeoSearch(domain) {
  try {
    const response = await fetch(`https://api.prospeo.io/domain-search?domain=${encodeURIComponent(domain)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-KEY': PROSPEO_API_KEY,
      },
    })

    const data = await response.json()

    if (!data.response || data.error) {
      return { success: false, error: data.message || 'Prospeo API error' }
    }

    const emails = (data.response?.emails || []).map(e => ({
      email: e.email,
      first_name: e.first_name || '',
      last_name: e.last_name || '',
      title: e.position || '',
      linkedin: e.linkedin || '',
      confidence: e.verification?.status === 'valid' ? 95 : 70,
    }))

    return {
      success: true,
      emails: emails,
      totalFound: emails.length,
    }
  } catch (error) {
    console.error('Prospeo API error:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Hunter.io Email Finder API (find specific person's email)
 */
export async function findPersonEmail(domain, firstName, lastName, apiKey = HUNTER_API_KEY) {
  try {
    const url = `https://api.hunter.io/v2/email-finder?domain=${encodeURIComponent(domain)}&first_name=${encodeURIComponent(firstName)}&last_name=${encodeURIComponent(lastName)}&api_key=${apiKey}`

    const response = await fetch(url)
    const data = await response.json()

    if (data.errors) {
      return { success: false, error: data.errors[0]?.details || 'API error' }
    }

    return {
      success: true,
      email: data.data.email,
      confidence: data.data.score,
      sources: data.data.sources,
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Hunter.io Email Verifier API
 */
async function verifyEmail(email, apiKey) {
  try {
    const url = `https://api.hunter.io/v2/email-verifier?email=${encodeURIComponent(email)}&api_key=${apiKey}`

    const response = await fetch(url)
    const data = await response.json()

    if (data.errors) {
      return { success: false, error: data.errors[0]?.details || 'API error' }
    }

    return {
      success: true,
      data: {
        status: data.data.status, // valid, invalid, accept_all, webmail, disposable, unknown
        score: data.data.score,
        regexp: data.data.regexp,
        gibberish: data.data.gibberish,
      }
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Fallback: Guess email pattern
 */
async function guessEmailPattern(company, domain, userId) {
  // Common email patterns
  const patterns = [
    '{first}@{domain}',
    '{first}.{last}@{domain}',
    '{f}{last}@{domain}',
    '{first}{l}@{domain}',
    'info@{domain}',
    'contact@{domain}',
    'hello@{domain}',
  ]

  // If we have founder/CEO name from company data
  const founderName = company.owner_name || company.contact_name
  if (founderName) {
    const nameParts = founderName.split(' ')
    const firstName = nameParts[0]?.toLowerCase()
    const lastName = nameParts[nameParts.length - 1]?.toLowerCase()

    if (firstName && lastName) {
      const guessedEmails = [
        `${firstName}@${domain}`,
        `${firstName}.${lastName}@${domain}`,
        `${firstName[0]}${lastName}@${domain}`,
      ]

      // Save as unverified contact
      const contact = await saveContact({
        companyId: company.id,
        userId,
        name: founderName,
        email: guessedEmails[0],
        emailVerified: false,
        emailVerificationStatus: 'unknown',
        jobTitle: 'Founder/CEO',
        source: 'pattern_guess',
        sourceConfidence: 30,
        isPrimary: true,
      })

      return {
        success: true,
        contacts: contact ? [contact] : [],
        totalFound: 1,
        decisionMakersFound: 1,
        isGuessed: true,
      }
    }
  }

  // Save generic contact email
  const contact = await saveContact({
    companyId: company.id,
    userId,
    name: company.company_name,
    email: `info@${domain}`,
    emailVerified: false,
    emailVerificationStatus: 'unknown',
    source: 'pattern_guess',
    sourceConfidence: 10,
    isPrimary: true,
  })

  return {
    success: true,
    contacts: contact ? [contact] : [],
    totalFound: 1,
    decisionMakersFound: 0,
    isGuessed: true,
  }
}

/**
 * Filter contacts by target roles
 */
function filterByRole(contacts, targetRoles) {
  const normalizedRoles = targetRoles.map(r => r.toLowerCase())

  return contacts.filter(contact => {
    const position = (contact.position || '').toLowerCase()
    return normalizedRoles.some(role => position.includes(role.toLowerCase()))
  }).sort((a, b) => {
    // Sort by role priority
    const aIndex = normalizedRoles.findIndex(role =>
      (a.position || '').toLowerCase().includes(role)
    )
    const bIndex = normalizedRoles.findIndex(role =>
      (b.position || '').toLowerCase().includes(role)
    )
    return aIndex - bIndex
  })
}

/**
 * Extract domain from URL
 */
function extractDomain(url) {
  if (!url) return null

  try {
    // Handle LinkedIn URLs specially
    if (url.includes('linkedin.com')) {
      return null // Can't get domain from LinkedIn URL
    }

    // Clean up the URL
    let cleanUrl = url.trim()
    if (!cleanUrl.startsWith('http')) {
      cleanUrl = 'https://' + cleanUrl
    }

    const urlObj = new URL(cleanUrl)
    let domain = urlObj.hostname

    // Remove www.
    if (domain.startsWith('www.')) {
      domain = domain.substring(4)
    }

    return domain
  } catch {
    // Try simple extraction
    const match = url.match(/(?:https?:\/\/)?(?:www\.)?([^\/\s]+)/i)
    return match ? match[1] : null
  }
}

/**
 * Save contact to database
 */
async function saveContact({
  companyId,
  userId,
  name,
  email,
  emailVerified,
  emailVerificationStatus,
  jobTitle,
  linkedinUrl,
  phone,
  source,
  sourceConfidence,
  isPrimary,
}) {
  try {
    const { data, error } = await supabase
      .from('intent_company_contacts')
      .upsert({
        company_id: companyId,
        user_id: userId,
        name,
        email,
        email_verified: emailVerified,
        email_verification_status: emailVerificationStatus,
        job_title: jobTitle,
        linkedin_url: linkedinUrl,
        phone,
        source,
        source_confidence: sourceConfidence,
        is_primary: isPrimary,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'company_id,email'
      })
      .select()
      .single()

    if (error) {
      console.error('Error saving contact:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Error saving contact:', error)
    return null
  }
}

/**
 * Get contacts for a company
 */
export async function getCompanyContacts(companyId) {
  const { data, error } = await supabase
    .from('intent_company_contacts')
    .select('*')
    .eq('company_id', companyId)
    .order('is_primary', { ascending: false })
    .order('source_confidence', { ascending: false })

  if (error) {
    console.error('Error fetching contacts:', error)
    return []
  }

  return data || []
}

/**
 * Get primary contact for a company
 */
export async function getPrimaryContact(companyId) {
  const { data, error } = await supabase
    .from('intent_company_contacts')
    .select('*')
    .eq('company_id', companyId)
    .eq('is_primary', true)
    .single()

  if (error && error.code !== 'PGRST116') { // Not found is OK
    console.error('Error fetching primary contact:', error)
  }

  return data
}

/**
 * Update contact outreach status
 */
export async function updateContactStatus(contactId, status, lastContactedAt = null) {
  const updates = {
    outreach_status: status,
    updated_at: new Date().toISOString(),
  }

  if (lastContactedAt) {
    updates.last_contacted_at = lastContactedAt
  }

  const { error } = await supabase
    .from('intent_company_contacts')
    .update(updates)
    .eq('id', contactId)

  if (error) {
    console.error('Error updating contact status:', error)
    return false
  }

  return true
}

/**
 * Add contact to blacklist
 */
export async function blacklistContact(userId, email, reason = 'manual', notes = null) {
  const { error } = await supabase
    .from('intent_contact_blacklist')
    .insert({
      user_id: userId,
      email,
      reason,
      notes,
    })

  if (error) {
    console.error('Error blacklisting contact:', error)
    return false
  }

  // Also update contact status
  await supabase
    .from('intent_company_contacts')
    .update({ outreach_status: 'blacklisted' })
    .eq('email', email)
    .eq('user_id', userId)

  return true
}

/**
 * Check if email is blacklisted
 */
export async function isBlacklisted(userId, email, domain = null) {
  let query = supabase
    .from('intent_contact_blacklist')
    .select('id')
    .eq('user_id', userId)

  if (email) {
    query = query.or(`email.eq.${email}`)
  }

  if (domain) {
    query = query.or(`domain.eq.${domain}`)
  }

  const { data, error } = await query.limit(1)

  if (error) {
    console.error('Error checking blacklist:', error)
    return false
  }

  return data && data.length > 0
}

/**
 * Batch find contacts for multiple companies
 */
export async function batchFindContacts(companies, userId, apiKey = null, onProgress = null) {
  const results = []
  let processed = 0

  for (const company of companies) {
    const result = await findContactsForCompany(company, userId, apiKey)
    results.push({
      companyId: company.id,
      companyName: company.company_name,
      ...result,
    })

    processed++
    if (onProgress) {
      onProgress(processed, companies.length)
    }

    // Rate limiting: 1 request per second for Hunter.io
    await new Promise(resolve => setTimeout(resolve, 1000))
  }

  return results
}

/**
 * Check if contact finder APIs are configured
 */
export function isContactFinderConfigured() {
  return !!(HUNTER_API_KEY || APOLLO_API_KEY || (SNOV_USER_ID && SNOV_API_SECRET) || ROCKETREACH_API_KEY || PROSPEO_API_KEY)
}

/**
 * Get configured API sources
 */
export function getConfiguredSource() {
  const sources = []
  if (HUNTER_API_KEY) sources.push('hunter')
  if (APOLLO_API_KEY) sources.push('apollo')
  if (SNOV_USER_ID && SNOV_API_SECRET) sources.push('snov')
  if (ROCKETREACH_API_KEY) sources.push('rocketreach')
  if (PROSPEO_API_KEY) sources.push('prospeo')

  if (sources.length === 0) return 'none'
  return sources.join('+')
}

/**
 * Get API status for debugging
 */
export function getAPIStatus() {
  return {
    hunter: !!HUNTER_API_KEY,
    apollo: !!APOLLO_API_KEY,
    snov: !!(SNOV_USER_ID && SNOV_API_SECRET),
    rocketreach: !!ROCKETREACH_API_KEY,
    prospeo: !!PROSPEO_API_KEY,
    totalConfigured: [
      HUNTER_API_KEY,
      APOLLO_API_KEY,
      (SNOV_USER_ID && SNOV_API_SECRET),
      ROCKETREACH_API_KEY,
      PROSPEO_API_KEY
    ].filter(Boolean).length,
  }
}

export default {
  findContactsForCompany,
  findPersonEmail,
  apolloEnrichPerson,
  getCompanyContacts,
  getPrimaryContact,
  updateContactStatus,
  blacklistContact,
  isBlacklisted,
  batchFindContacts,
  isContactFinderConfigured,
  getConfiguredSource,
  getAPIStatus,
}
