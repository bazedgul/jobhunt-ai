const SKILL_ALIASES = new Map([
  ['react.js', 'react'], ['reactjs', 'react'], ['node.js', 'node'], ['nodejs', 'node'],
  ['next.js', 'next'], ['nextjs', 'next'], ['typescript', 'typescript'], ['ts', 'typescript'],
  ['javascript', 'javascript'], ['js', 'javascript'], ['postgresql', 'postgres'], ['postgres', 'postgres'],
  ['amazon web services', 'aws'], ['aws', 'aws'], ['google cloud platform', 'gcp'], ['gcp', 'gcp'],
])

export function normalizeSkill(value) {
  const key = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
  return SKILL_ALIASES.get(key) || key
}

export function normalizeSkills(values = []) {
  return [...new Set((Array.isArray(values) ? values : []).map(value => normalizeSkill(typeof value === 'object' ? value?.name : value)).filter(Boolean))]
}

function section(text, pattern) {
  const match = String(text || '').match(pattern)
  return match ? match[1] : ''
}

export function extractJobFeatures(job = {}) {
  const description = String(job.description || job.description_text || '').trim()
  const text = `${job.title || ''}\n${description}`
  const lower = text.toLowerCase()
  const requiredText = section(description, /(?:required skills?|must have|required qualifications?|requirements?)\s*:?\s*([\s\S]*?)(?=(?:\n|\s)(?:preferred|nice to have|bonus|benefits|responsibilities)\s*:|$)/i)
  const preferredText = section(description, /(?:preferred(?: skills?)?|preferred qualifications?|nice to have|bonus)\s*:?\s*([\s\S]*?)(?=(?:\n|\s)(?:required|responsibilities|benefits)\s*:|$)/i)
  const skillVocabulary = ['javascript', 'typescript', 'react', 'node', 'python', 'java', 'go', 'rust', 'sql', 'postgres', 'aws', 'gcp', 'docker', 'kubernetes', 'graphql', 'redis', 'figma', 'salesforce', 'excel']
  const findSkills = (source) => normalizeSkills(skillVocabulary.filter(skill => source.toLowerCase().includes(skill)))
  const requiredSkills = findSkills(requiredText || description)
  const preferredSkills = findSkills(preferredText)
  const yearMatch = lower.match(/(?:at least\s+|minimum\s+|\b)(\d{1,2})\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:relevant|professional|industry|hands-on)?\s*experience/i)
  const seniorityMatch = lower.match(/\b(intern|junior|entry[- ]level|mid[- ]level|senior|staff|lead|principal|manager|director|vp|vice president)\b/i)
  const remote = /\b(remote|work from home|distributed)\b/i.test(text) ? true : /\b(on[- ]site|onsite|in office)\b/i.test(text) ? false : null
  const salaryMatch = text.match(/\$\s?([\d,]+)(?:\s?[-–]\s?\$?([\d,]+))?\s?(?:per year|annually|\/yr|k\b)?/i)
  return {
    required_skills: requiredSkills.length ? requiredSkills : null,
    preferred_skills: preferredSkills.length ? preferredSkills : null,
    required_years: yearMatch ? Number(yearMatch[1]) : null,
    seniority: seniorityMatch ? seniorityMatch[1].toLowerCase().replace('entry-level', 'junior').replace('mid-level', 'mid') : null,
    remote,
    salary_min: salaryMatch ? Number(salaryMatch[1].replace(/,/g, '')) : null,
    salary_max: salaryMatch?.[2] ? Number(salaryMatch[2].replace(/,/g, '')) : null,
    source_text_available: Boolean(description),
  }
}

export function extractProfileFeatures(profile = {}) {
  const rawSkills = [...(profile.parsed_skills || []), ...(profile.skills || []), ...(profile.all_skills || [])]
  const skills = normalizeSkills(rawSkills)
  const years = Array.isArray(profile.parsed_experience) && profile.parsed_experience.length
    ? profile.parsed_experience.length * 1.5
    : null
  return {
    skills,
    experience_years: years,
    seniority: profile.experience_level ? String(profile.experience_level).toLowerCase() : null,
    location: profile.location || null,
    work_type: profile.work_type || null,
    salary_min: profile.salary_min || null,
  }
}

export function matchSkillFeatures(jobFeatures, profileFeatures) {
  const profileSkills = new Set(profileFeatures?.skills || [])
  const required = jobFeatures?.required_skills || null
  const preferred = jobFeatures?.preferred_skills || null
  return {
    required: required ? { matched: required.filter(skill => profileSkills.has(normalizeSkill(skill))), total: required.length } : 'unknown',
    preferred: preferred ? { matched: preferred.filter(skill => profileSkills.has(normalizeSkill(skill))), total: preferred.length } : 'unknown',
  }
}
