/**
 * Warm-Intro Ranker (Phase 4)
 * Pure ranking logic: given a user's imported connections and their own
 * verified history (past employers, universities, city), classify how the user
 * knows each connection and score the warm-intro path for a target company.
 *
 * Relation precedence (highest first), per spec:
 *   current_employee > ex_colleague > same_university > same_city > second_degree_guess
 *
 * `current_employee` uses the LinkedIn export's stated employer and is therefore
 * labelled in the UI as "LinkedIn export ke mutabiq" (data may be stale).
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
 */

import { companiesMatch, fuzzyMatch } from './normalizeCompany.js'

export const RELATION_WEIGHTS = {
  current_employee: 100,
  ex_colleague: 80,
  same_university: 60,
  same_city: 40,
  second_degree_guess: 20,
}

export const RELATION_LABELS = {
  current_employee: 'Current employee',
  ex_colleague: 'Ex-colleague',
  same_university: 'Same university',
  same_city: 'Same city',
  second_degree_guess: 'Second-degree guess',
}

const SENIORITY_REGEX = /\b(manager|lead|head|director|cto|ceo|coo|cfo|vp|vice president|chief|president|principal|staff)\b/i

/**
 * Seniority bonus for a connection's position.
 * @param {string} position
 * @returns {number}
 */
export function seniorityBonus(position = '') {
  return SENIORITY_REGEX.test(String(position || '')) ? 15 : 0
}

/**
 * Compute all applicable relation tags for a connection vs. a target company.
 * Tags are returned in spec precedence order.
 * @param {Object} connection
 * @param {Object} targetCompany - { name, domain }
 * @param {Object} userContext - { pastCompanies, universities, city }
 * @returns {Array<string>}
 */
export function relationTags(connection = {}, targetCompany = {}, userContext = {}) {
  const company = connection.company_raw || ''
  const targetName = targetCompany.name || ''
  const targetDomain = targetCompany.domain || ''

  const atTarget =
    (targetName && companiesMatch(company, targetName)) ||
    (targetDomain && companiesMatch(company, targetDomain))

  const sharedPast = (userContext.pastCompanies || []).some(c => c && companiesMatch(company, c))

  const uniMatch =
    connection.university &&
    (userContext.universities || []).some(u => fuzzyMatch(connection.university, u))

  const cityMatch =
    connection.city &&
    userContext.city &&
    fuzzyMatch(connection.city, userContext.city)

  const tags = []
  if (atTarget) tags.push('current_employee')
  if (sharedPast) tags.push('ex_colleague')
  if (uniMatch) tags.push('same_university')
  if (cityMatch) tags.push('same_city')
  if (!tags.length) tags.push('second_degree_guess')

  return tags
}

/**
 * Primary (highest-weight) relation for a connection.
 * @param {Object} connection
 * @param {Object} targetCompany
 * @param {Object} userContext
 * @returns {string}
 */
export function classifyConnection(connection, targetCompany, userContext) {
  return relationTags(connection, targetCompany, userContext)[0]
}

/**
 * Build a plain-language reason string from the applicable tags.
 * @param {Object} connection
 * @param {Object} targetCompany
 * @param {Array<string>} tags
 * @returns {string}
 */
function buildReason(connection, targetCompany, tags) {
  const parts = []
  const firstName = connection.first_name || (connection.full_name || '').split(' ')[0] || 'This connection'

  if (tags.includes('current_employee')) {
    parts.push(`Works at ${targetCompany.name}${connection.position ? ` as ${connection.position}` : ''} (per LinkedIn export)`)
  }
  if (tags.includes('ex_colleague')) {
    parts.push(`Former colleague — you both worked at ${connection.company_raw}`)
  }
  if (tags.includes('same_university')) {
    parts.push(`Shared university: ${connection.university}`)
  }
  if (tags.includes('same_city')) {
    parts.push(`Based in the same city: ${connection.city}`)
  }
  if (tags.includes('second_degree_guess')) {
    parts.push(`${firstName} may be able to help (second-degree guess)`)
  }

  return parts.join(' · ')
}

/**
 * Score a single connection as a warm-intro path to a target company.
 * @returns {{ relation_type: string, tags: Array<string>, rank_score: number, reason: string, connection: Object }}
 */
export function computeIntroRank(connection, targetCompany, userContext = {}) {
  const tags = relationTags(connection, targetCompany, userContext)
  const relationType = tags[0]
  const rankScore = (RELATION_WEIGHTS[relationType] || 0) + seniorityBonus(connection.position)

  return {
    relation_type: relationType,
    tags,
    rank_score: rankScore,
    reason: buildReason(connection, targetCompany, tags),
    connection,
  }
}

/**
 * Rank intro candidates for a target company.
 * Includes direct matches (someone at the company) and ex-colleagues (someone
 * who shares a past employer with the user and can act as a connector).
 * @param {Object} targetCompany
 * @param {Array<Object>} connections
 * @param {Object} userContext
 * @returns {Array<Object>} sorted descending by rank_score
 */
export function rankIntroCandidates(targetCompany, connections = [], userContext = {}) {
  const candidates = []

  for (const connection of connections) {
    const info = computeIntroRank(connection, targetCompany, userContext)
    const isDirect = info.tags.includes('current_employee')
    const isExColleague = info.tags.includes('ex_colleague')
    if (!isDirect && !isExColleague) continue
    candidates.push(info)
  }

  return candidates.sort((a, b) => {
    if (b.rank_score !== a.rank_score) return b.rank_score - a.rank_score
    return (a.connection.full_name || '').localeCompare(b.connection.full_name || '')
  })
}

/**
 * Build the user's verified context from a user_profiles row.
 * @param {Object} profile
 * @returns {{ pastCompanies: Array<string>, universities: Array<string>, city: string, summary: string, firstName: string, userId: string|null, profile: Object }}
 */
export function buildUserContext(profile = {}) {
  const pastCompanies = (profile.parsed_experience || [])
    .map(e => (typeof e === 'string' ? e : e?.company))
    .filter(Boolean)

  const universities = (profile.parsed_education || [])
    .map(e => (typeof e === 'string' ? e : e?.school))
    .filter(Boolean)

  const city = (profile.location || '').split(',')[0].trim()

  const summaryParts = []
  if (profile.headline) summaryParts.push(profile.headline)
  if (Array.isArray(profile.parsed_skills) && profile.parsed_skills.length) {
    const skills = profile.parsed_skills
      .map(s => (typeof s === 'string' ? s : s?.name))
      .filter(Boolean)
      .slice(0, 12)
    if (skills.length) summaryParts.push(`Skills: ${skills.join(', ')}`)
  }
  if (pastCompanies.length) summaryParts.push(`Experience at: ${pastCompanies.join(', ')}`)

  const firstName = (profile.full_name || '').split(' ')[0] || ''

  return {
    pastCompanies,
    universities,
    city,
    summary: summaryParts.join('. '),
    firstName,
    userId: profile.user_id || null,
    profile,
  }
}

export default {
  RELATION_WEIGHTS,
  RELATION_LABELS,
  seniorityBonus,
  relationTags,
  classifyConnection,
  computeIntroRank,
  rankIntroCandidates,
  buildUserContext,
}
