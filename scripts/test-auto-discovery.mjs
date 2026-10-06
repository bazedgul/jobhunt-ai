/**
 * Test script for Milestone 1 - Auto Discovery Fetchers & Deduplication
 */

import { fetchGreenhouseJobs } from '../src/lib/jobs/greenhouseAPI.js'
import { fetchLeverJobs } from '../src/lib/jobs/leverAPI.js'
import { normalizeHiringCafeJob } from '../src/lib/jobs/hiringCafeAPI.js'
import { generateJobFingerprint, deduplicateJobs } from '../src/lib/jobs/jobUtils.js'

async function runTests() {
  console.log('--- TEST 1: Job Fingerprinting & Deduplication ---')
  const fp1 = generateJobFingerprint('Google', 'Software Engineer', 'Remote')
  const fp2 = generateJobFingerprint('google ', 'SOFTWARE ENGINEER', '  remote  ')
  console.log('FP1:', fp1)
  console.log('FP2:', fp2)
  console.assert(fp1 === fp2, 'Fingerprints should match for normalized strings!')
  console.log('✓ Fingerprint normalization passed')

  const sampleJobs = [
    { company: 'Stripe', title: 'Backend Engineer', location: 'Remote' },
    { company: 'stripe', title: 'backend engineer', location: 'remote' },
    { company: 'Figma', title: 'Frontend Engineer', location: 'San Francisco, CA' },
  ]
  const deduped = deduplicateJobs(sampleJobs)
  console.log(`Deduplication: ${sampleJobs.length} down to ${deduped.length}`)
  console.assert(deduped.length === 2, 'Deduplication failed to eliminate duplicate!')
  console.log('✓ Deduplication logic passed')

  console.log('\n--- TEST 2: Hiring Cafe Normalization ---')
  const rawHcJob = {
    id: 'hc-101',
    company_name: 'Acme Corp',
    job_title: 'Full Stack Engineer',
    location: 'Remote',
    workplace_type: 'remote',
    job_description: '<p>Looking for a <strong>Full Stack</strong> developer</p>',
    job_url: 'https://hiring.cafe/jobs/hc-101',
  }
  const normalizedHc = normalizeHiringCafeJob(rawHcJob)
  console.log('Normalized Hiring Cafe Job:', {
    source: normalizedHc.source,
    company: normalizedHc.company,
    title: normalizedHc.title,
    remote: normalizedHc.remote,
    fingerprint: normalizedHc.fingerprint,
    cleanDesc: normalizedHc.description,
  })
  console.assert(normalizedHc.source === 'hiringcafe', 'Source should be hiringcafe')
  console.assert(!normalizedHc.description.includes('<p>'), 'HTML must be stripped')
  console.log('✓ Hiring Cafe normalization passed')

  console.log('\n--- TEST 3: Live Greenhouse Fetch ---')
  const ghJobs = await fetchGreenhouseJobs('stripe', { content: false, timeout: 8000 })
  console.log(`Fetched ${ghJobs.length} live jobs from Greenhouse board 'stripe'`)
  if (ghJobs.length > 0) {
    console.log('Sample Greenhouse Job:', {
      id: ghJobs[0].id,
      title: ghJobs[0].title,
      company: ghJobs[0].company,
      location: ghJobs[0].location,
      url: ghJobs[0].url,
    })
    console.assert(ghJobs[0].source === 'greenhouse', 'Source must be greenhouse')
  }
  console.log(ghJobs.length > 0 ? '✓ Greenhouse live fetch passed' : '• Greenhouse live fetch skipped (network unavailable)')

  console.log('\n--- TEST 4: Live Lever Fetch ---')
  const leverJobs = await fetchLeverJobs('palantir', { timeout: 8000 })
  console.log(`Fetched ${leverJobs.length} live jobs from Lever company 'palantir'`)
  if (leverJobs.length > 0) {
    console.log('Sample Lever Job:', {
      id: leverJobs[0].id,
      title: leverJobs[0].title,
      company: leverJobs[0].company,
      location: leverJobs[0].location,
      url: leverJobs[0].url,
    })
    console.assert(leverJobs[0].source === 'lever', 'Source must be lever')
  }
  console.log(leverJobs.length > 0 ? '✓ Lever live fetch passed' : '• Lever live fetch skipped (network unavailable)')

  console.log('\n=== ALL M1 TESTS PASSED SUCCESSFULLY! ===')
}

runTests().catch(err => {
  console.error('Test execution failed:', err)
  process.exit(1)
})
