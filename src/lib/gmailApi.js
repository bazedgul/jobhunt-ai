/**
 * Gmail API Service
 * Handles Gmail OAuth, email fetching, and parsing
 */

import { supabase } from './supabase'

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1'
const GOOGLE_OAUTH_BASE = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'

// Gmail API Scopes
const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',  // Added for sending emails
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
]

// Job-related email patterns (optimized for accuracy)
const JOB_EMAIL_PATTERNS = {
  application_confirmation: [
    // =====================================================
    // LINKEDIN SPECIFIC (highest priority)
    // =====================================================
    /you applied to .+? at /i,                    // "You applied to Software Engineer at Google"
    /your application to .+? was sent/i,          // "Your application to Google was sent"
    /you applied for .+? at /i,                   // "You applied for Software Engineer at Google"
    /application sent to .+/i,                    // "Application sent to Google"
    /applied to .* on linkedin/i,
    /linkedin.*application/i,
    /your.*application.*was sent/i,

    // =====================================================
    // INDEED SPECIFIC
    // =====================================================
    /your application was sent to /i,             // "Your application was sent to Google"
    / is reviewing your application/i,            // "Google is reviewing your application"
    / received your application/i,                // "Google received your application"
    /indeed.*application/i,
    /you applied on indeed/i,
    /your indeed application/i,
    /applied.*indeed/i,

    // =====================================================
    // GLASSDOOR SPECIFIC
    // =====================================================
    /glassdoor.*application/i,
    /applied.*glassdoor/i,

    // =====================================================
    // GENERAL PATTERNS
    // =====================================================
    /thank you for (applying|your application|your interest)/i,
    /application (received|submitted|confirmed|under review)/i,
    /we('ve| have) received your application/i,
    /successfully (applied|submitted)/i,
    /your application (for|to)/i,
    /you applied (to|for)/i,
    /job application confirmation/i,
    /application submitted successfully/i,
    /we received your resume/i,
    /your resume has been submitted/i,
    /application has been received/i,
    /thank you for your interest in/i,
  ],
  interview_invite: [
    /interview (invite|invitation|scheduled|request|confirmation)/i,
    /schedule (an|your|the) interview/i,
    /would like to (invite|schedule|speak|meet)/i,
    /next (step|round|stage) in (the|our|your)/i,
    /meet with (our|the) team/i,
    /phone (screen|call|interview)/i,
    /technical (interview|assessment|round)/i,
    /onsite (interview|visit)/i,
    /video (call|interview)/i,
    /calendar invite/i,
    /book(ing)? a time/i,
  ],
  rejection: [
    /unfortunately/i,
    /we (regret|will not be|have decided not|won't be)/i,
    /not (moving forward|proceeding|selected|the right fit)/i,
    /other candidates/i,
    /position (has been|was) filled/i,
    /decided to (move forward with|pursue) other/i,
    /will not be (advancing|moving|continuing)/i,
    /not a (good |strong )?match/i,
    /after careful (review|consideration)/i,
  ],
  offer: [
    /pleased to (offer|extend)/i,
    /job offer/i,
    /offer letter/i,
    /congratulations.*offer/i,
    /we('d| would) like to offer/i,
    /extend (an|a formal) offer/i,
    /offer of employment/i,
    /welcome to the team/i,
    /excited to have you join/i,
  ],
  recruiter_outreach: [
    /exciting opportunity/i,
    /perfect (fit|match|candidate)/i,
    /your (profile|background|experience) (caught|stood out|impressed)/i,
    /reach(ing)? out (about|regarding|for)/i,
    /interested in discussing/i,
    /open (role|position|opportunity)/i,
    /talent acquisition/i,
    /hiring (manager|team)/i,
    /staffing|recruiting/i,
    /I('m| am) (a )?recruiter/i,
    /headhunter/i,
  ],
  move_forward: [
    /move(d|ing)? forward/i,
    /proceed(ing)? (to|with)/i,
    /advance(d|ing)? to/i,
    /progress(ed|ing)? to/i,
    /next (steps|stage|round|phase)/i,
    /good news/i,
    /happy to (inform|let you know|share)/i,
  ],
}

// Known job board domains (comprehensive list)
const JOB_BOARD_DOMAINS = [
  // Major job boards
  'linkedin.com', 'indeed.com', 'glassdoor.com', 'ziprecruiter.com',
  'monster.com', 'dice.com', 'careerbuilder.com', 'simplyhired.com',
  // ATS platforms
  'lever.co', 'greenhouse.io', 'workday.com', 'smartrecruiters.com',
  'icims.com', 'jobvite.com', 'ashbyhq.com', 'breezy.hr', 'recruitee.com',
  'jazz.co', 'bamboohr.com', 'workable.com', 'rippling.com', 'deel.com',
  'hirevue.com', 'myworkday.com', 'taleo.net', 'successfactors.com',
  // Startup/Tech focused
  'angel.co', 'wellfound.com', 'ycombinator.com', 'hired.com',
  'triplebyte.com', 'vettery.com', 'underdog.io', 'cord.co',
  // Freelance/Contract
  'upwork.com', 'toptal.com', 'fiverr.com', 'freelancer.com',
  // Regional
  'naukri.com', 'seek.com.au', 'reed.co.uk', 'stepstone.de',
]

// =====================================================
// OAUTH FUNCTIONS
// =====================================================

/**
 * Generate Gmail OAuth URL with required scopes
 */
export function getGmailOAuthUrl() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const redirectUri = `${window.location.origin}/gmail-callback`

  console.log('=== Gmail OAuth URL Generation ===')
  console.log('Client ID:', clientId ? clientId.substring(0, 20) + '...' : 'MISSING!')
  console.log('Redirect URI:', redirectUri)

  if (!clientId) {
    console.error('VITE_GOOGLE_CLIENT_ID is not set!')
    alert('Google Client ID is not configured. Please check environment variables.')
    return null
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: GMAIL_SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'select_account consent', // Force account selection + consent
    state: crypto.randomUUID(), // CSRF protection
  })

  const url = `${GOOGLE_OAUTH_BASE}?${params.toString()}`
  console.log('OAuth URL:', url)
  return url
}

/**
 * Exchange auth code for tokens
 */
export async function exchangeCodeForTokens(code) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const clientSecret = import.meta.env.VITE_GOOGLE_CLIENT_SECRET
  const redirectUri = `${window.location.origin}/gmail-callback`

  try {
    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error_description || 'Failed to exchange code')
    }

    return { data, error: null }
  } catch (error) {
    return { data: null, error: error.message }
  }
}

/**
 * Refresh access token
 */
export async function refreshAccessToken(refreshToken) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const clientSecret = import.meta.env.VITE_GOOGLE_CLIENT_SECRET

  try {
    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error_description || 'Failed to refresh token')
    }

    return { data, error: null }
  } catch (error) {
    return { data: null, error: error.message }
  }
}

// =====================================================
// GMAIL API FUNCTIONS
// =====================================================

/**
 * Get user's Gmail profile
 */
export async function getGmailProfile(accessToken) {
  try {
    const response = await fetch(`${GMAIL_API_BASE}/users/me/profile`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to get profile')
    }

    return { data, error: null }
  } catch (error) {
    return { data: null, error: error.message }
  }
}

/**
 * Fetch emails with optimized job-related query
 */
export async function fetchJobEmails(accessToken, options = {}) {
  const {
    maxResults = 50,
    pageToken = null,
    after = null, // Date string: 'YYYY/MM/DD'
  } = options

  // Build optimized Gmail search query
  // Strategy: Job boards OR specific job keywords in subject
  const jobBoardQuery = JOB_BOARD_DOMAINS.slice(0, 15).map(d => `from:${d}`).join(' OR ')

  // High-signal job keywords (in subject for accuracy)
  const subjectKeywords = [
    'subject:interview',
    'subject:application',
    'subject:"your application"',
    'subject:"thank you for applying"',
    'subject:offer',
    'subject:"job offer"',
    'subject:opportunity',
    'subject:position',
    'subject:recruiter',
    'subject:"next steps"',
    'subject:"move forward"',
    'subject:unfortunately',
    'subject:congratulations',
    'subject:hiring',
    'subject:schedule',
  ]

  // Combined query: (job boards) OR (subject keywords)
  let query = `(${jobBoardQuery}) OR (${subjectKeywords.join(' OR ')})`

  // Exclude common noise
  query += ' -category:promotions -category:social -from:noreply -from:no-reply -from:notifications'

  // Add date filter
  if (after) {
    query += ` after:${after}`
  }

  const params = new URLSearchParams({
    maxResults: maxResults.toString(),
    q: query,
  })

  if (pageToken) {
    params.append('pageToken', pageToken)
  }

  try {
    const response = await fetch(
      `${GMAIL_API_BASE}/users/me/messages?${params.toString()}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to fetch emails')
    }

    return { data, error: null }
  } catch (error) {
    return { data: null, error: error.message }
  }
}

/**
 * Get full email details
 */
export async function getEmailDetails(accessToken, messageId) {
  try {
    const response = await fetch(
      `${GMAIL_API_BASE}/users/me/messages/${messageId}?format=full`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to get email')
    }

    return { data, error: null }
  } catch (error) {
    return { data: null, error: error.message }
  }
}

/**
 * Get email thread
 */
export async function getEmailThread(accessToken, threadId) {
  try {
    const response = await fetch(
      `${GMAIL_API_BASE}/users/me/threads/${threadId}?format=full`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to get thread')
    }

    return { data, error: null }
  } catch (error) {
    return { data: null, error: error.message }
  }
}

// =====================================================
// EMAIL PARSING FUNCTIONS
// =====================================================

/**
 * Parse email headers
 */
export function parseEmailHeaders(headers) {
  const result = {}
  const headerMap = {
    'From': 'from',
    'To': 'to',
    'Subject': 'subject',
    'Date': 'date',
    'Cc': 'cc',
    'Reply-To': 'replyTo',
  }

  headers.forEach(header => {
    const key = headerMap[header.name]
    if (key) {
      result[key] = header.value
    }
  })

  // Parse from email and name
  if (result.from) {
    const match = result.from.match(/^(?:(.+?)\s*)?<?([^\s<>]+@[^\s<>]+)>?$/)
    if (match) {
      result.fromName = match[1]?.replace(/["']/g, '').trim() || ''
      result.fromEmail = match[2].toLowerCase()
    }
  }

  // Parse to email
  if (result.to) {
    const match = result.to.match(/<?([^\s<>]+@[^\s<>]+)>?/)
    if (match) {
      result.toEmail = match[1].toLowerCase()
    }
  }

  return result
}

/**
 * Decode email body
 */
export function decodeEmailBody(payload) {
  let textBody = ''
  let htmlBody = ''

  function extractBody(part) {
    if (part.body?.data) {
      const decoded = atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'))
      if (part.mimeType === 'text/plain') {
        textBody = decoded
      } else if (part.mimeType === 'text/html') {
        htmlBody = decoded
      }
    }

    if (part.parts) {
      part.parts.forEach(extractBody)
    }
  }

  extractBody(payload)

  return { textBody, htmlBody }
}

/**
 * Check if email is from a known job platform
 */
function isFromJobPlatform(subject, body, fromEmail = '', fromName = '') {
  const content = `${subject} ${body} ${fromEmail} ${fromName}`.toLowerCase()
  const platforms = ['linkedin', 'indeed', 'glassdoor']

  for (const platform of platforms) {
    if (content.includes(platform)) {
      return { isJobPlatform: true, platform }
    }
  }
  return { isJobPlatform: false, platform: null }
}

/**
 * Categorize email based on content (prioritized matching)
 * Enhanced with job platform detection for higher confidence
 */
export function categorizeEmail(subject, body, fromEmail = '', fromName = '') {
  const subjectLower = (subject || '').toLowerCase()
  const bodyLower = (body || '').toLowerCase()
  const content = `${subjectLower} ${bodyLower}`

  // Check if from known job platform for confidence boost
  const { isJobPlatform, platform } = isFromJobPlatform(subject, body, fromEmail, fromName)

  // Priority order: rejection first (to avoid false positives), then others
  const categoryPriority = [
    'rejection',      // Check rejection first (unfortunate, not moving forward)
    'offer',          // Then offers (congratulations, pleased to offer)
    'interview_invite', // Interview invites
    'move_forward',   // Moving forward / next steps
    'application_confirmation', // Application received
    'recruiter_outreach', // Recruiter reaching out
  ]

  for (const category of categoryPriority) {
    const patterns = JOB_EMAIL_PATTERNS[category]
    if (!patterns) continue

    for (const pattern of patterns) {
      // Higher confidence if match is in subject
      if (pattern.test(subjectLower)) {
        // Boost confidence for known job platforms
        const confidence = isJobPlatform ? 0.98 : 0.95
        console.log(`Email categorized as ${category} (subject match, ${platform || 'generic'}, confidence: ${confidence})`)
        return { category, confidence, platform }
      }
      if (pattern.test(bodyLower)) {
        // Boost confidence for known job platforms
        const confidence = isJobPlatform ? 0.92 : 0.80
        console.log(`Email categorized as ${category} (body match, ${platform || 'generic'}, confidence: ${confidence})`)
        return { category, confidence, platform }
      }
    }
  }

  // Check if from a known job board domain
  for (const domain of JOB_BOARD_DOMAINS) {
    if (content.includes(domain)) {
      return { category: 'job_board', confidence: 0.75, platform: null }
    }
  }

  return { category: 'other', confidence: 0.3, platform: null }
}

/**
 * Extract job details from email
 */
export function extractJobDetails(subject, body) {
  const content = `${subject}\n${body}`
  const details = {}

  // Extract company name (common patterns)
  const companyPatterns = [
    /at\s+([A-Z][A-Za-z0-9\s&.-]+?)(?:\s+for|\s+as|\.|,|\n)/,
    /from\s+([A-Z][A-Za-z0-9\s&.-]+?)(?:\s+regarding|\s+about|\.|,|\n)/,
    /([A-Z][A-Za-z0-9\s&.-]+?)\s+is\s+(?:hiring|looking|seeking)/,
  ]

  for (const pattern of companyPatterns) {
    const match = content.match(pattern)
    if (match) {
      details.company = match[1].trim()
      break
    }
  }

  // Extract position/role
  const positionPatterns = [
    /(?:position|role|job)(?:\s+of|\s*:|\s+as)?\s*[:\-]?\s*([A-Za-z0-9\s,]+?)(?:\s+at|\s+with|\.|,|\n)/i,
    /(?:applying|applied)\s+(?:for|to)\s+(?:the\s+)?([A-Za-z0-9\s]+?)(?:\s+position|\s+role|\s+at|\.|,|\n)/i,
    /interview\s+for\s+(?:the\s+)?([A-Za-z0-9\s]+?)(?:\s+position|\s+role|\s+at|\.|,|\n)/i,
  ]

  for (const pattern of positionPatterns) {
    const match = content.match(pattern)
    if (match) {
      details.position = match[1].trim()
      break
    }
  }

  // Extract interview date/time
  const datePatterns = [
    /(?:scheduled|interview|call|meeting)\s+(?:for|on)\s+([A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)/i,
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+at\s+(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i,
  ]

  for (const pattern of datePatterns) {
    const match = content.match(pattern)
    if (match) {
      details.interviewDate = match[0]
      break
    }
  }

  // Extract video call links
  const linkPatterns = [
    { type: 'zoom', pattern: /(https:\/\/[^\s]*zoom\.us\/[^\s]+)/i },
    { type: 'meet', pattern: /(https:\/\/meet\.google\.com\/[^\s]+)/i },
    { type: 'teams', pattern: /(https:\/\/teams\.microsoft\.com\/[^\s]+)/i },
  ]

  details.links = []
  for (const { type, pattern } of linkPatterns) {
    const match = content.match(pattern)
    if (match) {
      details.links.push({ type, url: match[1] })
    }
  }

  // Extract salary if mentioned
  const salaryPattern = /\$[\d,]+(?:\s*-\s*\$[\d,]+)?(?:\s*(?:per|\/)\s*(?:year|annum|hour|month))?/i
  const salaryMatch = content.match(salaryPattern)
  if (salaryMatch) {
    details.salary = salaryMatch[0]
  }

  return details
}

/**
 * Extract contact info from email
 */
export function extractContactInfo(headers, body) {
  const contact = {
    name: headers.fromName || '',
    email: headers.fromEmail || '',
    phone: null,
    linkedin: null,
    jobTitle: null,
  }

  // Extract phone number
  const phonePattern = /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/
  const phoneMatch = body.match(phonePattern)
  if (phoneMatch) {
    contact.phone = phoneMatch[0]
  }

  // Extract LinkedIn URL
  const linkedinPattern = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([^\s"<>]+)/i
  const linkedinMatch = body.match(linkedinPattern)
  if (linkedinMatch) {
    contact.linkedin = `https://linkedin.com/in/${linkedinMatch[1]}`
  }

  // Try to extract job title from signature
  const titlePatterns = [
    /(?:^|\n)([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s*\|/m, // "John Smith | Recruiter"
    /(?:^|\n)([A-Z][a-z]+\s+(?:Recruiter|Manager|Director|Specialist|Coordinator))/m,
  ]

  for (const pattern of titlePatterns) {
    const match = body.match(pattern)
    if (match) {
      contact.jobTitle = match[1].trim()
      break
    }
  }

  return contact
}

// =====================================================
// DATABASE FUNCTIONS
// =====================================================

/**
 * Save Gmail connection status
 */
export async function saveGmailConnection(userId, tokens, email) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { data, error } = await supabase
    .from('gmail_sync_status')
    .upsert({
      user_id: userId,
      is_connected: true,
      connected_email: email,
      access_token_encrypted: tokens.access_token, // TODO: Encrypt in production
      refresh_token_encrypted: tokens.refresh_token,
      token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id'
    })
    .select()
    .single()

  return { data, error }
}

/**
 * Get Gmail connection status
 */
export async function getGmailConnection(userId) {
  if (!supabase) return { data: null, error: 'Supabase not configured' }

  const { data, error } = await supabase
    .from('gmail_sync_status')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  return { data, error }
}

/**
 * Disconnect Gmail
 */
export async function disconnectGmail(userId) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { error } = await supabase
    .from('gmail_sync_status')
    .update({
      is_connected: false,
      access_token_encrypted: null,
      refresh_token_encrypted: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)

  return { error }
}

/**
 * Save synced email to database
 */
export async function saveEmail(userId, emailData) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { data, error } = await supabase
    .from('email_sync')
    .upsert({
      user_id: userId,
      ...emailData,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id,gmail_message_id'
    })
    .select()
    .single()

  return { data, error }
}

/**
 * Save contact to database
 */
export async function saveContact(userId, contactData) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { data, error } = await supabase
    .from('contacts')
    .upsert({
      user_id: userId,
      ...contactData,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id,email'
    })
    .select()
    .single()

  return { data, error }
}

/**
 * Update a contact by ID (direct update, not upsert)
 */
export async function updateContactById(userId, contactId, updates) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { data, error } = await supabase
    .from('contacts')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('id', contactId)
    .select()
    .single()

  return { data, error }
}

/**
 * Delete a contact from database
 */
export async function deleteContact(userId, contactId) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { error } = await supabase
    .from('contacts')
    .delete()
    .eq('user_id', userId)
    .eq('id', contactId)

  return { error }
}

/**
 * Get all contacts for user
 */
export async function getContacts(userId, options = {}) {
  if (!supabase) return { data: [], error: 'Supabase not configured' }

  let query = supabase
    .from('contacts')
    .select('*')
    .eq('user_id', userId)
    .order('last_contacted_at', { ascending: false, nullsFirst: false })

  if (options.company) {
    query = query.ilike('company', `%${options.company}%`)
  }

  if (options.search) {
    query = query.or(`name.ilike.%${options.search}%,email.ilike.%${options.search}%,company.ilike.%${options.search}%`)
  }

  if (options.limit) {
    query = query.limit(options.limit)
  }

  const { data, error } = await query

  return { data: data || [], error }
}

/**
 * Get synced emails
 */
export async function getSyncedEmails(userId, options = {}) {
  if (!supabase) return { data: [], error: 'Supabase not configured' }

  let query = supabase
    .from('email_sync')
    .select('*')
    .eq('user_id', userId)
    .order('received_at', { ascending: false })

  if (options.category) {
    query = query.eq('category', options.category)
  }

  if (options.jobId) {
    query = query.eq('job_id', options.jobId)
  }

  if (options.limit) {
    query = query.limit(options.limit)
  }

  const { data, error } = await query

  return { data: data || [], error }
}

/**
 * Update sync status
 */
export async function updateSyncStatus(userId, updates) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { error } = await supabase
    .from('gmail_sync_status')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)

  return { error }
}

// =====================================================
// SEND EMAIL
// =====================================================

/**
 * Create a MIME message for Gmail API
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} body - Email body (plain text)
 * @param {string} from - Sender email (optional)
 * @returns {string} - Base64 encoded MIME message
 */
function createMimeMessage(to, subject, body, from = '') {
  const mimeMessage = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ].join('\r\n')

  // Base64 encode for Gmail API (URL-safe base64)
  const encodedMessage = btoa(unescape(encodeURIComponent(mimeMessage)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

  return encodedMessage
}

/**
 * Create a MIME message with attachment for Gmail API
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} body - Email body (plain text)
 * @param {Object} attachment - Attachment object { name, mimeType, data (base64) }
 * @param {string} from - Sender email (optional)
 * @returns {string} - Base64 encoded MIME message
 */
function createMimeMessageWithAttachment(to, subject, body, attachment, from = '') {
  const boundary = '----=_Part_' + Date.now().toString(36)

  const mimeMessage = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: 7bit',
    '',
    body,
    '',
    `--${boundary}`,
    `Content-Type: ${attachment.mimeType}; name="${attachment.name}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${attachment.name}"`,
    '',
    attachment.data,
    '',
    `--${boundary}--`,
  ].join('\r\n')

  // Base64 encode for Gmail API (URL-safe base64)
  const encodedMessage = btoa(unescape(encodeURIComponent(mimeMessage)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

  return encodedMessage
}

/**
 * Send email with optional attachment
 * @param {string} accessToken - Gmail access token
 * @param {Object} emailData - Email data with optional attachment
 * @returns {Promise<Object>} - { success, messageId, error }
 */
export async function sendEmailWithAttachment(accessToken, emailData) {
  const { to, subject, body, from = '', attachment = null } = emailData

  if (!to || !subject || !body) {
    return { success: false, error: 'Missing required fields: to, subject, body' }
  }

  try {
    // Create MIME message (with or without attachment)
    let rawMessage
    if (attachment && attachment.data) {
      rawMessage = createMimeMessageWithAttachment(to, subject, body, attachment, from)
    } else {
      rawMessage = createMimeMessage(to, subject, body, from)
    }

    // Send via Gmail API
    const response = await fetch(`${GMAIL_API_BASE}/users/me/messages/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        raw: rawMessage,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error('Gmail send error:', errorData)

      if (response.status === 401) {
        return { success: false, error: 'Gmail access expired. Please reconnect Gmail.' }
      }
      if (response.status === 403) {
        return { success: false, error: 'Gmail send permission not granted. Please reconnect with send permissions.' }
      }

      return {
        success: false,
        error: errorData.error?.message || `Failed to send email (${response.status})`,
      }
    }

    const result = await response.json()

    return {
      success: true,
      messageId: result.id,
      threadId: result.threadId,
    }
  } catch (error) {
    console.error('Send email error:', error)
    return {
      success: false,
      error: error.message || 'Failed to send email',
    }
  }
}

/**
 * Fetch file and convert to base64 for attachment
 * @param {string} url - File URL
 * @returns {Promise<Object>} - { data, mimeType, error }
 */
export async function fetchFileAsBase64(url) {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error('Failed to fetch file')
    }

    const blob = await response.blob()
    const mimeType = blob.type || 'application/pdf'

    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        // Remove the data URL prefix to get pure base64
        const base64 = reader.result.split(',')[1]
        resolve({ data: base64, mimeType, error: null })
      }
      reader.onerror = () => {
        resolve({ data: null, mimeType: null, error: 'Failed to read file' })
      }
      reader.readAsDataURL(blob)
    })
  } catch (error) {
    return { data: null, mimeType: null, error: error.message }
  }
}

/**
 * Send an email via Gmail API
 * @param {string} accessToken - Gmail access token
 * @param {Object} emailData - Email data
 * @param {string} emailData.to - Recipient email
 * @param {string} emailData.subject - Email subject
 * @param {string} emailData.body - Email body
 * @param {string} emailData.from - Sender email (optional, uses authenticated user)
 * @returns {Promise<Object>} - { success, messageId, error }
 */
export async function sendEmail(accessToken, emailData) {
  const { to, subject, body, from = '' } = emailData

  if (!to || !subject || !body) {
    return { success: false, error: 'Missing required fields: to, subject, body' }
  }

  try {
    // Create MIME message
    const rawMessage = createMimeMessage(to, subject, body, from)

    // Send via Gmail API
    const response = await fetch(`${GMAIL_API_BASE}/users/me/messages/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        raw: rawMessage,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error('Gmail send error:', errorData)

      // Handle specific errors
      if (response.status === 401) {
        return { success: false, error: 'Gmail access expired. Please reconnect Gmail.' }
      }
      if (response.status === 403) {
        return { success: false, error: 'Gmail send permission not granted. Please reconnect Gmail with send permissions.' }
      }

      return {
        success: false,
        error: errorData.error?.message || `Failed to send email (${response.status})`,
      }
    }

    const result = await response.json()

    return {
      success: true,
      messageId: result.id,
      threadId: result.threadId,
    }
  } catch (error) {
    console.error('Send email error:', error)
    return {
      success: false,
      error: error.message || 'Failed to send email',
    }
  }
}

/**
 * Send an email and save to database
 * @param {string} accessToken - Gmail access token
 * @param {string} userId - User ID
 * @param {Object} emailData - Email data
 * @param {Object} metadata - Additional metadata (clientId, templateType, etc.)
 * @returns {Promise<Object>} - { success, messageId, error }
 */
export async function sendAndTrackEmail(accessToken, userId, emailData, metadata = {}) {
  // Send the email
  const result = await sendEmail(accessToken, emailData)

  if (!result.success) {
    return result
  }

  // Save to database for tracking (if supabase is available)
  if (supabase && userId) {
    try {
      await supabase.from('freelancing_outreach').insert({
        id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
        client_id: metadata.clientId || null,
        template_id: metadata.templateId || null,
        subject: emailData.subject,
        content: emailData.body,
        status: 'sent',
        sent_at: new Date().toISOString(),
        gmail_message_id: result.messageId,
        gmail_thread_id: result.threadId,
        created_by: userId,
        created_at: new Date().toISOString(),
      })
    } catch (err) {
      console.error('Failed to track sent email:', err)
      // Don't fail the whole operation if tracking fails
    }
  }

  return result
}

// =====================================================
// EXPORT
// =====================================================
export default {
  // OAuth
  getGmailOAuthUrl,
  exchangeCodeForTokens,
  refreshAccessToken,

  // Gmail API
  getGmailProfile,
  fetchJobEmails,
  getEmailDetails,
  getEmailThread,

  // Send Email
  sendEmail,
  sendEmailWithAttachment,
  sendAndTrackEmail,
  fetchFileAsBase64,

  // Parsing
  parseEmailHeaders,
  decodeEmailBody,
  categorizeEmail,
  extractJobDetails,
  extractContactInfo,

  // Database
  saveGmailConnection,
  getGmailConnection,
  disconnectGmail,
  saveEmail,
  saveContact,
  deleteContact,
  getContacts,
  getSyncedEmails,
  updateSyncStatus,
}
