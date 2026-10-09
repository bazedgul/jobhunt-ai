/**
 * Warm-Intro Ranker (Phase 4)
 * Pure ranking logic: given a user's imported connections and their own
 * verified history (past employers, universities, city), classify how the user
 * knows each connection and score the warm-intro path for a target company.
 *
 * Relation precedence (highest first), per spec:
 *   verified_current_employee > possible_current_employee > ex_colleague >
 *   same_university > same_city > second_degree
 *
 * `possible_current_employee` uses the LinkedIn export's stated employer and is
 * therefore labelled as a possibility, never a certainty (data may be stale).
 *
 * Evidence gating (spec Phase 4): a relation tag is only emitted when the data
 * needed to support it actually exists. `ex_colleague` needs the user's own work
 * history, `same_university` needs education data on BOTH sides, `same_city`
 * needs location on BOTH sides, and `second_degree` is only used when an explicit
 * second-degree signal exists. There is no "guess" fallback.
 *
 * No seniority boost: a connection's job title is informational only and never
 * changes the rank score (spec Phase 4).
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
 */

import { companiesMatch, companiesMatchDetailed, fuzzyMatch } from './normalizeCompany.js'

export const RELATION_WEIGHTS = {
  verified_current_employee: 100,
  possible_current_employee: 90,
  ex_colleague: 80,
  same_university: 60,
  same_city: 40,
  second_degree: 20,
}

export const RELATION_LABELS = {
  verified_current_employee: 'Verified current employee',
  possible_current_employee: 'Possible current employee (per LinkedIn export)',
  ex_colleague: 'Ex-colleague',
  same_university: 'Same university',
  same_city: 'Same city',
  second_degree: 'Second-degree connection',
}

export const RELATION_EVIDENCE_SOURCE = {
  verified_current_employee: 'verified_source',
  possible_current_employee: 'linkedin_export',
  ex_colleague: 'profile_experience',
  same_university: 'profile_education',
  same_city: 'profile_location',
  second_degree: 'network_data',
}

const RELATION_BASE_CONFIDENCE = {
  verified_current_employee: 0.95,
  possible_current_employee: 0.7,
  ex_colleague: 0.9,
  same_university: 0.9,
  same_city: 0.8,
  second_degree: 0.6,
}

const SENIORITY_REGEX = /\b(manager|lead|head|director|cto|ceo|coo|cfo|vp|vice president|chief|president|principal|staff)\b/i

/**
 * Seniority signal for a connection's position.
 * Informational only — the ranker deliberately does NOT add this to rank_score.
 * @param {string} position
 * @returns {number}
 */
export function seniorityBonus(position = '') {
  return SENIORITY_REGEX.test(String(position || '')) ? 15 : 0
}

/**
 * Evaluate a connection against a target company and return the applicable
 * relation tags plus the company-match analysis.
 * @param {Object} connection
 * @param {Object} targetCompany - { name, domain }
 * @param {Object} userContext - { pastCompanies, universities, city }
 * @param {Object} [options]
 * @returns {{ tags: Array<string>, companyMatch: Object }}
 */
export function analyzeConnection(connection = {}, targetCompany = {}, userContext = {}, options = {}) {
  const company = connection.company_raw || ''
  const targetName = targetCompany.name || ''
  const targetDomain = targetCompany.domain || ''

  const byName = targetName
    ? companiesMatchDetailed(company, targetName)
    : { matched: false, confidence: 0, ambiguous: false }
  const byDomain = targetDomain
    ? companiesMatchDetailed(company, targetDomain)
    : { matched: false, confidence: 0, ambiguous: false }
  const companyMatch = byDomain.confidence > byName.confidence ? byDomain : byName

  const tags = []

  if (companyMatch.matched) {
    if (connection.verified === true || options.verified === true) {
      tags.push('verified_current_employee')
    } else {
      tags.push('possible_current_employee')
    }
  }

  const pastCompanies = userContext.pastCompanies || []
  const sharedPast = pastCompanies.length > 0 && pastCompanies.some(c => c && companiesMatch(company, c))
  if (sharedPast) tags.push('ex_colleague')

  const universities = userContext.universities || []
  const uniMatch =
    universities.length > 0 &&
    connection.university &&
    universities.some(u => fuzzyMatch(connection.university, u))
  if (uniMatch) tags.push('same_university')

  const cityMatch =
    Boolean(userContext.city) &&
    connection.city &&
    fuzzyMatch(connection.city, userContext.city)
  if (cityMatch) tags.push('same_city')

  if (connection.second_degree === true || Boolean(connection.mutual_connection)) {
    tags.push('second_degree')
  }

  return { tags, companyMatch }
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
  return analyzeConnection(connection, targetCompany, userContext).tags
}

/**
 * Primary (highest-weight) relation for a connection, or null when no
 * supporting evidence exists (no guessing).
 * @param {Object} connection
 * @param {Object} targetCompany
 * @param {Object} userContext
 * @returns {string|null}
 */
export function classifyConnection(connection, targetCompany, userContext) {
  return relationTags(connection, targetCompany, userContext)[0] || null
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

  if (tags.includes('verified_current_employee')) {
    parts.push(`Verified to work at ${targetCompany.name}${connection.position ? ` as ${connection.position}` : ''}`)
  } else if (tags.includes('possible_current_employee')) {
    parts.push(`Works at ${targetCompany.name}${connection.position ? ` as ${connection.position}` : ''} per your LinkedIn export (may be out of date)`)
  }
  if (tags.includes('ex_colleague')) {
    parts.push(`Former colleague — you both worked at ${connection.company_raw} (from your profile experience)`)
  }
  if (tags.includes('same_university')) {
    parts.push(`Shared university: ${connection.university} (from your profile education)`)
  }
  if (tags.includes('same_city')) {
    parts.push(`Based in the same city: ${connection.city}`)
  }
  if (tags.includes('second_degree')) {
    parts.push(`${firstName} is a second-degree connection`)
  }

  return parts.join(' · ')
}

/**
 * Score a single connection as a warm-intro path to a target company.
 *
 * Rank score is evidence weight plus a small company-match-quality bonus; the
 * connection's job title never affects the score. Candidates whose company name
 * is only a fuzzy match are flagged `needs_confirmation` so the UI can ask the
 * user to confirm before drafting.
 *
 * @returns {{ relation_type: string|null, tags: Array<string>, rank_score: number, reason: string, evidence_source: string|null, confidence: number, needs_confirmation: boolean, company_match: Object, connection: Object }}
 */
export function computeIntroRank(connection, targetCompany, userContext = {}) {
  const { tags, companyMatch } = analyzeConnection(connection, targetCompany, userContext)
  const relationType = tags[0] || null

  if (!relationType) {
    return {
      relation_type: null,
      tags: [],
      rank_score: 0,
      reason: '',
      evidence_source: null,
      confidence: 0,
      needs_confirmation: false,
      company_match: companyMatch,
      connection,
    }
  }

  const weight = RELATION_WEIGHTS[relationType] || 0
  const matchBonus = Math.round((companyMatch.confidence || 0) * 10) / 10

  const companyRelation = relationType === 'verified_current_employee' || relationType === 'possible_current_employee'
  const confidence = companyRelation
    ? Math.round((companyMatch.confidence || 0) * 100) / 100
    : RELATION_BASE_CONFIDENCE[relationType] ?? 0.5

  return {
    relation_type: relationType,
    tags,
    rank_score: Math.round((weight + matchBonus) * 100) / 100,
    reason: buildReason(connection, targetCompany, tags),
    evidence_source: RELATION_EVIDENCE_SOURCE[relationType] || null,
    confidence,
    needs_confirmation: companyRelation && Boolean(companyMatch.ambiguous),
    company_match: companyMatch,
    connection,
  }
}

/**
 * Rank intro candidates for a target company.
 * Includes every connection that has at least one evidence-backed relation tag
 * (direct company match, ex-colleague, shared university/city, or an explicit
 * second-degree signal). Connections with no supporting data are excluded — the
 * ranker never invents a relationship.
 * @param {Object} targetCompany
 * @param {Array<Object>} connections
 * @param {Object} userContext
 * @returns {Array<Object>} sorted descending by rank_score
 */
export function rankIntroCandidates(targetCompany, connections = [], userContext = {}) {
  const candidates = []

  for (const connection of connections) {
    const info = computeIntroRank(connection, targetCompany, userContext)
    if (!info.relation_type) continue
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
    hasWorkHistory: pastCompanies.length > 0,
    hasEducation: universities.length > 0,
    hasCity: Boolean(city),
    summary: summaryParts.join('. '),
    firstName,
    userId: profile.user_id || null,
    profile,
  }
}

export default {
  RELATION_WEIGHTS,
  RELATION_LABELS,
  RELATION_EVIDENCE_SOURCE,
  seniorityBonus,
  analyzeConnection,
  relationTags,
  classifyConnection,
  computeIntroRank,
  rankIntroCandidates,
  buildUserContext,
}
