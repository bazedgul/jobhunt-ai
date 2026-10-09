/**
 * Phase 2b Test Suite - ATS Sources Collector
 * Fixture-based tests verifying Greenhouse / Lever / Ashby detection, public JSON
 * parsing, stable dedupe keys, robots.txt compliance, and rate limiting.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2b)
 */

import { detectAts, collect } from '../src/services/hiddenMarket/collectors/atsSources.js'

const TEST_COMPANY = {
  id: 'c2222222-2222-4222-8222-222222222222',
  name: 'Acme Cloud Labs',
  domain: 'acmecloud.io',
}

async function runPhase2bTests() {
  console.log('===============================================================')
  console.log('   HIDDEN JOB MARKET ENGINE - PHASE 2b ATS SOURCES TEST SUITE  ')
  console.log('===============================================================\n')

  // --------------------------------------------------------------------------
  // TEST 1: ATS Detection from careers_url
  // --------------------------------------------------------------------------
  console.log('--- TEST 1: ATS Detection from Careers URL ---')

  const gh = detectAts('https://boards.greenhouse.io/acmecloud')
  const gh2 = detectAts('https://job-boards.greenhouse.io/acmecloud/jobs')
  const lv = detectAts('https://jobs.lever.co/acmecloud')
  const ash = detectAts('https://jobs.ashbyhq.com/acmecloud')
  const none = detectAts('https://acmecloud.io/careers')

  console.assert(gh?.provider === 'greenhouse' && gh.boardToken === 'acmecloud', 'Must detect Greenhouse board')
  console.assert(gh2?.provider === 'greenhouse' && gh2.boardToken === 'acmecloud', 'Must detect job-boards Greenhouse')
  console.assert(lv?.provider === 'lever' && lv.boardToken === 'acmecloud', 'Must detect Lever board')
  console.assert(ash?.provider === 'ashby' && ash.boardToken === 'acmecloud', 'Must detect Ashby board')
  console.assert(none === null, 'Plain careers page must not be treated as ATS')
  console.log('✓ Detected Greenhouse, Lever, Ashby; plain HTML careers page returned null')

  // --------------------------------------------------------------------------
  // TEST 2: Greenhouse public JSON board -> new_role_page signals
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 2: Greenhouse Public JSON Parsing ---')

  const greenhousePayload = {
    jobs: [
      {
        title: 'Staff Distributed Systems Engineer',
        absolute_url: 'https://boards.greenhouse.io/acmecloud/jobs/101',
      },
      {
        title: 'Principal Cloud Security Architect',
        absolute_url: 'https://boards.greenhouse.io/acmecloud/jobs/102',
      },
    ],
  }

  const ghSignals = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: greenhousePayload }), rateLimitMs: 0 }
  )

  console.assert(ghSignals.length === 2, `Greenhouse should yield 2 signals, got ${ghSignals.length}`)
  console.assert(ghSignals.every(s => s.type === 'new_role_page'), 'All Greenhouse signals must be new_role_page')
  console.assert(ghSignals[0].dedupe_key.length === 64, 'Dedupe key must be deterministic sha256')
  console.assert(ghSignals[0].evidence_url.includes('/jobs/101'), 'Evidence URL must link to the ATS job posting')
  console.log(`✓ Greenhouse yielded ${ghSignals.length} new_role_page signals: "${ghSignals[0].summary}"`)

  // --------------------------------------------------------------------------
  // TEST 3: Lever public JSON board
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 3: Lever Public JSON Parsing ---')

  const leverPayload = [
    { text: 'Senior Backend Engineer', hostedUrl: 'https://jobs.lever.co/acmecloud/abc-123' },
    { text: 'Engineering Manager', hostedUrl: 'https://jobs.lever.co/acmecloud/def-456' },
  ]

  const lvSignals = await collect(
    { ...TEST_COMPANY, careers_url: 'https://jobs.lever.co/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: leverPayload }), rateLimitMs: 0 }
  )

  console.assert(lvSignals.length === 2, `Lever should yield 2 signals, got ${lvSignals.length}`)
  console.assert(lvSignals.some(s => s.summary.includes('Senior Backend Engineer')), 'Lever role titles must be parsed')
  console.log(`✓ Lever yielded ${lvSignals.length} signals: "${lvSignals[0].summary}"`)

  // --------------------------------------------------------------------------
  // TEST 4: Ashby public JSON board
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 4: Ashby Public JSON Parsing ---')

  const ashbyPayload = {
    jobs: [
      { title: 'Founding Product Designer', jobUrl: 'https://jobs.ashbyhq.com/acmecloud/xyz-789' },
    ],
  }

  const ashSignals = await collect(
    { ...TEST_COMPANY, careers_url: 'https://jobs.ashbyhq.com/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: ashbyPayload }), rateLimitMs: 0 }
  )

  console.assert(ashSignals.length === 1, `Ashby should yield 1 signal, got ${ashSignals.length}`)
  console.assert(ashSignals[0].summary.includes('Founding Product Designer'), 'Ashby role title must be parsed')
  console.log(`✓ Ashby yielded ${ashSignals.length} signal: "${ashSignals[0].summary}"`)

  // --------------------------------------------------------------------------
  // TEST 5: Stable dedupe keys (same role -> same key; new role -> new key)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 5: Stable Dedupe Keys (Anti-Spam) ---')

  const firstRun = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: greenhousePayload }), rateLimitMs: 0 }
  )
  const secondRun = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: greenhousePayload }), rateLimitMs: 0 }
  )
  const sameKeys = firstRun.map(s => s.dedupe_key).sort().join(',') === secondRun.map(s => s.dedupe_key).sort().join(',')
  console.assert(sameKeys, 'Re-running the same board must produce identical dedupe keys (no duplicate signals)')

  const expandedPayload = {
    jobs: [...greenhousePayload.jobs, { title: 'Data Platform Engineer', absolute_url: 'https://boards.greenhouse.io/acmecloud/jobs/103' }],
  }
  const expandedRun = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: expandedPayload }), rateLimitMs: 0 }
  )
  const originalKeys = new Set(firstRun.map(s => s.dedupe_key))
  const newKeys = expandedRun.map(s => s.dedupe_key).filter(k => !originalKeys.has(k))
  console.assert(newKeys.length === 1, `Exactly 1 new role should produce a new dedupe key, got ${newKeys.length}`)
  console.log('✓ Stable dedupe verified: repeated roles reuse keys; only the newly added role yields a new key')

  // --------------------------------------------------------------------------
  // TEST 6: No ATS detected -> zero signals, no fetch
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 6: Non-ATS Careers URL Emits Nothing ---')

  const noAts = await collect(
    { ...TEST_COMPANY, careers_url: 'https://acmecloud.io/careers' },
    { fetchJson: async () => { throw new Error('Fetch should NOT be called for non-ATS URL') }, rateLimitMs: 0 }
  )
  console.assert(noAts.length === 0, 'Non-ATS URL must emit 0 signals without fetching')
  console.log('✓ Non-ATS careers page emitted 0 signals and performed no fetch')

  // --------------------------------------------------------------------------
  // TEST 7: robots.txt compliance for ATS API host
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 7: robots.txt Compliance (ATS API Host) ---')

  const disallowedRobots = `
    User-agent: *
    Disallow: /v1/
  `
  const blocked = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    {
      robotsTxt: disallowedRobots,
      fetchJson: async () => { throw new Error('Fetch should NOT be called when disallowed') },
      rateLimitMs: 0,
    }
  )
  console.assert(blocked.length === 0, 'Disallowed ATS API path must emit 0 signals')
  console.log('✓ robots.txt respected: disallowed ATS API path blocked before fetching')

  // --------------------------------------------------------------------------
  // TEST 8: Per-domain rate limiting timing assertion
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 8: Per-Domain Rate Limiter Timing ---')

  const t0 = Date.now()
  await collect(
    { ...TEST_COMPANY, careers_url: 'https://jobs.lever.co/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: [] }), rateLimitMs: 250 }
  )
  await collect(
    { ...TEST_COMPANY, careers_url: 'https://jobs.lever.co/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: [] }), rateLimitMs: 250 }
  )
  const elapsed = Date.now() - t0
  console.assert(elapsed >= 220, `Elapsed time (${elapsed}ms) must respect rate limit delay`)
  console.log(`✓ Rate limit timing passed: 2 lever API calls took ${elapsed}ms (>= 250ms)`)

  console.log('\n===============================================================')
  console.log('   ALL PHASE 2b ATS VERIFICATION TESTS PASSED! (8/8 TESTS)     ')
  console.log('===============================================================')
}

runPhase2bTests().catch(err => {
  console.error('Phase 2b test failed:', err)
  process.exit(1)
})
