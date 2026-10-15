import { extractJobFeatures, extractProfileFeatures, matchSkillFeatures, normalizeSkill } from '../src/lib/applicationFit/featureExtraction.js'

let passed = 0; let failed = 0
const assert = (condition, message) => condition ? passed++ : (failed++, console.error(`FAIL: ${message}`))
const job = extractJobFeatures({ title: 'Senior React Engineer', description: 'Required skills: ReactJS, Node.js, TypeScript. Preferred: AWS. At least 5 years of experience. Remote.' })
const profile = extractProfileFeatures({ parsed_skills: [{ name: 'react.js' }, { name: 'NodeJS' }], experience_level: 'senior', location: 'Pakistan', work_type: 'remote' })
assert(normalizeSkill('React.js') === 'react' && normalizeSkill('ReactJS') === 'react', 'Skill aliases normalize')
assert(job.required_skills?.includes('react') && job.required_skills?.includes('node'), 'Required skills extracted')
assert(job.preferred_skills?.includes('aws'), 'Preferred skills extracted')
assert(job.required_years === 5 && job.seniority === 'senior' && job.remote === true, 'Job constraints extracted')
const matches = matchSkillFeatures(job, profile)
assert(matches.required.matched.length === 2 && matches.required.total === 3, 'Required skill matching is deterministic')
assert(matches.preferred.matched.length === 0 && matches.preferred.total === 1, 'Preferred skill matching is separate')
const unknown = extractJobFeatures({ title: 'Engineer', description: 'Join our team and solve hard problems.' })
assert(unknown.required_skills === null && unknown.required_years === null && unknown.remote === null, 'Missing features remain unknown')
assert(!Object.keys(profile).some(key => ['name', 'gender', 'age', 'religion', 'ethnicity', 'nationality'].includes(key)), 'Protected attributes are not extracted')
console.log(`Application fit feature tests: ${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
