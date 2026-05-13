/**
 * Contact Finder Service
 * Uses Hunter.io and Apollo.io APIs to find company contacts
 */

// Hunter.io API (Free: 25 searches/month)
const HUNTER_API_BASE = 'https://api.hunter.io/v2'

// Apollo.io API (Free: 50 credits/month)
const APOLLO_API_BASE = 'https://api.apollo.io/v1'

/**
 * Find contacts using Hunter.io Domain Search
 * @param {string} domain - Company domain (e.g., google.com)
 * @param {string} apiKey - Hunter.io API key
 * @returns {Promise<Object>} - { contacts, error }
 */
export async function searchHunterContacts(domain, apiKey) {
  if (!apiKey) {
    return { contacts: [], error: 'Hunter.io API key not configured' }
  }

  try {
    const response = await fetch(
      `${HUNTER_API_BASE}/domain-search?domain=${encodeURIComponent(domain)}&api_key=${apiKey}&limit=10`,
      { method: 'GET' }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      if (response.status === 401) {
        return { contacts: [], error: 'Invalid Hunter.io API key' }
      }
      if (response.status === 429) {
        return { contacts: [], error: 'Hunter.io rate limit reached (25/month on free plan)' }
      }
      return { contacts: [], error: errorData.errors?.[0]?.details || 'Hunter.io search failed' }
    }

    const data = await response.json()

    // Map Hunter.io response to our contact format
    const contacts = (data.data?.emails || []).map(email => ({
      name: `${email.first_name || ''} ${email.last_name || ''}`.trim() || 'Unknown',
      email: email.value,
      title: email.position || '',
      linkedin_url: email.linkedin || '',
      confidence: email.confidence || 0,
      source: 'hunter.io',
      department: email.department || '',
    }))

    // Filter for decision makers (CTO, CEO, VP, Director, Manager)
    const decisionMakers = contacts.filter(c => {
      const title = (c.title || '').toLowerCase()
      return title.includes('cto') ||
             title.includes('ceo') ||
             title.includes('coo') ||
             title.includes('founder') ||
             title.includes('director') ||
             title.includes('vp') ||
             title.includes('vice president') ||
             title.includes('head') ||
             title.includes('manager') ||
             title.includes('lead') ||
             title.includes('engineering')
    })

    // Return decision makers first, then others
    return {
      contacts: [...decisionMakers, ...contacts.filter(c => !decisionMakers.includes(c))].slice(0, 10),
      error: null,
      quota: data.meta?.results || 0,
    }
  } catch (error) {
    console.error('Hunter.io search error:', error)
    return { contacts: [], error: error.message }
  }
}

/**
 * Find contacts using Apollo.io People Search
 * @param {string} companyName - Company name
 * @param {string} domain - Company domain
 * @param {string} apiKey - Apollo.io API key
 * @returns {Promise<Object>} - { contacts, error }
 */
export async function searchApolloContacts(companyName, domain, apiKey) {
  if (!apiKey) {
    return { contacts: [], error: 'Apollo.io API key not configured' }
  }

  try {
    const response = await fetch(`${APOLLO_API_BASE}/mixed_people/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
      },
      body: JSON.stringify({
        api_key: apiKey,
        q_organization_domains: domain,
        page: 1,
        per_page: 10,
        person_titles: [
          'CTO', 'CEO', 'COO', 'Founder', 'Co-Founder',
          'VP Engineering', 'Vice President Engineering',
          'Director Engineering', 'Engineering Manager',
          'Head of Engineering', 'Tech Lead', 'Technical Director'
        ],
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      if (response.status === 401) {
        return { contacts: [], error: 'Invalid Apollo.io API key' }
      }
      if (response.status === 429) {
        return { contacts: [], error: 'Apollo.io rate limit reached' }
      }
      return { contacts: [], error: errorData.message || 'Apollo.io search failed' }
    }

    const data = await response.json()

    // Map Apollo.io response to our contact format
    const contacts = (data.people || []).map(person => ({
      name: person.name || `${person.first_name || ''} ${person.last_name || ''}`.trim(),
      email: person.email || '',
      title: person.title || '',
      linkedin_url: person.linkedin_url || '',
      confidence: person.email ? 90 : 50,
      source: 'apollo.io',
      company: person.organization?.name || companyName,
      photo_url: person.photo_url || '',
    }))

    return {
      contacts,
      error: null,
    }
  } catch (error) {
    console.error('Apollo.io search error:', error)
    return { contacts: [], error: error.message }
  }
}

/**
 * Find contacts using both Hunter.io and Apollo.io
 * Combines results and removes duplicates
 * @param {string} companyName - Company name
 * @param {string} domain - Company domain
 * @param {Object} apiKeys - { hunterApiKey, apolloApiKey }
 * @returns {Promise<Object>} - { contacts, sources, errors }
 */
export async function findCompanyContacts(companyName, domain, apiKeys = {}) {
  const { hunterApiKey, apolloApiKey } = apiKeys

  const results = {
    contacts: [],
    sources: [],
    errors: [],
  }

  // Search Hunter.io
  if (hunterApiKey) {
    const hunterResult = await searchHunterContacts(domain, hunterApiKey)
    if (hunterResult.error) {
      results.errors.push({ source: 'Hunter.io', error: hunterResult.error })
    } else {
      results.contacts.push(...hunterResult.contacts)
      results.sources.push('Hunter.io')
    }
  }

  // Search Apollo.io
  if (apolloApiKey) {
    const apolloResult = await searchApolloContacts(companyName, domain, apolloApiKey)
    if (apolloResult.error) {
      results.errors.push({ source: 'Apollo.io', error: apolloResult.error })
    } else {
      results.contacts.push(...apolloResult.contacts)
      results.sources.push('Apollo.io')
    }
  }

  // Remove duplicates based on email
  const uniqueContacts = []
  const seenEmails = new Set()

  for (const contact of results.contacts) {
    const email = (contact.email || '').toLowerCase()
    if (email && !seenEmails.has(email)) {
      seenEmails.add(email)
      uniqueContacts.push(contact)
    } else if (!email && contact.name) {
      // Keep contacts without email if they have a name (from LinkedIn)
      uniqueContacts.push(contact)
    }
  }

  // Sort by confidence and title importance
  uniqueContacts.sort((a, b) => {
    // Priority by title
    const titlePriority = (title) => {
      const t = (title || '').toLowerCase()
      if (t.includes('ceo') || t.includes('founder')) return 5
      if (t.includes('cto')) return 4
      if (t.includes('vp') || t.includes('vice president') || t.includes('director')) return 3
      if (t.includes('head') || t.includes('manager')) return 2
      if (t.includes('lead')) return 1
      return 0
    }

    const priorityDiff = titlePriority(b.title) - titlePriority(a.title)
    if (priorityDiff !== 0) return priorityDiff

    return (b.confidence || 0) - (a.confidence || 0)
  })

  return {
    contacts: uniqueContacts.slice(0, 15),
    sources: results.sources,
    errors: results.errors,
  }
}

/**
 * Extract domain from URL or company website
 * @param {string} url - URL or domain
 * @returns {string} - Clean domain
 */
export function extractDomain(url) {
  if (!url) return null

  try {
    // Add protocol if missing
    const fullUrl = url.startsWith('http') ? url : `https://${url}`
    const urlObj = new URL(fullUrl)
    return urlObj.hostname.replace('www.', '')
  } catch {
    // Fallback: simple extraction
    return url
      .replace(/^(https?:\/\/)?(www\.)?/, '')
      .split('/')[0]
      .split('?')[0]
  }
}

export default {
  searchHunterContacts,
  searchApolloContacts,
  findCompanyContacts,
  extractDomain,
}
