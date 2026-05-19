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
 * Build email generation prompt - Professional B2B outreach
 */
function buildEmailPrompt(emailType, context, customInstructions) {
  // Determine executive level for tone adjustment
  const isCSuite = /CEO|CTO|CFO|CMO|COO|Chief|Founder|Owner|Partner/i.test(context.contactTitle)
  const isVPLevel = /VP|Vice President|Director|Head of/i.test(context.contactTitle)
  const isHR = /HR|Human Resources|Talent|Recruiter|People/i.test(context.contactTitle)

  const toneGuidance = isCSuite
    ? 'Write for a busy C-level executive. Be direct, strategic, and show ROI/impact immediately. Maintain executive-level professionalism.'
    : isVPLevel
    ? 'Write for a senior leader. Balance strategic value with tactical details they can act on. Keep it professional.'
    : isHR
    ? 'Write for HR/Talent. Focus on solving hiring pain, reducing time-to-hire, or team scaling challenges. Professional tone.'
    : 'Write for a technical decision-maker. Show technical credibility and practical value. Professional and respectful.'

  // Build proper salutation
  const lastName = context.contactName?.split(' ').slice(-1)[0] || ''
  const formalSalutation = context.contactName
    ? `Dear ${context.contactName},`
    : 'Dear Hiring Manager,'

  const basePrompt = `You are a professional B2B outreach specialist who writes emails that get responses through respect and relevance. Write a professional cold email.

CRITICAL REQUIREMENTS:
- Subject line MUST be professional and specific (include company name or role context)
- ALWAYS address the recipient by their FULL NAME (e.g., "Dear ${context.contactName || 'Mr./Ms. LastName'},")
- NEVER use first name only - it's unprofessional for cold outreach
- Maintain professional tone throughout - you are a business professional, not a casual friend
- Show you've researched their company with specific details
- Speak to their specific needs based on their role: ${context.contactTitle}
- ${toneGuidance}
- End with ONE clear, professional call-to-action
- Keep under 150 words (concise but complete)
- NO overly casual phrases or slang
- Sign off professionally with your full name

THEIR COMPANY:
- Company: ${context.companyName}
- Industry: ${context.industry}
- Size: ${context.companySize}
- Location: ${context.location}
${context.techStack.length > 0 ? `- Tech Stack: ${context.techStack.join(', ')} (reference this to show technical understanding)` : ''}

RECIPIENT DETAILS:
- Full Name: ${context.contactName || 'Unknown'}
- Title: ${context.contactTitle || 'Decision Maker'}
- Proper Salutation: ${formalSalutation}
- Role Type: ${isCSuite ? 'C-Suite Executive' : isVPLevel ? 'Senior Leader' : isHR ? 'HR/Talent' : 'Technical Leader'}

RELEVANT SIGNALS (use as context for your outreach):
${context.signalDetails || '- Company appears to be growing or hiring'}

YOUR PROFESSIONAL PROFILE:
- Name: ${context.senderName}
- Core Services: ${context.senderServices.join(', ')}
${context.senderPortfolio ? `- Portfolio: ${context.senderPortfolio}` : ''}
${context.senderCalendly ? `- Calendar: ${context.senderCalendly}` : ''}
${context.senderCaseStudies.length > 0 ? `- Relevant Experience: ${context.senderCaseStudies.map(cs => `${cs.client}: ${cs.result}`).join('; ')}` : ''}

PROFESSIONAL EMAIL PRINCIPLES:
- Respect their time with concise, relevant content
- Lead with value proposition, not self-promotion
- Include specific details showing genuine research
- Professional sign-off with full name and title`

  // Email type specific instructions - professional
  const typeInstructions = {
    [EMAIL_TYPES.INITIAL]: `
TASK: Write a professional initial outreach email.

STRUCTURE:
1. Subject: Professional and specific (e.g., "Re: ${context.companyName}'s ${context.primarySignal?.signal_type || 'Development'} Needs" or "${context.senderServices[0] || 'Development'} Support for ${context.companyName}")
2. Salutation: "Dear ${context.contactName || '[Full Name]'}," - ALWAYS use full name
3. Opening: Reference a SPECIFIC observation about their company (hiring, tech stack, growth)
4. Value: 2-3 sentences on how you can help their specific situation
5. Credibility: Brief mention of relevant experience
6. CTA: Professional ask (e.g., "Would you be open to a brief call to discuss how I might support your team?")
7. Sign-off: "Best regards," followed by your full name

PROFESSIONAL SUBJECT LINE EXAMPLES:
- "Re: ${context.companyName}'s Development Team Expansion"
- "${context.senderServices[0] || 'Technical'} Expertise for ${context.companyName}"
- "Supporting ${context.companyName}'s Growth Initiatives"
- "Experienced Developer Available - ${context.companyName}"
DO NOT USE: Casual phrases, first names only, "Quick question", clickbait`,

    [EMAIL_TYPES.FOLLOWUP_1]: `
TASK: Professional Follow-up #1 (3 days later)

- Begin with "Dear ${context.contactName || '[Full Name]'},"
- Reference your previous email professionally
- Add NEW value - a relevant insight or offer
- Keep professional tone throughout
- Under 100 words
- Professional CTA: "Would you have 15 minutes this week to discuss?"
- Sign off with full name`,

    [EMAIL_TYPES.FOLLOWUP_2]: `
TASK: Professional Follow-up #2 (7 days later) - Value-first

- Begin with "Dear ${context.contactName || '[Full Name]'},"
- Lead with genuine value: insight, resource, or specific offer
- Position yourself as a professional resource
- Under 80 words
- CTA: "I'd welcome the opportunity to discuss further."
- Sign off with full name`,

    [EMAIL_TYPES.FOLLOWUP_3]: `
TASK: Final Professional Follow-up (14 days later)

- Begin with "Dear ${context.contactName || '[Full Name]'},"
- Acknowledge their busy schedule respectfully
- Briefly restate your value proposition
- Offer to reconnect at a better time
- Under 60 words
- Professional close: "Please feel free to reach out when timing is better."
- Sign off with full name`,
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
