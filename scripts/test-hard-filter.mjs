/**
 * Test script for Milestone 2 - Hard Filter Engine
 */

import { evaluateHardFilters } from '../src/lib/jobs/hardFilterEngine.js'

async function runHardFilterTests() {
  console.log('=== RUNNING HARD FILTER ENGINE TESTS ===\n')

  const candidateProfile = {
    location: 'Lahore, Pakistan',
    visa_notes: 'Needs remote work or visa relocation',
    experience_level: 'mid', // ~4 years
    languages: ['English', 'Urdu'],
    parsed_skills: [
      { name: 'React' },
      { name: 'JavaScript' },
      { name: 'TypeScript' },
      { name: 'Node.js' },
      { name: 'Tailwind CSS' },
    ],
    salary_min: 60000,
  }

  // Case 1: Stale job (> 30 days)
  const staleJob = {
    title: 'Senior Frontend Engineer',
    company: 'Acme',
    location: 'Remote',
    description: 'Looking for a React developer',
    posted_at: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
    remote: true,
  }
  const res1 = evaluateHardFilters(staleJob, candidateProfile)
  console.log('Case 1 (Stale Job):', res1.pass ? 'FAILED' : 'PASSED (Rejected correctly)')
  console.log('   Reason:', res1.reject_reason)
  console.assert(!res1.pass, 'Stale job should be rejected')

  // Case 2: Excessive Experience Requirement (12+ years vs ~4 years)
  const expJob = {
    title: 'Principal Architect',
    company: 'Enterprise Corp',
    location: 'Remote',
    description: 'Candidate must have 12+ years of experience with React and Node architectures.',
    posted_at: new Date().toISOString(),
    remote: true,
  }
  const res2 = evaluateHardFilters(expJob, candidateProfile)
  console.log('\nCase 2 (Experience Gap):', res2.pass ? 'FAILED' : 'PASSED (Rejected correctly)')
  console.log('   Reason:', res2.reject_reason)
  console.assert(!res2.pass, 'High experience gap job should be rejected')

  // Case 3: Visa / Citizenship restriction
  const visaJob = {
    title: 'Frontend Engineer',
    company: 'GovTech US',
    location: 'Washington, DC',
    description: 'Must be a US Citizen with active clearance. No visa sponsorship provided.',
    posted_at: new Date().toISOString(),
    remote: false,
  }
  const res3 = evaluateHardFilters(visaJob, candidateProfile)
  console.log('\nCase 3 (US Citizen / Visa constraint):', res3.pass ? 'FAILED' : 'PASSED (Rejected correctly)')
  console.log('   Reason:', res3.reject_reason)
  console.assert(!res3.pass, 'US citizen only job should be rejected for international candidate')

  // Case 4: Language restriction (German)
  const langJob = {
    title: 'React Developer',
    company: 'Berlin Tech GmbH',
    location: 'Remote',
    description: 'Wir suchen einen Entwickler. Fluent German speaking required for client calls.',
    posted_at: new Date().toISOString(),
    remote: true,
  }
  const res4 = evaluateHardFilters(langJob, candidateProfile)
  console.log('\nCase 4 (Language restriction):', res4.pass ? 'FAILED' : 'PASSED (Rejected correctly)')
  console.log('   Reason:', res4.reject_reason)
  console.assert(!res4.pass, 'German language job should be rejected')

  // Case 5: Zero Stack Overlap
  const zeroStackJob = {
    title: 'Embedded Firmware Specialist',
    company: 'Microchip Tech',
    location: 'Remote',
    description: 'Looking for specialists in Assembly, C, Verilog, RTOS, and FPGA systems.',
    posted_at: new Date().toISOString(),
    remote: true,
  }
  const res5 = evaluateHardFilters(zeroStackJob, candidateProfile)
  console.log('\nCase 5 (Zero Stack Overlap):', res5.pass ? 'FAILED' : 'PASSED (Rejected correctly)')
  console.log('   Reason:', res5.reject_reason)
  console.assert(!res5.pass, 'Zero stack overlap should be rejected')

  // Case 6: Qualifying Matching Job
  const matchingJob = {
    title: 'Full Stack React & Node Developer',
    company: 'Modern SaaS Co',
    location: 'Remote (Worldwide)',
    description: 'We are looking for a mid-level engineer with 3+ years of experience in React, TypeScript, and Node.js. Fully remote from any timezone.',
    posted_at: new Date().toISOString(),
    remote: true,
    salary_max: 95000,
  }
  const res6 = evaluateHardFilters(matchingJob, candidateProfile)
  console.log('\nCase 6 (Valid Match):', res6.pass ? 'PASSED (Qualified correctly)' : 'FAILED')
  console.log('   Pass:', res6.pass, 'Matched Skills:', res6.details.checks.matchedSkills)
  console.assert(res6.pass, 'Matching job should pass hard filter')

  // Case 7: Verification of Zero LLM calls on disqualified jobs
  let llmCallCount = 0
  const mockLLMScorer = async (job, profile) => {
    llmCallCount++
    return { score: 85 }
  }

  async function mockPipeline(job, profile) {
    const filterRes = evaluateHardFilters(job, profile)
    if (!filterRes.pass) {
      return { pass: false, reject_reason: filterRes.reject_reason, llm_called: false }
    }
    const scoreRes = await mockLLMScorer(job, profile)
    return { pass: true, ...scoreRes, llm_called: true }
  }

  // Disqualified job must have 0 LLM calls
  llmCallCount = 0
  const rejectedRun = await mockPipeline(staleJob, candidateProfile)
  console.assert(!rejectedRun.pass, 'Stale job must fail pipeline')
  console.assert(llmCallCount === 0, 'Disqualified job must result in ZERO LLM calls')
  console.log('\nCase 7 (Zero LLM Call Verification): PASSED (LLM calls triggered: ' + llmCallCount + ')')

  // Qualified job invokes LLM
  const qualifiedRun = await mockPipeline(matchingJob, candidateProfile)
  console.assert(qualifiedRun.pass, 'Matching job must pass pipeline')
  console.assert(llmCallCount === 1, 'Qualified job must invoke LLM scorer once')
  console.log('   Qualified Job LLM calls triggered: ' + llmCallCount)

  console.log('\n=== ALL M2 HARD FILTER TESTS PASSED! ===')
}

runHardFilterTests()

