/**
 * AI Conversation Handler
 * Generates context-aware responses to prospect replies
 * Part of Intent Prediction Phase 2: AI Outbound Agent
 */

import { supabase } from '../supabase'
import { sendEmail } from '../gmailApi'
import { REPLY_SENTIMENTS } from './replyDetector'

// Response templates for different scenarios
const RESPONSE_GUIDELINES = {
  [REPLY_SENTIMENTS.POSITIVE_MEETING]: {
    goal: 'Send calendar link immediately',
    tone: 'enthusiastic but professional',
    maxWords: 50,
    mustInclude: ['calendar link'],
  },
  [REPLY_SENTIMENTS.POSITIVE_INTERESTED]: {
    goal: 'Share relevant info and push for call',
    tone: 'helpful and informative',
    maxWords: 100,
    mustInclude: ['portfolio or case study', 'calendar link'],
  },
  [REPLY_SENTIMENTS.NEUTRAL_QUESTION]: {
    goal: 'Answer their questions, then push for call',
    tone: 'direct and helpful',
    maxWords: 120,
    mustInclude: ['answer to their question', 'calendar link'],
  },
  [REPLY_SENTIMENTS.NEUTRAL_TIMING]: {
    goal: 'Acknowledge timing, offer to follow up later',
    tone: 'understanding and patient',
    maxWords: 60,
    mustInclude: ['specific follow-up timeframe'],
  },
}

// Common objection handlers
const OBJECTION_HANDLERS = {
  'too expensive': {
    approach: 'Focus on ROI and value',
    points: [
      'Mention cost of unfilled position vs contractor cost',
      'Offer flexible engagement models',
      'Suggest starting with a small pilot project',
    ],
  },
  'need to think': {
    approach: 'Remove friction, offer no-commitment call',
    points: [
      'Offer a no-obligation discovery call',
      'Share a relevant case study',
      'Offer to answer specific questions',
    ],
  },
  'using agency': {
    approach: 'Highlight direct collaboration benefits',
    points: [
      'Direct communication = faster iterations',
      'No agency markup',
      'More invested in outcome',
    ],
  },
  'bad timing': {
    approach: 'Be patient, schedule specific follow-up',
    points: [
      'Ask when would be a better time',
      'Offer to check in next quarter',
      'Stay top of mind with valuable content',
    ],
  },
  'need internal approval': {
    approach: 'Offer to help with internal selling',
    points: [
      'Offer to provide materials for internal presentation',
      'Ask what info they need to make the case',
      'Suggest a brief call with stakeholders',
    ],
  },
}

/**
 * Generate AI response to a prospect's reply
 */
export async function generateResponse({
  outreach,
  prospect,
  reply,
  replyAnalysis,
  userProfile,
}) {
  // Get conversation history
  const conversationHistory = await getConversationHistory(outreach.gmail_thread_id, outreach.user_id)

  // Build context
  const context = buildConversationContext({
    outreach,
    prospect,
    reply,
    replyAnalysis,
    userProfile,
    conversationHistory,
  })

  // Generate response using AI
  const response = await generateAIResponse(context)

  return response
}

/**
 * Build conversation context for AI
 */
function buildConversationContext({
  outreach,
  prospect,
  reply,
  replyAnalysis,
  userProfile,
  conversationHistory,
}) {
  const sentiment = replyAnalysis.category || REPLY_SENTIMENTS.NEUTRAL_QUESTION
  const guidelines = RESPONSE_GUIDELINES[sentiment] || RESPONSE_GUIDELINES[REPLY_SENTIMENTS.NEUTRAL_QUESTION]

  // Find matching objection handlers
  const objections = replyAnalysis.objections || []
  const objectionGuidance = objections.map(obj => {
    const lowerObj = obj.toLowerCase()
    for (const [key, handler] of Object.entries(OBJECTION_HANDLERS)) {
      if (lowerObj.includes(key)) {
        return { objection: obj, handler }
      }
    }
    return { objection: obj, handler: null }
  })

  return {
    // Company & Contact
    companyName: prospect.company?.company_name || 'the company',
    contactName: prospect.contact?.name || 'there',
    contactFirstName: prospect.contact?.name?.split(' ')[0] || 'there',
    contactTitle: prospect.contact?.job_title || '',
    industry: prospect.company?.industry || '',

    // Conversation
    originalSubject: outreach.subject,
    conversationHistory,
    latestReply: reply,

    // Analysis
    sentiment,
    questions: replyAnalysis.questions || [],
    objections,
    objectionGuidance,
    suggestedNextAction: replyAnalysis.nextAction || '',

    // Guidelines
    guidelines,

    // Your profile
    senderName: userProfile.name,
    senderServices: userProfile.services,
    portfolioUrl: userProfile.portfolioUrl,
    calendlyUrl: userProfile.calendlyUrl,
    hourlyRate: userProfile.hourlyRate,
    caseStudies: userProfile.caseStudies,
  }
}

/**
 * Get conversation history from database
 */
async function getConversationHistory(threadId, userId) {
  const { data, error } = await supabase
    .from('intent_conversation_history')
    .select('*')
    .eq('gmail_thread_id', threadId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Error fetching conversation history:', error)
    return []
  }

  return data || []
}

/**
 * Generate AI response
 */
async function generateAIResponse(context) {
  const prompt = buildResponsePrompt(context)

  const openaiKey = import.meta.env.VITE_OPENAI_API_KEY
  const groqKey = import.meta.env.VITE_GROQ_API_KEY

  const apiKey = openaiKey || groqKey
  const apiUrl = openaiKey
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://api.groq.com/openai/v1/chat/completions'

  if (!apiKey) {
    return {
      success: false,
      error: 'No AI API key configured',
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
        model: openaiKey ? 'gpt-4-turbo-preview' : 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: `You are responding to a potential client's email as a freelancer. Be helpful, professional, and guide towards a meeting. Keep responses concise and actionable.`
          },
          { role: 'user', content: prompt }
        ],
        max_tokens: 400,
        temperature: 0.7,
      }),
    })

    const data = await response.json()

    if (data.error) {
      return { success: false, error: data.error.message }
    }

    const content = data.choices[0].message.content
    const email = parseResponseContent(content, context.originalSubject)

    return {
      success: true,
      email,
      aiModel: openaiKey ? 'gpt-4' : 'llama-3.3-70b',
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Build the response prompt
 */
function buildResponsePrompt(context) {
  const questionsSection = context.questions.length > 0
    ? `\nQUESTIONS THEY ASKED:\n${context.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
    : ''

  const objectionsSection = context.objectionGuidance.length > 0
    ? `\nOBJECTIONS TO ADDRESS:\n${context.objectionGuidance.map(og =>
        `- "${og.objection}"${og.handler ? `\n  Approach: ${og.handler.approach}\n  Points: ${og.handler.points.join('; ')}` : ''}`
      ).join('\n')}`
    : ''

  const conversationSection = context.conversationHistory.length > 0
    ? `\nCONVERSATION HISTORY:\n${context.conversationHistory.map(msg =>
        `[${msg.direction === 'outbound' ? 'YOU' : 'THEM'}]: ${msg.content?.substring(0, 300)}...`
      ).join('\n\n')}`
    : ''

  return `You are ${context.senderName}, responding to a potential client's email.

CONTEXT:
- Company: ${context.companyName}
- Contact: ${context.contactFirstName} (${context.contactTitle})
- Industry: ${context.industry}
- Their reply sentiment: ${context.sentiment}

${conversationSection}

THEIR LATEST REPLY:
${context.latestReply}
${questionsSection}
${objectionsSection}

YOUR INFO TO REFERENCE:
- Services: ${context.senderServices?.join(', ') || 'Development services'}
- Hourly Rate: ${context.hourlyRate || '$50-75'}
${context.portfolioUrl ? `- Portfolio: ${context.portfolioUrl}` : ''}
${context.calendlyUrl ? `- Calendar Link: ${context.calendlyUrl}` : ''}
${context.caseStudies?.length > 0 ? `- Relevant Experience: ${context.caseStudies.map(cs => `${cs.client}: ${cs.result}`).join('; ')}` : ''}

RESPONSE GUIDELINES:
- Goal: ${context.guidelines.goal}
- Tone: ${context.guidelines.tone}
- Max words: ${context.guidelines.maxWords}
- Must include: ${context.guidelines.mustInclude.join(', ')}

TASK: Write a reply email. Keep it under ${context.guidelines.maxWords} words.
${context.sentiment === REPLY_SENTIMENTS.POSITIVE_MEETING ? 'They want to meet - send your calendar link directly!' : ''}

OUTPUT FORMAT:
BODY:
[Your email reply here - no subject needed for replies]
---
END`
}

/**
 * Parse AI response content
 */
function parseResponseContent(content, originalSubject) {
  // Extract body
  let body = content

  // Try to find structured body
  const bodyMatch = content.match(/BODY:\s*([\s\S]+?)(?:---|END|$)/i)
  if (bodyMatch) {
    body = bodyMatch[1].trim()
  }

  // Clean up any remaining markers
  body = body
    .replace(/^BODY:\s*/i, '')
    .replace(/---\s*$/, '')
    .replace(/END\s*$/, '')
    .trim()

  return {
    subject: `Re: ${originalSubject}`,
    body,
  }
}

/**
 * Send AI-generated response
 */
export async function sendResponse({
  outreachId,
  email,
  accessToken,
  userEmail,
  userId,
}) {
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

  try {
    // Send via Gmail API (as reply to thread)
    const result = await sendEmail(accessToken, {
      to: outreach.contact.email,
      subject: email.subject,
      body: email.body,
      from: userEmail,
      threadId: outreach.gmail_thread_id, // Reply to same thread
    })

    if (result.success) {
      // Update outreach record
      await supabase
        .from('intent_outreach')
        .update({
          ai_response_generated: email.body,
          ai_response_sent: true,
          ai_response_sent_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', outreachId)

      // Save to conversation history
      await supabase
        .from('intent_conversation_history')
        .insert({
          outreach_id: outreachId,
          company_id: outreach.company_id,
          contact_id: outreach.contact_id,
          user_id: userId,
          direction: 'outbound',
          message_type: 'ai_generated',
          subject: email.subject,
          content: email.body,
          gmail_message_id: result.id,
          gmail_thread_id: outreach.gmail_thread_id,
          sent_at: new Date().toISOString(),
        })

      return {
        success: true,
        messageId: result.id,
      }
    } else {
      return { success: false, error: result.error }
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Queue response for user approval
 */
export async function queueResponseForApproval({
  outreachId,
  generatedEmail,
  userId,
}) {
  await supabase
    .from('intent_outreach')
    .update({
      ai_response_generated: generatedEmail.body,
      status: 'pending_approval',
      updated_at: new Date().toISOString(),
    })
    .eq('id', outreachId)

  return { success: true }
}

/**
 * Get pending responses awaiting approval
 */
export async function getPendingApprovals(userId) {
  const { data, error } = await supabase
    .from('intent_outreach')
    .select(`
      *,
      contact:intent_company_contacts(name, email, job_title),
      company:intent_companies(company_name, industry)
    `)
    .eq('user_id', userId)
    .eq('status', 'pending_approval')
    .order('updated_at', { ascending: false })

  if (error) {
    console.error('Error fetching pending approvals:', error)
    return []
  }

  return data || []
}

/**
 * Approve and send a queued response
 */
export async function approveAndSend({
  outreachId,
  editedBody,
  accessToken,
  userEmail,
  userId,
}) {
  // Get outreach details
  const { data: outreach } = await supabase
    .from('intent_outreach')
    .select('subject, ai_response_generated')
    .eq('id', outreachId)
    .single()

  if (!outreach) {
    return { success: false, error: 'Outreach not found' }
  }

  const email = {
    subject: `Re: ${outreach.subject}`,
    body: editedBody || outreach.ai_response_generated,
  }

  return sendResponse({
    outreachId,
    email,
    accessToken,
    userEmail,
    userId,
  })
}

/**
 * Reject a queued response
 */
export async function rejectResponse(outreachId) {
  await supabase
    .from('intent_outreach')
    .update({
      status: 'replied', // Back to replied, needs manual handling
      ai_response_generated: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', outreachId)

  return { success: true }
}

/**
 * Process all replies automatically (for auto mode)
 */
export async function processRepliesAutomatically({
  userId,
  userProfile,
  accessToken,
  userEmail,
}) {
  // Get replies needing response
  const { data: replies } = await supabase
    .from('intent_outreach')
    .select(`
      *,
      contact:intent_company_contacts(*),
      company:intent_companies(*)
    `)
    .eq('user_id', userId)
    .eq('status', 'replied')
    .is('ai_response_sent', false)
    .in('reply_sentiment', [
      REPLY_SENTIMENTS.POSITIVE_MEETING,
      REPLY_SENTIMENTS.POSITIVE_INTERESTED,
      REPLY_SENTIMENTS.NEUTRAL_QUESTION,
    ])
    .order('replied_at', { ascending: true })
    .limit(5)

  if (!replies || replies.length === 0) {
    return { processed: 0 }
  }

  const results = []

  for (const outreach of replies) {
    // Generate response
    const response = await generateResponse({
      outreach,
      prospect: {
        company: outreach.company,
        contact: outreach.contact,
      },
      reply: outreach.reply_content,
      replyAnalysis: {
        category: outreach.reply_sentiment,
        questions: [],
        objections: [],
      },
      userProfile,
    })

    if (response.success) {
      // Send immediately
      const sendResult = await sendResponse({
        outreachId: outreach.id,
        email: response.email,
        accessToken,
        userEmail,
        userId,
      })

      results.push({
        outreachId: outreach.id,
        companyName: outreach.company?.company_name,
        ...sendResult,
      })
    }

    // Small delay between sends
    await new Promise(resolve => setTimeout(resolve, 2000))
  }

  return {
    processed: results.length,
    results,
  }
}

export default {
  generateResponse,
  sendResponse,
  queueResponseForApproval,
  getPendingApprovals,
  approveAndSend,
  rejectResponse,
  processRepliesAutomatically,
}
