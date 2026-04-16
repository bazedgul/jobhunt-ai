/**
 * Job Matcher
 * Matches emails to saved jobs based on company name and position
 */

import { supabase } from './supabase'

/**
 * Check if email is from LinkedIn or Indeed
 */
export function detectEmailSource(email) {
  const fromEmail = (email.from_email || '').toLowerCase()
  const fromName = (email.from_name || '').toLowerCase()

  if (fromEmail.includes('linkedin') || fromName.includes('linkedin')) {
    return 'linkedin'
  }
  if (fromEmail.includes('indeed') || fromName.includes('indeed')) {
    return 'indeed'
  }
  if (fromEmail.includes('glassdoor') || fromName.includes('glassdoor')) {
    return 'glassdoor'
  }
  return 'other'
}

/**
 * Extract company name from email
 */
export function extractCompanyFromEmail(email) {
  const companies = []
  const subject = email.subject || ''
  const body = email.body_text || ''
  const source = detectEmailSource(email)

  // =====================================================
  // LINKEDIN SPECIFIC PATTERNS (highest priority)
  // =====================================================
  if (source === 'linkedin') {
    const linkedinPatterns = [
      // "You applied to Software Engineer at Google"
      /you applied to .+? at ([A-Z][A-Za-z0-9\s&.',-]+?)(?:\.|,|!|\n|$)/i,
      // "Your application to Google was sent"
      /your application to ([A-Z][A-Za-z0-9\s&.',-]+?) was sent/i,
      // "Software Engineer at Google"
      /^\s*([A-Z][A-Za-z0-9\s&.',-]+?) is hiring/i,
      // In body: "position at Company"
      /position at ([A-Z][A-Za-z0-9\s&.',-]+?)(?:\.|,|!|\n|$)/i,
    ]

    for (const pattern of linkedinPatterns) {
      let match = subject.match(pattern) || body.match(pattern)
      if (match && match[1]) {
        const company = match[1].trim().replace(/\s+/g, ' ')
        if (company.length > 1 && company.length < 60) {
          companies.push(company.toLowerCase())
        }
      }
    }
  }

  // =====================================================
  // INDEED SPECIFIC PATTERNS
  // =====================================================
  if (source === 'indeed') {
    const indeedPatterns = [
      // "Your application was sent to Google"
      /application was sent to ([A-Z][A-Za-z0-9\s&.',-]+?)(?:\.|,|!|\n|$)/i,
      // "You applied to Google"
      /you applied to ([A-Z][A-Za-z0-9\s&.',-]+?)(?:\.|,|!|\n| for|$)/i,
      // "Application to Google"
      /application to ([A-Z][A-Za-z0-9\s&.',-]+?)(?:\.|,|!|\n|$)/i,
      // "Google is reviewing your application"
      /([A-Z][A-Za-z0-9\s&.',-]+?) is reviewing/i,
      // "Google received your application"
      /([A-Z][A-Za-z0-9\s&.',-]+?) received your/i,
      // In body - company name often appears
      /application.*?(?:to|at|for)\s+([A-Z][A-Za-z0-9\s&.',-]+?)(?:\.|,|!|\n|$)/i,
    ]

    for (const pattern of indeedPatterns) {
      let match = subject.match(pattern) || body.match(pattern)
      if (match && match[1]) {
        const company = match[1].trim().replace(/\s+/g, ' ')
        if (company.length > 1 && company.length < 60) {
          companies.push(company.toLowerCase())
        }
      }
    }
  }

  // =====================================================
  // GENERAL PATTERNS (for other sources)
  // =====================================================
  const generalPatterns = [
    /(?:application|applied|applying)\s+(?:to|for|at)\s+([A-Z][A-Za-z0-9\s&.',-]+?)(?:\s+for|\s+as|\.|\,|\s+-)/i,
    /(?:thank you for|thanks for)\s+(?:applying|your application)\s+(?:to|at|for)?\s*([A-Z][A-Za-z0-9\s&.',-]+?)(?:\s+for|\s+as|\.|\,|\!)/i,
    /(?:interview|offer)\s+(?:at|with|from)\s+([A-Z][A-Za-z0-9\s&.',-]+?)(?:\s+for|\s+as|\.|\,)/i,
    /([A-Z][A-Za-z0-9\s&.',-]+?)\s+(?:is|would like to|wants to)\s+(?:schedule|invite)/i,
  ]

  for (const pattern of generalPatterns) {
    let match = subject.match(pattern) || body.match(pattern)
    if (match && match[1]) {
      const company = match[1].trim().replace(/\s+/g, ' ')
      if (company.length > 2 && company.length < 60) {
        companies.push(company.toLowerCase())
      }
    }
  }

  // =====================================================
  // FROM EMAIL DOMAIN (lower priority)
  // =====================================================
  if (email.from_email && source === 'other') {
    const domain = email.from_email.split('@')[1]?.toLowerCase()
    if (domain) {
      const companyFromDomain = domain
        .replace(/\.(com|io|co|org|net|ai|dev|jobs|careers|recruiting).*$/, '')
        .replace(/^(mail|email|careers|jobs|recruiting|talent|hr|notifications|noreply|no-reply)\./, '')

      if (companyFromDomain && companyFromDomain.length > 2 &&
          !['gmail', 'yahoo', 'hotmail', 'outlook', 'linkedin', 'indeed'].includes(companyFromDomain)) {
        companies.push(companyFromDomain)
      }
    }
  }

  // =====================================================
  // FROM extracted_company field
  // =====================================================
  if (email.extracted_company) {
    companies.push(email.extracted_company.toLowerCase())
  }

  // =====================================================
  // FROM from_name (often "Company Recruiting")
  // =====================================================
  if (email.from_name && source === 'other') {
    const fromName = email.from_name
      .replace(/\s*(recruiting|careers|jobs|talent|hr|team|notifications|via linkedin|via indeed)$/i, '')
      .trim()
    if (fromName.length > 2 && fromName.length < 50) {
      companies.push(fromName.toLowerCase())
    }
  }

  // Deduplicate, clean, and remove common false positives
  const falsePositives = ['linkedin', 'indeed', 'glassdoor', 'job', 'jobs', 'career', 'careers', 'the', 'your', 'this']
  const uniqueCompanies = [...new Set(companies)]
    .map(c => c.trim().replace(/\s+/g, ' '))
    .filter(c => c.length > 2 && !falsePositives.includes(c.toLowerCase()))

  console.log('Extracted companies from email:', uniqueCompanies, 'Source:', source)
  return uniqueCompanies
}

/**
 * Extract position from email
 */
export function extractPositionFromEmail(email) {
  const positions = []
  const content = `${email.subject || ''} ${email.body_text || ''}`

  const patterns = [
    /(?:position|role|job)\s*(?:of|:)?\s*[:\-]?\s*([A-Za-z0-9\s,]+?)(?:\s+at|\s+with|\.|\,|\n)/i,
    /(?:for the|for|as a|as an)\s+([A-Za-z0-9\s]+?)\s+(?:position|role|job|opportunity)/i,
    /(?:interview for|applied for|application for)\s+(?:the\s+)?([A-Za-z0-9\s]+?)(?:\s+position|\s+role|\s+at|\.|\,|\n)/i,
    /([A-Za-z]+\s+(?:Engineer|Developer|Designer|Manager|Analyst|Specialist|Coordinator|Director|Lead|Architect))/i,
  ]

  for (const pattern of patterns) {
    const match = content.match(pattern)
    if (match && match[1]) {
      const position = match[1].trim()
      if (position.length > 3 && position.length < 80) {
        positions.push(position.toLowerCase())
      }
    }
  }

  // From extracted_position
  if (email.extracted_position) {
    positions.push(email.extracted_position.toLowerCase())
  }

  return [...new Set(positions)]
}

/**
 * Normalize company name for comparison
 */
function normalizeCompanyName(name) {
  return (name || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '') // Remove special chars
    .replace(/\s+(inc|llc|ltd|corp|corporation|company|co|pvt|private|limited|technologies|tech|solutions|software|services|group|international|global)\.?$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Calculate similarity between two strings (0-100)
 */
function stringSimilarity(str1, str2) {
  const s1 = normalizeCompanyName(str1)
  const s2 = normalizeCompanyName(str2)

  if (!s1 || !s2) return 0
  if (s1 === s2) return 100

  // Check if one contains the other
  if (s1.includes(s2) || s2.includes(s1)) return 85

  // Check word overlap
  const words1 = s1.split(/\s+/)
  const words2 = s2.split(/\s+/)
  const commonWords = words1.filter(w => w.length > 2 && words2.includes(w))

  if (commonWords.length > 0) {
    const overlapRatio = commonWords.length / Math.max(words1.length, words2.length)
    return Math.round(overlapRatio * 70)
  }

  // Check if first significant word matches
  const firstWord1 = words1.find(w => w.length > 2)
  const firstWord2 = words2.find(w => w.length > 2)
  if (firstWord1 && firstWord2 && firstWord1 === firstWord2) {
    return 60
  }

  return 0
}

/**
 * Calculate match score between email and job
 */
function calculateMatchScore(email, job) {
  let score = 0
  let matchDetails = []

  const emailCompanies = extractCompanyFromEmail(email)
  const emailPositions = extractPositionFromEmail(email)
  const source = detectEmailSource(email)

  const jobCompany = (job.company || '').toLowerCase()
  const jobTitle = (job.title || '').toLowerCase()

  console.log('Matching email to job:', {
    emailCompanies,
    emailPositions,
    jobCompany,
    jobTitle,
    source
  })

  // =====================================================
  // COMPANY MATCH (highest weight)
  // =====================================================
  let bestCompanyScore = 0
  for (const company of emailCompanies) {
    const similarity = stringSimilarity(company, jobCompany)
    if (similarity > bestCompanyScore) {
      bestCompanyScore = similarity
      if (similarity >= 85) {
        matchDetails.push(`Company exact match: ${company}`)
      } else if (similarity >= 60) {
        matchDetails.push(`Company partial match: ${company}`)
      }
    }
  }

  // Convert similarity to score
  if (bestCompanyScore >= 85) {
    score += 60 // Strong company match
  } else if (bestCompanyScore >= 60) {
    score += 45 // Partial company match
  } else if (bestCompanyScore >= 40) {
    score += 30 // Weak company match
  }

  // =====================================================
  // POSITION MATCH
  // =====================================================
  let bestPositionScore = 0
  for (const position of emailPositions) {
    const similarity = stringSimilarity(position, jobTitle)
    if (similarity > bestPositionScore) {
      bestPositionScore = similarity
      if (similarity >= 60) {
        matchDetails.push(`Position match: ${position}`)
      }
    }
  }

  if (bestPositionScore >= 85) {
    score += 30
  } else if (bestPositionScore >= 60) {
    score += 20
  } else if (bestPositionScore >= 40) {
    score += 10
  }

  // =====================================================
  // BONUS: Recent saved jobs (more likely to match)
  // =====================================================
  const daysSinceSaved = (Date.now() - new Date(job.created_at).getTime()) / (1000 * 60 * 60 * 24)
  if (daysSinceSaved < 7) {
    score += 10 // Saved in last week
    matchDetails.push('Recent job (last 7 days)')
  } else if (daysSinceSaved < 30) {
    score += 5 // Saved in last month
  }

  // =====================================================
  // BONUS: LinkedIn/Indeed source matches job source
  // =====================================================
  if (source !== 'other' && job.source === source) {
    score += 10
    matchDetails.push(`Same source: ${source}`)
  }

  console.log('Match score:', score, 'Details:', matchDetails)
  return { score: Math.min(score, 100), details: matchDetails }
}

/**
 * Find matching job for an email
 */
export async function findMatchingJob(userId, email) {
  if (!supabase) return { job: null, score: 0, details: [] }

  try {
    // Get user's jobs (prioritize recent and saved/applied status)
    const { data: jobs, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('user_id', userId)
      .in('status', ['saved', 'applied']) // Only match to active jobs
      .order('created_at', { ascending: false })
      .limit(100) // Limit for performance

    if (error || !jobs || jobs.length === 0) {
      console.log('No jobs found for user to match against')
      return { job: null, score: 0, details: [] }
    }

    console.log(`Matching email against ${jobs.length} jobs`)

    // Determine threshold based on email source
    const source = detectEmailSource(email)
    // Lower threshold for LinkedIn/Indeed since their emails are more reliable
    const minThreshold = ['linkedin', 'indeed'].includes(source) ? 25 : 35

    // Find best match
    let bestMatch = null
    let bestScore = 0
    let bestDetails = []

    for (const job of jobs) {
      const { score, details } = calculateMatchScore(email, job)
      if (score > bestScore && score >= minThreshold) {
        bestScore = score
        bestMatch = job
        bestDetails = details
      }
    }

    if (bestMatch) {
      console.log(`✓ Found matching job: "${bestMatch.title}" at "${bestMatch.company}" (score: ${bestScore})`)
    } else {
      console.log(`✗ No matching job found (best score below threshold ${minThreshold})`)
    }

    return { job: bestMatch, score: bestScore, details: bestDetails }
  } catch (err) {
    console.error('Error finding matching job:', err)
    return { job: null, score: 0, details: [] }
  }
}

/**
 * Link email to job in database
 */
export async function linkEmailToJob(emailId, jobId) {
  if (!supabase) return { error: 'Supabase not configured' }

  // `job_id` exists in the Gmail schema. `matched_job_id` is added by the
  // application-tracker schema, so keep that write best-effort.
  const { error } = await supabase
    .from('email_sync')
    .update({ job_id: jobId })
    .eq('id', emailId)

  if (!error) {
    await supabase
      .from('email_sync')
      .update({ matched_job_id: jobId })
      .eq('id', emailId)
  }

  return { error }
}

export default {
  extractCompanyFromEmail,
  extractPositionFromEmail,
  findMatchingJob,
  linkEmailToJob,
}
