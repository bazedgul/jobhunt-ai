/**
 * Reply Detector
 * Monitors Gmail inbox for replies to outreach emails
 * Categorizes replies using AI
 * Part of Intent Prediction Phase 2: AI Outbound Agent
 */

import { supabase } from '../supabase'

// Reply sentiment categories
export const REPLY_SENTIMENTS = {
  POSITIVE_MEETING: 'positive_meeting',       // Ready to schedule a call
  POSITIVE_INTERESTED: 'positive_interested', // Interested, wants more info
  NEUTRAL_QUESTION: 'neutral_question',       // Has questions
  NEUTRAL_TIMING: 'neutral_timing',           // Not now, maybe later
  NEGATIVE_NOT_INTERESTED: 'negative_not_interested', // Clear rejection
  NEGATIVE_UNSUBSCRIBE: 'negative_unsubscribe', // Wants to be removed
  AUTO_REPLY: 'auto_reply',                   // Out of office / auto-response
}

// Keywords for quick categorization
const SENTIMENT_KEYWORDS = {
  [REPLY_SENTIMENTS.POSITIVE_MEETING]: [
    'let\'s chat', 'let\'s talk', 'schedule a call', 'book a time',
    'when are you free', 'what\'s your availability', 'yes, i\'m interested',
    'sounds good', 'let\'s do it', 'set up a meeting', 'calendly',
  ],
  [REPLY_SENTIMENTS.POSITIVE_INTERESTED]: [
    'tell me more', 'interested', 'sounds interesting', 'learn more',
    'what services', 'portfolio', 'examples', 'case studies', 'more details',
  ],
  [REPLY_SENTIMENTS.NEUTRAL_QUESTION]: [
    'what\'s your rate', 'how much', 'pricing', 'cost', 'budget',
    'experience with', 'have you worked', 'timeline', 'how long',
  ],
  [REPLY_SENTIMENTS.NEUTRAL_TIMING]: [
    'not right now', 'maybe later', 'next quarter', 'next month',
    'reach out again', 'keep me in mind', 'circle back', 'bad timing',
    'busy right now', 'check back',
  ],
  [REPLY_SENTIMENTS.NEGATIVE_NOT_INTERESTED]: [
    'not interested', 'no thanks', 'not looking', 'don\'t need',
    'already have', 'no thank you', 'pass', 'decline',
  ],
  [REPLY_SENTIMENTS.NEGATIVE_UNSUBSCRIBE]: [
    'unsubscribe', 'remove me', 'stop emailing', 'don\'t contact',
    'take me off', 'stop sending', 'never email', 'spam',
  ],
  [REPLY_SENTIMENTS.AUTO_REPLY]: [
    'out of office', 'away from', 'automatic reply', 'auto-reply',
    'on vacation', 'on leave', 'will return', 'limited access',
  ],
}

/**
 * Check for new replies in Gmail
 */
export async function checkForReplies(accessToken, userId, lastCheckTime = null) {
  try {
    // Build search query
    let query = 'in:inbox is:unread'
    if (lastCheckTime) {
      const afterDate = new Date(lastCheckTime).toISOString().split('T')[0]
      query += ` after:${afterDate}`
    }

    // Fetch messages
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}&maxResults=50`,
      {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      }
    )

    const data = await response.json()
    const messages = data.messages || []

    // Process each message
    const replies = []
    for (const message of messages) {
      const reply = await processMessage(accessToken, message.id, userId)
      if (reply) {
        replies.push(reply)
      }
    }

    return { success: true, replies, count: replies.length }
  } catch (error) {
    console.error('Error checking for replies:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Process a single message to check if it's a reply to outreach
 */
async function processMessage(accessToken, messageId, userId) {
  try {
    // Fetch full message
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}?format=full`,
      {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      }
    )

    const message = await response.json()
    const headers = message.payload.headers

    // Extract relevant headers
    const threadId = message.threadId
    const subject = headers.find(h => h.name.toLowerCase() === 'subject')?.value || ''
    const from = headers.find(h => h.name.toLowerCase() === 'from')?.value || ''
    const inReplyTo = headers.find(h => h.name.toLowerCase() === 'in-reply-to')?.value

    // Check if this thread matches any outreach
    const { data: outreach } = await supabase
      .from('intent_outreach')
      .select(`
        *,
        contact:intent_company_contacts(*),
        company:intent_companies(*)
      `)
      .eq('gmail_thread_id', threadId)
      .eq('user_id', userId)
      .order('sent_at', { ascending: false })
      .limit(1)
      .single()

    if (!outreach) {
      return null // Not a reply to our outreach
    }

    // Extract sender email
    const senderEmail = extractEmail(from)

    // Make sure reply is from the contact, not us
    if (!senderEmail || senderEmail === outreach.contact?.email?.toLowerCase()) {
      // This is a reply from the prospect!
    } else {
      return null // This is our own message or from someone else
    }

    // Get message body
    const body = extractMessageBody(message.payload)

    // Quick sentiment check
    let sentiment = quickSentimentCheck(body)

    // If not obvious, use AI
    if (!sentiment) {
      sentiment = await aiSentimentAnalysis(body, subject)
    }

    // Save reply to database
    const reply = await saveReply({
      outreachId: outreach.id,
      companyId: outreach.company_id,
      contactId: outreach.contact_id,
      userId,
      gmailMessageId: messageId,
      gmailThreadId: threadId,
      subject,
      content: body,
      senderEmail,
      sentiment: sentiment.category,
      sentimentAnalysis: sentiment,
    })

    // Update outreach status
    await updateOutreachWithReply(outreach.id, sentiment.category, body)

    // Cancel pending follow-ups in this sequence
    await cancelPendingFollowups(outreach.sequence_id || outreach.id, userId)

    return reply
  } catch (error) {
    console.error('Error processing message:', error)
    return null
  }
}

/**
 * Extract email from "Name <email@domain.com>" format
 */
function extractEmail(fromHeader) {
  const match = fromHeader.match(/<([^>]+)>/)
  if (match) return match[1].toLowerCase()

  // If no angle brackets, the whole thing might be the email
  if (fromHeader.includes('@')) {
    return fromHeader.trim().toLowerCase()
  }

  return null
}

/**
 * Extract message body from Gmail payload
 */
function extractMessageBody(payload) {
  let body = ''

  if (payload.body?.data) {
    body = decodeBase64(payload.body.data)
  } else if (payload.parts) {
    // Find text/plain part
    const textPart = payload.parts.find(p => p.mimeType === 'text/plain')
    if (textPart?.body?.data) {
      body = decodeBase64(textPart.body.data)
    } else {
      // Try text/html
      const htmlPart = payload.parts.find(p => p.mimeType === 'text/html')
      if (htmlPart?.body?.data) {
        body = stripHtml(decodeBase64(htmlPart.body.data))
      }
    }
  }

  // Clean up the body
  body = cleanEmailBody(body)

  return body
}

/**
 * Decode base64 URL-safe encoded string
 */
function decodeBase64(data) {
  try {
    const decoded = atob(data.replace(/-/g, '+').replace(/_/g, '/'))
    return decodeURIComponent(escape(decoded))
  } catch {
    return data
  }
}

/**
 * Strip HTML tags
 */
function stripHtml(html) {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Clean email body (remove signatures, quoted text, etc.)
 */
function cleanEmailBody(body) {
  // Remove quoted text (lines starting with >)
  let lines = body.split('\n')
  lines = lines.filter(line => !line.trim().startsWith('>'))

  // Remove "On [date], [person] wrote:" patterns
  const onWroteIndex = lines.findIndex(line =>
    /on .+ wrote:/i.test(line) ||
    /^-{2,}/.test(line.trim()) ||
    /^_{2,}/.test(line.trim())
  )

  if (onWroteIndex > 0) {
    lines = lines.slice(0, onWroteIndex)
  }

  // Remove common signature patterns
  const sigIndex = lines.findIndex(line =>
    /^(best|regards|thanks|cheers|sincerely|sent from)/i.test(line.trim())
  )

  if (sigIndex > 0 && sigIndex < lines.length - 5) {
    lines = lines.slice(0, sigIndex)
  }

  return lines.join('\n').trim()
}

/**
 * Quick keyword-based sentiment check
 */
function quickSentimentCheck(body) {
  const lowerBody = body.toLowerCase()

  for (const [sentiment, keywords] of Object.entries(SENTIMENT_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerBody.includes(keyword.toLowerCase())) {
        return {
          category: sentiment,
          confidence: 0.7,
          method: 'keyword',
          matchedKeyword: keyword,
        }
      }
    }
  }

  return null
}

/**
 * AI-powered sentiment analysis
 */
async function aiSentimentAnalysis(body, subject) {
  const openaiKey = import.meta.env.VITE_OPENAI_API_KEY
  const groqKey = import.meta.env.VITE_GROQ_API_KEY

  const apiKey = openaiKey || groqKey
  const apiUrl = openaiKey
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://api.groq.com/openai/v1/chat/completions'

  if (!apiKey) {
    // Fallback to neutral
    return {
      category: REPLY_SENTIMENTS.NEUTRAL_QUESTION,
      confidence: 0.3,
      method: 'fallback',
    }
  }

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: openaiKey ? 'gpt-3.5-turbo' : 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: `You analyze email replies to cold outreach. Categorize the reply into one of these categories:

1. POSITIVE_MEETING - Ready to schedule a call/meeting
2. POSITIVE_INTERESTED - Interested, wants more information
3. NEUTRAL_QUESTION - Has questions (about pricing, experience, etc.)
4. NEUTRAL_TIMING - Not now, but maybe later
5. NEGATIVE_NOT_INTERESTED - Clear rejection
6. NEGATIVE_UNSUBSCRIBE - Wants to stop receiving emails
7. AUTO_REPLY - Out of office or automated response

Also extract:
- Any questions they asked
- Any objections they raised
- Suggested next action

Respond in JSON format:
{
  "category": "CATEGORY_NAME",
  "confidence": 0.0-1.0,
  "questions": ["question1", "question2"],
  "objections": ["objection1"],
  "nextAction": "suggested action"
}`
          },
          {
            role: 'user',
            content: `Subject: ${subject}\n\nBody:\n${body}`
          }
        ],
        max_tokens: 300,
        temperature: 0.3,
      }),
    })

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content

    try {
      const analysis = JSON.parse(content)
      return {
        category: REPLY_SENTIMENTS[analysis.category] || REPLY_SENTIMENTS.NEUTRAL_QUESTION,
        confidence: analysis.confidence || 0.7,
        method: 'ai',
        questions: analysis.questions || [],
        objections: analysis.objections || [],
        nextAction: analysis.nextAction || '',
      }
    } catch {
      // If JSON parsing fails, try to extract category
      for (const [key, value] of Object.entries(REPLY_SENTIMENTS)) {
        if (content.includes(key)) {
          return {
            category: value,
            confidence: 0.6,
            method: 'ai_fallback',
          }
        }
      }
    }
  } catch (error) {
    console.error('AI sentiment analysis error:', error)
  }

  return {
    category: REPLY_SENTIMENTS.NEUTRAL_QUESTION,
    confidence: 0.3,
    method: 'fallback',
  }
}

/**
 * Save reply to database
 */
async function saveReply({
  outreachId,
  companyId,
  contactId,
  userId,
  gmailMessageId,
  gmailThreadId,
  subject,
  content,
  senderEmail,
  sentiment,
  sentimentAnalysis,
}) {
  // Save to conversation history
  const { data: conversation, error: convError } = await supabase
    .from('intent_conversation_history')
    .insert({
      outreach_id: outreachId,
      company_id: companyId,
      contact_id: contactId,
      user_id: userId,
      direction: 'inbound',
      message_type: 'email',
      subject,
      content,
      gmail_message_id: gmailMessageId,
      gmail_thread_id: gmailThreadId,
      ai_analysis: sentimentAnalysis,
      received_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (convError) {
    console.error('Error saving conversation:', convError)
  }

  return conversation
}

/**
 * Update outreach record with reply information
 */
async function updateOutreachWithReply(outreachId, sentiment, replyContent) {
  await supabase
    .from('intent_outreach')
    .update({
      status: 'replied',
      replied_at: new Date().toISOString(),
      reply_sentiment: sentiment,
      reply_content: replyContent.substring(0, 2000), // Limit length
      updated_at: new Date().toISOString(),
    })
    .eq('id', outreachId)

  // Update contact status
  const { data: outreach } = await supabase
    .from('intent_outreach')
    .select('contact_id, user_id')
    .eq('id', outreachId)
    .single()

  if (outreach) {
    const contactStatus = sentiment.startsWith('positive')
      ? 'replied'
      : sentiment === REPLY_SENTIMENTS.NEGATIVE_UNSUBSCRIBE
        ? 'blacklisted'
        : 'replied'

    await supabase
      .from('intent_company_contacts')
      .update({ outreach_status: contactStatus })
      .eq('id', outreach.contact_id)

    // Add to blacklist if unsubscribed
    if (sentiment === REPLY_SENTIMENTS.NEGATIVE_UNSUBSCRIBE) {
      const { data: contact } = await supabase
        .from('intent_company_contacts')
        .select('email')
        .eq('id', outreach.contact_id)
        .single()

      if (contact) {
        await supabase
          .from('intent_contact_blacklist')
          .insert({
            user_id: outreach.user_id,
            email: contact.email,
            reason: 'unsubscribed',
          })
      }
    }

    // Update daily stats
    const today = new Date().toISOString().split('T')[0]
    const statField = sentiment.startsWith('positive') ? 'positive_replies' : 'emails_replied'

    const { data: stats } = await supabase
      .from('intent_outreach_stats')
      .select('id, emails_replied, positive_replies')
      .eq('user_id', outreach.user_id)
      .eq('date', today)
      .single()

    if (stats) {
      await supabase
        .from('intent_outreach_stats')
        .update({
          emails_replied: (stats.emails_replied || 0) + 1,
          positive_replies: sentiment.startsWith('positive')
            ? (stats.positive_replies || 0) + 1
            : stats.positive_replies,
        })
        .eq('id', stats.id)
    } else {
      await supabase
        .from('intent_outreach_stats')
        .insert({
          user_id: outreach.user_id,
          date: today,
          emails_replied: 1,
          positive_replies: sentiment.startsWith('positive') ? 1 : 0,
        })
    }
  }
}

/**
 * Cancel pending follow-ups in a sequence
 */
async function cancelPendingFollowups(sequenceId, userId) {
  await supabase
    .from('intent_outreach')
    .update({
      status: 'cancelled',
      error_message: 'Cancelled due to reply received',
      updated_at: new Date().toISOString(),
    })
    .eq('sequence_id', sequenceId)
    .eq('user_id', userId)
    .in('status', ['queued', 'paused', 'pending'])
}

/**
 * Get replies that need attention (action required)
 */
export async function getRepliesNeedingAttention(userId) {
  // Get recent replies that haven't been responded to
  const { data, error } = await supabase
    .from('intent_outreach')
    .select(`
      *,
      contact:intent_company_contacts(name, email, job_title),
      company:intent_companies(company_name, industry)
    `)
    .eq('user_id', userId)
    .eq('status', 'replied')
    .is('ai_response_sent', false)
    .order('replied_at', { ascending: false })
    .limit(20)

  if (error) {
    console.error('Error fetching replies:', error)
    return []
  }

  return data || []
}

/**
 * Get all replies for a user
 */
export async function getAllReplies(userId, limit = 50) {
  const { data, error } = await supabase
    .from('intent_outreach')
    .select(`
      *,
      contact:intent_company_contacts(name, email, job_title),
      company:intent_companies(company_name, industry)
    `)
    .eq('user_id', userId)
    .not('replied_at', 'is', null)
    .order('replied_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching all replies:', error)
    return []
  }

  return data || []
}

/**
 * Mark reply as handled
 */
export async function markReplyAsHandled(outreachId) {
  await supabase
    .from('intent_outreach')
    .update({
      ai_response_sent: true,
      ai_response_sent_at: new Date().toISOString(),
    })
    .eq('id', outreachId)
}

export default {
  checkForReplies,
  getRepliesNeedingAttention,
  getAllReplies,
  markReplyAsHandled,
  REPLY_SENTIMENTS,
}
