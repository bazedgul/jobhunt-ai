/**
 * Hard Filter Engine (Pure Code, Zero LLM Cost)
 * Rejects jobs that violate hard constraints before sending to AI scoring
 */

import { DEFAULT_FILTER_CONFIG } from './hardFilterConfig.js'

/**
 * Evaluate a job against candidate profile using hard filter rules
 * @param {Object} job - Normalized job object
 * @param {Object} profile - Candidate profile (from user_profiles)
 * @param {Object} [customConfig] - Optional filter configuration overrides
 * @returns {{ pass: boolean, reject_reason: string | null, details: Object }}
 */
export function evaluateHardFilters(job, profile = {}, customConfig = {}) {
  const config = { ...DEFAULT_FILTER_CONFIG, ...customConfig }
  const details = {
    checks: {},
    jobTitle: job.title,
    company: job.company,
  }

  const jobText = `${job.title} ${job.description || ''}`.toLowerCase()

  // 1. Check Stale Post (> 30 days)
  if (job.posted_at) {
    const postedDate = new Date(job.posted_at)
    const now = new Date()
    const ageDays = (now.getTime() - postedDate.getTime()) / (1000 * 60 * 60 * 24)
    details.checks.ageDays = Math.round(ageDays)

    if (ageDays > config.maxPostingAgeDays) {
      return {
        pass: false,
        reject_reason: `Stale posting: published ${Math.round(ageDays)} days ago (limit: ${config.maxPostingAgeDays} days)`,
        details,
      }
    }
  }

  // 2. Check Blocklisted Companies
  const companyName = (job.company || '').toLowerCase().trim()
  const isBlocklisted = (config.blocklistedCompanies || []).some(b => companyName.includes(b.toLowerCase()))
  if (isBlocklisted) {
    return {
      pass: false,
      reject_reason: `Company "${job.company}" is in candidate's blocklist`,
      details,
    }
  }

  // 3. Check Blocklisted Title Keywords (unpaid, volunteer, etc.)
  const titleLower = (job.title || '').toLowerCase()
  for (const kw of (config.blocklistedTitleKeywords || [])) {
    if (titleLower.includes(kw.toLowerCase())) {
      return {
        pass: false,
        reject_reason: `Job title contains excluded keyword: "${kw}"`,
        details,
      }
    }
  }

  // 4. Experience Gap Check (Far above candidate's experience)
  const candidateYears = getCandidateExperienceYears(profile)
  const requiredYears = extractRequiredYearsFromText(jobText)
  details.checks.candidateYears = candidateYears
  details.checks.requiredYears = requiredYears

  if (requiredYears !== null && candidateYears !== null) {
    const gap = requiredYears - candidateYears
    if (gap > config.maxExperienceGapYears) {
      return {
        pass: false,
        reject_reason: `Experience mismatch: job requires ${requiredYears}+ years, candidate has ~${candidateYears} years (gap: ${gap}y > ${config.maxExperienceGapYears}y allowed)`,
        details,
      }
    }
  }

  // 5. Location & Region/Visa Mismatch Check
  const candidateLocation = (profile.location || '').toLowerCase()
  const candidateNeedsVisa = Boolean(
    profile.visa_notes ||
    (profile.work_type && profile.work_type.toLowerCase().includes('remote')) ||
    (candidateLocation && !candidateLocation.includes('united states') && !candidateLocation.includes('usa') && !candidateLocation.includes('us'))
  )

  const jobReqLocation = (job.candidateRequiredLocation || job.candidate_required_location || job.location || '').toLowerCase()

  if (candidateNeedsVisa) {
    const strictRegionalLocks = [
      'must be a u.s. citizen',
      'must be a us citizen',
      'u.s. citizenship required',
      'us citizenship required',
      'no visa sponsorship',
      'not able to sponsor',
      'unable to sponsor',
      'without sponsorship',
      'must be authorized to work in the us without',
      'security clearance required',
      'usa only',
      'us only',
      'u.s. only',
      'united states only',
      'north america only',
      'must reside in the us',
      'must reside in the united states',
    ]

    for (const phrase of strictRegionalLocks) {
      if (jobReqLocation === phrase || jobReqLocation.includes(phrase) || (!jobReqLocation.includes('worldwide') && jobText.includes(phrase))) {
        return {
          pass: false,
          reject_reason: `Region/Eligibility mismatch: role requires U.S. residency/citizenship ("${phrase}"), not available in candidate region`,
          details,
        }
      }
    }
  }

  // 6. Language Requirements Check
  const candidateLanguages = (profile.languages || ['English']).map(l => String(l).toLowerCase())
  const languageChecks = [
    { name: 'German', pattern: /\b(fluent|fluent in|proficient in|native|speaking)\s+german\b|\bdeutschkenntnisse\b/i },
    { name: 'French', pattern: /\b(fluent|fluent in|proficient in|native|speaking)\s+french\b|\bmaîtrise du français\b/i },
    { name: 'Spanish', pattern: /\b(fluent|fluent in|proficient in|native|speaking)\s+spanish\b/i },
    { name: 'Japanese', pattern: /\b(fluent|fluent in|proficient in|native|speaking)\s+japanese\b|\b日本語\b/i },
    { name: 'Dutch', pattern: /\b(fluent|fluent in|proficient in|native|speaking)\s+dutch\b/i },
  ]

  for (const lang of languageChecks) {
    if (!candidateLanguages.includes(lang.name.toLowerCase())) {
      if (lang.pattern.test(jobText)) {
        return {
          pass: false,
          reject_reason: `Language requirement: job requires ${lang.name}, which is not in candidate's profile`,
          details,
        }
      }
    }
  }

  // 7. Stack Overlap Check (Requires at least minimum skill overlap)
  const candidateSkills = getCandidateSkillsList(profile)
  if (candidateSkills.length > 0) {
    const matchedSkills = candidateSkills.filter(skill => {
      const escaped = escapeRegex(skill.toLowerCase())
      const regex = new RegExp(`\\b${escaped}\\b`, 'i')
      return regex.test(jobText)
    })

    details.checks.matchedSkills = matchedSkills
    if (matchedSkills.length < config.minSkillOverlapCount) {
      return {
        pass: false,
        reject_reason: `Zero stack overlap: job does not mention any of candidate's skills (${candidateSkills.slice(0, 5).join(', ')}...)`,
        details,
      }
    }
  }

  // 8. Salary Floor Check (only when stated)
  if (config.enforceSalaryFloor && profile.salary_min && job.salary_max) {
    if (job.salary_max < profile.salary_min) {
      return {
        pass: false,
        reject_reason: `Salary below floor: job max ($${job.salary_max}) is below candidate's minimum ($${profile.salary_min})`,
        details,
      }
    }
  }

  return {
    pass: true,
    reject_reason: null,
    details,
  }
}

function getCandidateExperienceYears(profile) {
  if (profile.parsed_experience && Array.isArray(profile.parsed_experience)) {
    return profile.parsed_experience.length * 1.5 // approximate ~1.5 yrs per listed position
  }
  if (profile.experience_level) {
    const map = { entry: 1, junior: 2, mid: 4, senior: 7, lead: 10 }
    return map[profile.experience_level.toLowerCase()] || 3
  }
  return 3 // sensible default
}

function extractRequiredYearsFromText(text) {
  const match = text.match(/(\d+)\+?\s*(?:to\s*\d+\s*)?(?:years|yrs)(?:\s+of)?(?:\s+(?:relevant|hands-on|industry|commercial|professional))?\s+experience/i)
  if (match && match[1]) {
    const yrs = parseInt(match[1], 10)
    if (yrs > 0 && yrs <= 20) return yrs
  }
  return null
}

function getCandidateSkillsList(profile) {
  const skills = []
  if (Array.isArray(profile.parsed_skills)) {
    profile.parsed_skills.forEach(s => {
      if (typeof s === 'string') skills.push(s)
      else if (s && s.name) skills.push(s.name)
    })
  }
  if (Array.isArray(profile.skills)) {
    profile.skills.forEach(s => skills.push(typeof s === 'string' ? s : s.name))
  }
  return [...new Set(skills.filter(Boolean))]
}

function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export default {
  evaluateHardFilters,
}
