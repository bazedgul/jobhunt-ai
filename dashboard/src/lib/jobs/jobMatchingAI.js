/**
 * AI Job Matching - Score and rank jobs based on user profile
 */

import { aiJSON } from '../ai/aiClient'

/**
 * Calculate match score for a single job
 * @param {Object} job - Job data
 * @param {Object} userProfile - User profile
 * @returns {Object} - Job with match score and insights
 */
export const scoreJob = async (job, userProfile) => {
  try {
    const result = await aiJSON({
      feature: 'jobMatching',
      messages: [
        {
          role: 'system',
          content: `You are a job matching expert. Analyze how well a job matches a candidate's profile.

Return a JSON object:
{
  "matchScore": 0-100,
  "matchLevel": "excellent|good|fair|poor",
  "skillMatch": {
    "matched": ["skill1", "skill2"],
    "missing": ["skill3"],
    "bonus": ["extra skill they have"]
  },
  "highlights": ["Why this job is good for them"],
  "concerns": ["Potential issues"],
  "salaryFit": "above|within|below|unknown",
  "experienceFit": "overqualified|perfect|stretch|underqualified",
  "recommendation": "One sentence recommendation"
}`
        },
        {
          role: 'user',
          content: `Match this job to the candidate:

JOB:
Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Remote: ${job.remote ? 'Yes' : 'No'}
Salary: ${job.salary || 'Not specified'}
Description: ${job.description?.slice(0, 1000) || 'Not available'}
Tags: ${job.tags?.join(', ') || 'None'}

CANDIDATE:
Target Roles: ${userProfile.target_roles?.join(', ') || 'Not specified'}
Skills: ${userProfile.parsed_skills?.map(s => s.name).join(', ') || 'Not specified'}
Experience: ${userProfile.experience_level || 'Not specified'}
Preferred Location: ${userProfile.preferred_location || 'Any'}
Remote Preference: ${userProfile.remote_preference || 'Any'}
Expected Salary: ${userProfile.expected_salary || 'Not specified'}`
        }
      ],
      temperature: 0.3,
      maxTokens: 1000,
    })

    return {
      ...job,
      matchScore: result.matchScore,
      matchLevel: result.matchLevel,
      matchDetails: result,
    }
  } catch (error) {
    console.error('Error scoring job:', error)
    // Return job with basic score calculation
    return {
      ...job,
      matchScore: calculateBasicScore(job, userProfile),
      matchLevel: 'unknown',
      matchDetails: null,
    }
  }
}

/**
 * Basic score calculation (no AI)
 */
const calculateBasicScore = (job, userProfile) => {
  let score = 50 // Base score

  const jobText = `${job.title} ${job.description}`.toLowerCase()
  const userSkills = userProfile.parsed_skills?.map(s => s.name.toLowerCase()) || []
  const targetRoles = userProfile.target_roles?.map(r => r.toLowerCase()) || []

  // Check skill matches
  userSkills.forEach(skill => {
    if (jobText.includes(skill)) score += 5
  })

  // Check role match
  targetRoles.forEach(role => {
    if (job.title?.toLowerCase().includes(role)) score += 15
  })

  // Remote preference
  if (userProfile.remote_preference === 'remote' && job.remote) score += 10
  if (userProfile.remote_preference === 'onsite' && !job.remote) score += 10

  return Math.min(100, Math.max(0, score))
}

/**
 * Score multiple jobs in batch
 * @param {Array} jobs - Array of jobs
 * @param {Object} userProfile - User profile
 * @param {Object} options
 * @param {boolean} options.useAI - Use AI scoring (default: true)
 * @param {number} options.topN - Only AI-score top N candidates
 */
export const scoreJobs = async (jobs, userProfile, { useAI = true, topN = 10 } = {}) => {
  if (!jobs || jobs.length === 0) return []

  // First, calculate basic scores for all jobs
  const jobsWithBasicScores = jobs.map(job => ({
    ...job,
    matchScore: calculateBasicScore(job, userProfile),
  }))

  // Sort by basic score
  jobsWithBasicScores.sort((a, b) => b.matchScore - a.matchScore)

  if (!useAI || !userProfile) {
    return jobsWithBasicScores.map(job => ({
      ...job,
      matchLevel: getMatchLevel(job.matchScore),
    }))
  }

  // AI score only top candidates (to save API calls)
  const topJobs = jobsWithBasicScores.slice(0, topN)
  const restJobs = jobsWithBasicScores.slice(topN)

  // Batch AI scoring
  try {
    const scoredTopJobs = await batchScoreJobs(topJobs, userProfile)

    // Combine and sort
    const allScoredJobs = [...scoredTopJobs, ...restJobs.map(job => ({
      ...job,
      matchLevel: getMatchLevel(job.matchScore),
    }))]

    allScoredJobs.sort((a, b) => b.matchScore - a.matchScore)
    return allScoredJobs
  } catch (error) {
    console.error('Batch scoring error:', error)
    return jobsWithBasicScores.map(job => ({
      ...job,
      matchLevel: getMatchLevel(job.matchScore),
    }))
  }
}

/**
 * Batch score jobs with single AI call
 */
const batchScoreJobs = async (jobs, userProfile) => {
  try {
    const result = await aiJSON({
      feature: 'jobMatching',
      messages: [
        {
          role: 'system',
          content: `You are a job matching expert. Score multiple jobs for a candidate.

Return a JSON object:
{
  "scores": [
    {
      "jobId": "job_id",
      "matchScore": 0-100,
      "matchLevel": "excellent|good|fair|poor",
      "topReason": "Main reason for score"
    }
  ]
}`
        },
        {
          role: 'user',
          content: `Score these jobs for the candidate:

CANDIDATE:
Target Roles: ${userProfile.target_roles?.join(', ') || 'Not specified'}
Skills: ${userProfile.parsed_skills?.map(s => s.name).join(', ') || 'Not specified'}
Experience: ${userProfile.experience_level || 'Not specified'}

JOBS:
${jobs.map((job, i) => `
[${job.id}]
Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Remote: ${job.remote ? 'Yes' : 'No'}
Tags: ${job.tags?.slice(0, 5).join(', ') || 'None'}
`).join('\n')}`
        }
      ],
      temperature: 0.3,
      maxTokens: 2000,
    })

    // Map scores back to jobs
    const scoreMap = new Map(result.scores.map(s => [s.jobId, s]))

    return jobs.map(job => {
      const score = scoreMap.get(job.id)
      return {
        ...job,
        matchScore: score?.matchScore || job.matchScore,
        matchLevel: score?.matchLevel || getMatchLevel(job.matchScore),
        topReason: score?.topReason || null,
      }
    })
  } catch (error) {
    console.error('Batch scoring error:', error)
    throw error
  }
}

const getMatchLevel = (score) => {
  if (score >= 85) return 'excellent'
  if (score >= 70) return 'good'
  if (score >= 50) return 'fair'
  return 'poor'
}

/**
 * Get job recommendations based on profile
 */
export const getJobRecommendations = async (userProfile) => {
  try {
    const result = await aiJSON({
      feature: 'jobMatching',
      messages: [
        {
          role: 'system',
          content: `Based on a user profile, suggest job search strategies.

Return a JSON object:
{
  "searchQueries": ["query1", "query2", "query3"],
  "targetCompanies": ["company1", "company2"],
  "alternativeRoles": ["role1", "role2"],
  "skillsToHighlight": ["skill1", "skill2"],
  "tips": ["tip1", "tip2"]
}`
        },
        {
          role: 'user',
          content: `Generate job search recommendations:

Target Roles: ${userProfile.target_roles?.join(', ') || 'Not specified'}
Skills: ${userProfile.parsed_skills?.map(s => s.name).join(', ') || 'Not specified'}
Experience: ${userProfile.experience_level || 'Not specified'}
Location: ${userProfile.preferred_location || 'Any'}`
        }
      ],
      temperature: 0.7,
      maxTokens: 1000,
    })

    return result
  } catch (error) {
    console.error('Error getting recommendations:', error)
    return null
  }
}

export default {
  scoreJob,
  scoreJobs,
  getJobRecommendations,
}
