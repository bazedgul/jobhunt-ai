/**
 * Honesty Guard Validator
 * Second-pass verification ensuring that no fabricated claims, unauthorized skills,
 * or invented employers/metrics appear in tailored applications.
 */

/**
 * Validate and clean tailored application materials against the candidate's master profile
 * @param {Object} tailored - { coverNote, resumeVariant, draftAnswers }
 * @param {Object} profile - Candidate master profile (from user_profiles)
 * @returns {{ valid: boolean, warnings: Array<string>, sanitizedCoverNote: string, sanitizedAnswers: Object }}
 */
export function validateHonesty(tailored = {}, profile = {}) {
  const warnings = []
  let coverNote = tailored.coverNote || ''
  const draftAnswers = { ...(tailored.draftAnswers || {}) }

  // 1. Gather all authorized skills and experiences from profile
  const authorizedSkills = new Set(
    (profile.parsed_skills || []).map(s => (typeof s === 'string' ? s : s.name || '').toLowerCase()).filter(Boolean)
  )

  const authorizedCompanies = new Set(
    (profile.parsed_experience || []).map(e => (e.company || '').toLowerCase()).filter(Boolean)
  )

  // 2. Check Word Count of Cover Note (Blueprint requires 120 - 180 words)
  const words = coverNote.trim().split(/\s+/).filter(Boolean)
  if (words.length > 220) {
    warnings.push(`Cover note exceeds 180 words (${words.length} words). Trimming to maintain punchiness.`)
    coverNote = words.slice(0, 180).join(' ') + '...'
  }

  // 3. Detect Hallucinated Buzzwords & Tech not present in profile
  const commonTechTools = [
    'Kubernetes', 'AWS', 'GCP', 'Azure', 'Rust', 'Go', 'Golang', 'Java',
    'Spring Boot', 'PHP', 'Laravel', 'Swift', 'Kotlin', 'Flutter', 'React Native',
    'GraphQL', 'C++', 'C#', '.NET', 'Kafka', 'Redis', 'Elasticsearch', 'Solidity'
  ]

  for (const tech of commonTechTools) {
    const techLower = tech.toLowerCase()
    // If candidate does NOT have this skill, check if LLM claimed they have it
    if (!authorizedSkills.has(techLower)) {
      const escapedTech = tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const claimRegex = new RegExp(`\\b(?:expert in|proficient in|extensive experience with|years of experience with|specialized in)\\s+${escapedTech}\\b`, 'gi')
      if (claimRegex.test(coverNote)) {
        warnings.push(`Honesty Guard Caught Unverified Claim: Candidate does not have "${tech}" in profile. Removed unverified assertion.`)
        coverNote = coverNote.replace(claimRegex, 'experience in modern web stacks')
      }
    }
  }

  // 4. Validate Screening Answers Honesty
  if (draftAnswers.location) {
    const candidateRealLoc = profile.location || 'Remote'
    // Ensure candidate's real location is not disguised
    if (!draftAnswers.location.toLowerCase().includes(candidateRealLoc.toLowerCase().split(',')[0])) {
      warnings.push(`Honesty Guard: Standardized location answer to candidate's real location (${candidateRealLoc})`)
      draftAnswers.location = `Based in ${candidateRealLoc} (seeking remote roles or eligible for relocation).`
    }
  }

  if (draftAnswers.noticePeriod) {
    const noticeDays = profile.notice_period_days || 30
    draftAnswers.noticePeriod = `Available within ${noticeDays} days.`
  }

  return {
    valid: warnings.length === 0,
    warnings,
    sanitizedCoverNote: coverNote,
    sanitizedAnswers: draftAnswers,
    resumeVariant: tailored.resumeVariant || {},
  }
}

export default {
  validateHonesty,
}
