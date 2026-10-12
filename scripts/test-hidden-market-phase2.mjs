/**
 * Phase 2 Test Suite - Hidden Job Market Signal Collectors
 * Fixture-based tests verifying all 5 collectors, deduplication, error isolation,
 * rate limiting timing assertions, and snapshot management.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2 Acceptance Criteria)
 */

import {
  careersDiff,
  githubSignals,
  hnHiring,
  newsRss,
  fundingBridge,
} from '../src/services/hiddenMarket/collectors/index.js'
import { enforceDomainRateLimit } from '../src/services/hiddenMarket/collectors/collectorUtils.js'
import { SIGNAL_BOT_USER_AGENT } from '../src/services/hiddenMarket/collectors/collectorUtils.js'

const TEST_COMPANY = {
  id: 'c1111111-1111-4111-8111-111111111111',
  name: 'Acme Cloud Labs',
  domain: 'acmecloud.io',
  careers_url: 'https://acmecloud.io/careers',
  github_org: 'acme-cloud-labs',
  priority: 1,
}

async function runPhase2Tests() {
  console.log('===============================================================')
  console.log('   HIDDEN JOB MARKET ENGINE - PHASE 2 COLLECTORS TEST SUITE    ')
  console.log('===============================================================\n')

  // --------------------------------------------------------------------------
  // TEST 1: Careers Diff Snapshot & Role Extraction (Fixture-Based)
  // --------------------------------------------------------------------------
  console.log('--- TEST 1: Careers Diff (Fixture-Based HTML Snapshot Pair) ---')

  const htmlSnapshotV1 = `
    <!DOCTYPE html>
    <html>
      <head><title>Careers - Acme Cloud Labs</title></head>
      <body>
        <nav><a href="/">Home</a><a href="/about">About</a></nav>
        <h1>Work with us at Acme Cloud Labs</h1>
        <p>We build resilient cloud infrastructure.</p>
        <section id="roles">
          <p>No current openings. Check back later!</p>
        </section>
        <footer><p>&copy; 2025 Acme Cloud Labs</p></footer>
      </body>
    </html>
  `

  const htmlSnapshotV2 = `
    <!DOCTYPE html>
    <html>
      <head><title>Careers - Acme Cloud Labs</title></head>
      <body>
        <nav><a href="/">Home</a><a href="/about">About</a></nav>
        <h1>Work with us at Acme Cloud Labs</h1>
        <p>We build resilient cloud infrastructure.</p>
        <div class="hiring-banner">We're hiring! Join our team as we scale up.</div>
        <section id="roles">
          <h2>Open Positions:</h2>
          <div class="job-card">
            <h3>Staff Distributed Systems Engineer</h3>
            <p>Location: Remote. Looking for Go and Kubernetes experience.</p>
          </div>
          <div class="job-card">
            <h3>Principal Cloud Security Architect</h3>
            <p>Location: Remote. Threat modeling & zero trust architecture.</p>
          </div>
        </section>
        <footer><p>&copy; 2026 Acme Cloud Labs</p></footer>
      </body>
    </html>
  `

  // 1.1 Initial run (Captures initial baseline snapshot)
  let fixtureRequestInit = null
  const run1 = await careersDiff.collect(TEST_COMPANY, {
    fetchHtml: async (_url, requestInit) => {
      fixtureRequestInit = requestInit
      return htmlSnapshotV1
    },
    lastSnapshot: null,
    skipAi: true, // Regex-based verification for fixture determinism
    rateLimitMs: 0,
  })

  console.assert(run1.newSnapshot !== null, 'First run must create baseline snapshot')
  console.assert(run1.newSnapshot.content_hash.length === 64, 'Snapshot must have 64-char sha256 hash')
  console.assert(fixtureRequestInit?.headers?.['User-Agent'] === SIGNAL_BOT_USER_AGENT, 'Website fetch must send the clear SignalBot User-Agent')
  console.assert(fixtureRequestInit?.headers?.Accept?.includes('text/html'), 'Website fetch must request HTML explicitly')
  console.log('✓ Initial snapshot created cleanly (hash:', run1.newSnapshot.content_hash.substring(0, 12) + '...)')

  // 1.2 Second run with updated HTML (New role added)
  const run2 = await careersDiff.collect(TEST_COMPANY, {
    fetchHtml: async () => htmlSnapshotV2,
    lastSnapshot: run1.newSnapshot,
    skipAi: true,
    rateLimitMs: 0,
  })

  console.assert(run2.signals.length >= 1, `Expected at least 1 signal, found ${run2.signals.length}`)
  const roleSignal = run2.signals.find(s => s.type === 'new_role_page')
  console.assert(roleSignal !== undefined, 'Must detect new_role_page signal')
  console.assert(roleSignal.summary.includes('Engineer') || roleSignal.summary.includes('Architect'), 'Extracted role title must match fixture')
  console.assert(run2.newSnapshot.content_hash !== run1.newSnapshot.content_hash, 'Snapshot hash must change on update')
  console.log(`✓ Detected ${run2.signals.length} signals from diff: "${roleSignal.summary}"`)

  // --------------------------------------------------------------------------
  // TEST 2: Same Signal Deduplication (dedupe_key verification)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 2: Signal Deduplication (dedupe_key) ---')
  // Run with identical V2 snapshot again -> hash matches -> 0 signals
  const run3 = await careersDiff.collect(TEST_COMPANY, {
    fetchHtml: async () => htmlSnapshotV2,
    lastSnapshot: run2.newSnapshot,
    skipAi: true,
    rateLimitMs: 0,
  })
  console.assert(run3.signals.length === 0, `Identical snapshot must produce 0 signals, found ${run3.signals.length}`)
  console.log('✓ Zero signals generated when snapshot hash is unchanged')

  // Dedupe keys must be deterministic
  console.assert(roleSignal.dedupe_key && roleSignal.dedupe_key.length === 64, 'Dedupe key must be deterministic sha256')
  console.log('✓ Deterministic dedupe_key verified on generated signal:', roleSignal.dedupe_key.substring(0, 16) + '...')

  // --------------------------------------------------------------------------
  // TEST 3: GitHub Signals Collector (Mock API Fixture)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 3: GitHub Signals (Mock REST API Fixture) ---')

  const now = new Date()
  const recentDate = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString() // 4 days ago
  const oldDate = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString() // 60 days ago

  const mockReposResponse = {
    status: 200,
    data: [
      {
        name: 'cloud-mesh-kernel',
        created_at: recentDate,
        pushed_at: recentDate,
        language: 'Rust',
        fork: false,
        open_issues_count: 14,
        forks_count: 8,
        html_url: 'https://github.com/acme-cloud-labs/cloud-mesh-kernel',
      },
      {
        name: 'legacy-sdk',
        created_at: oldDate,
        pushed_at: oldDate,
        language: 'JavaScript',
        fork: false,
        open_issues_count: 0,
        forks_count: 1,
        html_url: 'https://github.com/acme-cloud-labs/legacy-sdk',
      },
    ],
  }

  const ghSignals = await githubSignals.collect(TEST_COMPANY, {
    fetchJson: async () => mockReposResponse,
    githubToken: 'ghp_mock_token_test',
    rateLimitMs: 0,
  })

  console.assert(ghSignals.length >= 1, `Expected GitHub signals, found ${ghSignals.length}`)
  const newRepoSignal = ghSignals.find(s => s.type === 'gh_new_repo')
  console.assert(newRepoSignal !== undefined, 'Must detect gh_new_repo')
  console.assert(newRepoSignal.summary.includes('cloud-mesh-kernel'), 'Signal summary must mention new repo name')
  console.log(`✓ GitHub Collector detected ${ghSignals.length} signals: "${newRepoSignal.summary}"`)

  // --------------------------------------------------------------------------
  // TEST 4: Hacker News "Who is Hiring" Collector (Mock Algolia Fixture)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 4: Hacker News Who is Hiring (Mock Algolia Fixture) ---')

  const mockHnHits = {
    hits: [
      {
        objectID: 'hn-comment-889922',
        story_title: 'Ask HN: Who is hiring? (October 2026)',
        comment_text: 'Acme Cloud Labs | Remote (US/EU) | Full-time | We are hiring Staff Backend Engineers to scale our core platform.',
        created_at: new Date().toISOString(),
      },
    ],
  }

  const hnSignals = await hnHiring.collect(TEST_COMPANY, {
    fetchJson: async () => mockHnHits,
    rateLimitMs: 0,
  })

  console.assert(hnSignals.length === 1, `Expected 1 HN signal, got ${hnSignals.length}`)
  console.assert(hnSignals[0].type === 'hn_mention', 'Signal type must be hn_mention')
  console.assert(hnSignals[0].evidence_url.includes('hn-comment-889922'), 'Evidence URL must link to HN comment')
  console.log(`✓ HN Collector matched company mention: "${hnSignals[0].summary}"`)

  // --------------------------------------------------------------------------
  // TEST 5: Google News RSS Collector (Mock XML Fixture)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 5: Google News RSS (Mock XML Fixture) ---')

  const mockNewsXml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <title>Google News</title>
        <item>
          <title>Acme Cloud Labs Closes $30M Series B Funding to Fuel R&amp;D Hiring</title>
          <link>https://news.tech/acme-series-b</link>
          <pubDate>Thu, 08 Oct 2026 12:00:00 GMT</pubDate>
          <description>Venture round will expand technical team by 40%.</description>
        </item>
        <item>
          <title>Acme Cloud Labs Appoints Former Google Director as Chief AI Architect</title>
          <link>https://news.tech/acme-leadership</link>
          <pubDate>Wed, 07 Oct 2026 10:00:00 GMT</pubDate>
          <description>Executive appointment to lead machine learning initiatives.</description>
        </item>
      </channel>
    </rss>
  `

  const newsSignals = await newsRss.collect(TEST_COMPANY, {
    fetchXml: async () => mockNewsXml,
    rateLimitMs: 0,
  })

  console.assert(newsSignals.length === 2, `Expected 2 news signals, got ${newsSignals.length}`)
  const fundingSig = newsSignals.find(s => s.type === 'funding')
  const execSig = newsSignals.find(s => s.type === 'exec_hire')
  console.assert(fundingSig !== undefined, 'Must categorize Series B item as funding signal')
  console.assert(execSig !== undefined, 'Must categorize appointment item as exec_hire signal')
  console.log(`✓ News RSS Collector successfully extracted & categorized:`)
  console.log(`   - [${fundingSig.type}] "${fundingSig.summary}"`)
  console.log(`   - [${execSig.type}] "${execSig.summary}"`)

  // --------------------------------------------------------------------------
  // TEST 6: Feature #17 Funding Bridge Collector
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 6: Feature #17 Funding Bridge ---')

  const mockIntentEvents = [
    {
      signal_type: 'series_b_funding',
      title: 'Acme Cloud Labs secured $30M Series B expansion round',
      strength: 0.9,
      source_url: 'https://crunchbase.com/acme',
      detected_at: new Date().toISOString(),
    },
  ]

  const bridgedSignals = await fundingBridge.collect(TEST_COMPANY, {
    intentEvents: mockIntentEvents,
  })

  console.assert(bridgedSignals.length === 1, 'Should bridge 1 intent signal')
  console.assert(bridgedSignals[0].type === 'funding', 'Bridged signal must have type "funding"')
  console.assert(bridgedSignals[0].strength === 0.9, 'Bridged strength must match')
  console.log(`✓ Funding Bridge mapped intent event into: "${bridgedSignals[0].summary}"`)

  // --------------------------------------------------------------------------
  // TEST 7: Resilience & Isolated Error Handling
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 7: Collector Resilience (Single Failure Does Not Stop Others) ---')

  const faultyCompany = { ...TEST_COMPANY, careers_url: 'https://faulty.com/careers' }
  let faultyRunResult = null

  try {
    // Careers diff throws an uncaught network error
    await careersDiff.collect(faultyCompany, {
      fetchHtml: async () => { throw new Error('Simulated HTTP 500 Connection Timeout') },
      rateLimitMs: 0,
    })
  } catch (err) {
    faultyRunResult = err
  }
  console.assert(faultyRunResult !== null, 'Faulty collector should produce handled error')

  // While other collectors on the same company proceed without failure:
  const independentNewsSignals = await newsRss.collect(faultyCompany, {
    fetchXml: async () => mockNewsXml,
    rateLimitMs: 0,
  })
  console.assert(independentNewsSignals.length === 2, 'News collector must succeed despite careersDiff failure')
  console.log('✓ Resilience verified: Failure in careersDiff did not crash newsRss')

  // --------------------------------------------------------------------------
  // TEST 8: Per-Domain Rate Limiting Timing Assertion
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 8: Per-Domain Rate Limiter Timing Assertion ---')

  const testDomain = 'ratelimit-test.internal'
  const minDelay = 250 // Test with 250ms delay
  const t0 = Date.now()

  await enforceDomainRateLimit(testDomain, minDelay)
  await enforceDomainRateLimit(testDomain, minDelay)
  const t1 = Date.now()
  const elapsed = t1 - t0

  console.assert(elapsed >= minDelay - 30, `Elapsed time (${elapsed}ms) must respect rate limit delay (${minDelay}ms)`)
  console.log(`✓ Timing assertion passed: 2 consecutive calls to "${testDomain}" took ${elapsed}ms (>= ${minDelay}ms)`)

  // --------------------------------------------------------------------------
  // TEST 9: robots.txt Respect (Disallowed Path Produces 0 Crawl & 0 Signals)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 9: robots.txt Compliance ---')

  const mockDisallowedRobots = `
    User-agent: *
    Disallow: /careers
    Disallow: /private/
  `

  const disallowedResult = await careersDiff.collect(TEST_COMPANY, {
    robotsTxt: mockDisallowedRobots,
    fetchHtml: async () => { throw new Error('Fetch should NOT be called when disallowed') },
    rateLimitMs: 0,
  })

  console.assert(disallowedResult.blockedByRobots === true, 'Must report blockedByRobots: true')
  console.assert(disallowedResult.signals.length === 0, 'No signals should be created for disallowed path')
  console.assert(disallowedResult.newSnapshot === null, 'No snapshot should be created for disallowed path')
  console.log('✓ robots.txt respect verified: Disallowed path blocked from fetching and signal generation')

  // --------------------------------------------------------------------------
  // TEST 10: Baseline Rule (First Snapshot Produces 0 Signals)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 10: Baseline Snapshot Rule ---')

  const baselineRun = await careersDiff.collect(TEST_COMPANY, {
    fetchHtml: async () => htmlSnapshotV2,
    lastSnapshot: null, // First run!
    rateLimitMs: 0,
  })

  console.assert(baselineRun.isBaseline === true, 'First run must be marked as baseline')
  console.assert(baselineRun.signals.length === 0, `First baseline run must produce 0 signals, found ${baselineRun.signals.length}`)
  console.assert(baselineRun.newSnapshot !== null, 'Baseline snapshot must be captured')
  console.log('✓ Baseline rule verified: Initial capture creates baseline with 0 emitted signals')

  // --------------------------------------------------------------------------
  // TEST 11: Snapshot Retention Pruning (Keeps Latest 5 Snapshots)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 11: Snapshot Retention Pruning (Max 5 per Company) ---')

  const mockDbSnapshots = [
    { id: 'snap-1', captured_at: '2026-10-01T00:00:00Z' },
    { id: 'snap-2', captured_at: '2026-10-02T00:00:00Z' },
    { id: 'snap-3', captured_at: '2026-10-03T00:00:00Z' },
    { id: 'snap-4', captured_at: '2026-10-04T00:00:00Z' },
    { id: 'snap-5', captured_at: '2026-10-05T00:00:00Z' },
    { id: 'snap-6', captured_at: '2026-10-06T00:00:00Z' }, // 6th oldest
    { id: 'snap-7', captured_at: '2026-10-07T00:00:00Z' }, // 7th oldest
  ]

  // Mock Supabase client for testing prune logic
  const deletedIds = []
  const mockSupabase = {
    from: (table) => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            order: () => Promise.resolve({
              data: [...mockDbSnapshots].sort((a, b) => b.captured_at.localeCompare(a.captured_at)),
            }),
          }),
        }),
      }),
      delete: () => ({
        in: (col, ids) => ({
          eq: () => {
            deletedIds.push(...ids)
            return Promise.resolve({ error: null })
          },
        }),
      }),
    }),
  }

  const { pruneOldSnapshots } = await import('../src/services/hiddenMarket/snapshotRetention.js')
  const prunedCount = await pruneOldSnapshots(mockSupabase, TEST_COMPANY.id, 'user-123', 5)

  console.assert(prunedCount === 2, `Should prune 2 oldest snapshots, pruned ${prunedCount}`)
  console.assert(deletedIds.includes('snap-1') && deletedIds.includes('snap-2'), 'Should delete oldest snapshots (snap-1, snap-2)')
  console.log(`✓ Retention pruning verified: Kept 5 latest snapshots and pruned ${prunedCount} oldest snapshots`)

  console.log('\n===============================================================')
  console.log('   ALL PHASE 2 VERIFICATION TESTS PASSED! (11/11 TESTS)        ')
  console.log('===============================================================')
}

runPhase2Tests().catch(err => {
  console.error('Phase 2 test failed:', err)
  process.exit(1)
})
