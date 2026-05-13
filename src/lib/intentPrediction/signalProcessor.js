/**
 * Signal Processor
 * Process and extract signals from various data sources
 * Part of Client Intent Prediction feature
 */

import { supabase } from '../supabase'

// Signal type definitions with default strengths
export const SIGNAL_DEFINITIONS = {
  // Hiring signals (weight: 25%)
  job_posting: {
    label: 'Job Posting',
    category: 'hiring',
    defaultStrength: 7,
    keywords: ['hiring', 'job opening', 'position', 'role', 'career'],
  },
  hiring_surge: {
    label: 'Hiring Surge',
    category: 'hiring',
    defaultStrength: 9,
    keywords: ['multiple openings', 'team expansion', 'growing team'],
  },
  long_unfilled_job: {
    label: 'Long Unfilled Position',
    category: 'hiring',
    defaultStrength: 8,
    keywords: ['urgently hiring', 'still open', 'immediate start'],
  },
  contract_job: {
    label: 'Contract/Freelance Job',
    category: 'hiring',
    defaultStrength: 9,
    keywords: ['contract', 'freelance', 'consultant', 'contractor'],
  },
  urgent_hiring: {
    label: 'Urgent Hiring',
    category: 'hiring',
    defaultStrength: 8,
    keywords: ['urgent', 'asap', 'immediate', 'as soon as possible'],
  },

  // Funding signals (weight: 20%)
  seed_funding: {
    label: 'Seed Funding',
    category: 'funding',
    defaultStrength: 7,
    keywords: ['seed round', 'pre-seed', 'angel funding'],
  },
  series_a: {
    label: 'Series A',
    category: 'funding',
    defaultStrength: 8,
    keywords: ['series a', 'raised', 'funding round'],
  },
  series_b_plus: {
    label: 'Series B+',
    category: 'funding',
    defaultStrength: 9,
    keywords: ['series b', 'series c', 'series d', 'growth round'],
  },
  acquisition: {
    label: 'Acquisition',
    category: 'funding',
    defaultStrength: 7,
    keywords: ['acquired', 'acquisition', 'merger'],
  },
  ipo: {
    label: 'IPO/Exit',
    category: 'funding',
    defaultStrength: 9,
    keywords: ['ipo', 'going public', 'exit'],
  },

  // Technology signals (weight: 20%)
  tech_stack_match: {
    label: 'Tech Stack Match',
    category: 'technology',
    defaultStrength: 6,
    keywords: [],  // Dynamically matched against user's tech stack
  },
  tech_migration: {
    label: 'Tech Migration',
    category: 'technology',
    defaultStrength: 9,
    keywords: ['migration', 'migrating', 'moving to', 'transitioning to', 'rewrite'],
  },
  technical_debt: {
    label: 'Technical Debt Mentioned',
    category: 'technology',
    defaultStrength: 8,
    keywords: ['technical debt', 'legacy', 'refactoring', 'refactor'],
  },
  new_tech_adoption: {
    label: 'New Tech Adoption',
    category: 'technology',
    defaultStrength: 7,
    keywords: ['adopting', 'implementing', 'introducing', 'new stack'],
  },
  scaling_issues: {
    label: 'Scaling Issues',
    category: 'technology',
    defaultStrength: 8,
    keywords: ['scaling', 'performance', 'bottleneck', 'slow', 'optimization'],
  },

  // Dissatisfaction signals (weight: 20%)
  negative_vendor_review: {
    label: 'Negative Vendor Review',
    category: 'dissatisfaction',
    defaultStrength: 9,
    keywords: ['disappointed', 'poor quality', 'bad experience', 'unreliable'],
  },
  inhouse_after_agency: {
    label: 'In-house After Agency',
    category: 'dissatisfaction',
    defaultStrength: 8,
    keywords: ['building in-house', 'internal team', 'bringing development in-house'],
  },
  social_complaint: {
    label: 'Social Media Complaint',
    category: 'dissatisfaction',
    defaultStrength: 7,
    keywords: ['struggling', 'frustrated', 'challenge', 'difficult'],
  },
  contractor_turnover: {
    label: 'Contractor Turnover',
    category: 'dissatisfaction',
    defaultStrength: 6,
    keywords: ['looking for replacement', 'new contractor', 'reliable developer'],
  },

  // Timing signals (weight: 15%)
  fiscal_year_end: {
    label: 'Fiscal Year End',
    category: 'timing',
    defaultStrength: 5,
    keywords: ['budget', 'year end', 'fiscal', 'q4'],
  },
  q4_planning: {
    label: 'Q4 Planning',
    category: 'timing',
    defaultStrength: 5,
    keywords: ['planning', 'roadmap', 'next year', 'strategy'],
  },
  leadership_change: {
    label: 'Leadership Change',
    category: 'timing',
    defaultStrength: 8,
    keywords: ['new cto', 'new vp', 'new head of', 'joined as'],
  },
  competitor_launch: {
    label: 'Competitor Launch',
    category: 'timing',
    defaultStrength: 6,
    keywords: ['competitor', 'competition', 'launched', 'released'],
  },
  product_launch: {
    label: 'Product Launch',
    category: 'timing',
    defaultStrength: 7,
    keywords: ['launching', 'new product', 'new feature', 'release'],
  },
}

// Category weights for score calculation
export const CATEGORY_WEIGHTS = {
  hiring: 0.25,
  funding: 0.20,
  technology: 0.20,
  dissatisfaction: 0.20,
  timing: 0.15,
}

/**
 * Extract signals from a piece of text content
 * @param {string} content - Text content to analyze
 * @param {string} source - Source of the content (linkedin, news, etc.)
 * @param {Array} userTechStack - User's technology stack for matching
 * @returns {Array} - Array of detected signals
 */
export function extractSignals(content, source, userTechStack = []) {
  if (!content || typeof content !== 'string') return []

  const contentLower = content.toLowerCase()
  const detectedSignals = []

  // Check each signal type
  Object.entries(SIGNAL_DEFINITIONS).forEach(([signalType, definition]) => {
    // Special handling for tech stack match
    if (signalType === 'tech_stack_match') {
      const matchedTechs = userTechStack.filter(tech =>
        contentLower.includes(tech.toLowerCase())
      )
      if (matchedTechs.length > 0) {
        detectedSignals.push({
          signal_type: signalType,
          signal_category: definition.category,
          signal_strength: Math.min(6 + matchedTechs.length, 10),
          matched_keywords: matchedTechs,
          source,
        })
      }
      return
    }

    // Check for keyword matches
    const matchedKeywords = definition.keywords.filter(keyword =>
      contentLower.includes(keyword.toLowerCase())
    )

    if (matchedKeywords.length > 0) {
      // Increase strength based on number of keyword matches
      const strengthBoost = Math.min(matchedKeywords.length - 1, 2)

      detectedSignals.push({
        signal_type: signalType,
        signal_category: definition.category,
        signal_strength: Math.min(definition.defaultStrength + strengthBoost, 10),
        matched_keywords: matchedKeywords,
        source,
      })
    }
  })

  return detectedSignals
}

/**
 * Process job posting data and extract signals
 * @param {Object} jobData - Job posting data
 * @param {Array} userTechStack - User's tech stack
 * @returns {Array} - Extracted signals
 */
export function processJobPosting(jobData, userTechStack = []) {
  const signals = []
  const content = [
    jobData.title,
    jobData.description,
    jobData.requirements,
  ].filter(Boolean).join(' ')

  // Basic job posting signal
  signals.push({
    signal_type: 'job_posting',
    signal_category: 'hiring',
    signal_title: `Job Posted: ${jobData.title}`,
    signal_description: `${jobData.company_name} is hiring for ${jobData.title}`,
    signal_strength: 7,
    signal_source: jobData.source || 'job_board',
    source_url: jobData.url,
    signal_data: {
      job_title: jobData.title,
      location: jobData.location,
      salary: jobData.salary,
      posted_date: jobData.posted_date,
    },
  })

  // Check for urgent hiring
  const contentLower = content.toLowerCase()
  if (contentLower.includes('urgent') || contentLower.includes('asap') || contentLower.includes('immediate')) {
    signals.push({
      signal_type: 'urgent_hiring',
      signal_category: 'hiring',
      signal_title: 'Urgent Hiring',
      signal_description: `${jobData.company_name} urgently hiring for ${jobData.title}`,
      signal_strength: 8,
      signal_source: jobData.source || 'job_board',
      source_url: jobData.url,
    })
  }

  // Check for contract/freelance
  if (contentLower.includes('contract') || contentLower.includes('freelance') || contentLower.includes('consultant')) {
    signals.push({
      signal_type: 'contract_job',
      signal_category: 'hiring',
      signal_title: 'Contract/Freelance Position',
      signal_description: `${jobData.company_name} looking for contract/freelance ${jobData.title}`,
      signal_strength: 9,
      signal_source: jobData.source || 'job_board',
      source_url: jobData.url,
    })
  }

  // Check tech stack match
  const matchedTechs = userTechStack.filter(tech =>
    contentLower.includes(tech.toLowerCase())
  )
  if (matchedTechs.length > 0) {
    signals.push({
      signal_type: 'tech_stack_match',
      signal_category: 'technology',
      signal_title: 'Tech Stack Match',
      signal_description: `Job requires: ${matchedTechs.join(', ')}`,
      signal_strength: Math.min(6 + matchedTechs.length, 10),
      signal_source: jobData.source || 'job_board',
      source_url: jobData.url,
      signal_data: { matched_technologies: matchedTechs },
    })
  }

  return signals
}

/**
 * Process funding news and extract signals
 * @param {Object} newsData - Funding news data
 * @returns {Object} - Extracted signal
 */
export function processFundingNews(newsData) {
  const content = [newsData.title, newsData.description].join(' ').toLowerCase()

  let signalType = 'seed_funding'
  let strength = 7

  if (content.includes('series b') || content.includes('series c') || content.includes('series d')) {
    signalType = 'series_b_plus'
    strength = 9
  } else if (content.includes('series a')) {
    signalType = 'series_a'
    strength = 8
  } else if (content.includes('ipo') || content.includes('going public')) {
    signalType = 'ipo'
    strength = 9
  } else if (content.includes('acquired') || content.includes('acquisition')) {
    signalType = 'acquisition'
    strength = 7
  }

  // Extract funding amount if mentioned
  const amountMatch = content.match(/\$(\d+(?:\.\d+)?)\s*(million|m|billion|b)/i)
  let amount = null
  if (amountMatch) {
    amount = parseFloat(amountMatch[1])
    if (amountMatch[2].toLowerCase().startsWith('b')) {
      amount *= 1000 // Convert to millions
    }
    // Boost strength for larger amounts
    if (amount >= 50) strength = Math.min(strength + 1, 10)
    if (amount >= 100) strength = Math.min(strength + 1, 10)
  }

  return {
    signal_type: signalType,
    signal_category: 'funding',
    signal_title: newsData.title,
    signal_description: newsData.description,
    signal_strength: strength,
    signal_source: newsData.source || 'news',
    source_url: newsData.url,
    event_date: newsData.published_date,
    signal_data: {
      amount: amount,
      currency: 'USD',
    },
  }
}

/**
 * Calculate recency factor for a signal
 * @param {Date|string} date - Signal detection date
 * @returns {number} - Recency factor (0.5 to 1.0)
 */
export function calculateRecencyFactor(date) {
  if (!date) return 0.5

  const daysDiff = (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24)

  if (daysDiff <= 1) return 1.0
  if (daysDiff <= 7) return 0.95
  if (daysDiff <= 14) return 0.85
  if (daysDiff <= 30) return 0.75
  if (daysDiff <= 60) return 0.60
  return 0.50
}

/**
 * Calculate intent score from signals
 * @param {Array} signals - Array of signal objects
 * @returns {Object} - Score breakdown by category and total
 */
export function calculateIntentScore(signals) {
  if (!signals || signals.length === 0) {
    return { total: 0, categories: {} }
  }

  const categoryScores = {
    hiring: 0,
    funding: 0,
    technology: 0,
    dissatisfaction: 0,
    timing: 0,
  }

  // Calculate raw scores per category
  signals.forEach(signal => {
    if (signal.is_dismissed) return

    const category = signal.signal_category
    const strength = signal.signal_strength || 5
    const recency = calculateRecencyFactor(signal.detected_at)
    const contribution = strength * recency

    if (categoryScores[category] !== undefined) {
      categoryScores[category] += contribution
    }
  })

  // Normalize and apply weights
  let totalScore = 0
  const normalizedCategories = {}

  Object.entries(CATEGORY_WEIGHTS).forEach(([category, weight]) => {
    // Normalize to 0-100 scale (assuming max possible is ~30 per category)
    const normalized = Math.min(Math.round((categoryScores[category] / 30) * 100), 100)
    normalizedCategories[category] = normalized
    totalScore += normalized * weight
  })

  return {
    total: Math.round(Math.min(totalScore, 100)),
    categories: normalizedCategories,
    signalCount: signals.filter(s => !s.is_dismissed).length,
  }
}

/**
 * Determine score trend based on current and previous scores
 * @param {number} currentScore - Current score
 * @param {number} previousScore - Previous score
 * @returns {string} - 'rising', 'falling', or 'stable'
 */
export function determineScoreTrend(currentScore, previousScore) {
  const diff = currentScore - (previousScore || 0)

  if (diff >= 10) return 'rising'
  if (diff <= -10) return 'falling'
  return 'stable'
}

/**
 * Save signals to database
 * @param {string} companyId - Company ID
 * @param {string} userId - User ID
 * @param {Array} signals - Array of signals to save
 */
export async function saveSignals(companyId, userId, signals) {
  if (!signals || signals.length === 0) return { data: [], error: null }

  const signalsToInsert = signals.map(signal => ({
    company_id: companyId,
    user_id: userId,
    signal_type: signal.signal_type,
    signal_category: signal.signal_category,
    signal_title: signal.signal_title || SIGNAL_DEFINITIONS[signal.signal_type]?.label,
    signal_description: signal.signal_description,
    signal_strength: signal.signal_strength,
    signal_source: signal.signal_source,
    source_url: signal.source_url,
    signal_data: signal.signal_data || {},
    event_date: signal.event_date,
    detected_at: new Date().toISOString(),
  }))

  try {
    const { data, error } = await supabase
      .from('intent_signals')
      .insert(signalsToInsert)
      .select()

    if (error) throw error
    return { data, error: null }
  } catch (err) {
    console.error('Error saving signals:', err)
    return { data: null, error: err.message }
  }
}

export default {
  extractSignals,
  processJobPosting,
  processFundingNews,
  calculateRecencyFactor,
  calculateIntentScore,
  determineScoreTrend,
  saveSignals,
  SIGNAL_DEFINITIONS,
  CATEGORY_WEIGHTS,
}
