import { evaluateHardFilters } from '../jobs/hardFilterEngine.js'
import { extractJobFeatures, extractProfileFeatures, matchSkillFeatures } from './featureExtraction.js'

export const FIT_SCORE_VERSION = 'stage1-v1'
export const FIT_WEIGHTS = Object.freeze({ required_skill_match: 0.40, experience_fit: 0.22, seniority_fit: 0.12, location_eligibility_fit: 0.16, salary_fit: 0.10 })

const SENIORITY = { intern: 0, junior: 1, entry: 1, mid: 2, senior: 3, staff: 4, lead: 4, principal: 4, manager: 5, director: 6, vp: 7 }

function bounded(value) { return Math.max(0, Math.min(1, value)) }
function feature(value, label, reason) { return { value: bounded(value), label, reason } }

function experienceFeature(job, profile) {
  if (job.required_years == null || profile.experience_years == null) return null
  if (profile.experience_years >= job.required_years) return feature(1, 'experience_fit', `${profile.experience_years} years meets the ${job.required_years}+ year requirement`)
  return feature(profile.experience_years / Math.max(1, job.required_years), 'experience_fit', `${profile.experience_years} years versus ${job.required_years}+ required`)
}

function seniorityFeature(job, profile) {
  if (!job.seniority || !profile.seniority) return null
  const requested = SENIORITY[job.seniority]
  const actual = SENIORITY[profile.seniority]
  if (requested == null || actual == null) return null
  return feature(actual >= requested ? 1 : actual === requested - 1 ? 0.65 : 0.25, 'seniority_fit', `Role seniority is ${job.seniority}; profile seniority is ${profile.seniority}`)
}

function locationFeature(job, profile) {
  if (job.remote == null || !profile.work_type) return null
  const wantsRemote = String(profile.work_type).toLowerCase().includes('remote')
  if (wantsRemote && job.remote) return feature(1, 'location_eligibility_fit', 'Remote work preference matches the remote role')
  if (wantsRemote && job.remote === false) return feature(0, 'location_eligibility_fit', 'Role is onsite while profile prefers remote work')
  return feature(0.75, 'location_eligibility_fit', 'Work arrangement is known but not an exact preference match')
}

function salaryFeature(job, profile) {
  if (job.salary_max == null || profile.salary_min == null) return null
  if (job.salary_max < profile.salary_min) return feature(0, 'salary_fit', `Role maximum salary is below the ${profile.salary_min} minimum preference`)
  if (job.salary_min != null && job.salary_min >= profile.salary_min) return feature(1, 'salary_fit', 'Role salary range meets the minimum preference')
  return feature(0.7, 'salary_fit', 'Role maximum meets the minimum preference but lower bound is unknown or below it')
}

export function classifyFit(score, context = {}) {
  if (score == null) return 'review_manually'
  if (score >= 65) return 'apply_now'
  if (score >= 40 && context.has_verified_referral === true) return 'apply_with_referral'
  if (score >= 40) return 'apply_now'
  return 'skip'
}

export function computeContextPriority(context = {}) {
  let priority = 0
  const reasons = []
  if (context.has_verified_referral === true) { priority += 20; reasons.push('Verified referral path available') }
  if (context.job_age_days != null && context.job_age_days <= 7) { priority += 10; reasons.push('Fresh posting (7 days or newer)') }
  if (context.job_age_days != null && context.job_age_days > 30) { priority -= 10; reasons.push('Stale posting (over 30 days)') }
  if (context.company_hiring_signal != null) { priority += Math.round(bounded(Number(context.company_hiring_signal)) * 5); reasons.push('Company hiring signal is contextual only') }
  return { score: priority, reasons }
}

export function scoreApplicationFit({ job = {}, profile = {}, context = {}, hardFilterResult } = {}) {
  const hardFilter = hardFilterResult || evaluateHardFilters(job, profile)
  if (!hardFilter.pass) return { score: null, recommendation: 'skip', hard_rejected: true, reject_reason: hardFilter.reject_reason, fit_score_version: FIT_SCORE_VERSION }
  const jobFeatures = context.jobFeatures || extractJobFeatures(job)
  const profileFeatures = context.profileFeatures || extractProfileFeatures(profile)
  if (!jobFeatures.required_skills?.length) return { score: null, recommendation: 'review_manually', hard_rejected: false, reason: 'Required skills could not be determined from the job description.', data_completeness: 0, fit_score_version: FIT_SCORE_VERSION }
  const skill = matchSkillFeatures(jobFeatures, profileFeatures)
  const requiredValue = skill.required.total ? (skill.required.matched.length / skill.required.total) : null
  const preferredValue = skill.preferred !== 'unknown' && skill.preferred.total ? skill.preferred.matched.length / skill.preferred.total : null
  const features = {}
  if (requiredValue != null) {
    const combined = preferredValue == null ? requiredValue : requiredValue * 0.8 + preferredValue * 0.2
    features.required_skill_match = feature(combined, 'required_skill_match', `${skill.required.matched.length} of ${skill.required.total} required skills matched${preferredValue == null ? '' : `; ${skill.preferred.matched.length} of ${skill.preferred.total} preferred skills matched`}`)
  }
  const add = (name, value) => { if (value) features[name] = value }
  add('experience_fit', experienceFeature(jobFeatures, profileFeatures)); add('seniority_fit', seniorityFeature(jobFeatures, profileFeatures)); add('location_eligibility_fit', locationFeature(jobFeatures, profileFeatures)); add('salary_fit', salaryFeature(jobFeatures, profileFeatures))
  const availableWeight = Object.keys(features).reduce((sum, key) => sum + FIT_WEIGHTS[key], 0)
  const weighted = Object.entries(features).reduce((sum, [key, value]) => sum + FIT_WEIGHTS[key] * value.value, 0)
  const score = Math.round(bounded(weighted / availableWeight) * 100)
  const dataCompleteness = Number(availableWeight.toFixed(2))
  const contextPriority = computeContextPriority(context)
  return { score, fit_score: score, recommendation: classifyFit(score, context), hard_rejected: false, features, missing_features: Object.keys(FIT_WEIGHTS).filter(key => !features[key]), data_completeness: dataCompleteness, confidence: dataCompleteness < 0.6 ? 'low' : 'normal', contextual_priority: contextPriority, fit_score_version: FIT_SCORE_VERSION, weights_version: FIT_SCORE_VERSION }
}
