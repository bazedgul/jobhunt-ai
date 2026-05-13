/**
 * Stage Detector
 * Detects job application stage from email content
 */

import { supabase } from './supabase'

// Stage definitions with patterns
const STAGE_PATTERNS = {
  // Rejection - check first to avoid false positives
  rejected: {
    patterns: [
      /unfortunately/i,
      /regret to inform/i,
      /not (moving forward|proceeding|selected)/i,
      /decided (to go|to move forward) with other/i,
      /will not be (advancing|continuing|moving)/i,
      /position (has been|was) filled/i,
      /pursuing other candidates/i,
      /not a (good |strong )?match/i,
      /after careful (review|consideration)/i,
      /wish you (the best|success|luck)/i,
    ],
    stage: 'rejected',
    priority: 10,
  },

  // Offer
  offer: {
    patterns: [
      /pleased to (offer|extend)/i,
      /job offer/i,
      /offer letter/i,
      /offer of employment/i,
      /extend (an|a formal) offer/i,
      /congratulations.*offer/i,
      /we('d| would) like to offer/i,
      /welcome to the team/i,
      /excited to have you join/i,
      /start date/i,
    ],
    stage: 'offer',
    priority: 9,
  },

  // Final/Onsite Interview
  final: {
    patterns: [
      /final (round|interview|stage)/i,
      /onsite (interview|visit)/i,
      /on-site/i,
      /visit (our|the) office/i,
      /meet the (leadership|executive|ceo|cto|founder)/i,
      /last (round|step|stage)/i,
    ],
    stage: 'final',
    priority: 8,
  },

  // Technical Interview
  technical: {
    patterns: [
      /technical (interview|round|assessment|screen)/i,
      /coding (interview|challenge|test|assessment)/i,
      /live coding/i,
      /system design/i,
      /take-home (assignment|project|test)/i,
      /hackerrank|leetcode|codility/i,
      /pair programming/i,
      /whiteboard/i,
    ],
    stage: 'technical',
    priority: 7,
  },

  // 2nd Interview
  interview_2: {
    patterns: [
      /second (round|interview)/i,
      /2nd (round|interview)/i,
      /next round/i,
      /another round/i,
      /follow-up interview/i,
      /meet (with |)(more|additional) (team members|people)/i,
    ],
    stage: 'interview_2',
    priority: 6,
  },

  // 1st Interview (general interview)
  interview_1: {
    patterns: [
      /interview (invite|invitation|scheduled|request|confirmation)/i,
      /schedule (an|your|the) interview/i,
      /would like to (invite|schedule|speak|meet)/i,
      /meet with (our|the) team/i,
      /video (call|interview)/i,
      /zoom (call|meeting|interview)/i,
      /google meet/i,
      /teams (call|meeting)/i,
      /first (round|interview)/i,
      /1st (round|interview)/i,
      /initial interview/i,
    ],
    stage: 'interview_1',
    priority: 5,
  },

  // Phone/HR Screen
  screen: {
    patterns: [
      /phone (screen|call|interview)/i,
      /initial (call|screen|conversation)/i,
      /introductory (call|chat)/i,
      /quick (call|chat|conversation)/i,
      /hr (screen|call|interview)/i,
      /recruiter (call|screen|chat)/i,
      /15[- ]?minute (call|chat)/i,
      /30[- ]?minute (call|chat)/i,
      /brief (call|conversation)/i,
    ],
    stage: 'screen',
    priority: 4,
  },

  // Applied / Application Received
  applied: {
    patterns: [
      /thank you for (applying|your application|your interest)/i,
      /application (received|submitted|confirmed)/i,
      /we('ve| have) received your application/i,
      /successfully (applied|submitted)/i,
      /application (is |has been )?(under review|being reviewed)/i,
      /reviewing your (application|resume|profile)/i,
      /application for .* (received|submitted)/i,
      // LinkedIn specific patterns (PRIORITY)
      /you applied to/i,
      /you applied for/i,
      /your.*application.*was sent/i,
      /application sent to/i,
      /applied to .* on linkedin/i,
      /linkedin.*application/i,
      /applied.*on linkedin/i,
      /your application was sent to/i,
      /application to .* was sent/i,
      // Indeed specific patterns (PRIORITY)
      /indeed.*application/i,
      /you applied on indeed/i,
      /your indeed application/i,
      /applied.*indeed/i,
      /indeed.*applied/i,
      /your application was sent/i,
      /application was sent to/i,
      /is reviewing your application/i,
      /received your application/i,
      // Glassdoor patterns
      /glassdoor.*application/i,
      /applied.*glassdoor/i,
      // Generic job board confirmations
      /job application confirmation/i,
      /application submitted successfully/i,
      /we received your resume/i,
      /your resume has been submitted/i,
      /application has been received/i,
      /thank you for your interest in/i,
    ],
    stage: 'applied',
    priority: 3,
  },

  // Move Forward (generic positive)
  move_forward: {
    patterns: [
      /move(d|ing)? forward/i,
      /proceed(ing)? (to|with)/i,
      /advance(d|ing)? to/i,
      /progress(ed|ing)? to/i,
      /next (steps|stage|round|phase)/i,
      /good news/i,
      /happy to (inform|let you know|share)/i,
      /pleased to (inform|let you know)/i,
    ],
    stage: 'move_forward', // Will be mapped to next stage
    priority: 2,
  },
}

/**
 * Check if email is from a known job platform
 */
function isKnownJobPlatform(email) {
  const fromEmail = (email.from_email || '').toLowerCase()
  const fromName = (email.from_name || '').toLowerCase()
  const subject = (email.subject || '').toLowerCase()

  return (
    fromEmail.includes('linkedin') ||
    fromEmail.includes('indeed') ||
    fromEmail.includes('glassdoor') ||
    fromName.includes('linkedin') ||
    fromName.includes('indeed') ||
    fromName.includes('glassdoor') ||
    subject.includes('linkedin') ||
    subject.includes('indeed') ||
    subject.includes('glassdoor')
  )
}

/**
 * Detect stage from email content
 */
export function detectStageFromEmail(email) {
  const subject = (email.subject || '').toLowerCase()
  const body = (email.body_text || '').toLowerCase()
  const isFromJobPlatform = isKnownJobPlatform(email)

  let detectedStage = null
  let highestPriority = 0
  let confidence = 0
  let matchedPattern = null

  // Check each stage pattern
  for (const [key, config] of Object.entries(STAGE_PATTERNS)) {
    for (const pattern of config.patterns) {
      // Check subject first (higher confidence)
      if (pattern.test(subject)) {
        if (config.priority > highestPriority) {
          highestPriority = config.priority
          detectedStage = config.stage
          // Higher confidence for known job platforms
          confidence = isFromJobPlatform ? 0.98 : 0.95
          matchedPattern = pattern.toString()
        }
      }
      // Then check body
      else if (pattern.test(body)) {
        if (config.priority > highestPriority) {
          highestPriority = config.priority
          detectedStage = config.stage
          // Higher confidence for known job platforms
          confidence = isFromJobPlatform ? 0.90 : 0.80
          matchedPattern = pattern.toString()
        }
      }
    }
  }

  console.log('Stage detection result:', {
    detectedStage,
    confidence,
    isFromJobPlatform,
    matchedPattern: matchedPattern?.substring(0, 50),
    subject: subject.substring(0, 50),
  })

  return {
    stage: detectedStage,
    confidence,
    priority: highestPriority,
  }
}

/**
 * Determine the actual stage to set based on current stage and detected stage
 */
export function resolveNextStage(currentStage, detectedStage) {
  // Stage order for progression
  const stageOrder = [
    'saved',
    'applied',
    'screen',
    'interview_1',
    'interview_2',
    'technical',
    'final',
    'offer',
  ]

  // Terminal stages
  const terminalStages = ['rejected', 'withdrawn', 'accepted', 'declined']

  // If detected is a terminal stage, use it
  if (terminalStages.includes(detectedStage)) {
    return detectedStage
  }

  // If detected is "move_forward", go to next stage
  if (detectedStage === 'move_forward') {
    const currentIndex = stageOrder.indexOf(currentStage)
    if (currentIndex >= 0 && currentIndex < stageOrder.length - 1) {
      return stageOrder[currentIndex + 1]
    }
    return currentStage // Stay at current if can't progress
  }

  // For regular stages, use detected stage if it's a progression
  const currentIndex = stageOrder.indexOf(currentStage)
  const detectedIndex = stageOrder.indexOf(detectedStage)

  // Only update if detected stage is further in pipeline
  if (detectedIndex > currentIndex) {
    return detectedStage
  }

  // Otherwise keep current (don't go backwards)
  return currentStage
}

/**
 * Parse date string to ISO format
 */
function parseDateTimeToISO(dateStr, timeStr) {
  try {
    // Clean up the date string
    let cleanDate = dateStr
      .replace(/(\d)(st|nd|rd|th)/gi, '$1')
      .replace(/,/g, '')
      .trim()

    // Clean up time string
    let cleanTime = (timeStr || '12:00 PM').trim()

    // Parse time
    const timeMatch = cleanTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i)
    let hours = parseInt(timeMatch?.[1] || '12', 10)
    const minutes = parseInt(timeMatch?.[2] || '0', 10)
    const meridian = (timeMatch?.[3] || 'PM').toUpperCase()

    // Convert to 24-hour format
    if (meridian === 'PM' && hours !== 12) {
      hours += 12
    } else if (meridian === 'AM' && hours === 12) {
      hours = 0
    }

    // Try to parse the date
    let parsedDate = new Date(cleanDate)

    // If parsing failed or year is wrong, try adding current year
    if (isNaN(parsedDate.getTime()) || parsedDate.getFullYear() < 2020) {
      const currentYear = new Date().getFullYear()
      parsedDate = new Date(`${cleanDate} ${currentYear}`)
    }

    // If still invalid, return null
    if (isNaN(parsedDate.getTime())) {
      return null
    }

    // Set the time
    parsedDate.setHours(hours, minutes, 0, 0)

    // If date is in the past, assume next year
    if (parsedDate < new Date()) {
      parsedDate.setFullYear(parsedDate.getFullYear() + 1)
    }

    return parsedDate.toISOString()
  } catch (err) {
    console.error('Failed to parse date/time:', err)
    return null
  }
}

/**
 * Extract interview details from email
 */
export function extractInterviewDetails(email) {
  const content = `${email.subject || ''} ${email.body_text || ''}`
  const details = {}

  // Extract date/time - multiple patterns
  const datePatterns = [
    // "on Monday, April 15 at 2:00 PM"
    /(?:on|for)\s+([A-Za-z]+(?:day)?[,\s]+[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\s+(?:at\s+)?(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i,
    // "April 15, 2024 at 2:00 PM"
    /([A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\s+(?:at\s+)?(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i,
    // "4/15/2024 at 2:00 PM"
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(?:at\s+)?(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i,
    // "Monday, April 15th at 2:00 PM"
    /([A-Za-z]+day,?\s+[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?)\s+(?:at\s+)?(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i,
    // "15 April 2024 at 14:00"
    /(\d{1,2}\s+[A-Za-z]+\s+\d{4})\s+(?:at\s+)?(\d{1,2}:\d{2})/i,
  ]

  for (const pattern of datePatterns) {
    const match = content.match(pattern)
    if (match) {
      details.interview_date_raw = match[1]
      details.interview_time_raw = match[2]

      // Try to parse to ISO
      const isoDate = parseDateTimeToISO(match[1], match[2])
      if (isoDate) {
        details.interview_date = isoDate
      }
      break
    }
  }

  // Extract meeting links
  const meetingPatterns = [
    { type: 'zoom', pattern: /(https:\/\/[^\s"<>]*zoom\.us\/[^\s"<>]+)/i },
    { type: 'google_meet', pattern: /(https:\/\/meet\.google\.com\/[^\s"<>]+)/i },
    { type: 'teams', pattern: /(https:\/\/teams\.microsoft\.com\/[^\s"<>]+)/i },
    { type: 'webex', pattern: /(https:\/\/[^\s"<>]*webex\.com\/[^\s"<>]+)/i },
  ]

  for (const { type, pattern } of meetingPatterns) {
    const match = content.match(pattern)
    if (match) {
      details.meeting_link = match[1].replace(/[.,;:!?]$/, '') // Clean trailing punctuation
      details.meeting_type = type
      break
    }
  }

  // Extract interviewer name
  const interviewerPatterns = [
    /(?:meet|speak|interview|call) with\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/,
    /interviewer[:\s]+([A-Z][a-z]+\s+[A-Z][a-z]+)/i,
    /([A-Z][a-z]+\s+[A-Z][a-z]+)\s+will\s+(?:be\s+)?interviewing/,
    /you(?:'ll| will) (?:be )?(?:meeting|speaking) with\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
  ]

  for (const pattern of interviewerPatterns) {
    const match = content.match(pattern)
    if (match) {
      details.interviewer_name = match[1]
      break
    }
  }

  console.log('Extracted interview details:', details)
  return details
}

/**
 * Add history entry for job stage change
 */
export async function addJobHistory(userId, jobId, data) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { error } = await supabase
    .from('job_application_history')
    .insert({
      user_id: userId,
      job_id: jobId,
      stage: data.stage,
      previous_stage: data.previousStage,
      source: data.source || 'email',
      email_id: data.emailId,
      notes: data.notes,
      metadata: data.metadata || {},
    })

  return { error }
}

/**
 * Get job history timeline
 */
export async function getJobHistory(jobId) {
  if (!supabase) return { data: [], error: 'Supabase not configured' }

  const { data, error } = await supabase
    .from('job_application_history')
    .select('*')
    .eq('job_id', jobId)
    .order('created_at', { ascending: false })

  return { data: data || [], error }
}

/**
 * Update job status in database
 */
export async function updateJobStatus(jobId, newStatus, emailUpdate = false) {
  if (!supabase) return { error: 'Supabase not configured' }

  const updates = {
    status: newStatus,
    updated_at: new Date().toISOString(),
  }

  if (emailUpdate) {
    updates.last_email_update = new Date().toISOString()
  }

  // Map internal stages to jobs table status
  const statusMapping = {
    saved: 'saved',
    applied: 'applied',
    screen: 'interview',
    interview_1: 'interview',
    interview_2: 'interview',
    technical: 'interview',
    final: 'interview',
    offer: 'offer',
    rejected: 'rejected',
    accepted: 'offer',
    declined: 'rejected',
    withdrawn: 'rejected',
  }

  updates.status = statusMapping[newStatus] || newStatus
  if (updates.status === 'applied') {
    updates.applied_date = new Date().toISOString()
  }

  const { error } = await supabase
    .from('jobs')
    .update(updates)
    .eq('id', jobId)

  if (error && emailUpdate) {
    const fallbackUpdates = { ...updates }
    delete fallbackUpdates.last_email_update

    const { error: fallbackError } = await supabase
      .from('jobs')
      .update(fallbackUpdates)
      .eq('id', jobId)

    return { error: fallbackError }
  }

  return { error }
}

/**
 * Update job with interview details
 */
export async function updateJobInterviewDetails(jobId, interviewDetails) {
  if (!supabase) return { error: 'Supabase not configured' }

  const updates = {
    updated_at: new Date().toISOString(),
  }

  // Map extracted details to job fields
  if (interviewDetails.interview_date) {
    updates.interview_date = interviewDetails.interview_date
  }
  if (interviewDetails.meeting_link) {
    updates.interview_link = interviewDetails.meeting_link
  }
  if (interviewDetails.meeting_type) {
    updates.interview_type = interviewDetails.meeting_type
  }
  if (interviewDetails.interviewer_name) {
    updates.interviewer_name = interviewDetails.interviewer_name
  }

  // Only update if we have something to update
  if (Object.keys(updates).length <= 1) {
    return { error: null } // Nothing to update
  }

  console.log('Updating job interview details:', { jobId, updates })

  const { error } = await supabase
    .from('jobs')
    .update(updates)
    .eq('id', jobId)

  return { error }
}

export default {
  detectStageFromEmail,
  resolveNextStage,
  extractInterviewDetails,
  addJobHistory,
  getJobHistory,
  updateJobStatus,
  updateJobInterviewDetails,
}
