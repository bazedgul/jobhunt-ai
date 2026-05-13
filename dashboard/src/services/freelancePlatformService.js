/**
 * Freelance Platform Service
 * AI-powered job scoring, proposal generation, and platform scrapers
 */

// Get Groq API key
const getGroqApiKey = () => {
  return import.meta.env.VITE_GROQ_API_KEY || localStorage.getItem('groq_api_key')
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

// ============================================
// JOB SCORING ALGORITHMS
// ============================================

/**
 * Calculate skill match score
 * @param {Array} jobSkills - Skills required for the job
 * @param {Array} userSkills - User's skills
 * @returns {number} - Score from 0-100
 */
export function calculateSkillMatch(jobSkills, userSkills) {
  if (!jobSkills?.length || !userSkills?.length) return 50

  const normalizedJobSkills = jobSkills.map(s => s.toLowerCase().trim())
  const normalizedUserSkills = userSkills.map(s => s.toLowerCase().trim())

  let matchCount = 0
  let partialMatchCount = 0

  normalizedJobSkills.forEach(jobSkill => {
    // Exact match
    if (normalizedUserSkills.includes(jobSkill)) {
      matchCount++
    } else {
      // Partial match (skill contains or is contained)
      const hasPartial = normalizedUserSkills.some(userSkill =>
        userSkill.includes(jobSkill) || jobSkill.includes(userSkill)
      )
      if (hasPartial) partialMatchCount++
    }
  })

  const exactScore = (matchCount / normalizedJobSkills.length) * 70
  const partialScore = (partialMatchCount / normalizedJobSkills.length) * 30

  return Math.min(100, Math.round(exactScore + partialScore))
}

/**
 * Calculate client quality score
 * @param {Object} client - Client information
 * @returns {number} - Score from 0-100
 */
export function calculateClientScore(client) {
  let score = 50 // Base score

  // Jobs posted history
  if (client.jobs_posted > 100) score += 15
  else if (client.jobs_posted > 50) score += 12
  else if (client.jobs_posted > 20) score += 8
  else if (client.jobs_posted > 5) score += 5
  else if (client.jobs_posted === 0) score -= 15 // New client risk

  // Total spent
  const spent = parseFloat(String(client.total_spent || '0').replace(/[^\d.]/g, ''))
  if (spent > 100000) score += 20
  else if (spent > 50000) score += 15
  else if (spent > 10000) score += 10
  else if (spent > 1000) score += 5
  else if (spent === 0) score -= 10

  // Hire rate
  if (client.hire_rate > 80) score += 10
  else if (client.hire_rate > 60) score += 7
  else if (client.hire_rate > 40) score += 3
  else if (client.hire_rate < 20) score -= 10

  // Rating
  if (client.rating >= 4.9) score += 15
  else if (client.rating >= 4.7) score += 10
  else if (client.rating >= 4.5) score += 7
  else if (client.rating >= 4.0) score += 3
  else if (client.rating > 0 && client.rating < 3.5) score -= 15

  // Payment verification
  if (client.payment_verified) score += 5

  return Math.min(100, Math.max(0, score))
}

/**
 * Estimate win probability
 * @param {Object} job - Job details
 * @param {Object} userProfile - User's freelance profile
 * @returns {number} - Win probability 0-100
 */
export function calculateWinProbability(job, userProfile) {
  let probability = 30 // Base probability

  // Skill match impact
  const skillMatch = calculateSkillMatch(job.required_skills, userProfile.skills)
  probability += (skillMatch / 100) * 25

  // Competition (proposals count)
  if (job.proposals_count < 5) probability += 15
  else if (job.proposals_count < 15) probability += 10
  else if (job.proposals_count < 30) probability += 5
  else if (job.proposals_count > 50) probability -= 10

  // Budget fit
  if (userProfile.hourly_rate && job.budget_min) {
    const userRate = parseFloat(userProfile.hourly_rate)
    const jobMin = job.budget_type === 'hourly' ? job.budget_min : job.budget_min / 40
    const jobMax = job.budget_type === 'hourly' ? (job.budget_max || job.budget_min) : (job.budget_max || job.budget_min) / 40

    if (userRate >= jobMin && userRate <= jobMax) probability += 10
    else if (userRate < jobMin * 1.5) probability += 5
    else probability -= 5
  }

  // Experience level match
  if (job.experience_level === userProfile.experience_level) probability += 10
  else if (
    (job.experience_level === 'intermediate' && userProfile.experience_level === 'expert') ||
    (job.experience_level === 'entry' && ['intermediate', 'expert'].includes(userProfile.experience_level))
  ) probability += 5

  // Client score impact
  const clientScore = calculateClientScore(job)
  if (clientScore > 70) probability += 5

  return Math.min(95, Math.max(5, Math.round(probability)))
}

/**
 * Calculate overall AI score for a job
 * @param {Object} job - Job details
 * @param {Object} userProfile - User's freelance profile
 * @returns {Object} - Scores breakdown
 */
export function calculateAIScores(job, userProfile) {
  const skillMatch = calculateSkillMatch(job.required_skills, userProfile?.skills || [])
  const clientScore = calculateClientScore({
    jobs_posted: job.client_jobs_posted,
    total_spent: job.client_total_spent,
    hire_rate: job.client_hire_rate,
    rating: job.client_rating,
    payment_verified: job.payment_verified
  })
  const winProbability = calculateWinProbability(job, userProfile || {})

  // Overall score: weighted average
  const overallScore = Math.round(
    skillMatch * 0.40 +
    clientScore * 0.30 +
    winProbability * 0.30
  )

  return {
    skill_match: skillMatch,
    client_score: clientScore,
    win_probability: winProbability,
    overall_score: overallScore
  }
}

/**
 * Get score color class
 */
export function getScoreColor(score) {
  if (score >= 80) return 'green'
  if (score >= 60) return 'cyan'
  if (score >= 40) return 'yellow'
  return 'gray'
}

/**
 * Get score label
 */
export function getScoreLabel(score) {
  if (score >= 85) return 'Excellent Match'
  if (score >= 70) return 'Good Match'
  if (score >= 50) return 'Moderate Match'
  if (score >= 30) return 'Low Match'
  return 'Poor Match'
}

// ============================================
// AI PROPOSAL GENERATION
// ============================================

/**
 * Generate a personalized proposal using AI
 * @param {Object} job - Job details
 * @param {Object} userProfile - User's freelance profile
 * @param {string} tone - Tone of proposal (professional, friendly, confident)
 * @returns {Promise<string>} - Generated proposal
 */
export async function generateProposal(job, userProfile, tone = 'professional') {
  const apiKey = getGroqApiKey()

  if (!apiKey) {
    return generateFallbackProposal(job, userProfile)
  }

  const systemPrompt = `You are an expert freelancer who writes winning proposals.
Your proposals are:
- Personalized to the specific job requirements
- Concise but comprehensive (150-250 words)
- Demonstrate relevant experience
- Show understanding of the client's needs
- End with a clear call to action

Tone: ${tone}
Do not use placeholder text like [Your Name] - use the actual profile info provided.`

  const userPrompt = `Write a proposal for this freelance job:

Job Title: ${job.title}
Description: ${job.description?.substring(0, 1000) || 'Not provided'}
Required Skills: ${job.required_skills?.join(', ') || 'Not specified'}
Budget: ${job.budget_min ? `$${job.budget_min}${job.budget_max ? ' - $' + job.budget_max : ''}` : 'Not specified'} ${job.budget_type || ''}
Experience Level: ${job.experience_level || 'Any'}

My Profile:
Name: ${userProfile.full_name || 'Freelancer'}
Title: ${userProfile.professional_title || 'Developer'}
Skills: ${userProfile.skills?.join(', ') || 'Various'}
Experience: ${userProfile.years_experience || 3}+ years
Hourly Rate: $${userProfile.hourly_rate || 50}/hr
Bio: ${userProfile.bio?.substring(0, 500) || ''}

Write a compelling proposal that highlights relevant experience and shows understanding of the project.`

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 600
      })
    })

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }

    const data = await response.json()
    return data.choices?.[0]?.message?.content || generateFallbackProposal(job, userProfile)
  } catch (error) {
    console.error('Proposal generation error:', error)
    return generateFallbackProposal(job, userProfile)
  }
}

/**
 * Fallback proposal generator (no AI)
 */
function generateFallbackProposal(job, userProfile) {
  const name = userProfile.full_name || 'there'
  const title = userProfile.professional_title || 'experienced developer'
  const skills = userProfile.skills?.slice(0, 5).join(', ') || 'relevant technologies'
  const years = userProfile.years_experience || 3

  return `Hi,

I'm excited about your "${job.title}" project. With ${years}+ years of experience as a ${title}, I have the expertise to deliver exceptional results.

My relevant skills include ${skills}, which align well with your requirements. I've successfully completed similar projects and understand the importance of clear communication and timely delivery.

I'd love to discuss your project in more detail and share how I can help you achieve your goals. When would be a good time for a quick call?

Looking forward to your response.

Best regards,
${name}`
}

/**
 * Improve an existing proposal using AI
 */
export async function improveProposal(currentProposal, job, feedback = '') {
  const apiKey = getGroqApiKey()

  if (!apiKey) {
    return currentProposal
  }

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at improving freelance proposals. Make the proposal more compelling while keeping the same length.'
          },
          {
            role: 'user',
            content: `Improve this proposal for the job "${job.title}":\n\n${currentProposal}\n\n${feedback ? `Specific feedback to address: ${feedback}` : 'Make it more engaging and personalized.'}`
          }
        ],
        temperature: 0.7,
        max_tokens: 600
      })
    })

    if (!response.ok) {
      return currentProposal
    }

    const data = await response.json()
    return data.choices?.[0]?.message?.content || currentProposal
  } catch (error) {
    console.error('Proposal improvement error:', error)
    return currentProposal
  }
}

// ============================================
// PLATFORM SCRAPERS (API-BASED)
// ============================================

/**
 * Base scraper class for freelance platforms
 */
class PlatformScraper {
  constructor(platform) {
    this.platform = platform
    this.baseUrl = ''
  }

  async fetchJobs(query, filters = {}) {
    throw new Error('fetchJobs must be implemented by subclass')
  }

  normalizeJob(rawJob) {
    throw new Error('normalizeJob must be implemented by subclass')
  }
}

/**
 * Upwork job scraper (RSS-based)
 * Note: Upwork RSS feeds are public
 */
export class UpworkScraper extends PlatformScraper {
  constructor() {
    super('upwork')
    this.baseUrl = 'https://www.upwork.com/ab/feed/jobs/rss'
  }

  /**
   * Fetch jobs from Upwork RSS
   * @param {string} query - Search query
   * @param {Object} filters - Additional filters
   */
  async fetchJobs(query, filters = {}) {
    try {
      // Build RSS URL with query
      const params = new URLSearchParams({
        q: query,
        sort: 'recency',
        ...filters
      })

      // In production, this would go through a backend proxy to avoid CORS
      // For now, we'll use a mock response
      const mockJobs = this.getMockJobs(query)
      return mockJobs.map(job => this.normalizeJob(job))
    } catch (error) {
      console.error('Upwork scraper error:', error)
      return []
    }
  }

  normalizeJob(rawJob) {
    return {
      platform: 'upwork',
      platform_job_id: rawJob.id || `upwork_${Date.now()}`,
      title: rawJob.title,
      description: rawJob.description,
      url: rawJob.url || rawJob.link,
      client_name: rawJob.client?.name || 'Upwork Client',
      client_location: rawJob.client?.location || '',
      client_jobs_posted: rawJob.client?.jobsPosted || 0,
      client_total_spent: rawJob.client?.totalSpent || '$0',
      client_hire_rate: rawJob.client?.hireRate || 0,
      client_rating: rawJob.client?.rating || 0,
      required_skills: rawJob.skills || [],
      budget_type: rawJob.budgetType || 'fixed',
      budget_min: rawJob.budgetMin,
      budget_max: rawJob.budgetMax,
      experience_level: rawJob.experienceLevel || 'any',
      proposals_count: rawJob.proposalsCount || 0,
      duration: rawJob.duration || '',
      posted_at: rawJob.postedAt || new Date().toISOString(),
      scraped_at: new Date().toISOString()
    }
  }

  getMockJobs(query) {
    // Mock data for development
    return [
      {
        id: 'up_001',
        title: `${query} Developer Needed for Web App`,
        description: `Looking for an experienced ${query} developer to build a modern web application. Must have strong experience with API integration and responsive design.`,
        link: 'https://www.upwork.com/jobs/~01234567890',
        skills: ['React', 'Node.js', 'TypeScript', 'MongoDB'],
        budgetType: 'hourly',
        budgetMin: 40,
        budgetMax: 80,
        experienceLevel: 'intermediate',
        proposalsCount: 15,
        duration: '1-3 months',
        postedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        client: {
          name: 'Tech Startup Inc',
          location: 'United States',
          jobsPosted: 45,
          totalSpent: '$125,000',
          hireRate: 78,
          rating: 4.8
        }
      },
      {
        id: 'up_002',
        title: `Senior ${query} Engineer - Long Term`,
        description: `Seeking a senior developer for ongoing work on our SaaS platform. Must have 5+ years experience.`,
        link: 'https://www.upwork.com/jobs/~01234567891',
        skills: ['JavaScript', 'Python', 'AWS', 'PostgreSQL'],
        budgetType: 'fixed',
        budgetMin: 5000,
        budgetMax: 10000,
        experienceLevel: 'expert',
        proposalsCount: 8,
        duration: '6+ months',
        postedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        client: {
          name: 'Enterprise Solutions',
          location: 'Canada',
          jobsPosted: 120,
          totalSpent: '$450,000',
          hireRate: 85,
          rating: 4.9
        }
      }
    ]
  }
}

/**
 * Fiverr buyer requests (requires auth)
 */
export class FiverrScraper extends PlatformScraper {
  constructor() {
    super('fiverr')
  }

  async fetchJobs(query, filters = {}) {
    // Fiverr requires authentication for buyer requests
    // This would connect to user's Fiverr session
    const mockJobs = this.getMockJobs(query)
    return mockJobs.map(job => this.normalizeJob(job))
  }

  normalizeJob(rawJob) {
    return {
      platform: 'fiverr',
      platform_job_id: rawJob.id || `fiverr_${Date.now()}`,
      title: rawJob.title,
      description: rawJob.description,
      url: rawJob.url,
      client_name: rawJob.buyerName || 'Fiverr Buyer',
      required_skills: rawJob.tags || [],
      budget_type: 'fixed',
      budget_min: rawJob.budget,
      budget_max: rawJob.budget,
      category: rawJob.category,
      deadline: rawJob.deliveryDays,
      posted_at: rawJob.postedAt || new Date().toISOString(),
      scraped_at: new Date().toISOString()
    }
  }

  getMockJobs(query) {
    return [
      {
        id: 'fv_001',
        title: `Need ${query} Expert for Website`,
        description: `Looking for someone to help with ${query} development. Budget is flexible for the right person.`,
        url: 'https://www.fiverr.com/buyer_requests/001',
        buyerName: 'startup_founder',
        tags: ['Web Development', query, 'Responsive Design'],
        budget: 500,
        category: 'Programming & Tech',
        deliveryDays: 14,
        postedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString()
      }
    ]
  }
}

/**
 * Create scraper instance for a platform
 */
export function createScraper(platform) {
  switch (platform.toLowerCase()) {
    case 'upwork':
      return new UpworkScraper()
    case 'fiverr':
      return new FiverrScraper()
    default:
      throw new Error(`Unknown platform: ${platform}`)
  }
}

/**
 * Run scraper for multiple platforms
 */
export async function runMultiPlatformScraper(platforms, query, userProfile) {
  const results = []

  for (const platform of platforms) {
    try {
      const scraper = createScraper(platform)
      const jobs = await scraper.fetchJobs(query)

      // Add AI scores to each job
      const scoredJobs = jobs.map(job => ({
        ...job,
        ...calculateAIScores(job, userProfile)
      }))

      results.push(...scoredJobs)
    } catch (error) {
      console.error(`Scraper error for ${platform}:`, error)
    }
  }

  // Sort by overall score
  return results.sort((a, b) => b.overall_score - a.overall_score)
}

// ============================================
// SUPABASE INTEGRATION
// ============================================

/**
 * Save scraped jobs to Supabase
 */
export async function saveScrapedJobs(supabase, userId, jobs) {
  if (!jobs.length) return { success: true, count: 0 }

  try {
    const jobsWithUser = jobs.map(job => ({
      ...job,
      user_id: userId,
      status: 'new',
      created_at: new Date().toISOString()
    }))

    const { data, error } = await supabase
      .from('freelance_jobs')
      .upsert(jobsWithUser, {
        onConflict: 'platform_job_id,user_id',
        ignoreDuplicates: true
      })
      .select()

    if (error) throw error

    return { success: true, count: data?.length || 0 }
  } catch (error) {
    console.error('Save jobs error:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Log scraper run
 */
export async function logScraperRun(supabase, userId, platform, status, jobsFound, error = null) {
  try {
    await supabase.from('freelance_scraper_runs').insert({
      user_id: userId,
      platform_id: platform,
      status,
      jobs_found: jobsFound,
      error_message: error,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString()
    })
  } catch (e) {
    console.error('Log scraper run error:', e)
  }
}

export default {
  calculateSkillMatch,
  calculateClientScore,
  calculateWinProbability,
  calculateAIScores,
  getScoreColor,
  getScoreLabel,
  generateProposal,
  improveProposal,
  createScraper,
  runMultiPlatformScraper,
  saveScrapedJobs,
  logScraperRun
}
