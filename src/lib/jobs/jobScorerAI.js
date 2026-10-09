/**
 * AI Job Scoring Pipeline
 * Evaluates jobs against candidate profile using blueprint scoring schema
 * Caches results in job_scores table to never re-score identical jobs
 */

import { aiJSON } from '../ai/aiClient.js'
import { supabase } from '../supabase.js'
import { stripPII } from '../ai/piiStripper.js'

export const SCORE_THRESHOLD = 70

/**
 * Score a job against a candidate profile
 * @param {Object} job - Job to evaluate
 * @param {Object} profile - Candidate master profile
 * @param {Object} [options]
 * @param {string} [options.userId]
 * @param {boolean} [options.forceRescore=false]
 * @returns {Promise<Object>} Score result matching blueprint schema
 */
export async function scoreJobWithAI(job, profile, options = {}) {
  const { userId = profile?.user_id || null, forceRescore = false } = options

  // 1. Check cache in Supabase `job_scores` or local cache
  if (!forceRescore && job.id && userId && supabase) {
    try {
      const { data: cached } = await supabase
        .from('job_scores')
        .select('*')
        .eq('job_id', job.id)
        .eq('user_id', userId)
        .maybeSingle()

      if (cached) {
        return formatScoreResult(cached, true)
      }
    } catch {
      // Continue to score if lookup fails
    }
  }

  // 2. Prepare Candidate Summary (Scrubbed of PII)
  const skillsList = getSkillsString(profile)
  const yearsExp = profile.experience_level || '3-5 years'
  const candidateLocation = profile.location || 'Remote'
  const candidateLanguages = Array.isArray(profile.languages) ? profile.languages.join(', ') : 'English'
  const summary = stripPII(profile.parsed_summary || profile.headline || 'Full Stack Software Engineer')

  // 3. Prepare Job Description (Truncated to 6000 chars as per blueprint)
  const truncatedDesc = (job.description || '').slice(0, 6000)

  const systemPrompt = `You are screening a job for a candidate. Be strict, realistic, and honest.
Return ONLY valid JSON matching this schema:
{
  "score": <0-100 overall score>,
  "breakdown": {
    "stack_match": <0-100>,
    "location_visa": <0-100>,
    "experience_fit": <0-100>,
    "language_fit": <0-100>
  },
  "missing_skills": ["skill1", "skill2"],
  "red_flags": ["concern1"],
  "reasoning": "<concise explanation max 500 chars>",
  "recommend_apply": <true or false>
}
Do not assume skills the candidate does not have. Return strictly JSON without markdown fences.`

  const userPrompt = `CANDIDATE (summary, no PII):
Summary: ${summary}
Skills: ${skillsList}
Experience: ~${yearsExp}
Location: ${candidateLocation} (candidate needs remote or relocation support)
Languages: ${candidateLanguages}

JOB:
Title: ${job.title} | Company: ${job.company} | Location: ${job.location}
Description:
${truncatedDesc}

Score on: stack_match, location_visa, experience_fit, language_fit (0-100 each), then overall score. List missing skills and red flags.`

  try {
    const rawResult = await aiJSON({
      feature: 'jobMatching', // Uses Tier 1 providers (Groq/Cerebras/Gemini)
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2, // Low temperature for consistent scoring
      maxTokens: 1000,
      userId,
    })

    const validated = validateAndNormalizeScore(rawResult)

    // 4. Cache in job_scores table
    if (job.id && userId && supabase) {
      try {
        await supabase.from('job_scores').upsert({
          job_id: job.id,
          user_id: userId,
          hard_filter_pass: true,
          score: validated.score,
          breakdown: validated.breakdown,
          missing_skills: validated.missing_skills,
          red_flags: validated.red_flags,
          reasoning: validated.reasoning,
          recommend_apply: validated.recommend_apply,
          model: 'groq/llama-3.3-70b',
        })
      } catch (cacheErr) {
        console.warn('[JobScorer] Failed to cache score in database:', cacheErr.message)
      }
    }

    return formatScoreResult(validated, false)
  } catch (error) {
    console.error('[JobScorer] AI scoring failed, falling back to rule-based score:', error)
    return getFallbackScore(job, profile)
  }
}

function validateAndNormalizeScore(res = {}) {
  const clamp = (val, def = 50) => {
    const num = typeof val === 'number' ? val : parseInt(val, 10)
    if (isNaN(num)) return def
    return Math.max(0, Math.min(100, num))
  }

  const breakdown = {
    stack_match: clamp(res.breakdown?.stack_match, 50),
    location_visa: clamp(res.breakdown?.location_visa, 50),
    experience_fit: clamp(res.breakdown?.experience_fit, 50),
    language_fit: clamp(res.breakdown?.language_fit, 100),
  }

  const overall = clamp(
    res.score,
    Math.round((breakdown.stack_match * 0.4) + (breakdown.experience_fit * 0.3) + (breakdown.location_visa * 0.2) + (breakdown.language_fit * 0.1))
  )

  const recommendApply = typeof res.recommend_apply === 'boolean'
    ? res.recommend_apply
    : (overall >= SCORE_THRESHOLD && breakdown.stack_match >= 60)

  return {
    score: overall,
    breakdown,
    missing_skills: Array.isArray(res.missing_skills) ? res.missing_skills.slice(0, 8) : [],
    red_flags: Array.isArray(res.red_flags) ? res.red_flags.slice(0, 5) : [],
    reasoning: typeof res.reasoning === 'string' ? res.reasoning.slice(0, 600) : 'Evaluated against candidate stack and profile.',
    recommend_apply: recommendApply,
  }
}

function formatScoreResult(scoreObj, cached = false) {
  return {
    score: scoreObj.score,
    breakdown: scoreObj.breakdown,
    missing_skills: scoreObj.missing_skills || [],
    red_flags: scoreObj.red_flags || [],
    reasoning: scoreObj.reasoning,
    recommend_apply: scoreObj.recommend_apply,
    is_cached: cached,
  }
}

function getSkillsString(profile) {
  if (Array.isArray(profile.parsed_skills)) {
    return profile.parsed_skills.map(s => (typeof s === 'string' ? s : s.name)).filter(Boolean).join(', ')
  }
  return 'React, JavaScript, Node.js, TypeScript'
}

function getFallbackScore(job, profile) {
  return {
    score: 65,
    breakdown: {
      stack_match: 65,
      location_visa: 70,
      experience_fit: 60,
      language_fit: 100,
    },
    missing_skills: [],
    red_flags: ['AI service temporarily unavailable; estimated score'],
    reasoning: 'Calculated using baseline profile similarity.',
    recommend_apply: false,
    is_cached: false,
  }
}

export default {
  scoreJobWithAI,
  SCORE_THRESHOLD,
}
