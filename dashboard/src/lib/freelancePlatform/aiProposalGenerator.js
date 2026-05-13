/**
 * AI Proposal Generator using Groq API (FREE)
 * Generates professional freelance proposals
 */

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

// Get API key from localStorage or env
const getGroqApiKey = () => {
  return localStorage.getItem('groq_api_key') || import.meta.env.VITE_GROQ_API_KEY || ''
}

const SYSTEM_PROMPT = `You are an expert freelance proposal writer with 10+ years experience winning contracts on Upwork, Freelancer, and other platforms. Your proposals have a 45% response rate.

WRITING RULES:
1. Start with a HOOK - reference something specific from their job post
2. Show you UNDERSTAND their exact problem (not generic)
3. Briefly explain your APPROACH (2-3 sentences max)
4. Add 1 CREDIBILITY point (relevant experience/metric)
5. End with a QUESTION or clear next step

TONE: Professional but conversational. Confident, not arrogant.

AVOID:
- "I am excited to..." or "I would love to..."
- "Dear Hiring Manager" or generic openings
- Listing all your skills
- Being too long (150-250 words ideal)
- Desperate or salesy language

FORMAT: Return the proposal text only, no explanations.`

/**
 * Generate AI proposal using Groq
 */
export async function generateAIProposal(job, userProfile, options = {}) {
  const apiKey = getGroqApiKey()

  if (!apiKey) {
    console.log('No Groq API key, using template')
    return generateTemplateProposal(job, userProfile, options)
  }

  const {
    tone = 'professional', // professional, friendly, technical
    length = 'medium', // short (100-150), medium (150-250), long (250-350)
  } = options

  // Build context
  const jobSkills = job.skills_required || job.skills || []
  const userSkills = userProfile?.skills || []
  const matchingSkills = jobSkills.filter(js =>
    userSkills.some(us =>
      (us.name || us).toLowerCase().includes(js.toLowerCase()) ||
      js.toLowerCase().includes((us.name || us).toLowerCase())
    )
  )

  const userPrompt = `Write a winning freelance proposal for this job:

JOB DETAILS:
- Title: ${job.title}
- Description: ${job.description?.substring(0, 1500) || 'Not provided'}
- Required Skills: ${jobSkills.join(', ') || 'Not specified'}
- Budget: ${formatBudget(job)}
- Client: ${job.client_name || job.company || 'Not specified'}

MY PROFILE:
- Name: ${userProfile?.name || userProfile?.title || 'Freelancer'}
- Matching Skills: ${matchingSkills.join(', ') || userSkills.slice(0, 5).map(s => s.name || s).join(', ')}
- Hourly Rate: $${userProfile?.hourly_rate || 50}/hr
- Experience: ${userProfile?.experience_level || 'mid-level'}

REQUIREMENTS:
- Tone: ${tone}
- Length: ${length} (${length === 'short' ? '100-150' : length === 'medium' ? '150-250' : '250-350'} words)
- Focus on their specific needs, not my skills list

Write the proposal now:`

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-70b-versatile',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 1000,
      })
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('Groq API error:', error)
      throw new Error('API request failed')
    }

    const data = await response.json()
    const proposal = data.choices[0]?.message?.content?.trim()

    if (!proposal) {
      throw new Error('Empty response from AI')
    }

    return {
      success: true,
      proposal: proposal,
      model: 'llama-3.1-70b-versatile',
      ai_generated: true,
    }

  } catch (error) {
    console.error('AI generation failed, using template:', error)
    return generateTemplateProposal(job, userProfile, options)
  }
}

/**
 * Fallback template-based proposal
 */
function generateTemplateProposal(job, userProfile, options = {}) {
  const jobSkills = job.skills_required || job.skills || []
  const userSkills = userProfile?.skills || []
  const matchingSkills = jobSkills.filter(js =>
    userSkills.some(us =>
      (us.name || us).toLowerCase().includes(js.toLowerCase())
    )
  ).slice(0, 3)

  const skillsText = matchingSkills.length > 0
    ? matchingSkills.join(', ')
    : userSkills.slice(0, 3).map(s => s.name || s).join(', ')

  const templates = {
    professional: `Hi,

I noticed your project "${job.title}" and it caught my attention because ${getRelevantHook(job)}.

I understand you need ${getJobNeed(job)}. I've worked on similar projects involving ${skillsText}, and I can help you achieve your goals efficiently.

My approach would be:
1. First, understand your specific requirements in detail
2. Deliver clean, well-documented work
3. Provide ongoing communication throughout

${getCredibilityLine(userProfile)}

A quick question: ${getSmartQuestion(job)}

Looking forward to discussing this further.

Best regards`,

    friendly: `Hey there!

Your project on "${job.title}" looks interesting! ${getRelevantHook(job)}.

I've got solid experience with ${skillsText} and have helped clients with similar needs before. I'd love to help you get this done right.

Here's what I'm thinking:
- Quick chat to nail down exactly what you need
- Regular updates so you're never in the dark
- Clean delivery that just works

${getCredibilityLine(userProfile)}

Quick question - ${getSmartQuestion(job)}

Let's chat!`,

    technical: `Hi,

Re: ${job.title}

Based on the requirements, this appears to involve ${skillsText}. I have hands-on experience with these technologies and can deliver a robust solution.

Technical approach:
- Architecture review and planning
- Implementation with best practices
- Testing and documentation

${getCredibilityLine(userProfile)}

Question: ${getSmartQuestion(job)}

Ready to discuss technical details whenever you are.

Regards`
  }

  const tone = options.tone || 'professional'

  return {
    success: true,
    proposal: templates[tone] || templates.professional,
    model: 'template',
    ai_generated: false,
  }
}

function formatBudget(job) {
  if (job.budget_min && job.budget_max) {
    return `$${job.budget_min} - $${job.budget_max}`
  }
  if (job.budget?.min && job.budget?.max) {
    return `$${job.budget.min} - $${job.budget.max}`
  }
  if (job.salary_min && job.salary_max) {
    return `$${job.salary_min} - $${job.salary_max}`
  }
  return 'Not specified'
}

function getRelevantHook(job) {
  const desc = (job.description || '').toLowerCase()

  if (desc.includes('urgent') || desc.includes('asap')) {
    return "I can see you need this done quickly, and I'm available to start immediately"
  }
  if (desc.includes('startup') || desc.includes('new business')) {
    return "I love working with startups and understand the need for fast, quality delivery"
  }
  if (desc.includes('redesign') || desc.includes('rebuild')) {
    return "I specialize in taking existing projects and making them better"
  }
  if (desc.includes('api') || desc.includes('integration')) {
    return "I have extensive experience with API development and integrations"
  }
  if (desc.includes('mobile') || desc.includes('app')) {
    return "mobile development is one of my core strengths"
  }
  return "it aligns well with my expertise"
}

function getJobNeed(job) {
  const title = (job.title || '').toLowerCase()
  const desc = (job.description || '').toLowerCase()

  if (title.includes('website') || desc.includes('website')) {
    return "a professional website that represents your brand well"
  }
  if (title.includes('app') || desc.includes('application')) {
    return "a reliable application that delivers great user experience"
  }
  if (title.includes('api') || desc.includes('api')) {
    return "a robust API that handles your data efficiently"
  }
  if (title.includes('fix') || desc.includes('bug')) {
    return "to fix issues and get your project working smoothly"
  }
  return "quality development work delivered on time"
}

function getCredibilityLine(profile) {
  const exp = profile?.experience_level || 'mid'

  if (exp === 'senior' || exp === 'expert') {
    return "With 5+ years of experience, I've successfully delivered 50+ similar projects."
  }
  if (exp === 'mid') {
    return "I've completed numerous projects like this with great client feedback."
  }
  return "I bring fresh perspective combined with solid technical skills."
}

function getSmartQuestion(job) {
  const desc = (job.description || '').toLowerCase()

  if (desc.includes('design') || desc.includes('ui')) {
    return "Do you have existing brand guidelines or design preferences I should follow?"
  }
  if (desc.includes('api') || desc.includes('backend')) {
    return "What's the expected traffic/load this system needs to handle?"
  }
  if (desc.includes('deadline') || desc.includes('timeline')) {
    return "What's your ideal timeline for the first deliverable?"
  }
  if (desc.includes('existing') || desc.includes('current')) {
    return "Can you share access to the current codebase for review?"
  }
  return "What would success look like for you on this project?"
}

/**
 * Calculate proposed rate based on job budget and profile
 * Smart rate calculation that adapts to job requirements
 */
export function calculateProposedRate(job, userProfile) {
  const userRate = userProfile?.hourly_rate || 50
  const minRate = userProfile?.min_rate || userRate * 0.7
  const maxRate = userProfile?.max_rate || userRate * 1.5

  // Extract budget from various job formats
  let budgetMin = 0
  let budgetMax = 0
  let budgetType = 'fixed'

  // Check different budget formats
  if (job.budget_min !== undefined && job.budget_max !== undefined) {
    budgetMin = parseFloat(job.budget_min) || 0
    budgetMax = parseFloat(job.budget_max) || 0
    budgetType = job.budget_type || 'fixed'
  } else if (job.budget?.min !== undefined && job.budget?.max !== undefined) {
    budgetMin = parseFloat(job.budget.min) || 0
    budgetMax = parseFloat(job.budget.max) || 0
    budgetType = job.budget?.type || 'fixed'
  } else if (job.salary_min !== undefined && job.salary_max !== undefined) {
    budgetMin = parseFloat(job.salary_min) || 0
    budgetMax = parseFloat(job.salary_max) || 0
    budgetType = 'hourly'
  }

  // If no budget specified, estimate from description keywords
  if (budgetMin === 0 && budgetMax === 0) {
    const desc = (job.description || '').toLowerCase()
    const title = (job.title || '').toLowerCase()
    const combined = `${title} ${desc}`

    // Estimate based on complexity keywords
    if (combined.includes('senior') || combined.includes('expert') || combined.includes('architect')) {
      return Math.round(userRate * 1.3) // Premium rate
    }
    if (combined.includes('junior') || combined.includes('entry') || combined.includes('simple')) {
      return Math.round(userRate * 0.8) // Lower rate
    }
    if (combined.includes('urgent') || combined.includes('asap') || combined.includes('rush')) {
      return Math.round(userRate * 1.2) // Rush premium
    }
    if (combined.includes('startup') || combined.includes('budget')) {
      return Math.round(userRate * 0.85) // Startup-friendly
    }

    // Default to user's standard rate
    return userRate
  }

  // Calculate smart rate based on budget range
  if (budgetType === 'hourly') {
    // For hourly jobs, aim for 75-85% of max (competitive but not lowballing)
    const targetRate = budgetMin + (budgetMax - budgetMin) * 0.75
    return Math.round(Math.max(minRate, Math.min(maxRate, targetRate)))
  }

  // For fixed price jobs
  const avgBudget = (budgetMin + budgetMax) / 2

  // If budget is very low, don't go below minimum
  if (avgBudget < minRate) {
    return Math.round(minRate)
  }

  // If budget is very high, don't go above maximum
  if (avgBudget > maxRate * 2) {
    return Math.round(maxRate)
  }

  // Sweet spot: propose 80-90% of average (competitive)
  const competitiveRate = avgBudget * 0.85
  return Math.round(Math.max(minRate, Math.min(maxRate, competitiveRate)))
}

export default {
  generateAIProposal,
  generateTemplateProposal,
  calculateProposedRate,
}
