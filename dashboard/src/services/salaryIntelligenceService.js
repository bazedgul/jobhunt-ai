/**
 * Salary Intelligence Service
 * Calculates market salary ranges and provides negotiation assistance
 */

import { aiChat } from '../lib/ai/aiClient'

// Base salaries by role (USD annual, US market)
const BASE_SALARIES = {
  'software engineer': { entry: 75000, junior: 85000, mid: 110000, senior: 145000, lead: 175000, principal: 200000 },
  'frontend developer': { entry: 70000, junior: 80000, mid: 100000, senior: 135000, lead: 165000, principal: 190000 },
  'backend developer': { entry: 75000, junior: 85000, mid: 110000, senior: 145000, lead: 175000, principal: 200000 },
  'full stack developer': { entry: 72000, junior: 82000, mid: 105000, senior: 140000, lead: 170000, principal: 195000 },
  'react developer': { entry: 72000, junior: 85000, mid: 110000, senior: 145000, lead: 170000, principal: 195000 },
  'node.js developer': { entry: 72000, junior: 85000, mid: 108000, senior: 142000, lead: 168000, principal: 192000 },
  'python developer': { entry: 75000, junior: 88000, mid: 115000, senior: 150000, lead: 180000, principal: 205000 },
  'data scientist': { entry: 85000, junior: 95000, mid: 125000, senior: 165000, lead: 195000, principal: 230000 },
  'data engineer': { entry: 80000, junior: 92000, mid: 120000, senior: 155000, lead: 185000, principal: 215000 },
  'devops engineer': { entry: 80000, junior: 95000, mid: 125000, senior: 160000, lead: 190000, principal: 220000 },
  'machine learning engineer': { entry: 90000, junior: 105000, mid: 140000, senior: 180000, lead: 210000, principal: 250000 },
  'mobile developer': { entry: 72000, junior: 85000, mid: 110000, senior: 145000, lead: 172000, principal: 198000 },
  'ios developer': { entry: 75000, junior: 88000, mid: 115000, senior: 150000, lead: 178000, principal: 205000 },
  'android developer': { entry: 73000, junior: 86000, mid: 112000, senior: 147000, lead: 175000, principal: 200000 },
  'qa engineer': { entry: 60000, junior: 70000, mid: 90000, senior: 115000, lead: 140000, principal: 165000 },
  'product manager': { entry: 85000, junior: 100000, mid: 130000, senior: 165000, lead: 195000, principal: 230000 },
  'engineering manager': { entry: 120000, junior: 135000, mid: 160000, senior: 190000, lead: 220000, principal: 260000 },
  'ui/ux designer': { entry: 65000, junior: 75000, mid: 95000, senior: 125000, lead: 150000, principal: 175000 },
  'default': { entry: 70000, junior: 80000, mid: 100000, senior: 135000, lead: 165000, principal: 195000 },
}

// Skill premiums (annual addition)
const SKILL_PREMIUMS = {
  // High demand skills
  'kubernetes': 12000,
  'aws': 10000,
  'gcp': 9000,
  'azure': 9000,
  'terraform': 10000,
  'rust': 15000,
  'go': 12000,
  'scala': 10000,
  'machine learning': 15000,
  'ai': 12000,
  'deep learning': 15000,
  'pytorch': 12000,
  'tensorflow': 10000,

  // Standard premiums
  'react': 8000,
  'typescript': 6000,
  'node.js': 5000,
  'python': 5000,
  'java': 4000,
  'docker': 5000,
  'graphql': 5000,
  'postgresql': 4000,
  'mongodb': 3000,
  'redis': 4000,
  'elasticsearch': 5000,

  // Moderate premiums
  'vue': 5000,
  'angular': 4000,
  'next.js': 6000,
  'django': 4000,
  'flask': 3000,
  'spring': 4000,
  'microservices': 6000,
  'ci/cd': 4000,
  'jenkins': 3000,
  'github actions': 3000,
}

// Location multipliers (relative to US average)
const LOCATION_MULTIPLIERS = {
  'san francisco': 1.35,
  'sf': 1.35,
  'bay area': 1.35,
  'new york': 1.30,
  'nyc': 1.30,
  'seattle': 1.25,
  'boston': 1.20,
  'los angeles': 1.15,
  'la': 1.15,
  'austin': 1.10,
  'denver': 1.08,
  'chicago': 1.05,
  'washington': 1.15,
  'dc': 1.15,
  'remote us': 1.0,
  'remote usa': 1.0,
  'united states': 1.0,
  'usa': 1.0,
  'remote global': 0.85,
  'remote': 0.95,
  'canada': 0.85,
  'toronto': 0.90,
  'vancouver': 0.88,
  'uk': 0.80,
  'london': 0.90,
  'germany': 0.75,
  'berlin': 0.78,
  'netherlands': 0.78,
  'india': 0.30,
  'pakistan': 0.25,
  'philippines': 0.28,
  'default': 1.0,
}

// Industry multipliers
const INDUSTRY_MULTIPLIERS = {
  'fintech': 1.15,
  'finance': 1.15,
  'big tech': 1.20,
  'faang': 1.25,
  'startup': 0.95,
  'enterprise': 1.05,
  'healthcare': 1.08,
  'e-commerce': 1.02,
  'gaming': 0.98,
  'consulting': 1.10,
  'default': 1.0,
}

/**
 * Find closest matching role from base salaries
 */
function findClosestRole(targetRoles) {
  if (!targetRoles || targetRoles.length === 0) return 'software engineer'

  const searchTerm = (Array.isArray(targetRoles) ? targetRoles[0] : targetRoles).toLowerCase()

  // Direct match
  if (BASE_SALARIES[searchTerm]) return searchTerm

  // Partial match
  for (const role of Object.keys(BASE_SALARIES)) {
    if (searchTerm.includes(role) || role.includes(searchTerm)) {
      return role
    }
  }

  // Keyword matching
  if (searchTerm.includes('frontend') || searchTerm.includes('front-end') || searchTerm.includes('ui')) {
    return 'frontend developer'
  }
  if (searchTerm.includes('backend') || searchTerm.includes('back-end') || searchTerm.includes('api')) {
    return 'backend developer'
  }
  if (searchTerm.includes('full stack') || searchTerm.includes('fullstack')) {
    return 'full stack developer'
  }
  if (searchTerm.includes('react')) return 'react developer'
  if (searchTerm.includes('node')) return 'node.js developer'
  if (searchTerm.includes('python')) return 'python developer'
  if (searchTerm.includes('data scien')) return 'data scientist'
  if (searchTerm.includes('data eng')) return 'data engineer'
  if (searchTerm.includes('devops') || searchTerm.includes('sre')) return 'devops engineer'
  if (searchTerm.includes('ml') || searchTerm.includes('machine learning')) return 'machine learning engineer'
  if (searchTerm.includes('mobile')) return 'mobile developer'
  if (searchTerm.includes('ios')) return 'ios developer'
  if (searchTerm.includes('android')) return 'android developer'
  if (searchTerm.includes('qa') || searchTerm.includes('test')) return 'qa engineer'
  if (searchTerm.includes('product')) return 'product manager'
  if (searchTerm.includes('manager') || searchTerm.includes('lead')) return 'engineering manager'
  if (searchTerm.includes('design')) return 'ui/ux designer'

  return 'software engineer'
}

/**
 * Determine experience level from years or profile
 */
function getExperienceLevel(experience) {
  let years = 0

  if (typeof experience === 'number') {
    years = experience
  } else if (Array.isArray(experience)) {
    experience.forEach(exp => {
      if (exp.years) {
        years += exp.years
      } else if (exp.startDate) {
        const start = new Date(exp.startDate)
        const end = exp.endDate === 'Present' ? new Date() : new Date(exp.endDate || new Date())
        years += (end - start) / (1000 * 60 * 60 * 24 * 365)
      }
    })
  } else if (typeof experience === 'string') {
    // Handle level strings
    const level = experience.toLowerCase()
    if (level.includes('entry') || level.includes('intern')) return 'entry'
    if (level.includes('junior')) return 'junior'
    if (level.includes('mid')) return 'mid'
    if (level.includes('senior') || level.includes('sr')) return 'senior'
    if (level.includes('lead') || level.includes('staff')) return 'lead'
    if (level.includes('principal') || level.includes('architect')) return 'principal'
  }

  years = Math.round(years)

  if (years <= 1) return 'entry'
  if (years <= 2) return 'junior'
  if (years <= 5) return 'mid'
  if (years <= 8) return 'senior'
  if (years <= 12) return 'lead'
  return 'principal'
}

/**
 * Get location multiplier
 */
function getLocationMultiplier(location) {
  if (!location) return LOCATION_MULTIPLIERS.default

  const locationLower = location.toLowerCase()

  for (const [key, multiplier] of Object.entries(LOCATION_MULTIPLIERS)) {
    if (locationLower.includes(key)) {
      return multiplier
    }
  }

  return LOCATION_MULTIPLIERS.default
}

/**
 * Calculate skill premiums total
 */
function calculateSkillPremiums(skills) {
  let total = 0
  const breakdown = []

  const skillNames = skills.map(s =>
    (typeof s === 'string' ? s : s.name || s.skill_name || '').toLowerCase()
  )

  // Count unique skills only
  const counted = new Set()

  for (const [skill, premium] of Object.entries(SKILL_PREMIUMS)) {
    if (counted.has(skill)) continue

    const matched = skillNames.some(s => s.includes(skill) || skill.includes(s))
    if (matched) {
      total += premium
      breakdown.push({ skill, premium })
      counted.add(skill)
    }
  }

  // Cap at reasonable premium
  const cappedTotal = Math.min(total, 40000)

  return { total: cappedTotal, breakdown: breakdown.slice(0, 10) }
}

/**
 * Main function: Calculate salary range for user profile
 */
export function calculateSalaryRange(profile, skills = []) {
  const role = findClosestRole(profile.target_roles || profile.headline)
  const expLevel = getExperienceLevel(profile.parsed_experience || profile.experience_level)
  const locationMultiplier = getLocationMultiplier(profile.location || profile.target_locations?.[0])

  // Get base salary for role and level
  const baseSalaries = BASE_SALARIES[role] || BASE_SALARIES.default
  const baseSalary = baseSalaries[expLevel] || baseSalaries.mid

  // Combine all skills
  const allSkills = [
    ...(profile.parsed_skills || []),
    ...(profile.all_skills || []),
    ...skills,
    ...Object.keys(profile.github_skills || {}).map(s => ({ name: s })),
  ]

  // Calculate skill premium
  const skillPremium = calculateSkillPremiums(allSkills)

  // Calculate final salary
  const adjustedSalary = (baseSalary + skillPremium.total) * locationMultiplier

  // Calculate range (±15%)
  const low = Math.round(adjustedSalary * 0.85 / 1000) * 1000
  const mid = Math.round(adjustedSalary / 1000) * 1000
  const high = Math.round(adjustedSalary * 1.15 / 1000) * 1000

  return {
    range: { low, mid, high },
    factors: {
      role: {
        name: role,
        baseSalary,
      },
      experience: {
        level: expLevel,
        contribution: baseSalary,
      },
      skills: {
        premium: skillPremium.total,
        breakdown: skillPremium.breakdown,
      },
      location: {
        name: profile.location || 'Not specified',
        multiplier: locationMultiplier,
        adjustment: Math.round((locationMultiplier - 1) * baseSalary),
      },
    },
    currency: profile.salary_currency || 'USD',
  }
}

/**
 * Analyze a job offer against market data
 */
export function analyzeOffer(offerAmount, role, location, userProfile, skills = []) {
  // Calculate market value
  const tempProfile = {
    ...userProfile,
    target_roles: [role],
    location: location || userProfile.location,
  }

  const marketValue = calculateSalaryRange(tempProfile, skills)
  const marketMid = marketValue.range.mid

  const difference = offerAmount - marketMid
  const percentDiff = Math.round((difference / marketMid) * 100)

  let verdict, recommendation, suggestedCounter

  if (percentDiff >= 10) {
    verdict = 'excellent'
    recommendation = 'This offer is above market rate. Consider accepting or negotiating for additional benefits.'
    suggestedCounter = null
  } else if (percentDiff >= 0) {
    verdict = 'good'
    recommendation = 'This offer is at market rate. You could negotiate for 5-10% more.'
    suggestedCounter = Math.round(offerAmount * 1.08 / 1000) * 1000
  } else if (percentDiff >= -10) {
    verdict = 'fair'
    recommendation = 'This offer is slightly below market. Counter with market rate.'
    suggestedCounter = marketMid
  } else if (percentDiff >= -20) {
    verdict = 'low'
    recommendation = 'This offer is significantly below market. Strong case for negotiation.'
    suggestedCounter = Math.round(marketMid * 1.05 / 1000) * 1000
  } else {
    verdict = 'very_low'
    recommendation = 'This offer is well below market rate. Consider whether this role is worth pursuing.'
    suggestedCounter = marketMid
  }

  return {
    offer: offerAmount,
    marketValue: marketValue.range,
    difference,
    percentDiff,
    verdict,
    recommendation,
    suggestedCounter,
  }
}

/**
 * Generate negotiation script using AI
 */
export async function generateNegotiationScript(offer, targetSalary, userProfile, companyName, roleName) {
  const prompt = `You are an expert salary negotiation coach. Help write a professional negotiation response.

Situation:
- Offered: $${offer.toLocaleString()} for ${roleName} at ${companyName}
- Target: $${targetSalary.toLocaleString()}
- Gap: $${(targetSalary - offer).toLocaleString()}

Candidate Strengths:
- Skills: ${userProfile.parsed_skills?.slice(0, 8).map(s => s.name || s).join(', ') || 'Experienced professional'}
- Experience: ${userProfile.experience_level || 'Experienced'}
- Location: ${userProfile.location || 'Flexible'}

Generate:
1. Key talking points (3-4 bullets)
2. Email template for counter-offer
3. What to say if they can't meet the number (alternatives to negotiate)

Format as JSON:
{
  "talkingPoints": ["point1", "point2", "point3"],
  "emailTemplate": "Professional email text here...",
  "alternatives": ["equity", "signing bonus", "etc"],
  "tips": ["tip1", "tip2"]
}`

  try {
    const response = await aiChat({
      feature: 'salaryIntelligence',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      maxTokens: 1000,
    })

    const content = response?.content || ''
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }

    return getDefaultNegotiationScript(offer, targetSalary, companyName, roleName)
  } catch (error) {
    console.error('Negotiation script error:', error)
    return getDefaultNegotiationScript(offer, targetSalary, companyName, roleName)
  }
}

/**
 * Default negotiation script when AI fails
 */
function getDefaultNegotiationScript(offer, targetSalary, companyName, roleName) {
  return {
    talkingPoints: [
      `Based on market research, the typical range for ${roleName} roles is $${(targetSalary * 0.9 / 1000).toFixed(0)}k-$${(targetSalary * 1.1 / 1000).toFixed(0)}k`,
      'Highlight your specific skills and experience that add value',
      'Mention any competing offers or current compensation if higher',
      'Express enthusiasm for the role while being firm on compensation',
    ],
    emailTemplate: `Dear [Hiring Manager],

Thank you for extending the offer for the ${roleName} position at ${companyName}. I'm very excited about the opportunity to join the team.

After careful consideration and based on my experience, skills, and market research, I would like to discuss the base salary. I was hoping for a compensation package closer to $${targetSalary.toLocaleString()}, which I believe reflects my qualifications and the value I would bring to the role.

I'm confident that we can find a mutually beneficial arrangement. I'm open to discussing this further at your convenience.

Thank you for your consideration.

Best regards,
[Your Name]`,
    alternatives: [
      'Signing bonus to bridge the gap',
      'Additional equity/stock options',
      'Performance bonus structure',
      'Earlier salary review (6 months vs 1 year)',
      'Additional PTO days',
      'Professional development budget',
    ],
    tips: [
      'Never accept immediately - always take 24-48 hours',
      'Get the offer in writing before negotiating',
      'Be prepared to justify your number with data',
      'Stay positive and collaborative throughout',
    ],
  }
}

/**
 * Get companies known for high compensation
 */
export function getTopPayingCompanies(role) {
  // Static data - in production, this could come from an API
  const topCompanies = {
    'software engineer': [
      { name: 'Netflix', avgSalary: 350000, openRoles: 'varies' },
      { name: 'Meta', avgSalary: 275000, openRoles: 'varies' },
      { name: 'Google', avgSalary: 265000, openRoles: 'varies' },
      { name: 'Apple', avgSalary: 255000, openRoles: 'varies' },
      { name: 'Stripe', avgSalary: 250000, openRoles: 'varies' },
    ],
    'default': [
      { name: 'FAANG Companies', avgSalary: 250000, openRoles: 'varies' },
      { name: 'Top Fintech', avgSalary: 200000, openRoles: 'varies' },
      { name: 'Unicorn Startups', avgSalary: 180000, openRoles: 'varies' },
      { name: 'Big Tech', avgSalary: 175000, openRoles: 'varies' },
      { name: 'Enterprise SaaS', avgSalary: 160000, openRoles: 'varies' },
    ],
  }

  return topCompanies[role] || topCompanies.default
}

export default {
  calculateSalaryRange,
  analyzeOffer,
  generateNegotiationScript,
  getTopPayingCompanies,
  findClosestRole,
  getExperienceLevel,
}
