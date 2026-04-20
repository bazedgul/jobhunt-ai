/**
 * Outreach AI Service
 * AI-powered email generation and lead scoring for recruiter outreach
 */

// Get Groq API key from environment or localStorage
const getGroqApiKey = () => {
  return import.meta.env.VITE_GROQ_API_KEY || localStorage.getItem('groq_api_key')
}

// Groq API endpoint
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

/**
 * Calculate lead score for a recruiter based on various factors
 * @param {Object} recruiter - The recruiter contact object
 * @param {Object} userProfile - The user's profile with target roles, skills, etc.
 * @returns {number} - Score from 1-100
 */
export function calculateLeadScore(recruiter, userProfile) {
  let score = 50 // Base score

  // +20: Hiring for matching roles
  if (recruiter.hiring_roles && userProfile.target_roles) {
    const recruiterRoles = (recruiter.hiring_roles || []).map(r => r.toLowerCase())
    const userRoles = (userProfile.target_roles || '').toLowerCase().split(',').map(r => r.trim())
    const hasMatch = userRoles.some(role =>
      recruiterRoles.some(rRole => rRole.includes(role) || role.includes(rRole))
    )
    if (hasMatch) score += 20
  }

  // +15: At target company
  if (userProfile.target_companies && recruiter.company) {
    const targetCompanies = (userProfile.target_companies || '').toLowerCase().split(',').map(c => c.trim())
    const recruiterCompany = recruiter.company.toLowerCase()
    if (targetCompanies.some(c => recruiterCompany.includes(c) || c.includes(recruiterCompany))) {
      score += 15
    }
  }

  // +10: Has mutual connections
  if (recruiter.mutual_connections && recruiter.mutual_connections.length > 0) {
    score += 10
  }

  // +10: Senior position (hiring managers/heads have more decision power)
  if (recruiter.seniority_level === 'talent_head' || recruiter.seniority_level === 'hr_manager') {
    score += 10
  } else if (recruiter.seniority_level === 'senior_recruiter') {
    score += 5
  }

  // +10: Recently active
  if (recruiter.last_activity_date) {
    const daysSinceActive = Math.floor(
      (Date.now() - new Date(recruiter.last_activity_date).getTime()) / (1000 * 60 * 60 * 24)
    )
    if (daysSinceActive <= 7) score += 10
    else if (daysSinceActive <= 30) score += 5
  }

  // +5: Has email available
  if (recruiter.email) {
    score += 5
  }

  // +5: Has phone available
  if (recruiter.phone) {
    score += 3
  }

  // +5: Industry match
  if (userProfile.target_industries && recruiter.industries) {
    const targetIndustries = (userProfile.target_industries || '').toLowerCase().split(',').map(i => i.trim())
    const recruiterIndustries = (recruiter.industries || []).map(i => i.toLowerCase())
    const hasIndustryMatch = targetIndustries.some(ind =>
      recruiterIndustries.some(rInd => rInd.includes(ind) || ind.includes(rInd))
    )
    if (hasIndustryMatch) score += 5
  }

  // Cap at 100
  return Math.min(100, Math.max(1, score))
}

/**
 * Get score color class based on score value
 */
export function getScoreColor(score) {
  if (score >= 80) return 'green'
  if (score >= 60) return 'cyan'
  if (score >= 40) return 'yellow'
  return 'gray'
}

/**
 * Get score label based on score value
 */
export function getScoreLabel(score) {
  if (score >= 80) return 'Hot Lead'
  if (score >= 60) return 'Warm Lead'
  if (score >= 40) return 'Potential'
  return 'Cold'
}

/**
 * Generate a personalized outreach email using AI
 * @param {Object} recruiter - The recruiter contact object
 * @param {Object} userProfile - The user's profile
 * @param {Object} jobContext - Optional job context (title, company)
 * @param {string} templateType - Type of email: 'cold_outreach', 'follow_up', 'thank_you', etc.
 * @returns {Promise<Object>} - { subject, body, error }
 */
export async function generatePersonalizedEmail(recruiter, userProfile, jobContext = null, templateType = 'cold_outreach') {
  const apiKey = getGroqApiKey()

  if (!apiKey) {
    // Fallback to template-based generation
    return generateTemplateEmail(recruiter, userProfile, jobContext, templateType)
  }

  const prompts = {
    cold_outreach: `You are writing a professional cold outreach email to a recruiter.

Recruiter Info:
- Name: ${recruiter.name || 'Hiring Manager'}
- Title: ${recruiter.job_title || recruiter.linkedin_headline || 'Recruiter'}
- Company: ${recruiter.company || 'the company'}
- Hiring for: ${recruiter.hiring_roles?.join(', ') || 'various roles'}

Your (the job seeker's) Profile:
- Name: ${userProfile.full_name || 'Job Seeker'}
- Skills: ${userProfile.skills || 'software development'}
- Experience: ${userProfile.years_experience || 'several'} years
- Target Role: ${userProfile.target_roles || 'Software Engineer'}

${recruiter.mutual_connections?.length ? `Mutual Connections: ${recruiter.mutual_connections.join(', ')}` : ''}
${jobContext ? `Specific Job: ${jobContext.title} at ${jobContext.company}` : ''}

Write a personalized, professional cold outreach email that:
1. Opens with a relevant hook (mutual connection, company interest, or specific observation)
2. Briefly highlights 1-2 most relevant skills/experiences
3. Shows genuine interest in the company (not generic)
4. Has a clear, low-commitment call to action
5. Is under 120 words
6. Is warm but professional, not pushy

Return ONLY a JSON object with "subject" and "body" fields, no markdown.`,

    follow_up: `You are writing a friendly follow-up email to a recruiter you previously contacted.

Recruiter Info:
- Name: ${recruiter.name || 'Hiring Manager'}
- Company: ${recruiter.company || 'the company'}

Your Profile:
- Name: ${userProfile.full_name || 'Job Seeker'}
- Target Role: ${userProfile.target_roles || 'Software Engineer'}

Write a brief, friendly follow-up email that:
1. References the previous message without being pushy
2. Adds one new piece of value or information
3. Has a clear but gentle call to action
4. Is under 80 words
5. Maintains professionalism while being warm

Return ONLY a JSON object with "subject" and "body" fields, no markdown.`,

    thank_you: `You are writing a thank you email after speaking with a recruiter.

Recruiter Info:
- Name: ${recruiter.name || 'Hiring Manager'}
- Company: ${recruiter.company || 'the company'}
${jobContext ? `- Role Discussed: ${jobContext.title}` : ''}

Your Profile:
- Name: ${userProfile.full_name || 'Job Seeker'}

Write a sincere thank you email that:
1. Thanks them for their time
2. Reiterates your interest
3. Mentions something specific from the conversation (make it generic but personalizable)
4. Offers to provide any additional information
5. Is under 100 words

Return ONLY a JSON object with "subject" and "body" fields, no markdown.`,

    referral: `You are writing an email requesting a referral/introduction.

Recruiter Info:
- Name: ${recruiter.name || 'Contact'}
- Company: ${recruiter.company || 'the company'}
${recruiter.mutual_connections?.length ? `Mutual Connection: ${recruiter.mutual_connections[0]}` : ''}

Your Profile:
- Name: ${userProfile.full_name || 'Job Seeker'}
- Target Role: ${userProfile.target_roles || 'Software Engineer'}

Write a polite referral request email that:
1. Mentions the mutual connection if available
2. Briefly explains your background and interest
3. Makes a specific, reasonable ask
4. Is under 100 words

Return ONLY a JSON object with "subject" and "body" fields, no markdown.`,
  }

  const prompt = prompts[templateType] || prompts.cold_outreach

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are an expert career coach helping job seekers write effective outreach emails. Always return valid JSON only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      console.error('Groq API error:', error)
      return generateTemplateEmail(recruiter, userProfile, jobContext, templateType)
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content

    // Parse JSON response
    try {
      // Clean up the response - remove markdown code blocks if present
      let cleanContent = content.trim()
      if (cleanContent.startsWith('```')) {
        cleanContent = cleanContent.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      }

      const parsed = JSON.parse(cleanContent)
      return {
        subject: parsed.subject,
        body: parsed.body,
        error: null,
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', content)
      return generateTemplateEmail(recruiter, userProfile, jobContext, templateType)
    }
  } catch (err) {
    console.error('AI generation error:', err)
    return generateTemplateEmail(recruiter, userProfile, jobContext, templateType)
  }
}

/**
 * Generate a follow-up email based on previous email
 */
export async function generateFollowUpEmail(previousEmail, recruiter, userProfile) {
  return generatePersonalizedEmail(recruiter, userProfile, null, 'follow_up')
}

/**
 * Fallback template-based email generation
 */
function generateTemplateEmail(recruiter, userProfile, jobContext, templateType) {
  const templates = {
    cold_outreach: {
      subject: `Quick question about ${recruiter.company || 'opportunities'}`,
      body: `Hi ${recruiter.name?.split(' ')[0] || 'there'},

I came across your profile and noticed you're ${recruiter.job_title || 'a recruiter'} at ${recruiter.company || 'your company'}. ${recruiter.mutual_connections?.length ? `I see we're both connected to ${recruiter.mutual_connections[0]}.` : ''}

I'm a ${userProfile.target_roles || 'professional'} with ${userProfile.years_experience || 'several'} years of experience in ${userProfile.skills || 'my field'}. I'm currently exploring new opportunities and would love to learn more about ${recruiter.company || 'your team'}.

Would you have 15 minutes for a quick chat this week?

Best regards,
${userProfile.full_name || 'Job Seeker'}`,
    },

    follow_up: {
      subject: `Following up - ${userProfile.target_roles || 'opportunities'}`,
      body: `Hi ${recruiter.name?.split(' ')[0] || 'there'},

I wanted to follow up on my previous message about opportunities at ${recruiter.company || 'your company'}.

I understand you're busy, but I'm very interested in learning more about the team. Would you have a few minutes to connect?

Thanks,
${userProfile.full_name || 'Job Seeker'}`,
    },

    thank_you: {
      subject: `Thank you for your time`,
      body: `Hi ${recruiter.name?.split(' ')[0] || 'there'},

Thank you so much for taking the time to speak with me${jobContext ? ` about the ${jobContext.title} role` : ''}.

I really enjoyed our conversation and learning more about ${recruiter.company || 'the team'}. I'm very excited about the opportunity and look forward to the next steps.

Please let me know if there's any additional information I can provide.

Best,
${userProfile.full_name || 'Job Seeker'}`,
    },

    referral: {
      subject: `Would you be open to a quick chat?`,
      body: `Hi ${recruiter.name?.split(' ')[0] || 'there'},

${recruiter.mutual_connections?.length ? `${recruiter.mutual_connections[0]} suggested I reach out to you.` : 'I came across your profile and was impressed by your work.'}

I'm a ${userProfile.target_roles || 'professional'} exploring opportunities at ${recruiter.company || 'companies like yours'}. Would you be open to a brief conversation about the team and culture?

Best,
${userProfile.full_name || 'Job Seeker'}`,
    },
  }

  const template = templates[templateType] || templates.cold_outreach
  return {
    subject: template.subject,
    body: template.body,
    error: null,
  }
}

/**
 * Fill template variables
 */
export function fillTemplateVariables(template, variables) {
  let filled = template

  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g')
    filled = filled.replace(regex, value || '')
  })

  // Remove any unfilled variables
  filled = filled.replace(/{{[^}]+}}/g, '')

  return filled
}

/**
 * Get best time to send outreach emails
 * Based on common research about email open rates
 */
export function getBestSendTimes() {
  return [
    { day: 'Tuesday', time: '10:00 AM', score: 95 },
    { day: 'Wednesday', time: '10:00 AM', score: 90 },
    { day: 'Thursday', time: '10:00 AM', score: 85 },
    { day: 'Tuesday', time: '2:00 PM', score: 80 },
    { day: 'Wednesday', time: '2:00 PM', score: 75 },
  ]
}

/**
 * Suggest follow-up timing based on previous interaction
 */
export function suggestFollowUpDate(lastContactDate, responseStatus) {
  const lastContact = new Date(lastContactDate)
  let daysToWait = 3 // Default

  if (responseStatus === 'no_response') {
    daysToWait = 5 // Wait longer if no response
  } else if (responseStatus === 'opened') {
    daysToWait = 2 // Follow up sooner if they opened
  }

  const suggestedDate = new Date(lastContact)
  suggestedDate.setDate(suggestedDate.getDate() + daysToWait)

  // Skip weekends
  while (suggestedDate.getDay() === 0 || suggestedDate.getDay() === 6) {
    suggestedDate.setDate(suggestedDate.getDate() + 1)
  }

  return suggestedDate
}

export default {
  calculateLeadScore,
  getScoreColor,
  getScoreLabel,
  generatePersonalizedEmail,
  generateFollowUpEmail,
  fillTemplateVariables,
  getBestSendTimes,
  suggestFollowUpDate,
}
