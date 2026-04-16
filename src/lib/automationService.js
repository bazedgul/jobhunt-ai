/**
 * Automation Service
 * Handles follow-up reminders, email scheduling, sequences, and Gmail reply detection
 */

import { supabase } from './supabase'

// =====================================================
// FOLLOW-UP REMINDERS
// =====================================================

/**
 * Create a follow-up reminder
 */
export const createFollowUp = async (data, userId) => {
  const followUp = {
    id: `fu_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    client_id: data.clientId,
    reminder_date: data.reminderDate,
    reminder_type: data.type || 'follow_up',
    title: data.title,
    notes: data.notes || '',
    is_completed: false,
    sequence_id: data.sequenceId || null,
    sequence_step: data.sequenceStep || null,
    created_by: userId,
    created_at: new Date().toISOString(),
  }

  try {
    if (supabase) {
      const { data: result, error } = await supabase
        .from('freelancing_follow_ups')
        .insert(followUp)
        .select()
        .single()

      if (error) throw error
      return { data: result, error: null }
    } else {
      // localStorage fallback
      const stored = JSON.parse(localStorage.getItem('freelancing_follow_ups') || '[]')
      stored.push(followUp)
      localStorage.setItem('freelancing_follow_ups', JSON.stringify(stored))
      return { data: followUp, error: null }
    }
  } catch (err) {
    console.error('Create follow-up error:', err)
    return { data: null, error: err.message }
  }
}

/**
 * Get pending follow-ups for user
 */
export const getPendingFollowUps = async (userId) => {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('freelancing_follow_ups')
        .select(`
          *,
          client:freelancing_clients(id, company_name, owner_name, email, status)
        `)
        .eq('is_completed', false)
        .order('reminder_date', { ascending: true })

      if (error) throw error
      return { data: data || [], error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_follow_ups') || '[]')
      const clients = JSON.parse(localStorage.getItem('freelancing_clients') || '[]')

      const pending = stored
        .filter(f => !f.is_completed)
        .map(f => ({
          ...f,
          client: clients.find(c => c.id === f.client_id)
        }))
        .sort((a, b) => new Date(a.reminder_date) - new Date(b.reminder_date))

      return { data: pending, error: null }
    }
  } catch (err) {
    console.error('Get follow-ups error:', err)
    return { data: [], error: err.message }
  }
}

/**
 * Get follow-ups due today or overdue
 */
export const getDueFollowUps = async (userId) => {
  const now = new Date()
  const endOfDay = new Date(now)
  endOfDay.setHours(23, 59, 59, 999)

  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('freelancing_follow_ups')
        .select(`
          *,
          client:freelancing_clients(id, company_name, owner_name, email, status)
        `)
        .eq('is_completed', false)
        .lte('reminder_date', endOfDay.toISOString())
        .order('reminder_date', { ascending: true })

      if (error) throw error
      return { data: data || [], error: null }
    } else {
      const result = await getPendingFollowUps(userId)
      const due = (result.data || []).filter(f => new Date(f.reminder_date) <= endOfDay)
      return { data: due, error: null }
    }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

/**
 * Mark follow-up as completed
 */
export const completeFollowUp = async (followUpId) => {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('freelancing_follow_ups')
        .update({
          is_completed: true,
          completed_at: new Date().toISOString()
        })
        .eq('id', followUpId)
        .select()
        .single()

      if (error) throw error
      return { data, error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_follow_ups') || '[]')
      const updated = stored.map(f =>
        f.id === followUpId
          ? { ...f, is_completed: true, completed_at: new Date().toISOString() }
          : f
      )
      localStorage.setItem('freelancing_follow_ups', JSON.stringify(updated))
      return { data: updated.find(f => f.id === followUpId), error: null }
    }
  } catch (err) {
    return { data: null, error: err.message }
  }
}

/**
 * Delete follow-up
 */
export const deleteFollowUp = async (followUpId) => {
  try {
    if (supabase) {
      const { error } = await supabase
        .from('freelancing_follow_ups')
        .delete()
        .eq('id', followUpId)

      if (error) throw error
      return { error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_follow_ups') || '[]')
      const filtered = stored.filter(f => f.id !== followUpId)
      localStorage.setItem('freelancing_follow_ups', JSON.stringify(filtered))
      return { error: null }
    }
  } catch (err) {
    return { error: err.message }
  }
}

// =====================================================
// SCHEDULED EMAILS
// =====================================================

/**
 * Schedule an email for later
 */
export const scheduleEmail = async (data, userId) => {
  const scheduledEmail = {
    id: `se_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    client_id: data.clientId,
    subject: data.subject,
    content: data.content,
    scheduled_for: data.scheduledFor,
    status: 'pending',
    sequence_id: data.sequenceId || null,
    sequence_step: data.sequenceStep || null,
    created_by: userId,
    created_at: new Date().toISOString(),
  }

  try {
    if (supabase) {
      const { data: result, error } = await supabase
        .from('freelancing_scheduled_emails')
        .insert(scheduledEmail)
        .select()
        .single()

      if (error) throw error
      return { data: result, error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_scheduled_emails') || '[]')
      stored.push(scheduledEmail)
      localStorage.setItem('freelancing_scheduled_emails', JSON.stringify(stored))
      return { data: scheduledEmail, error: null }
    }
  } catch (err) {
    return { data: null, error: err.message }
  }
}

/**
 * Get scheduled emails
 */
export const getScheduledEmails = async (userId, status = 'pending') => {
  try {
    if (supabase) {
      let query = supabase
        .from('freelancing_scheduled_emails')
        .select(`
          *,
          client:freelancing_clients(id, company_name, owner_name, email)
        `)
        .order('scheduled_for', { ascending: true })

      if (status !== 'all') {
        query = query.eq('status', status)
      }

      const { data, error } = await query
      if (error) throw error
      return { data: data || [], error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_scheduled_emails') || '[]')
      const clients = JSON.parse(localStorage.getItem('freelancing_clients') || '[]')

      let filtered = stored
      if (status !== 'all') {
        filtered = stored.filter(e => e.status === status)
      }

      const result = filtered
        .map(e => ({ ...e, client: clients.find(c => c.id === e.client_id) }))
        .sort((a, b) => new Date(a.scheduled_for) - new Date(b.scheduled_for))

      return { data: result, error: null }
    }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

/**
 * Get emails due to be sent
 */
export const getDueScheduledEmails = async () => {
  const now = new Date().toISOString()

  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('freelancing_scheduled_emails')
        .select(`
          *,
          client:freelancing_clients(id, company_name, owner_name, email)
        `)
        .eq('status', 'pending')
        .lte('scheduled_for', now)
        .order('scheduled_for', { ascending: true })

      if (error) throw error
      return { data: data || [], error: null }
    } else {
      const result = await getScheduledEmails(null, 'pending')
      const due = (result.data || []).filter(e => new Date(e.scheduled_for) <= new Date())
      return { data: due, error: null }
    }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

/**
 * Update scheduled email status
 */
export const updateScheduledEmail = async (emailId, updates) => {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('freelancing_scheduled_emails')
        .update(updates)
        .eq('id', emailId)
        .select()
        .single()

      if (error) throw error
      return { data, error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_scheduled_emails') || '[]')
      const updated = stored.map(e => e.id === emailId ? { ...e, ...updates } : e)
      localStorage.setItem('freelancing_scheduled_emails', JSON.stringify(updated))
      return { data: updated.find(e => e.id === emailId), error: null }
    }
  } catch (err) {
    return { data: null, error: err.message }
  }
}

/**
 * Cancel scheduled email
 */
export const cancelScheduledEmail = async (emailId) => {
  return updateScheduledEmail(emailId, { status: 'cancelled' })
}

// =====================================================
// GMAIL REPLY DETECTION
// =====================================================

/**
 * Check Gmail for replies to sent emails
 * This uses the Gmail API through the user's connected account
 */
export const checkGmailReplies = async (accessToken, sentEmails) => {
  if (!accessToken || !sentEmails.length) {
    return { replies: [], error: null }
  }

  const replies = []

  try {
    // Get threads for each sent email
    for (const email of sentEmails) {
      if (!email.gmail_thread_id) continue

      try {
        const response = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/threads/${email.gmail_thread_id}?format=metadata&metadataHeaders=From&metadataHeaders=Date&metadataHeaders=Subject`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        )

        if (!response.ok) continue

        const thread = await response.json()

        // Check if there are more messages than when we sent
        // The thread should have at least 2 messages if there's a reply
        if (thread.messages && thread.messages.length > 1) {
          // Find messages that are not from us (replies)
          const userEmail = await getUserEmail(accessToken)

          for (const message of thread.messages) {
            const fromHeader = message.payload?.headers?.find(h => h.name === 'From')
            const from = fromHeader?.value || ''

            // If message is not from user, it's a reply
            if (!from.toLowerCase().includes(userEmail.toLowerCase())) {
              const dateHeader = message.payload?.headers?.find(h => h.name === 'Date')

              replies.push({
                outreachId: email.id,
                clientId: email.client_id,
                threadId: email.gmail_thread_id,
                messageId: message.id,
                from: from,
                date: dateHeader?.value,
                snippet: message.snippet,
              })
            }
          }
        }
      } catch (err) {
        console.log(`Error checking thread ${email.gmail_thread_id}:`, err)
      }
    }

    return { replies, error: null }
  } catch (err) {
    console.error('Gmail reply check error:', err)
    return { replies: [], error: err.message }
  }
}

/**
 * Get user's Gmail address
 */
const getUserEmail = async (accessToken) => {
  try {
    const response = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/profile',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    )

    if (response.ok) {
      const profile = await response.json()
      return profile.emailAddress || ''
    }
    return ''
  } catch (err) {
    return ''
  }
}

/**
 * Get recent sent emails for reply checking
 */
export const getSentEmailsForReplyCheck = async (userId, days = 30) => {
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - days)

  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('freelancing_outreach')
        .select('id, client_id, gmail_thread_id, gmail_message_id, sent_at, replied_at')
        .eq('status', 'sent')
        .is('replied_at', null)
        .gte('sent_at', cutoffDate.toISOString())
        .not('gmail_thread_id', 'is', null)

      if (error) throw error
      return { data: data || [], error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_outreach') || '[]')
      const filtered = stored.filter(e =>
        e.status === 'sent' &&
        !e.replied_at &&
        e.gmail_thread_id &&
        new Date(e.sent_at) >= cutoffDate
      )
      return { data: filtered, error: null }
    }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

/**
 * Mark email as replied and update client status
 */
export const markAsReplied = async (outreachId, clientId, replyData = {}) => {
  try {
    // Update outreach record
    if (supabase) {
      await supabase
        .from('freelancing_outreach')
        .update({
          replied_at: new Date().toISOString(),
          is_reply: false, // This is the original email, not the reply itself
          reply_content: replyData.snippet || null,
        })
        .eq('id', outreachId)

      // Update client status to 'replied' and set last_reply_at
      await supabase
        .from('freelancing_clients')
        .update({
          status: 'replied',
          last_reply_at: new Date().toISOString(),
        })
        .eq('id', clientId)
    } else {
      // localStorage fallback
      const outreach = JSON.parse(localStorage.getItem('freelancing_outreach') || '[]')
      const updated = outreach.map(e =>
        e.id === outreachId
          ? { ...e, replied_at: new Date().toISOString(), reply_content: replyData.snippet }
          : e
      )
      localStorage.setItem('freelancing_outreach', JSON.stringify(updated))

      const clients = JSON.parse(localStorage.getItem('freelancing_clients') || '[]')
      const updatedClients = clients.map(c =>
        c.id === clientId
          ? { ...c, status: 'replied', last_reply_at: new Date().toISOString() }
          : c
      )
      localStorage.setItem('freelancing_clients', JSON.stringify(updatedClients))
    }

    return { error: null }
  } catch (err) {
    return { error: err.message }
  }
}

// =====================================================
// SEQUENCES
// =====================================================

/**
 * Create a follow-up sequence
 */
export const createSequence = async (data, userId) => {
  const sequence = {
    id: `seq_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: data.name,
    description: data.description || '',
    steps: data.steps || [],
    is_active: true,
    times_used: 0,
    created_by: userId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  try {
    if (supabase) {
      const { data: result, error } = await supabase
        .from('freelancing_sequences')
        .insert(sequence)
        .select()
        .single()

      if (error) throw error
      return { data: result, error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_sequences') || '[]')
      stored.push(sequence)
      localStorage.setItem('freelancing_sequences', JSON.stringify(stored))
      return { data: sequence, error: null }
    }
  } catch (err) {
    return { data: null, error: err.message }
  }
}

/**
 * Get all sequences
 */
export const getSequences = async (userId) => {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('freelancing_sequences')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      return { data: data || [], error: null }
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_sequences') || '[]')
      return { data: stored, error: null }
    }
  } catch (err) {
    return { data: [], error: err.message }
  }
}

/**
 * Start a sequence for a client
 */
export const startSequenceForClient = async (clientId, sequenceId, userId) => {
  try {
    // Get the sequence
    let sequence
    if (supabase) {
      const { data, error } = await supabase
        .from('freelancing_sequences')
        .select('*')
        .eq('id', sequenceId)
        .single()

      if (error) throw error
      sequence = data
    } else {
      const stored = JSON.parse(localStorage.getItem('freelancing_sequences') || '[]')
      sequence = stored.find(s => s.id === sequenceId)
    }

    if (!sequence || !sequence.steps?.length) {
      return { error: 'Sequence not found or has no steps' }
    }

    // Update client with active sequence
    if (supabase) {
      await supabase
        .from('freelancing_clients')
        .update({
          active_sequence_id: sequenceId,
          sequence_paused: false,
        })
        .eq('id', clientId)

      // Increment times_used
      await supabase
        .from('freelancing_sequences')
        .update({ times_used: sequence.times_used + 1 })
        .eq('id', sequenceId)
    } else {
      const clients = JSON.parse(localStorage.getItem('freelancing_clients') || '[]')
      const updated = clients.map(c =>
        c.id === clientId
          ? { ...c, active_sequence_id: sequenceId, sequence_paused: false }
          : c
      )
      localStorage.setItem('freelancing_clients', JSON.stringify(updated))
    }

    // Schedule the first step (if it's an email)
    const firstStep = sequence.steps[0]
    if (firstStep.action === 'email') {
      const scheduledFor = new Date()
      scheduledFor.setDate(scheduledFor.getDate() + (firstStep.delay_days || 0))

      await scheduleEmail({
        clientId,
        subject: firstStep.subject,
        content: firstStep.content,
        scheduledFor: scheduledFor.toISOString(),
        sequenceId,
        sequenceStep: 0,
      }, userId)
    } else if (firstStep.action === 'reminder') {
      const reminderDate = new Date()
      reminderDate.setDate(reminderDate.getDate() + (firstStep.delay_days || 0))

      await createFollowUp({
        clientId,
        reminderDate: reminderDate.toISOString(),
        type: 'follow_up',
        title: firstStep.title || `Sequence: ${sequence.name} - Step 1`,
        notes: firstStep.notes,
        sequenceId,
        sequenceStep: 0,
      }, userId)
    }

    return { error: null }
  } catch (err) {
    return { error: err.message }
  }
}

/**
 * Process next step in sequence (called after an email is sent or action completed)
 */
export const processNextSequenceStep = async (clientId, currentStep, userId) => {
  try {
    // Get client's active sequence
    let client, sequence

    if (supabase) {
      const { data: clientData } = await supabase
        .from('freelancing_clients')
        .select('active_sequence_id, sequence_paused, status')
        .eq('id', clientId)
        .single()

      client = clientData

      if (client?.active_sequence_id) {
        const { data: seqData } = await supabase
          .from('freelancing_sequences')
          .select('*')
          .eq('id', client.active_sequence_id)
          .single()

        sequence = seqData
      }
    } else {
      const clients = JSON.parse(localStorage.getItem('freelancing_clients') || '[]')
      client = clients.find(c => c.id === clientId)

      if (client?.active_sequence_id) {
        const sequences = JSON.parse(localStorage.getItem('freelancing_sequences') || '[]')
        sequence = sequences.find(s => s.id === client.active_sequence_id)
      }
    }

    if (!sequence || client?.sequence_paused) {
      return { error: null } // No sequence or paused
    }

    // Check if client replied - stop sequence
    if (client?.status === 'replied') {
      await stopSequenceForClient(clientId)
      return { error: null, stopped: true, reason: 'client_replied' }
    }

    const nextStepIndex = currentStep + 1
    if (nextStepIndex >= sequence.steps.length) {
      // Sequence complete
      await stopSequenceForClient(clientId)
      return { error: null, completed: true }
    }

    const nextStep = sequence.steps[nextStepIndex]
    const scheduledFor = new Date()
    scheduledFor.setDate(scheduledFor.getDate() + (nextStep.delay_days || 1))

    if (nextStep.action === 'email') {
      await scheduleEmail({
        clientId,
        subject: nextStep.subject,
        content: nextStep.content,
        scheduledFor: scheduledFor.toISOString(),
        sequenceId: sequence.id,
        sequenceStep: nextStepIndex,
      }, userId)
    } else if (nextStep.action === 'reminder') {
      await createFollowUp({
        clientId,
        reminderDate: scheduledFor.toISOString(),
        type: 'follow_up',
        title: nextStep.title || `Sequence: ${sequence.name} - Step ${nextStepIndex + 1}`,
        notes: nextStep.notes,
        sequenceId: sequence.id,
        sequenceStep: nextStepIndex,
      }, userId)
    }

    return { error: null }
  } catch (err) {
    return { error: err.message }
  }
}

/**
 * Stop/pause sequence for client
 */
export const stopSequenceForClient = async (clientId, pause = false) => {
  try {
    if (supabase) {
      await supabase
        .from('freelancing_clients')
        .update({
          active_sequence_id: pause ? undefined : null,
          sequence_paused: pause,
        })
        .eq('id', clientId)

      // Cancel pending scheduled emails for this client's sequence
      if (!pause) {
        await supabase
          .from('freelancing_scheduled_emails')
          .update({ status: 'cancelled' })
          .eq('client_id', clientId)
          .eq('status', 'pending')
          .not('sequence_id', 'is', null)
      }
    } else {
      const clients = JSON.parse(localStorage.getItem('freelancing_clients') || '[]')
      const updated = clients.map(c =>
        c.id === clientId
          ? { ...c, active_sequence_id: pause ? c.active_sequence_id : null, sequence_paused: pause }
          : c
      )
      localStorage.setItem('freelancing_clients', JSON.stringify(updated))

      if (!pause) {
        const emails = JSON.parse(localStorage.getItem('freelancing_scheduled_emails') || '[]')
        const updatedEmails = emails.map(e =>
          e.client_id === clientId && e.status === 'pending' && e.sequence_id
            ? { ...e, status: 'cancelled' }
            : e
        )
        localStorage.setItem('freelancing_scheduled_emails', JSON.stringify(updatedEmails))
      }
    }

    return { error: null }
  } catch (err) {
    return { error: err.message }
  }
}

// =====================================================
// AUTOMATION RUNNER (Background Process)
// =====================================================

/**
 * Process due scheduled emails and send them
 * This should be called periodically (e.g., every minute)
 */
export const processScheduledEmails = async (sendEmailFn, userId) => {
  const { data: dueEmails, error } = await getDueScheduledEmails()

  if (error || !dueEmails.length) {
    return { sent: 0, error }
  }

  let sent = 0
  const errors = []

  for (const email of dueEmails) {
    try {
      // Mark as sending
      await updateScheduledEmail(email.id, { status: 'sending' })

      // Send the email
      const result = await sendEmailFn({
        to: email.client?.email,
        subject: email.subject,
        content: email.content,
        clientId: email.client_id,
      })

      if (result.success) {
        await updateScheduledEmail(email.id, {
          status: 'sent',
          sent_at: new Date().toISOString(),
          gmail_message_id: result.messageId,
          gmail_thread_id: result.threadId,
        })

        // Update client's last_contacted_at and follow_up_count
        if (supabase) {
          await supabase
            .from('freelancing_clients')
            .update({
              last_contacted_at: new Date().toISOString(),
              follow_up_count: email.client?.follow_up_count ? email.client.follow_up_count + 1 : 1,
            })
            .eq('id', email.client_id)
        }

        // Process next sequence step if this was part of a sequence
        if (email.sequence_id !== null && email.sequence_step !== null) {
          await processNextSequenceStep(email.client_id, email.sequence_step, userId)
        }

        sent++
      } else {
        await updateScheduledEmail(email.id, {
          status: 'failed',
          error_message: result.error,
        })
        errors.push({ emailId: email.id, error: result.error })
      }
    } catch (err) {
      await updateScheduledEmail(email.id, {
        status: 'failed',
        error_message: err.message,
      })
      errors.push({ emailId: email.id, error: err.message })
    }
  }

  return { sent, errors: errors.length ? errors : null }
}

/**
 * Process reply detection and auto-update pipeline
 */
export const processReplyDetection = async (accessToken, userId) => {
  // Get sent emails that haven't been replied to
  const { data: sentEmails, error } = await getSentEmailsForReplyCheck(userId)

  if (error || !sentEmails.length) {
    return { detected: 0, error }
  }

  // Check for replies
  const { replies, error: replyError } = await checkGmailReplies(accessToken, sentEmails)

  if (replyError || !replies.length) {
    return { detected: 0, error: replyError }
  }

  let detected = 0

  // Process each reply
  for (const reply of replies) {
    const { error: markError } = await markAsReplied(
      reply.outreachId,
      reply.clientId,
      { snippet: reply.snippet }
    )

    if (!markError) {
      // Stop any active sequence for this client
      await stopSequenceForClient(reply.clientId)
      detected++
    }
  }

  return { detected, error: null }
}

export default {
  // Follow-ups
  createFollowUp,
  getPendingFollowUps,
  getDueFollowUps,
  completeFollowUp,
  deleteFollowUp,

  // Scheduled emails
  scheduleEmail,
  getScheduledEmails,
  getDueScheduledEmails,
  updateScheduledEmail,
  cancelScheduledEmail,

  // Reply detection
  checkGmailReplies,
  getSentEmailsForReplyCheck,
  markAsReplied,

  // Sequences
  createSequence,
  getSequences,
  startSequenceForClient,
  processNextSequenceStep,
  stopSequenceForClient,

  // Automation runners
  processScheduledEmails,
  processReplyDetection,
}
