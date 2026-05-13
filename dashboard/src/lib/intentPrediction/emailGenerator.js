/**
 * AI Email Generator
 * Generates personalized outreach emails based on company signals
 * Part of Intent Prediction Phase 2: AI Outbound Agent
 */

import { supabase } from '../supabase'

// Email types
export const EMAIL_TYPES = {
  INITIAL: 'initial',
  FOLLOWUP_1: 'followup_1',
  FOLLOWUP_2: 'followup_2',
  FOLLOWUP_3: 'followup_3',
  BREAKUP: 'breakup',
  MANUAL: 'manual',
}

// Signal to talking point mapping
const SIGNAL_TALKING_POINTS = {
  hiring: {
    opening: "I noticed you're hiring {count} {role} developers",
    pain: "Finding good {tech} developers is tough right now",
    value: "I help companies like yours scale their {tech} team quickly",
  },
  funding: {
    opening: "Congrats on the {round} - {amount}!",
    pain: "Post-funding is usually when the hiring sprint begins",
    value: "I've helped several post-funding startups ship faster",
  },
  new_leadership: {
    opening: "Congrats on the new role at {company}!",
    pain: "First 90 days are crucial for making an impact",
    value: "I can help you hit the ground running with quick wins",
  },
  tech_stack_match: {
    opening: "I saw {company} uses {tech} - that's my specialty",
    pain: "Scaling {tech} applications comes with unique challenges",
    value: "I've solved similar scaling challenges for companies like {similar_company}",
  },
  long_open_job: {
    opening: "I noticed your {role} role has been open for {days}+ days",
    pain: "Finding the right person is clearly proving difficult",
    value: "While you search, I could help keep the project moving",
  },
}

/**
 * Generate personalized outreach email using AI
 */
export async function generateOutreachEmail({
  company,
  contact,
  signals,
  userProfile,
  emailType = EMAIL_TYPES.INITIAL,
  aiModel = 'gpt-4',
  customInstructions = null,
}) {
  // Build context for AI
  const context = buildEmailContext(company, contact, signals, userProfile)

  // Select appropriate prompt based on email type
  const prompt = buildEmailPrompt(emailType, context, customInstructions)

  // Call AI API
  const aiResponse = await callAI(prompt, aiModel)

  if (!aiResponse.success) {
    return { success: false, error: aiResponse.error }
  }

  // Parse AI response
  const email = parseEmailResponse(aiResponse.content)

  return {
    success: true,
    email,
    signalsUsed: context.relevantSignals,
    aiModel,
    promptTokens: aiResponse.promptTokens,
    completionTokens: aiResponse.completionTokens,
  }
}

/**
 * Build context object for email generation
 */
function buildEmailContext(company, contact, signals, userProfile) {
  // Extract first name from contact
  const contactFirstName = contact?.name?.split(' ')[0] || 'there'

  // Get most relevant signals
  const relevantSignals = prioritizeSignals(signals)

  // Determine primary signal for email angle
  const primarySignal = relevantSignals[0]

  return {
    // Company info
    companyName: company.company_name,
    industry: company.industry || 'technology',
    companySize: company.company_size || 'startup',
    location: company.headquarters_location || '',
    website: company.website || '',
    techStack: company.tech_stack || [],

    // Contact info
    contactName: contact?.name || '',
    contactFirstName,
    contactTitle: contact?.job_title || '',
    contactEmail: contact?.email || '',

    // Signals
    relevantSignals,
    primarySignal,
    signalDetails: formatSignalDetails(relevantSignals),

    // Your profile
    senderName: userProfile.name || 'Your Name',
    senderTitle: userProfile.title || 'Developer',
    senderServices: userProfile.services || ['Web Development'],
    senderPortfolio: userProfile.portfolioUrl || '',
    senderCalendly: userProfile.calendlyUrl || '',
    senderCaseStudies: userProfile.caseStudies || [],
    senderHourlyRate: userProfile.hourlyRate || '$50-75',
  }
}

/**
 * Prioritize signals by importance for email
 */
function prioritizeSignals(signals) {
  if (!signals || signals.length === 0) return []

  // Signal priority weights
  const weights = {
    funding: 10,
    new_leadership: 9,
    hiring: 8,
    long_open_job: 7,
    tech_stack_match: 6,
    tech_migration: 8,
    growth: 5,
  }

  return [...signals]
    .sort((a, b) => {
      const weightA = weights[a.signal_type] || 1
      const weightB = weights[b.signal_type] || 1
      return weightB - weightA
    })
    .slice(0, 3) // Top 3 signals
}

/**
 * Format signal details for prompt
 */
function formatSignalDetails(signals) {
  return signals.map(signal => {
    switch (signal.signal_type) {
      case 'hiring':
        return `Hiring: ${signal.signal_data?.job_count || 1} ${signal.signal_data?.job_title || 'developer'} positions open for ${signal.signal_data?.days_open || 'several'} days`
      case 'funding':
        return `Funding: ${signal.signal_data?.round || 'Recent'} round of ${signal.signal_data?.amount || 'undisclosed amount'}`
      case 'new_leadership':
        return `New Leadership: ${signal.signal_data?.person_name || 'Someone'} joined as ${signal.signal_data?.title || 'leader'}`
      case 'tech_stack_match':
        return `Tech Stack: Uses ${signal.signal_data?.technologies?.join(', ') || 'relevant technologies'}`
      case 'long_open_job':
        return `Long Open Job: ${signal.signal_data?.job_title || 'Position'} open for ${signal.signal_data?.days_open || '30+'} days`
      default:
        return `Signal: ${signal.signal_type} - ${JSON.stringify(signal.signal_data)}`
    }
  }).join('\n')
}

/**
 * Build email generation prompt - Highly personalized for executives
 */
function buildEmailPrompt(emailType, context, customInstructions) {
  // Determine executive level for tone adjustment
  const isCSuite = /CEO|CTO|CFO|CMO|COO|Chief|Founder|Owner|Partner/i.test(context.contactTitle)
  const isVPLevel = /VP|Vice President|Director|Head of/i.test(context.contactTitle)
  const isHR = /HR|Human Resources|Talent|Recruiter|People/i.test(context.contactTitle)

  const toneGuidance = isCSuite
    ? 'Write for a busy C-level executive. Be direct, strategic, and show ROI/impact immediately. No fluff.'
    : isVPLevel
    ? 'Write for a senior leader. Balance strategic value with tactical details they can act on.'
    : isHR
    ? 'Write for HR/Talent. Focus on solving hiring pain, reducing time-to-hire, or team scaling challenges.'
    : 'Write for a technical decision-maker. Show technical credibility and practical value.'

  const basePrompt = `You are a world-class B2B sales copywriter who writes emails that get 40%+ open rates and 15%+ reply rates. Write a highly personalized cold email.

CRITICAL SUCCESS FACTORS:
- Subject line MUST be intriguing, personal, and under 50 characters (no spam words like "Quick question")
- First line MUST hook them with something specific about THEM (not you)
- Show you've done deep research on their company
- Speak to their specific pain point based on their role: ${context.contactTitle}
- ${toneGuidance}
- Create curiosity - don't give everything away
- End with ONE clear, low-commitment CTA
- Keep under 120 words total (executives don't read long emails)
- NO generic phrases like "I hope this email finds you well" or "I wanted to reach out"
- Sound like a peer, not a vendor

THEIR COMPANY:
- Company: ${context.companyName}
- Industry: ${context.industry}
- Size: ${context.companySize}
- Location: ${context.location}
${context.techStack.length > 0 ? `- Tech Stack: ${context.techStack.join(', ')} (mention this to show you understand their technical environment)` : ''}

RECIPIENT (personalize heavily for them):
- Name: ${context.contactName || 'Unknown'}
- Title: ${context.contactTitle || 'Decision Maker'}
- First Name: ${context.contactFirstName}
- Role Type: ${isCSuite ? 'C-Suite Executive' : isVPLevel ? 'Senior Leader' : isHR ? 'HR/Talent' : 'Technical Leader'}

BUYING SIGNALS DETECTED (use these as your hook - they show WHY NOW is the right time):
${context.signalDetails || '- Company appears to be growing or hiring'}

YOUR VALUE PROPOSITION:
- Name: ${context.senderName}
- Core Services: ${context.senderServices.join(', ')}
${context.senderPortfolio ? `- Portfolio: ${context.senderPortfolio}` : ''}
${context.senderCalendly ? `- Calendar: ${context.senderCalendly}` : ''}
${context.senderCaseStudies.length > 0 ? `- Proof Points: ${context.senderCaseStudies.map(cs => `${cs.client}: ${cs.result}`).join('; ')}` : ''}

PSYCHOLOGY TO APPLY:
- Pattern interrupt in subject line
- Personalization shows respect for their time
- Imply scarcity/exclusivity subtly
- Social proof if you have it
- Make them curious, not informed`

  // Email type specific instructions - enhanced
  const typeInstructions = {
    [EMAIL_TYPES.INITIAL]: `
TASK: Write a pattern-breaking initial email that stands out in their inbox.

STRUCTURE:
1. Subject: Personal, intriguing, under 50 chars (e.g., "{FirstName} - saw your {signal}" or "Idea for {Company}'s {challenge}")
2. Opening: Reference a SPECIFIC signal/observation (not generic compliment)
3. Pain/Opportunity: 1 sentence showing you understand their world
4. Value tease: What you can help with (curiosity, not full pitch)
5. Soft CTA: "Worth a 10-min chat?" or "Interested?" (not "Let me know your availability")

SUBJECT LINE FORMULAS THAT WORK:
- "{FirstName} + {specific observation}"
- "Idea for {Company}"
- "Quick thought on {their challenge}"
- "{Mutual interest} question"
DO NOT USE: "Quick question", "Following up", "Introduction", "Reaching out"`,

    [EMAIL_TYPES.FOLLOWUP_1]: `
TASK: Follow-up #1 (3 days later) - Add new value, different angle

- Don't say "following up" - add something NEW
- Share a quick insight relevant to their industry
- Even shorter than initial (under 80 words)
- Same soft CTA or simpler`,

    [EMAIL_TYPES.FOLLOWUP_2]: `
TASK: Follow-up #2 (7 days later) - Value-first approach

- Lead with value: share an insight, article, or idea for FREE
- Position yourself as helpful, not salesy
- Super short (under 60 words)
- CTA is just "Thought this might help"`,

    [EMAIL_TYPES.FOLLOWUP_3]: `
TASK: Breakup email (14 days later) - Graceful close

- Acknowledge they're busy (not passive aggressive)
- Give them an easy out
- Leave door open professionally
- Under 50 words
- Works surprisingly well psychologically`,
  }

  const instruction = typeInstructions[emailType] || typeInstructions[EMAIL_TYPES.INITIAL]

  const outputFormat = `
OUTPUT FORMAT (respond with exactly this structure):
SUBJECT: [Your subject line here]
---
BODY:
[Your email body here]
---
END`

  return `${basePrompt}

${instruction}

${customInstructions ? `ADDITIONAL INSTRUCTIONS:\n${customInstructions}\n` : ''}
${outputFormat}`
}

/**
 * Call AI API (OpenAI or Groq)
 */
async function callAI(prompt, model = 'gpt-4') {
  // Try OpenAI first
  const openaiKey = import.meta.env.VITE_OPENAI_API_KEY

  if (openaiKey) {
    return await callOpenAI(prompt, model, openaiKey)
  }

  // Fallback to Groq
  const groqKey = import.meta.env.VITE_GROQ_API_KEY

  if (groqKey) {
    return await callGroq(prompt, groqKey)
  }

  return { success: false, error: 'No AI API key configured' }
}

/**
 * Call OpenAI API
 */
async function callOpenAI(prompt, model, apiKey) {
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model === 'gpt-4' ? 'gpt-4-turbo-preview' : 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are an expert cold email copywriter for freelancers. You write concise, personalized, high-converting outreach emails.'
          },
          { role: 'user', content: prompt }
        ],
        max_tokens: 500,
        temperature: 0.7,
      }),
    })

    const data = await response.json()

    if (data.error) {
      return { success: false, error: data.error.message }
    }

    return {
      success: true,
      content: data.choices[0].message.content,
      promptTokens: data.usage?.prompt_tokens,
      completionTokens: data.usage?.completion_tokens,
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Call Groq API (faster, cheaper alternative)
 */
async function callGroq(prompt, apiKey) {
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are an expert cold email copywriter for freelancers. You write concise, personalized, high-converting outreach emails.'
          },
          { role: 'user', content: prompt }
        ],
        max_tokens: 500,
        temperature: 0.7,
      }),
    })

    const data = await response.json()

    if (data.error) {
      return { success: false, error: data.error.message }
    }

    return {
      success: true,
      content: data.choices[0].message.content,
      promptTokens: data.usage?.prompt_tokens,
      completionTokens: data.usage?.completion_tokens,
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Parse AI response to extract subject and body
 */
function parseEmailResponse(content) {
  // Try to parse structured response
  const subjectMatch = content.match(/SUBJECT:\s*(.+?)(?:\n|---)/i)
  const bodyMatch = content.match(/BODY:\s*([\s\S]+?)(?:---|END|$)/i)

  if (subjectMatch && bodyMatch) {
    return {
      subject: subjectMatch[1].trim(),
      body: bodyMatch[1].trim(),
    }
  }

  // Fallback: try to extract from unstructured response
  const lines = content.split('\n').filter(l => l.trim())

  // First line is likely subject
  let subject = lines[0] || 'Quick question'
  if (subject.toLowerCase().startsWith('subject:')) {
    subject = subject.replace(/^subject:\s*/i, '')
  }

  // Rest is body
  const body = lines.slice(1).join('\n').trim()

  return { subject, body }
}

/**
 * Generate follow-up email based on previous email
 */
export async function generateFollowupEmail({
  previousOutreach,
  company,
  contact,
  signals,
  userProfile,
  followupNumber = 1,
}) {
  const emailType = followupNumber === 1 ? EMAIL_TYPES.FOLLOWUP_1
    : followupNumber === 2 ? EMAIL_TYPES.FOLLOWUP_2
    : EMAIL_TYPES.FOLLOWUP_3

  const customInstructions = `
PREVIOUS EMAIL SUBJECT: ${previousOutreach.subject}
PREVIOUS EMAIL (sent ${previousOutreach.daysSince} days ago):
${previousOutreach.body}

Write a follow-up that references this previous email naturally.`

  return generateOutreachEmail({
    company,
    contact,
    signals,
    userProfile,
    emailType,
    customInstructions,
  })
}

/**
 * Generate reply to prospect's response
 */
export async function generateReplyEmail({
  conversationHistory,
  company,
  contact,
  signals,
  userProfile,
  prospectReply,
  replyAnalysis,
}) {
  const context = buildEmailContext(company, contact, signals, userProfile)

  const prompt = `You are responding to a potential client's email reply. Be helpful, professional, and guide towards a call/meeting.

CONVERSATION HISTORY:
${conversationHistory.map(msg => `[${msg.direction === 'outbound' ? 'YOU' : 'THEM'}]: ${msg.content}`).join('\n\n')}

THEIR LATEST REPLY:
${prospectReply}

AI ANALYSIS OF THEIR REPLY:
- Sentiment: ${replyAnalysis.sentiment}
- Intent: ${replyAnalysis.intent}
- Questions asked: ${replyAnalysis.questions?.join(', ') || 'None'}
- Objections: ${replyAnalysis.objections?.join(', ') || 'None'}

YOUR INFORMATION:
- Name: ${context.senderName}
- Services: ${context.senderServices.join(', ')}
- Hourly Rate: ${context.senderHourlyRate}
${context.senderPortfolio ? `- Portfolio: ${context.senderPortfolio}` : ''}
${context.senderCalendly ? `- Calendar: ${context.senderCalendly}` : ''}

TASK: Write a reply that:
1. Answers any questions they asked
2. Addresses any objections professionally
3. ${replyAnalysis.intent === 'meeting_request' ? 'Send your calendar link to book a call' : 'Pushes gently towards a call'}
4. Keeps it brief and helpful (under 100 words)

${replyAnalysis.sentiment === 'positive_meeting' ? 'They seem ready to meet - send calendar link directly!' : ''}

OUTPUT FORMAT:
SUBJECT: Re: [Keep the thread subject]
---
BODY:
[Your reply here]
---
END`

  const aiResponse = await callAI(prompt)

  if (!aiResponse.success) {
    return { success: false, error: aiResponse.error }
  }

  const email = parseEmailResponse(aiResponse.content)

  return {
    success: true,
    email,
    isReply: true,
  }
}

/**
 * Save generated email to outreach queue
 */
export async function saveToOutreachQueue({
  companyId,
  contactId,
  userId,
  email,
  emailType,
  scheduledAt,
  signalsUsed,
  aiModel,
  promptTokens,
  completionTokens,
  sequenceId,
  sequencePosition,
}) {
  const { data, error } = await supabase
    .from('intent_outreach')
    .insert({
      company_id: companyId,
      contact_id: contactId,
      user_id: userId,
      subject: email.subject,
      body: email.body,
      email_type: emailType,
      status: scheduledAt ? 'queued' : 'draft',
      scheduled_at: scheduledAt,
      signals_used: signalsUsed,
      ai_model: aiModel,
      ai_prompt_tokens: promptTokens,
      ai_completion_tokens: completionTokens,
      sequence_id: sequenceId,
      sequence_position: sequencePosition,
    })
    .select()
    .single()

  if (error) {
    console.error('Error saving to outreach queue:', error)
    return { success: false, error: error.message }
  }

  return { success: true, outreach: data }
}

/**
 * Get user profile for email generation
 */
export async function getUserProfile(userId) {
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .single()

  const { data: settings } = await supabase
    .from('intent_outreach_settings')
    .select('*')
    .eq('user_id', userId)
    .single()

  return {
    name: profile?.full_name || 'Your Name',
    title: profile?.headline || 'Developer',
    services: profile?.parsed_skills?.slice(0, 5) || ['Web Development'],
    portfolioUrl: settings?.portfolio_url || profile?.portfolio_url || '',
    calendlyUrl: settings?.calendly_url || '',
    hourlyRate: settings?.hourly_rate || '$50-75',
    caseStudies: [], // TODO: Load from user profile
  }
}

export default {
  generateOutreachEmail,
  generateFollowupEmail,
  generateReplyEmail,
  saveToOutreachQueue,
  getUserProfile,
  EMAIL_TYPES,
}
