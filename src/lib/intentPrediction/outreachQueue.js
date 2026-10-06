/**
 * Outreach Queue Manager
 * Handles scheduling, rate limiting, and sending outreach emails
 * Part of Intent Prediction Phase 2: AI Outbound Agent
 */

import { supabase } from '../supabase'
import { sendEmail, sendEmailWithAttachment, fetchFileAsBase64 } from '../gmailApi'
import { updateContactStatus } from './contactFinder'

// Default sending configuration
const DEFAULT_CONFIG = {
  maxEmailsPerDay: 20,
  maxEmailsPerHour: 5,
  minDelaySeconds: 60,
  sendWindowStart: '09:00',
  sendWindowEnd: '17:00',
  sendTimezone: 'America/New_York',
  sendDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  warmupWeeks: {
    1: 10,
    2: 15,
    3: 20,
    4: 30,
  },
}

/**
 * Get user's outreach settings
 */
export async function getOutreachSettings(userId) {
  const { data, error } = await supabase
    .from('intent_outreach_settings')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching outreach settings:', error)
  }

  return data || null
}

/**
 * Create or update outreach settings
 */
export async function saveOutreachSettings(userId, settings) {
  const { data, error } = await supabase
    .from('intent_outreach_settings')
    .upsert({
      user_id: userId,
      ...settings,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id',
    })
    .select()
    .single()

  if (error) {
    console.error('Error saving outreach settings:', error)
    return { success: false, error: error.message }
  }

  return { success: true, settings: data }
}

/**
 * Check if we can send more emails today
 */
export async function checkDailyLimit(userId) {
  const settings = await getOutreachSettings(userId)
  const maxPerDay = settings?.max_emails_per_day || DEFAULT_CONFIG.maxEmailsPerDay

  // Get warmup multiplier
  const warmupMultiplier = getWarmupMultiplier(settings?.warmup_started_at)
  const adjustedMax = Math.floor(maxPerDay * warmupMultiplier)

  // Count today's sent emails
  const today = new Date().toISOString().split('T')[0]
  const { count, error } = await supabase
    .from('intent_outreach')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'sent')
    .gte('sent_at', `${today}T00:00:00`)
    .lt('sent_at', `${today}T23:59:59`)

  if (error) {
    console.error('Error checking daily limit:', error)
    return { canSend: false, sent: 0, limit: adjustedMax }
  }

  return {
    canSend: count < adjustedMax,
    sent: count,
    limit: adjustedMax,
    remaining: adjustedMax - count,
  }
}

/**
 * Check if we can send this hour
 */
export async function checkHourlyLimit(userId) {
  const settings = await getOutreachSettings(userId)
  const maxPerHour = settings?.max_emails_per_hour || DEFAULT_CONFIG.maxEmailsPerHour

  // Count this hour's sent emails
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count, error } = await supabase
    .from('intent_outreach')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'sent')
    .gte('sent_at', hourAgo)

  if (error) {
    console.error('Error checking hourly limit:', error)
    return { canSend: false, sent: 0, limit: maxPerHour }
  }

  return {
    canSend: count < maxPerHour,
    sent: count,
    limit: maxPerHour,
    remaining: maxPerHour - count,
  }
}

/**
 * Check if current time is within sending window
 */
export function isWithinSendingWindow(settings) {
  const now = new Date()
  const dayOfWeek = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()

  const sendDays = settings?.send_days || DEFAULT_CONFIG.sendDays
  if (!sendDays.includes(dayOfWeek)) {
    return false
  }

  const currentTime = now.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    timeZone: settings?.send_timezone || DEFAULT_CONFIG.sendTimezone,
  })

  const start = settings?.send_window_start || DEFAULT_CONFIG.sendWindowStart
  const end = settings?.send_window_end || DEFAULT_CONFIG.sendWindowEnd

  return currentTime >= start && currentTime <= end
}

/**
 * Get warmup multiplier based on how long user has been sending
 */
function getWarmupMultiplier(warmupStartedAt) {
  if (!warmupStartedAt) return 0.5 // First week default

  const startDate = new Date(warmupStartedAt)
  const now = new Date()
  const weeksSinceStart = Math.floor((now - startDate) / (7 * 24 * 60 * 60 * 1000)) + 1

  if (weeksSinceStart >= 4) return 1.0
  if (weeksSinceStart === 3) return 0.75
  if (weeksSinceStart === 2) return 0.5
  return 0.33 // Week 1
}

/**
 * Queue an email for sending
 */
export async function queueEmail({
  companyId = null,
  contactId = null,
  userId,
  subject,
  body,
  emailType = 'initial',
  scheduledAt = null,
  sequenceId = null,
  sequencePosition = 1,
  signalsUsed = [],
  // Direct contact info (for when contact isn't in intent_company_contacts table)
  contactEmail = null,
  contactName = null,
  contactTitle = null,
  // For Map Discovery - store reference without FK constraint
  mapDiscoveryBusinessId = null,
}) {
  // Calculate scheduled time if not provided
  if (!scheduledAt) {
    scheduledAt = await calculateNextSendTime(userId)
  }

  // Build insert object - only include company_id if it's a valid intent_companies ID
  const insertData = {
    user_id: userId,
    subject,
    body,
    email_type: emailType,
    status: 'queued',
    scheduled_at: scheduledAt,
    sequence_id: sequenceId,
    sequence_position: sequencePosition,
    signals_used: signalsUsed,
    // Store contact info directly for reliability
    contact_email: contactEmail,
    contact_name: contactName,
    contact_title: contactTitle,
  }

  // Only add company_id if provided (for Intent Prediction companies)
  if (companyId) {
    insertData.company_id = companyId
  }
  if (contactId) {
    insertData.contact_id = contactId
  }

  // For map discovery, we store the source in signals_used array
  if (mapDiscoveryBusinessId && !signalsUsed.includes('map_discovery')) {
    insertData.signals_used = [...signalsUsed, 'map_discovery']
  }

  const { data, error } = await supabase
    .from('intent_outreach')
    .insert(insertData)
    .select()
    .single()

  if (error) {
    console.error('Error queuing email:', error)
    return { success: false, error: error.message }
  }

  return { success: true, outreach: data }
}

/**
 * Calculate next available send time
 */
async function calculateNextSendTime(userId) {
  const settings = await getOutreachSettings(userId)

  // Get last sent email time
  const { data: lastSent } = await supabase
    .from('intent_outreach')
    .select('sent_at')
    .eq('user_id', userId)
    .eq('status', 'sent')
    .order('sent_at', { ascending: false })
    .limit(1)
    .single()

  const minDelay = (settings?.min_delay_seconds || DEFAULT_CONFIG.minDelaySeconds) * 1000
  let nextTime = new Date()

  if (lastSent?.sent_at) {
    const lastSentTime = new Date(lastSent.sent_at)
    const minNextTime = new Date(lastSentTime.getTime() + minDelay)
    if (minNextTime > nextTime) {
      nextTime = minNextTime
    }
  }

  // Adjust to sending window if needed
  const startHour = parseInt((settings?.send_window_start || DEFAULT_CONFIG.sendWindowStart).split(':')[0])
  const endHour = parseInt((settings?.send_window_end || DEFAULT_CONFIG.sendWindowEnd).split(':')[0])

  if (nextTime.getHours() < startHour) {
    nextTime.setHours(startHour, 0, 0, 0)
  } else if (nextTime.getHours() >= endHour) {
    // Move to next day
    nextTime.setDate(nextTime.getDate() + 1)
    nextTime.setHours(startHour, 0, 0, 0)
  }

  // Skip weekends if not in send days
  const sendDays = settings?.send_days || DEFAULT_CONFIG.sendDays
  while (!sendDays.includes(nextTime.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase())) {
    nextTime.setDate(nextTime.getDate() + 1)
    nextTime.setHours(startHour, 0, 0, 0)
  }

  return nextTime.toISOString()
}

/**
 * Get pending emails ready to send
 */
export async function getPendingEmails(userId, limit = 5) {
  const { data, error } = await supabase
    .from('intent_outreach')
    .select(`
      *,
      contact:intent_company_contacts(*),
      company:intent_companies(*)
    `)
    .eq('user_id', userId)
    .eq('status', 'queued')
    .lte('scheduled_at', new Date().toISOString())
    .order('scheduled_at', { ascending: true })
    .limit(limit)

  if (error) {
    console.error('Error fetching pending emails:', error)
    return []
  }

  return data || []
}

/**
 * Send a single outreach email via Gmail
 * @param {string} outreachId - Outreach record ID
 * @param {string} accessToken - Gmail access token
 * @param {string} userEmail - User's email address
 * @param {Object} options - Optional settings
 * @param {boolean} options.attachResume - Whether to attach resume
 * @param {string} options.resumeUrl - Resume URL (required if attachResume is true)
 * @param {string} options.resumeFileName - Resume file name
 */
export async function sendOutreachEmail(outreachId, accessToken, userEmail, options = {}) {
  const { attachResume = false, resumeUrl = null, resumeFileName = null } = options

  // Get outreach details
  const { data: outreach, error: fetchError } = await supabase
    .from('intent_outreach')
    .select(`
      *,
      contact:intent_company_contacts(*),
      company:intent_companies(*)
    `)
    .eq('id', outreachId)
    .single()

  if (fetchError || !outreach) {
    return { success: false, error: 'Outreach not found' }
  }

  // Get email from contact relation OR direct field
  const recipientEmail = outreach.contact?.email || outreach.contact_email
  const recipientName = outreach.contact?.name || outreach.contact_name

  if (!recipientEmail) {
    await updateOutreachStatus(outreachId, 'failed', 'No contact email')
    return { success: false, error: 'No contact email' }
  }

  // Check if contact is blacklisted
  const { data: blacklisted } = await supabase
    .from('intent_contact_blacklist')
    .select('id')
    .eq('user_id', outreach.user_id)
    .eq('email', recipientEmail)
    .limit(1)

  if (blacklisted?.length > 0) {
    await updateOutreachStatus(outreachId, 'cancelled', 'Contact blacklisted')
    return { success: false, error: 'Contact blacklisted' }
  }

  // Update status to sending (clear any previous error)
  await supabase
    .from('intent_outreach')
    .update({
      status: 'sending',
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', outreachId)

  try {
    let result

    // Send with or without attachment
    if (attachResume && resumeUrl) {
      // Fetch resume as base64
      const { data: resumeData, mimeType, error: fetchResumeError } = await fetchFileAsBase64(resumeUrl)

      if (fetchResumeError || !resumeData) {
        console.warn('Failed to fetch resume, sending without attachment:', fetchResumeError)
        // Fall back to sending without attachment
        result = await sendEmail(accessToken, {
          to: recipientEmail,
          subject: outreach.subject,
          body: outreach.body,
          from: userEmail,
        })
      } else {
        // Send with resume attachment
        result = await sendEmailWithAttachment(accessToken, {
          to: recipientEmail,
          subject: outreach.subject,
          body: outreach.body,
          from: userEmail,
          attachment: {
            name: resumeFileName || 'Resume.pdf',
            mimeType: mimeType || 'application/pdf',
            data: resumeData,
          },
        })
      }
    } else {
      // Send without attachment
      result = await sendEmail(accessToken, {
        to: recipientEmail,
        subject: outreach.subject,
        body: outreach.body,
        from: userEmail,
      })
    }

    if (result.success) {
      // Update outreach record
      await supabase
        .from('intent_outreach')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
          gmail_message_id: result.messageId,
          gmail_thread_id: result.threadId,
          updated_at: new Date().toISOString(),
        })
        .eq('id', outreachId)

      // Update contact status (only if we have a contact_id)
      if (outreach.contact_id) {
        await updateContactStatus(
          outreach.contact_id,
          'contacted',
          new Date().toISOString()
        )

        // Increment contact's total emails sent
        await supabase
          .from('intent_company_contacts')
          .update({
            total_emails_sent: (outreach.contact?.total_emails_sent || 0) + 1,
          })
          .eq('id', outreach.contact_id)
      }

      // Update daily stats
      await updateDailyStats(outreach.user_id, 'emails_sent')

      // Schedule follow-up if this is initial email
      if (outreach.email_type === 'initial') {
        await scheduleFollowup(outreach)
      }

      return {
        success: true,
        messageId: result.messageId,
        threadId: result.threadId,
      }
    } else {
      // Keep in queue with error message so user can retry
      await updateOutreachStatusWithRetry(outreachId, result.error)
      return { success: false, error: result.error }
    }
  } catch (error) {
    // Keep in queue with error message so user can retry
    await updateOutreachStatusWithRetry(outreachId, error.message)
    return { success: false, error: error.message }
  }
}

/**
 * Update outreach status
 */
async function updateOutreachStatus(outreachId, status, errorMessage = null) {
  const updates = {
    status,
    updated_at: new Date().toISOString(),
  }

  if (errorMessage) {
    updates.error_message = errorMessage
  }

  await supabase
    .from('intent_outreach')
    .update(updates)
    .eq('id', outreachId)
}

/**
 * Update outreach status with retry - keeps email in queue after failure
 */
async function updateOutreachStatusWithRetry(outreachId, errorMessage) {
  // Get current retry count
  const { data: outreach } = await supabase
    .from('intent_outreach')
    .select('retry_count')
    .eq('id', outreachId)
    .single()

  const retryCount = (outreach?.retry_count || 0) + 1

  // If too many retries (3+), mark as failed permanently
  const status = retryCount >= 3 ? 'failed' : 'queued'

  await supabase
    .from('intent_outreach')
    .update({
      status,
      error_message: errorMessage,
      retry_count: retryCount,
      updated_at: new Date().toISOString(),
    })
    .eq('id', outreachId)
}

/**
 * Schedule follow-up emails
 */
async function scheduleFollowup(outreach) {
  const settings = await getOutreachSettings(outreach.user_id)

  const followupDays = {
    followup_1: settings?.followup_1_days || 3,
    followup_2: settings?.followup_2_days || 7,
    followup_3: settings?.followup_3_days || 14,
  }

  // Schedule follow-up 1
  const followup1Date = new Date(outreach.sent_at)
  followup1Date.setDate(followup1Date.getDate() + followupDays.followup_1)

  await supabase
    .from('intent_outreach')
    .insert({
      company_id: outreach.company_id,
      contact_id: outreach.contact_id,
      user_id: outreach.user_id,
      subject: `Re: ${outreach.subject}`,
      body: '[AI will generate follow-up]', // Placeholder, will be generated when sending
      email_type: 'followup_1',
      status: 'queued',
      scheduled_at: followup1Date.toISOString(),
      sequence_id: outreach.sequence_id || outreach.id,
      sequence_position: 2,
      gmail_thread_id: outreach.gmail_thread_id, // Same thread
    })
}

/**
 * Update daily stats
 */
async function updateDailyStats(userId, field, increment = 1) {
  const today = new Date().toISOString().split('T')[0]

  // Try to update existing record
  const { data: existing } = await supabase
    .from('intent_outreach_stats')
    .select('id, ' + field)
    .eq('user_id', userId)
    .eq('date', today)
    .single()

  if (existing) {
    await supabase
      .from('intent_outreach_stats')
      .update({ [field]: (existing[field] || 0) + increment })
      .eq('id', existing.id)
  } else {
    await supabase
      .from('intent_outreach_stats')
      .insert({
        user_id: userId,
        date: today,
        [field]: increment,
      })
  }
}

/**
 * Process outreach queue - call this periodically
 */
export async function processOutreachQueue(userId, accessToken, userEmail) {
  const settings = await getOutreachSettings(userId)

  // Check if within sending window
  if (!isWithinSendingWindow(settings)) {
    return { processed: 0, reason: 'Outside sending window' }
  }

  // Check daily limit
  const dailyLimit = await checkDailyLimit(userId)
  if (!dailyLimit.canSend) {
    return { processed: 0, reason: 'Daily limit reached', sent: dailyLimit.sent, limit: dailyLimit.limit }
  }

  // Check hourly limit
  const hourlyLimit = await checkHourlyLimit(userId)
  if (!hourlyLimit.canSend) {
    return { processed: 0, reason: 'Hourly limit reached', sent: hourlyLimit.sent, limit: hourlyLimit.limit }
  }

  // Get pending emails
  const toSend = Math.min(hourlyLimit.remaining, dailyLimit.remaining, 5) // Max 5 at a time
  const pendingEmails = await getPendingEmails(userId, toSend)

  if (pendingEmails.length === 0) {
    return { processed: 0, reason: 'No pending emails' }
  }

  // Send emails
  const results = []
  const minDelay = (settings?.min_delay_seconds || DEFAULT_CONFIG.minDelaySeconds) * 1000

  for (const email of pendingEmails) {
    const result = await sendOutreachEmail(email.id, accessToken, userEmail)
    results.push({ id: email.id, ...result })

    // Wait between sends
    if (pendingEmails.indexOf(email) < pendingEmails.length - 1) {
      await new Promise(resolve => setTimeout(resolve, minDelay))
    }
  }

  const successful = results.filter(r => r.success).length

  return {
    processed: results.length,
    successful,
    failed: results.length - successful,
    results,
  }
}

/**
 * Pause all queued emails for a user
 */
export async function pauseOutreach(userId) {
  const { error } = await supabase
    .from('intent_outreach')
    .update({ status: 'paused' })
    .eq('user_id', userId)
    .eq('status', 'queued')

  return !error
}

/**
 * Resume paused emails
 */
export async function resumeOutreach(userId) {
  const { error } = await supabase
    .from('intent_outreach')
    .update({ status: 'queued' })
    .eq('user_id', userId)
    .eq('status', 'paused')

  return !error
}

/**
 * Cancel a specific outreach
 */
export async function cancelOutreach(outreachId) {
  const { error } = await supabase
    .from('intent_outreach')
    .update({
      status: 'cancelled',
      updated_at: new Date().toISOString(),
    })
    .eq('id', outreachId)
    .in('status', ['draft', 'queued', 'paused'])

  return !error
}

/**
 * Get outreach queue for display
 */
export async function getOutreachQueue(userId, status = null, limit = 50) {
  let query = supabase
    .from('intent_outreach')
    .select(`
      *,
      contact:intent_company_contacts(name, email, job_title),
      company:intent_companies(company_name, industry)
    `)
    .eq('user_id', userId)
    .order('scheduled_at', { ascending: true })
    .limit(limit)

  if (status) {
    query = query.eq('status', status)
  } else {
    // Include failed and sending so user can see stuck/failed emails
    query = query.in('status', ['queued', 'paused', 'pending', 'failed', 'sending'])
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching outreach queue:', error)
    return []
  }

  return data || []
}

/**
 * Get outreach history
 */
export async function getOutreachHistory(userId, limit = 100) {
  const { data, error } = await supabase
    .from('intent_outreach')
    .select(`
      *,
      contact:intent_company_contacts(name, email, job_title),
      company:intent_companies(company_name, industry)
    `)
    .eq('user_id', userId)
    .in('status', ['sent', 'opened', 'clicked', 'replied', 'bounced', 'failed'])
    .order('sent_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching outreach history:', error)
    return []
  }

  return data || []
}

/**
 * Get outreach stats
 */
export async function getOutreachStats(userId, days = 30) {
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)

  const { data, error } = await supabase
    .from('intent_outreach_stats')
    .select('*')
    .eq('user_id', userId)
    .gte('date', startDate.toISOString().split('T')[0])
    .order('date', { ascending: true })

  if (error) {
    console.error('Error fetching outreach stats:', error)
    return null
  }

  // Aggregate stats
  const totals = (data || []).reduce((acc, day) => ({
    emails_sent: acc.emails_sent + (day.emails_sent || 0),
    emails_opened: acc.emails_opened + (day.emails_opened || 0),
    emails_clicked: acc.emails_clicked + (day.emails_clicked || 0),
    emails_replied: acc.emails_replied + (day.emails_replied || 0),
    emails_bounced: acc.emails_bounced + (day.emails_bounced || 0),
    positive_replies: acc.positive_replies + (day.positive_replies || 0),
    meetings_booked: acc.meetings_booked + (day.meetings_booked || 0),
    deals_closed: acc.deals_closed + (day.deals_closed || 0),
  }), {
    emails_sent: 0,
    emails_opened: 0,
    emails_clicked: 0,
    emails_replied: 0,
    emails_bounced: 0,
    positive_replies: 0,
    meetings_booked: 0,
    deals_closed: 0,
  })

  return {
    totals,
    daily: data || [],
    openRate: totals.emails_sent > 0 ? (totals.emails_opened / totals.emails_sent * 100).toFixed(1) : 0,
    replyRate: totals.emails_sent > 0 ? (totals.emails_replied / totals.emails_sent * 100).toFixed(1) : 0,
    meetingRate: totals.emails_sent > 0 ? (totals.meetings_booked / totals.emails_sent * 100).toFixed(1) : 0,
  }
}

export default {
  getOutreachSettings,
  saveOutreachSettings,
  checkDailyLimit,
  checkHourlyLimit,
  isWithinSendingWindow,
  queueEmail,
  getPendingEmails,
  sendOutreachEmail,
  processOutreachQueue,
  pauseOutreach,
  resumeOutreach,
  cancelOutreach,
  getOutreachQueue,
  getOutreachHistory,
  getOutreachStats,
}
