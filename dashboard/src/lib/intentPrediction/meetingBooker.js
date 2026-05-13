/**
 * Meeting Booker
 * Handles meeting scheduling with Google Calendar integration
 * Part of Intent Prediction Phase 2: AI Outbound Agent
 */

import { supabase } from '../supabase'
import { sendEmail } from '../gmailApi'
import {
  createCalendarEvent,
  deleteCalendarEvent,
  isGoogleSignedIn,
} from '../googleCalendar'

// Default meeting types
export const MEETING_TYPES = {
  DISCOVERY: 'discovery',
  FOLLOWUP: 'followup',
  PROPOSAL: 'proposal',
  CLOSING: 'closing',
  OTHER: 'other',
}

/**
 * Create a meeting directly in Google Calendar
 */
export async function createMeetingInCalendar({
  title,
  description,
  startDateTime,
  durationMinutes = 30,
  attendeeEmail,
  attendeeName,
  meetingLink = null,
}) {
  if (!isGoogleSignedIn()) {
    return {
      success: false,
      error: 'Not signed in to Google Calendar',
    }
  }

  try {
    const startDate = new Date(startDateTime)
    const endDate = new Date(startDate.getTime() + durationMinutes * 60000)

    const eventDescription = `${description}

Attendee: ${attendeeName} (${attendeeEmail})
${meetingLink ? `\nMeeting Link: ${meetingLink}` : ''}

---
Created by JobHunt AI - Outbound Agent`

    const event = await createCalendarEvent({
      title,
      description: eventDescription,
      startDateTime: startDate.toISOString(),
      endDateTime: endDate.toISOString(),
      location: meetingLink || 'Video Call',
    })

    return {
      success: true,
      googleEventId: event.id,
      htmlLink: event.htmlLink,
      startTime: startDate.toISOString(),
      endTime: endDate.toISOString(),
    }
  } catch (error) {
    console.error('Error creating calendar event:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Get available time slots from Google Calendar
 */
export async function getAvailableSlots({
  startDate,
  endDate,
  slotDuration = 30,
  workingHoursStart = 9,
  workingHoursEnd = 17,
}) {
  // This is a simplified version - in production you'd use Google Calendar's freebusy API
  const slots = []
  const current = new Date(startDate)

  while (current < endDate) {
    const dayOfWeek = current.getDay()

    // Skip weekends
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      for (let hour = workingHoursStart; hour < workingHoursEnd; hour++) {
        const slotStart = new Date(current)
        slotStart.setHours(hour, 0, 0, 0)

        const slotEnd = new Date(slotStart.getTime() + slotDuration * 60000)

        // Only include future slots
        if (slotStart > new Date()) {
          slots.push({
            start: slotStart.toISOString(),
            end: slotEnd.toISOString(),
            formatted: slotStart.toLocaleString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            }),
          })
        }
      }
    }

    current.setDate(current.getDate() + 1)
  }

  return slots.slice(0, 20) // Return max 20 slots
}

/**
 * Send meeting booking email with time slots
 */
export async function sendMeetingBookingEmail({
  outreachId,
  contact,
  company,
  availableSlots = null,
  accessToken,
  userEmail,
  userId,
  customMessage = null,
}) {
  // Get available slots if not provided
  if (!availableSlots) {
    const startDate = new Date()
    const endDate = new Date()
    endDate.setDate(endDate.getDate() + 7) // Next 7 days
    availableSlots = await getAvailableSlots({ startDate, endDate })
  }

  const slotsText = availableSlots.slice(0, 5).map((slot, i) =>
    `${i + 1}. ${slot.formatted}`
  ).join('\n')

  const subject = `Let's chat - ${company.company_name}`

  const body = customMessage || `Hi ${contact.name?.split(' ')[0] || 'there'},

Great to hear from you! Here are some times that work for a quick call:

${slotsText}

Just reply with a number that works for you, or suggest another time!

Looking forward to chatting!

Best,
${userEmail.split('@')[0]}`

  try {
    // Send email
    const result = await sendEmail(accessToken, {
      to: contact.email,
      subject,
      body,
      from: userEmail,
    })

    if (result.success) {
      // Create meeting record (pending scheduling)
      await createMeetingRecord({
        companyId: company.id,
        contactId: contact.id,
        userId,
        outreachId,
        meetingType: MEETING_TYPES.DISCOVERY,
        calendlyEventUri: null, // Will be filled when they book
        meetingLink: null,
        status: 'link_sent',
      })

      // Update outreach status
      await supabase
        .from('intent_outreach')
        .update({
          status: 'meeting_link_sent',
          updated_at: new Date().toISOString(),
        })
        .eq('id', outreachId)

      // Update contact status
      await supabase
        .from('intent_company_contacts')
        .update({ outreach_status: 'meeting' })
        .eq('id', contact.id)

      return { success: true, messageId: result.id }
    } else {
      return { success: false, error: result.error }
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Create meeting record in database
 */
async function createMeetingRecord({
  companyId,
  contactId,
  userId,
  outreachId,
  meetingType,
  scheduledAt = null,
  durationMinutes = 30,
  calendlyEventId = null,
  calendlyEventUri = null,
  googleEventId = null,
  meetingLink = null,
  location = 'video',
  status = 'pending',
}) {
  const { data, error } = await supabase
    .from('intent_meetings')
    .insert({
      company_id: companyId,
      contact_id: contactId,
      user_id: userId,
      outreach_id: outreachId,
      meeting_type: meetingType,
      scheduled_at: scheduledAt,
      duration_minutes: durationMinutes,
      calendly_event_id: calendlyEventId,
      calendly_event_uri: calendlyEventUri,
      google_event_id: googleEventId,
      meeting_link: meetingLink,
      location,
      status,
    })
    .select()
    .single()

  if (error) {
    console.error('Error creating meeting record:', error)
    return null
  }

  return data
}

/**
 * Handle Calendly webhook (invitee.created)
 */
export async function handleCalendlyWebhook(payload) {
  const { event, payload: eventData } = payload

  if (event !== 'invitee.created') {
    return { success: true, ignored: true }
  }

  const invitee = eventData.invitee
  const scheduledEvent = eventData.scheduled_event

  // Find matching meeting record by email
  const { data: meetings } = await supabase
    .from('intent_meetings')
    .select(`
      *,
      contact:intent_company_contacts(*),
      company:intent_companies(*),
      outreach:intent_outreach(*)
    `)
    .eq('status', 'link_sent')

  // Match by invitee email
  const meeting = meetings?.find(m =>
    m.contact?.email?.toLowerCase() === invitee.email?.toLowerCase()
  )

  if (!meeting) {
    // Could be a booking from someone else, create new record
    console.log('No matching meeting record found for:', invitee.email)
    return { success: true, noMatch: true }
  }

  // Update meeting record
  await supabase
    .from('intent_meetings')
    .update({
      status: 'scheduled',
      scheduled_at: scheduledEvent.start_time,
      calendly_event_id: scheduledEvent.uuid,
      calendly_event_uri: scheduledEvent.uri,
      meeting_link: scheduledEvent.location?.join_url || meeting.meeting_link,
      title: `Discovery Call: ${meeting.company?.company_name}`,
      updated_at: new Date().toISOString(),
    })
    .eq('id', meeting.id)

  // Update contact status
  await supabase
    .from('intent_company_contacts')
    .update({ outreach_status: 'meeting' })
    .eq('id', meeting.contact_id)

  // Update company intent status
  await supabase
    .from('intent_companies')
    .update({
      status: 'meeting_scheduled',
      updated_at: new Date().toISOString(),
    })
    .eq('id', meeting.company_id)

  // Update outreach
  if (meeting.outreach_id) {
    await supabase
      .from('intent_outreach')
      .update({
        status: 'meeting_booked',
        updated_at: new Date().toISOString(),
      })
      .eq('id', meeting.outreach_id)
  }

  // Update daily stats
  const today = new Date().toISOString().split('T')[0]
  const { data: stats } = await supabase
    .from('intent_outreach_stats')
    .select('id, meetings_booked')
    .eq('user_id', meeting.user_id)
    .eq('date', today)
    .single()

  if (stats) {
    await supabase
      .from('intent_outreach_stats')
      .update({ meetings_booked: (stats.meetings_booked || 0) + 1 })
      .eq('id', stats.id)
  } else {
    await supabase
      .from('intent_outreach_stats')
      .insert({
        user_id: meeting.user_id,
        date: today,
        meetings_booked: 1,
      })
  }

  // Generate meeting prep notes
  await generateMeetingPrep(meeting.id)

  return {
    success: true,
    meetingId: meeting.id,
    companyName: meeting.company?.company_name,
    scheduledAt: scheduledEvent.start_time,
  }
}

/**
 * Generate meeting preparation notes
 */
async function generateMeetingPrep(meetingId) {
  const { data: meeting } = await supabase
    .from('intent_meetings')
    .select(`
      *,
      contact:intent_company_contacts(*),
      company:intent_companies(*),
      outreach:intent_outreach(*)
    `)
    .eq('id', meetingId)
    .single()

  if (!meeting) return

  // Get company signals
  const { data: signals } = await supabase
    .from('intent_signals')
    .select('*')
    .eq('company_id', meeting.company_id)
    .order('detected_at', { ascending: false })
    .limit(10)

  // Get conversation history
  const { data: conversations } = await supabase
    .from('intent_conversation_history')
    .select('*')
    .eq('company_id', meeting.company_id)
    .order('created_at', { ascending: true })

  // Build prep notes
  const prepNotes = buildPrepNotes({
    company: meeting.company,
    contact: meeting.contact,
    signals: signals || [],
    conversations: conversations || [],
    outreach: meeting.outreach,
  })

  // Save prep notes
  await supabase
    .from('intent_meetings')
    .update({ prep_notes: prepNotes })
    .eq('id', meetingId)
}

/**
 * Build meeting prep notes
 */
function buildPrepNotes({ company, contact, signals, conversations, outreach }) {
  const signalSummary = signals.map(s => {
    switch (s.signal_type) {
      case 'hiring':
        return `- Hiring: ${s.signal_data?.job_count || 1} ${s.signal_data?.job_title || 'developer'} positions`
      case 'funding':
        return `- Funding: ${s.signal_data?.round || 'Recent'} round (${s.signal_data?.amount || 'undisclosed'})`
      case 'new_leadership':
        return `- New Leadership: ${s.signal_data?.person_name || 'Someone'} joined as ${s.signal_data?.title || 'leader'}`
      default:
        return `- ${s.signal_type}: ${JSON.stringify(s.signal_data)}`
    }
  }).join('\n')

  const conversationSummary = conversations.length > 0
    ? conversations.map(c =>
        `[${c.direction === 'outbound' ? 'You' : 'Them'}]: ${c.content?.substring(0, 200)}...`
      ).join('\n\n')
    : 'No prior conversation recorded.'

  return `
📋 MEETING PREP: ${company?.company_name || 'Company'}
${'='.repeat(50)}

👤 CONTACT
- Name: ${contact?.name || 'Unknown'}
- Title: ${contact?.job_title || 'Unknown'}
- Email: ${contact?.email || 'Unknown'}

🏢 COMPANY
- Industry: ${company?.industry || 'Unknown'}
- Size: ${company?.company_size || 'Unknown'}
- Location: ${company?.headquarters_location || 'Unknown'}
${company?.tech_stack?.length > 0 ? `- Tech Stack: ${company.tech_stack.join(', ')}` : ''}

📊 INTENT SIGNALS
${signalSummary || '- No signals recorded'}

💬 CONVERSATION SUMMARY
${conversationSummary}

🎯 SUGGESTED TALKING POINTS
1. Reference their ${signals[0]?.signal_type === 'hiring' ? 'hiring needs' : signals[0]?.signal_type === 'funding' ? 'recent funding' : 'current situation'}
2. Ask about their timeline and priorities
3. Understand their budget and decision process
4. Share relevant experience/case studies
5. Discuss engagement options (hourly, project, retainer)

❓ QUESTIONS TO ASK
- What's driving the need for help right now?
- What does success look like for this project?
- Who else is involved in the decision?
- What's your timeline for getting started?
- Have you worked with contractors/freelancers before?

📝 NOTES (add during/after meeting):
[Your notes here]
`.trim()
}

/**
 * Send meeting confirmation email after booking
 */
export async function sendMeetingConfirmationEmail({
  contact,
  company,
  meetingDetails,
  accessToken,
  userEmail,
}) {
  const meetingTime = new Date(meetingDetails.dateTime).toLocaleString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

  const subject = `Meeting Confirmed: ${meetingDetails.title}`

  const body = `Hi ${contact.name?.split(' ')[0] || 'there'},

Great! I've scheduled our meeting:

📅 ${meetingTime}
⏱️ Duration: ${meetingDetails.duration} minutes
${meetingDetails.meetingLink ? `🔗 Meeting Link: ${meetingDetails.meetingLink}` : ''}

Looking forward to chatting!

Best,
${userEmail.split('@')[0]}`

  try {
    const result = await sendEmail(accessToken, {
      to: contact.email,
      subject,
      body,
      from: userEmail,
    })

    return result
  } catch (error) {
    console.error('Error sending confirmation email:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Get upcoming meetings
 */
export async function getUpcomingMeetings(userId, days = 7) {
  const now = new Date()
  const futureDate = new Date()
  futureDate.setDate(futureDate.getDate() + days)

  const { data, error } = await supabase
    .from('intent_meetings')
    .select(`
      *,
      contact:intent_company_contacts(name, email, job_title),
      company:intent_companies(company_name, industry)
    `)
    .eq('user_id', userId)
    .in('status', ['scheduled', 'confirmed'])
    .gte('scheduled_at', now.toISOString())
    .lte('scheduled_at', futureDate.toISOString())
    .order('scheduled_at', { ascending: true })

  if (error) {
    console.error('Error fetching upcoming meetings:', error)
    return []
  }

  return data || []
}

/**
 * Get past meetings
 */
export async function getPastMeetings(userId, limit = 20) {
  const { data, error } = await supabase
    .from('intent_meetings')
    .select(`
      *,
      contact:intent_company_contacts(name, email, job_title),
      company:intent_companies(company_name, industry)
    `)
    .eq('user_id', userId)
    .in('status', ['completed', 'no_show'])
    .order('scheduled_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching past meetings:', error)
    return []
  }

  return data || []
}

/**
 * Update meeting outcome
 */
export async function updateMeetingOutcome(meetingId, {
  outcome,
  outcomeNotes,
  dealValue,
  followUpDate,
  followUpNotes,
  meetingNotes,
}) {
  const updates = {
    status: 'completed',
    outcome,
    outcome_notes: outcomeNotes,
    meeting_notes: meetingNotes,
    updated_at: new Date().toISOString(),
  }

  if (dealValue) updates.deal_value = dealValue
  if (followUpDate) updates.follow_up_date = followUpDate
  if (followUpNotes) updates.follow_up_notes = followUpNotes

  const { error } = await supabase
    .from('intent_meetings')
    .update(updates)
    .eq('id', meetingId)

  if (error) {
    console.error('Error updating meeting outcome:', error)
    return { success: false, error: error.message }
  }

  // If deal closed, update stats
  if (outcome === 'closed_won' && dealValue) {
    const { data: meeting } = await supabase
      .from('intent_meetings')
      .select('user_id')
      .eq('id', meetingId)
      .single()

    if (meeting) {
      const today = new Date().toISOString().split('T')[0]
      const { data: stats } = await supabase
        .from('intent_outreach_stats')
        .select('id, deals_closed, revenue_generated')
        .eq('user_id', meeting.user_id)
        .eq('date', today)
        .single()

      if (stats) {
        await supabase
          .from('intent_outreach_stats')
          .update({
            deals_closed: (stats.deals_closed || 0) + 1,
            revenue_generated: (stats.revenue_generated || 0) + parseFloat(dealValue),
          })
          .eq('id', stats.id)
      }
    }
  }

  return { success: true }
}

/**
 * Cancel a meeting
 */
export async function cancelMeeting(meetingId, reason = null) {
  const { error } = await supabase
    .from('intent_meetings')
    .update({
      status: 'cancelled',
      outcome_notes: reason,
      updated_at: new Date().toISOString(),
    })
    .eq('id', meetingId)

  return !error
}

/**
 * Send meeting reminder
 */
export async function sendMeetingReminder(meetingId, accessToken, userEmail) {
  const { data: meeting } = await supabase
    .from('intent_meetings')
    .select(`
      *,
      contact:intent_company_contacts(*),
      company:intent_companies(*)
    `)
    .eq('id', meetingId)
    .single()

  if (!meeting) {
    return { success: false, error: 'Meeting not found' }
  }

  const meetingTime = new Date(meeting.scheduled_at).toLocaleString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

  const body = `Hi ${meeting.contact?.name?.split(' ')[0] || 'there'},

Just a quick reminder about our call tomorrow at ${meetingTime}.

${meeting.meeting_link ? `Here's the meeting link: ${meeting.meeting_link}` : ''}

Looking forward to chatting!

Best,
${userEmail.split('@')[0]}`

  const result = await sendEmail(accessToken, {
    to: meeting.contact.email,
    subject: `Reminder: Our call tomorrow`,
    body,
    from: userEmail,
  })

  if (result.success) {
    // Mark reminder as sent
    await supabase
      .from('intent_meetings')
      .update({ reminder_sent_24h: true })
      .eq('id', meetingId)
  }

  return result
}

export default {
  createMeetingInCalendar,
  getAvailableSlots,
  sendMeetingBookingEmail,
  sendMeetingConfirmationEmail,
  handleCalendlyWebhook,
  getUpcomingMeetings,
  getPastMeetings,
  updateMeetingOutcome,
  cancelMeeting,
  sendMeetingReminder,
  MEETING_TYPES,
}
