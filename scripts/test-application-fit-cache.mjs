import { buildJobContentVersion, buildProfileVersion } from '../src/services/applicationFitScoreService.js'
const profileVersion = buildProfileVersion({ parsed_skills: [{ name: 'React' }], experience_level: 'senior' })
const jobVersion = buildJobContentVersion({ title: 'Engineer', description: 'React role' })
if (!profileVersion.includes('React') || !jobVersion.includes('Engineer')) process.exit(1)
console.log('Application fit cache tests: 2 passed, 0 failed')
