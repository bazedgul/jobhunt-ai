/**
 * Success Predictor Service
 * Calculates probability of getting interview/offer based on profile vs job match
 */

import { aiChat } from '../lib/ai/aiClient'

// Scoring weights
const SCORING_WEIGHTS = {
  skillsMatch: 0.35,
  experienceMatch: 0.20,
  locationMatch: 0.15,
  educationMatch: 0.10,
  salaryAlignment: 0.10,
  profileStrength: 0.10,
}

// Experience level mappings
const EXPERIENCE_LEVELS = {
  'entry': { min: 0, max: 2, label: 'Entry Level' },
  'junior': { min: 1, max: 3, label: 'Junior' },
  'mid': { min: 3, max: 5, label: 'Mid Level' },
  'senior': { min: 5, max: 8, label: 'Senior' },
  'lead': { min: 7, max: 12, label: 'Lead/Staff' },
  'principal': { min: 10, max: 20, label: 'Principal/Architect' },
}

/**
 * Extract skills from job description using keywords
 */
function extractJobSkills(description) {
  if (!description) return []

  const skillPatterns = [
    // Programming languages
    'javascript', 'typescript', 'python', 'java', 'c\\+\\+', 'c#', 'ruby', 'go', 'golang', 'rust', 'php', 'swift', 'kotlin', 'scala',
    // Frontend
    'react', 'vue', 'angular', 'svelte', 'next\\.?js', 'nuxt', 'html', 'css', 'sass', 'tailwind', 'bootstrap',
    // Backend
    'node\\.?js', 'express', 'django', 'flask', 'spring', 'rails', 'laravel', 'fastapi', '.net', 'asp\\.net',
    // Databases
    'sql', 'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'dynamodb', 'firebase', 'supabase',
    // Cloud & DevOps
    'aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'k8s', 'terraform', 'jenkins', 'ci/cd', 'github actions',
    // Tools & Others
    'git', 'graphql', 'rest', 'api', 'microservices', 'agile', 'scrum', 'jira', 'figma',
  ]

  const descLower = description.toLowerCase()
  const found = []

  skillPatterns.forEach(pattern => {
    const regex = new RegExp(`\\b${pattern}\\b`, 'i')
    if (regex.test(descLower)) {
      // Normalize skill name
      let skill = pattern.replace(/\\.\\?/g, '').replace(/\\+/g, '+')
      skill = skill.charAt(0).toUpperCase() + skill.slice(1)
      if (!found.includes(skill)) {
        found.push(skill)
      }
    }
  })

  return found
}

/**
 * Extract experience requirement from job description
 */
function extractExperienceRequirement(description) {
  if (!description) return null

  const patterns = [
    /(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp)/i,
    /(?:minimum|at least|requires?)\s*(\d+)\s*(?:years?|yrs?)/i,
    /(\d+)-(\d+)\s*(?:years?|yrs?)/i,
  ]

  for (const pattern of patterns) {
    const match = description.match(pattern)
    if (match) {
      return parseInt(match[1])
    }
  }

  // Check for level keywords
  const descLower = description.toLowerCase()
  if (descLower.includes('senior') || descLower.includes('sr.')) return 5
  if (descLower.includes('lead') || descLower.includes('principal')) return 7
  if (descLower.includes('junior') || descLower.includes('jr.')) return 1
  if (descLower.includes('entry') || descLower.includes('graduate')) return 0

  return 3 // Default mid-level
}

/**
 * Calculate skills match score
 */
function calculateSkillsMatch(jobSkills, userSkills) {
  if (!jobSkills.length) return { score: 70, matched: [], missing: [] }

  const userSkillsLower = userSkills.map(s =>
    (typeof s === 'string' ? s : s.name || s.skill_name || '').toLowerCase()
  )

  const matched = []
  const missing = []

  jobSkills.forEach(skill => {
    const skillLower = skill.toLowerCase()
    const isMatched = userSkillsLower.some(us =>
      us.includes(skillLower) || skillLower.includes(us)
    )

    if (isMatched) {
      matched.push(skill)
    } else {
      missing.push(skill)
    }
  })

  const score = jobSkills.length > 0
    ? Math.round((matched.length / jobSkills.length) * 100)
    : 70

  return { score, matched, missing }
}

/**
 * Calculate experience match score
 */
function calculateExperienceMatch(requiredYears, userExperience) {
  if (!requiredYears) return { score: 75, status: 'unknown', details: 'No requirement specified' }

  // Calculate user's total years from experience array
  let userYears = 0
  if (Array.isArray(userExperience)) {
    userExperience.forEach(exp => {
      if (exp.years) {
        userYears += exp.years
      } else if (exp.startDate && exp.endDate) {
        const start = new Date(exp.startDate)
        const end = exp.endDate === 'Present' ? new Date() : new Date(exp.endDate)
        userYears += (end - start) / (1000 * 60 * 60 * 24 * 365)
      }
    })
  } else if (typeof userExperience === 'number') {
    userYears = userExperience
  }

  userYears = Math.round(userYears)

  if (userYears >= requiredYears) {
    const excess = userYears - requiredYears
    if (excess > 5) {
      return {
        score: 85,
        status: 'overqualified',
        details: `${userYears} years (may be overqualified)`,
        userYears,
        requiredYears
      }
    }
    return {
      score: 95,
      status: 'strong',
      details: `${userYears} years (exceeds ${requiredYears}+ requirement)`,
      userYears,
      requiredYears
    }
  }

  const deficit = requiredYears - userYears
  if (deficit <= 1) {
    return {
      score: 70,
      status: 'close',
      details: `${userYears} years (close to ${requiredYears}+ requirement)`,
      userYears,
      requiredYears
    }
  }

  return {
    score: Math.max(30, 70 - (deficit * 15)),
    status: 'below',
    details: `${userYears} years (needs ${requiredYears}+)`,
    userYears,
    requiredYears
  }
}

/**
 * Calculate location match score
 */
function calculateLocationMatch(jobLocation, jobType, userLocation, userWorkType) {
  if (!jobLocation) return { score: 80, status: 'unknown', details: 'Location not specified' }

  const jobLower = jobLocation.toLowerCase()
  const userLower = (userLocation || '').toLowerCase()

  // Remote job
  if (jobLower.includes('remote') || jobType === 'remote') {
    if (userWorkType === 'remote' || userWorkType === 'any') {
      return { score: 100, status: 'perfect', details: 'Remote position - perfect match' }
    }
    return { score: 80, status: 'good', details: 'Remote available' }
  }

  // Hybrid
  if (jobLower.includes('hybrid') || jobType === 'hybrid') {
    if (userLower && jobLower.includes(userLower.split(',')[0])) {
      return { score: 90, status: 'good', details: 'Hybrid - location matches' }
    }
    return { score: 60, status: 'partial', details: 'Hybrid - may require relocation' }
  }

  // Onsite
  if (userLower && jobLower.includes(userLower.split(',')[0])) {
    return { score: 95, status: 'perfect', details: 'Location matches' }
  }

  if (userWorkType === 'remote') {
    return { score: 30, status: 'mismatch', details: 'Onsite required - you prefer remote' }
  }

  return { score: 50, status: 'relocation', details: 'May require relocation' }
}

/**
 * Calculate salary alignment score
 */
function calculateSalaryAlignment(jobSalaryMin, jobSalaryMax, userSalaryMin, userSalaryMax) {
  if (!jobSalaryMin && !jobSalaryMax) {
    return { score: 75, status: 'unknown', details: 'Salary not disclosed' }
  }

  if (!userSalaryMin && !userSalaryMax) {
    return { score: 80, status: 'flexible', details: 'No salary expectation set' }
  }

  const jobMid = (jobSalaryMin + jobSalaryMax) / 2
  const userMid = (userSalaryMin + userSalaryMax) / 2

  // User expects less - good fit
  if (userMid <= jobMid) {
    return { score: 95, status: 'aligned', details: 'Salary expectations align well' }
  }

  // User expects more
  const diff = ((userMid - jobMid) / jobMid) * 100

  if (diff <= 10) {
    return { score: 80, status: 'close', details: 'Slight salary gap - negotiable' }
  }

  if (diff <= 20) {
    return { score: 60, status: 'gap', details: 'Salary expectations differ' }
  }

  return { score: 40, status: 'mismatch', details: 'Significant salary gap' }
}

/**
 * Calculate profile strength score
 */
function calculateProfileStrength(profile) {
  let score = 50

  // Resume uploaded and parsed
  if (profile.resume_url) score += 10
  if (profile.parsed_skills?.length > 0) score += 10
  if (profile.parsed_experience?.length > 0) score += 10

  // GitHub connected
  if (profile.github_username) score += 10
  if (Object.keys(profile.github_skills || {}).length > 0) score += 5

  // Profile completeness
  if (profile.headline) score += 5
  if (profile.linkedin_url) score += 5
  if (profile.portfolio_url) score += 5

  return Math.min(100, score)
}

/**
 * Main function: Calculate success probability for a job
 */
export function calculateSuccessScore(job, userProfile, userSkills = []) {
  const jobDescription = job.description || ''
  const jobSkills = extractJobSkills(jobDescription)
  const requiredExp = extractExperienceRequirement(jobDescription)

  // Combine user skills from profile and skills array
  const allUserSkills = [
    ...(userProfile.parsed_skills || []),
    ...(userProfile.all_skills || []),
    ...userSkills,
    ...Object.keys(userProfile.github_skills || {}).map(s => ({ name: s })),
  ]

  // Calculate individual scores
  const skills = calculateSkillsMatch(jobSkills, allUserSkills)
  const experience = calculateExperienceMatch(requiredExp, userProfile.parsed_experience)
  const location = calculateLocationMatch(job.location, job.job_type, userProfile.location, userProfile.work_type)
  const salary = calculateSalaryAlignment(job.salary_min, job.salary_max, userProfile.salary_min, userProfile.salary_max)
  const profileStrength = calculateProfileStrength(userProfile)

  // Calculate weighted total
  const interviewScore = Math.round(
    skills.score * SCORING_WEIGHTS.skillsMatch +
    experience.score * SCORING_WEIGHTS.experienceMatch +
    location.score * SCORING_WEIGHTS.locationMatch +
    70 * SCORING_WEIGHTS.educationMatch + // Default education score
    salary.score * SCORING_WEIGHTS.salaryAlignment +
    profileStrength * SCORING_WEIGHTS.profileStrength
  )

  // Offer probability (typically lower than interview chance)
  const offerScore = Math.round(interviewScore * 0.75)

  return {
    interviewChance: Math.min(95, Math.max(10, interviewScore)),
    offerChance: Math.min(90, Math.max(5, offerScore)),
    breakdown: {
      skills,
      experience,
      location,
      salary,
      profileStrength: { score: profileStrength, status: profileStrength > 70 ? 'strong' : 'needs work' },
    },
    jobSkills,
    requiredExperience: requiredExp,
  }
}

/**
 * Get AI-powered recommendations to improve chances
 */
export async function getAIRecommendations(job, scores, userProfile) {
  const prompt = `You are a career advisor. Analyze this job application match and provide specific recommendations.

Job: ${job.title} at ${job.company}
Job Description: ${job.description?.slice(0, 500) || 'Not provided'}

Candidate Match Analysis:
- Skills Match: ${scores.breakdown.skills.score}% (Matched: ${scores.breakdown.skills.matched.join(', ') || 'None'}, Missing: ${scores.breakdown.skills.missing.join(', ') || 'None'})
- Experience: ${scores.breakdown.experience.status} - ${scores.breakdown.experience.details}
- Location: ${scores.breakdown.location.status} - ${scores.breakdown.location.details}
- Salary: ${scores.breakdown.salary.status} - ${scores.breakdown.salary.details}

Candidate Profile:
- Current Role: ${userProfile.headline || 'Not specified'}
- Location: ${userProfile.location || 'Not specified'}
- Key Skills: ${userProfile.parsed_skills?.slice(0, 10).map(s => s.name || s).join(', ') || 'Not provided'}

Overall Interview Chance: ${scores.interviewChance}%

Provide exactly 4 specific, actionable recommendations to improve their chances. Focus on:
1. Skills to highlight or acquire
2. How to address any gaps
3. Cover letter/application tips
4. Interview preparation advice

Format as JSON array:
[
  { "type": "skill", "priority": "high", "recommendation": "...", "impact": "+X%" },
  { "type": "application", "priority": "medium", "recommendation": "...", "impact": "+X%" },
  ...
]`

  try {
    const response = await aiChat({
      feature: 'successPredictor',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      maxTokens: 800,
    })

    // Parse JSON from response
    const content = response?.content || ''
    const jsonMatch = content.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }

    // Fallback recommendations
    return getDefaultRecommendations(scores)
  } catch (error) {
    console.error('AI recommendations error:', error)
    return getDefaultRecommendations(scores)
  }
}

/**
 * Default recommendations when AI fails
 */
function getDefaultRecommendations(scores) {
  const recommendations = []

  if (scores.breakdown.skills.missing.length > 0) {
    recommendations.push({
      type: 'skill',
      priority: 'high',
      recommendation: `Add ${scores.breakdown.skills.missing.slice(0, 2).join(' and ')} to your skill set or highlight related experience`,
      impact: '+10-15%'
    })
  }

  if (scores.breakdown.experience.status === 'below') {
    recommendations.push({
      type: 'experience',
      priority: 'high',
      recommendation: 'Emphasize project complexity and leadership experience to compensate for years',
      impact: '+8-12%'
    })
  }

  if (scores.breakdown.location.status === 'mismatch' || scores.breakdown.location.status === 'relocation') {
    recommendations.push({
      type: 'location',
      priority: 'medium',
      recommendation: 'Mention willingness to relocate or discuss remote work possibilities in cover letter',
      impact: '+5-10%'
    })
  }

  recommendations.push({
    type: 'application',
    priority: 'medium',
    recommendation: 'Customize your resume keywords to match the job description exactly',
    impact: '+5-8%'
  })

  return recommendations.slice(0, 4)
}

export default {
  calculateSuccessScore,
  getAIRecommendations,
  extractJobSkills,
  extractExperienceRequirement,
}
