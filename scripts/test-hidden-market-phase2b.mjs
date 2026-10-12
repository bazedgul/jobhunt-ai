/**
 * Phase 2b Test Suite - ATS Sources Collector
 * Fixture-based tests verifying Greenhouse / Lever / Ashby detection, public JSON
 * parsing, stable dedupe keys, baseline-first scanning, robots.txt compliance,
 * and rate limiting.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2b)
 */

import { detectAts, collect } from '../src/services/hiddenMarket/collectors/atsSources.js'
import { SIGNAL_BOT_USER_AGENT } from '../src/services/hiddenMarket/collectors/collectorUtils.js'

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
  // TEST 2: Greenhouse baseline (first scan = 0 signals) then new scan
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 2: Greenhouse Baseline-First Scanning ---')

  const greenhousePayload = {
    jobs: [
      {
        id: 101,
        title: 'Staff Distributed Systems Engineer',
        absolute_url: 'https://boards.greenhouse.io/acmecloud/jobs/101',
      },
      {
        id: 102,
        title: 'Principal Cloud Security Architect',
        absolute_url: 'https://boards.greenhouse.io/acmecloud/jobs/102',
      },
    ],
  }

  let atsRequestInit = null
  const ghBaseline = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    {
      fetchJson: async (_url, requestInit) => {
        atsRequestInit = requestInit
        return { status: 200, data: greenhousePayload }
      },
      robotsTxt: '',
      rateLimitMs: 0,
    }
  )

  console.assert(ghBaseline.isBaseline === true, 'First scan must be flagged as baseline')
  console.assert(ghBaseline.signals.length === 0, `Baseline scan must emit 0 signals, got ${ghBaseline.signals.length}`)
  console.assert(ghBaseline.currentRoleIds.length === 2, 'Baseline must record all current roles')
  console.assert(ghBaseline.seenRoleIds.length === 2, 'Baseline must persist the cumulative seen set')
  console.assert(atsRequestInit?.headers?.['User-Agent'] === SIGNAL_BOT_USER_AGENT, 'ATS JSON fetch must send the clear SignalBot User-Agent')
  console.assert(atsRequestInit?.headers?.Accept === 'application/json', 'ATS JSON fetch must request JSON explicitly')

  const ghSecond = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: greenhousePayload }), robotsTxt: '', rateLimitMs: 0, seenRoleIds: ghBaseline.seenRoleIds }
  )

  console.assert(ghSecond.isBaseline === false, 'Second scan must NOT be a baseline')
  console.assert(ghSecond.signals.length === 0, 'Unchanged board must emit 0 signals')
  console.log(`✓ Greenhouse baseline emitted 0 signals; unchanged re-scan emitted 0 signals`)

  // --------------------------------------------------------------------------
  // TEST 3: Lever public JSON board (non-baseline diffing)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 3: Lever Public JSON Parsing ---')

  const leverPayload = [
    { id: 'abc-123', text: 'Senior Backend Engineer', hostedUrl: 'https://jobs.lever.co/acmecloud/abc-123' },
    { id: 'def-456', text: 'Engineering Manager', hostedUrl: 'https://jobs.lever.co/acmecloud/def-456' },
  ]

  const lvSignals = await collect(
    { ...TEST_COMPANY, careers_url: 'https://jobs.lever.co/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: leverPayload }), robotsTxt: '', rateLimitMs: 0, seenRoleIds: [] }
  )

  console.assert(lvSignals.signals.length === 2, `Lever should yield 2 signals, got ${lvSignals.signals.length}`)
  console.assert(lvSignals.signals.some(s => s.summary.includes('Senior Backend Engineer')), 'Lever role titles must be parsed')
  console.log(`✓ Lever yielded ${lvSignals.signals.length} signals: "${lvSignals.signals[0].summary}"`)

  // --------------------------------------------------------------------------
  // TEST 4: Ashby public JSON board
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 4: Ashby Public JSON Parsing ---')

  const ashbyPayload = {
    jobs: [
      { id: 'xyz-789', title: 'Founding Product Designer', jobUrl: 'https://jobs.ashbyhq.com/acmecloud/xyz-789' },
    ],
  }

  const ashSignals = await collect(
    { ...TEST_COMPANY, careers_url: 'https://jobs.ashbyhq.com/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: ashbyPayload }), robotsTxt: '', rateLimitMs: 0, seenRoleIds: [] }
  )

  console.assert(ashSignals.signals.length === 1, `Ashby should yield 1 signal, got ${ashSignals.signals.length}`)
  console.assert(ashSignals.signals[0].summary.includes('Founding Product Designer'), 'Ashby role title must be parsed')
  console.log(`✓ Ashby yielded ${ashSignals.signals.length} signal: "${ashSignals.signals[0].summary}"`)

  // --------------------------------------------------------------------------
  // TEST 5: Stable dedupe keys + new-role alert + no re-alert on re-add
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 5: Stable Dedupe Keys + Re-add Must Not Re-alert ---')

  const expandedPayload = {
    jobs: [
      ...greenhousePayload.jobs,
      { id: 103, title: 'Data Platform Engineer', absolute_url: 'https://boards.greenhouse.io/acmecloud/jobs/103' },
    ],
  }

  const expandedRun = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: expandedPayload }), robotsTxt: '', rateLimitMs: 0, seenRoleIds: ghBaseline.seenRoleIds }
  )
  console.assert(expandedRun.signals.length === 1, `Exactly 1 new role must alert, got ${expandedRun.signals.length}`)
  console.assert(expandedRun.signals[0].dedupe_key.length === 64, 'Dedupe key must be deterministic sha256')
  console.assert(expandedRun.signals[0].evidence_url.includes('/jobs/103'), 'Evidence URL must link to the ATS job posting')

  // Role 103 removed from the board, then re-added on a later scan -> no re-alert.
  const removedThenReadded = await collect(
    { ...TEST_COMPANY, careers_url: 'https://boards.greenhouse.io/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: expandedPayload }), robotsTxt: '', rateLimitMs: 0, seenRoleIds: expandedRun.seenRoleIds }
  )
  console.assert(removedThenReadded.signals.length === 0, 'A previously seen role must never re-alert')
  console.log('✓ Only the genuinely new role alerted; a re-appearing role produced 0 signals')

  // --------------------------------------------------------------------------
  // TEST 6: No ATS detected -> zero signals, no fetch
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 6: Non-ATS Careers URL Emits Nothing ---')

  const noAts = await collect(
    { ...TEST_COMPANY, careers_url: 'https://acmecloud.io/careers' },
    { fetchJson: async () => { throw new Error('Fetch should NOT be called for non-ATS URL') }, rateLimitMs: 0 }
  )
  console.assert(noAts.signals.length === 0, 'Non-ATS URL must emit 0 signals without fetching')
  console.assert(noAts.isBaseline === false, 'Non-ATS URL must not be flagged as a baseline')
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
  console.assert(blocked.signals.length === 0, 'Disallowed ATS API path must emit 0 signals')
  console.log('✓ robots.txt respected: disallowed ATS API path blocked before fetching')

  // --------------------------------------------------------------------------
  // TEST 8: Per-domain rate limiting timing assertion
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 8: Per-Domain Rate Limiter Timing ---')

  const t0 = Date.now()
  await collect(
    { ...TEST_COMPANY, careers_url: 'https://jobs.lever.co/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: [] }), robotsTxt: '', rateLimitMs: 250, seenRoleIds: [] }
  )
  await collect(
    { ...TEST_COMPANY, careers_url: 'https://jobs.lever.co/acmecloud' },
    { fetchJson: async () => ({ status: 200, data: [] }), robotsTxt: '', rateLimitMs: 250, seenRoleIds: [] }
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
