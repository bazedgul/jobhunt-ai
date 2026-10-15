import { scoreApplicationFit, classifyFit } from '../src/lib/applicationFit/scoreApplicationFit.js'

let passed = 0; let failed = 0
const assert = (condition, message) => condition ? passed++ : (failed++, console.error(`FAIL: ${message}`))
const job = { title: 'Senior React Engineer', description: 'Required skills: React, Node.js, TypeScript. Preferred: AWS. At least 5 years of experience. Remote.', remote: true }
const profile = { parsed_skills: [{ name: 'React.js' }, { name: 'NodeJS' }, { name: 'TypeScript' }], parsed_experience: [{ company: 'A' }, { company: 'B' }, { company: 'C' }, { company: 'D' }], experience_level: 'senior', work_type: 'remote', location: 'Pakistan' }
const result = scoreApplicationFit({ job, profile, context: { has_verified_referral: true, job_age_days: 3 } })
assert(result.fit_score >= 0 && result.fit_score <= 100, 'Score is clamped to 0-100')
assert(result.recommendation === 'apply_now' || result.recommendation === 'apply_with_referral', 'Recommendation is a supported bucket')
assert(result.data_completeness > 0 && result.features.required_skill_match, 'Available features are scored')
assert(result.contextual_priority.score > 0 && result.fit_score < 101, 'Context priority is separate from fit score')
const unknown = scoreApplicationFit({ job: { title: 'Engineer', description: 'Join our team.' }, profile, hardFilterResult: { pass: true } })
assert(unknown.recommendation === 'review_manually' && unknown.fit_score == null, 'Missing required skills requires manual review')
assert(classifyFit(50, { has_verified_referral: true }) === 'apply_with_referral', 'Referral changes contextual bucket only')
const rejected = scoreApplicationFit({ job: { ...job, company: 'Blocked Corp' }, profile, hardFilterResult: { pass: false, reject_reason: 'blocked' } })
assert(rejected.hard_rejected && rejected.score == null, 'Hard rejection happens before scoring')
console.log(`Application fit score tests: ${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
