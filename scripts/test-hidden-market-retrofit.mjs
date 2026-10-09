/**
 * Hidden Job Market - Spec-sync retrofit tests (Commit 1)
 * Spec Reference: docs/01-hidden-job-market-engine.md (4.3 B/E/I, 4.4, Phase 3)
 *
 * Covers:
 *  1. Migration 016 shape (ownership triggers, role-history table, signals
 *     provenance columns, alert feedback column, rollback notes).
 *  2. Ownership integrity: a user cannot attach a record to another user's
 *     company_id / connection_id.
 *  3. runHelpers mappings (source_type, provenance, history rows).
 *  4. Score-history-derived alert transitions.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import {
  deriveSourceType,
  toIsoOrNull,
  buildSignalRow,
  buildScoreHistoryRow,
  latestHistoryScore,
  dedupeKeysOf,
  SOURCE_TYPE_BY_SIGNAL,
} from '../src/services/hiddenMarket/scoring/runHelpers.js'
import { MODEL_VERSION } from '../src/services/hiddenMarket/scoring/weights.js'
import { evaluateAlert } from '../src/services/hiddenMarket/scoring/alertRules.js'
import { computeHiringScore } from '../src/services/hiddenMarket/scoring/hiringScore.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

let passed = 0
let failed = 0
function assert(cond, msg) {
  if (cond) {
    passed++
  } else {
    failed++
    console.error(`  ✗ ASSERTION FAILED: ${msg}`)
  }
}

function section(name) {
  console.log(`\n${name}`)
}

// ---------------------------------------------------------------------------
section('1. Migration 016 shape')
// ---------------------------------------------------------------------------
const migration = fs.readFileSync(
  path.join(ROOT, 'supabase', 'migrations', '016_score_history_ownership.sql'),
  'utf8'
)

assert(/CREATE OR REPLACE FUNCTION public\.assert_company_ownership/.test(migration), 'defines assert_company_ownership function')
assert(/CREATE OR REPLACE FUNCTION public\.assert_warm_intro_ownership/.test(migration), 'defines assert_warm_intro_ownership function')
assert(/SECURITY DEFINER/.test(migration), 'ownership functions are SECURITY DEFINER')
assert(/ERRCODE = '42501'/.test(migration), 'ownership violation raises 42501')

for (const table of [
  'company_signals',
  'hiring_scores',
  'careers_snapshots',
  'hiring_alerts',
  'hiring_manager_candidates',
  'ats_role_snapshots',
  'hiring_score_history',
]) {
  assert(
    new RegExp(`ON public\\.${table}\\s+FOR EACH ROW EXECUTE FUNCTION public\\.assert_company_ownership`).test(migration),
    `company ownership trigger attached to ${table}`
  )
}
assert(/ON public\.warm_intros\s+FOR EACH ROW EXECUTE FUNCTION public\.assert_warm_intro_ownership/.test(migration), 'warm_intros ownership trigger attached')

assert(/CREATE TABLE IF NOT EXISTS public\.hiring_score_history/.test(migration), 'creates hiring_score_history table')
assert(/model_version TEXT/.test(migration), 'hiring_score_history stores model_version')
assert(/ENABLE ROW LEVEL SECURITY/.test(migration), 'history table has RLS enabled')
assert(/hiring_score_history FOR SELECT\s+USING \(auth\.uid\(\) = user_id\)/.test(migration), 'history SELECT policy is user scoped')

for (const col of ['source_type', 'source_published_at', 'first_seen_at', 'last_seen_at', 'collector_metadata']) {
  assert(new RegExp(`ADD COLUMN IF NOT EXISTS ${col}`).test(migration), `company_signals adds ${col}`)
}

assert(/hiring_alerts\s+ADD COLUMN IF NOT EXISTS feedback TEXT/.test(migration), 'hiring_alerts adds feedback column')
assert(/feedback IN \('useful', 'not_useful'\)/.test(migration), 'feedback constraint allows useful/not_useful/null')
assert(/ADD COLUMN IF NOT EXISTS model_version TEXT/.test(migration), 'hiring_scores adds model_version')
assert(/Rollback Instructions:/.test(migration), 'migration documents rollback')
assert(/DROP TRIGGER IF EXISTS trg_company_signals_ownership/.test(migration), 'rollback drops ownership triggers')

// ---------------------------------------------------------------------------
section('2. Ownership integrity (simulated trigger)')
// ---------------------------------------------------------------------------
class OwnershipDb {
  constructor() {
    this.companies = new Map()
    this.connections = new Map()
    this.rows = { company_signals: [], hiring_score_history: [], hiring_scores: [], hiring_alerts: [], warm_intros: [] }
  }
  addCompany(id, user_id) { this.companies.set(id, { id, user_id }) }
  addConnection(id, user_id) { this.connections.set(id, { id, user_id }) }
  _assertOwnership(table, row) {
    if (row.company_id !== undefined && row.company_id !== null) {
      const c = this.companies.get(row.company_id)
      if (!c || c.user_id !== row.user_id) {
        throw new Error('Ownership violation: company_id does not belong to user')
      }
    }
    if (table === 'warm_intros' && row.connection_id !== undefined && row.connection_id !== null) {
      const n = this.connections.get(row.connection_id)
      if (!n || n.user_id !== row.user_id) {
        throw new Error('Ownership violation: connection_id does not belong to user')
      }
    }
  }
  insert(table, row) {
    this._assertOwnership(table, row)
    this.rows[table].push(row)
    return row
  }
}

const db = new OwnershipDb()
db.addCompany('comp-A', 'user-A')
db.addCompany('comp-B', 'user-B')
db.addConnection('conn-A', 'user-A')

let threw = false
try {
  db.insert('company_signals', { user_id: 'user-B', company_id: 'comp-A', type: 'funding' })
} catch {
  threw = true
}
assert(threw, 'user B cannot insert a signal against user A company_id')

threw = false
try {
  db.insert('company_signals', { user_id: 'user-A', company_id: 'comp-A', type: 'funding' })
} catch {
  threw = true
}
assert(!threw, 'user A can insert a signal against own company_id')
assert(db.rows.company_signals.length === 1, 'owned signal persisted')

threw = false
try {
  db.insert('hiring_score_history', { user_id: 'user-B', company_id: 'comp-A', score: 10 })
} catch {
  threw = true
}
assert(threw, 'user B cannot write score history for user A company')

threw = false
try {
  db.insert('warm_intros', { user_id: 'user-B', company_id: 'comp-B', connection_id: 'conn-A' })
} catch {
  threw = true
}
assert(threw, 'user B cannot attach user A connection_id to a warm intro')

threw = false
try {
  db.insert('warm_intros', { user_id: 'user-A', company_id: 'comp-A', connection_id: 'conn-A' })
} catch {
  threw = true
}
assert(!threw, 'user A can create warm intro with own company + connection')

// ---------------------------------------------------------------------------
section('3. runHelpers mappings')
// ---------------------------------------------------------------------------
assert(MODEL_VERSION === 'hidden-market-score-v1', 'MODEL_VERSION exported')
assert(deriveSourceType({ type: 'new_role_page' }) === 'ats', 'new_role_page -> ats')
assert(deriveSourceType({ type: 'gh_new_repo' }) === 'github', 'gh_new_repo -> github')
assert(deriveSourceType({ type: 'hn_mention' }) === 'hn', 'hn_mention -> hn')
assert(deriveSourceType({ type: 'funding' }) === 'news_rss', 'funding -> news_rss')
assert(deriveSourceType({ type: 'whatever', source_type: 'custom' }) === 'custom', 'explicit source_type wins')
assert(deriveSourceType({ type: 'unknown_type' }) === 'unknown', 'unknown type -> unknown')
assert(SOURCE_TYPE_BY_SIGNAL.careers_change === 'careers', 'careers_change mapping')

assert(toIsoOrNull(null) === null, 'null timestamp -> null')
assert(toIsoOrNull('not-a-date') === null, 'invalid timestamp -> null')
assert(toIsoOrNull('2024-01-01T00:00:00.000Z') === '2024-01-01T00:00:00.000Z', 'valid timestamp passes through')

const company = { id: 'comp-A', user_id: 'user-A' }
const now = '2024-06-01T12:00:00.000Z'
const row = buildSignalRow(company, {
  type: 'new_role_page',
  strength: 0.9,
  summary: 'New position',
  evidence_url: 'https://example.com/job',
  dedupe_key: 'k1',
  detected_at: null,
}, now)

assert(row.company_id === 'comp-A' && row.user_id === 'user-A', 'signal row is user scoped')
assert(row.source_type === 'ats', 'signal row derives source_type')
assert(row.source_published_at === null, 'missing published date -> null (safe)')
assert(row.first_seen_at === now && row.last_seen_at === now, 'first/last seen set to run time')
assert(row.detected_at === now, 'missing detected_at falls back to run time')
assert(row.collector_metadata && row.collector_metadata.collector === 'ats', 'default collector_metadata populated')

const newsRow = buildSignalRow(company, {
  type: 'funding',
  strength: 0.85,
  summary: 'Raised series B',
  dedupe_key: 'k2',
  source_type: 'news_rss',
  source_published_at: '2024-05-30T00:00:00.000Z',
  collector_metadata: { collector: 'news_rss', feed: 'google_news_rss' },
}, now)
assert(newsRow.source_published_at === '2024-05-30T00:00:00.000Z', 'explicit source_published_at preserved')
assert(newsRow.collector_metadata.feed === 'google_news_rss', 'explicit collector_metadata preserved')

const historyRow = buildScoreHistoryRow(company, { score: 42.5, reasons: [{ signal_type: 'funding' }] }, now)
assert(historyRow.company_id === 'comp-A' && historyRow.user_id === 'user-A', 'history row user scoped')
assert(historyRow.score === 42.5, 'history row stores score')
assert(historyRow.model_version === MODEL_VERSION, 'history row stores model version')
assert(historyRow.computed_at === now, 'history row stores computed_at')

assert(JSON.stringify(dedupeKeysOf([{ dedupe_key: 'a' }, { dedupe_key: '' }, {}])) === '["a"]', 'dedupeKeysOf filters blanks')

// ---------------------------------------------------------------------------
section('4. Score-history-derived alert transitions')
// ---------------------------------------------------------------------------
const history = [
  { score: 30, computed_at: '2024-05-01T00:00:00.000Z' },
  { score: 50, computed_at: '2024-05-10T00:00:00.000Z' },
  { score: 65, computed_at: '2024-05-20T00:00:00.000Z' },
]
assert(latestHistoryScore([]) === null, 'empty history -> null previous score')
assert(latestHistoryScore(history) === 65, 'latest history score is newest')
assert(latestHistoryScore(history, '2024-05-15T00:00:00.000Z') === 50, 'previous score respects cutoff')
assert(latestHistoryScore(history, '2024-05-01T00:00:00.000Z') === null, 'no row strictly before first -> null')

const prev = latestHistoryScore(history, '2024-05-16T00:00:00.000Z')
assert(prev === 50, 'cutoff picks the pre-crossing history score')
const crossed = evaluateAlert({ companyId: 'comp-A', previousScore: prev, newScore: 72, now: '2024-05-25T00:00:00.000Z' })
assert(crossed.alert === true && crossed.reason === 'threshold_crossed', 'history-derived crossing fires alert')

const jump = evaluateAlert({
  companyId: 'comp-A',
  previousScore: 60,
  newScore: 85,
  lastAlertScore: 60,
  lastAlertAt: '2024-05-01T00:00:00.000Z',
  now: '2024-05-25T00:00:00.000Z',
})
assert(jump.alert === true && jump.reason === 'score_jump', 'jump vs last alerted score fires alert')

const noJump = evaluateAlert({ companyId: 'comp-A', previousScore: 60, newScore: 62, now: '2024-05-25T00:00:00.000Z' })
assert(noJump.alert === false, 'small delta below threshold does not alert')

// Sanity: richer provenance still scores via the same formula inputs.
const scored = computeHiringScore([
  { type: 'new_role_page', strength: 0.9, detected_at: '2024-06-01T00:00:00.000Z' },
  { type: 'funding', strength: 0.85, detected_at: '2024-05-30T00:00:00.000Z' },
], { now: '2024-06-01T12:00:00.000Z' })
assert(scored.score > 0 && scored.reasons.length === 2, 'computeHiringScore still works with provenance signals')

// ---------------------------------------------------------------------------
console.log(`\n${'='.repeat(60)}`)
console.log(`Retrofit (Commit 1) tests: ${passed} passed, ${failed} failed`)
console.log('='.repeat(60))
process.exit(failed === 0 ? 0 : 1)
