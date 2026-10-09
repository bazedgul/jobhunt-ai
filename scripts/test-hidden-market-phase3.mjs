/**
 * Phase 3 Test Suite - Hiring-likelihood Score + Alerts
 * Verifies the pure scoring function (recency decay, diminishing returns, empty
 * signals, weights), the alert rules (threshold crossing, jump, cooldown, dedupe),
 * and migration 013 integrity.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 3)
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { computeHiringScore, decayFactor } from '../src/services/hiddenMarket/scoring/hiringScore.js'
import { evaluateAlert } from '../src/services/hiddenMarket/scoring/alertRules.js'
import { SIGNAL_WEIGHTS, ALERT_THRESHOLD } from '../src/services/hiddenMarket/scoring/weights.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const MS_PER_DAY = 24 * 60 * 60 * 1000
const NOW = new Date('2026-10-09T12:00:00.000Z')

function daysAgo(days) {
  return new Date(NOW.getTime() - days * MS_PER_DAY).toISOString()
}

function signal(type, strength = 1, ageDays = 0) {
  return { type, strength, detected_at: daysAgo(ageDays), summary: `fixture ${type}` }
}

function assert(condition, message) {
  if (!condition) {
    console.error(`✗ ASSERTION FAILED: ${message}`)
    throw new Error(message)
  }
}

async function runPhase3Tests() {
  console.log('===============================================================')
  console.log('   HIDDEN JOB MARKET ENGINE - PHASE 3 SCORING TEST SUITE        ')
  console.log('===============================================================\n')

  // --------------------------------------------------------------------------
  // TEST 1: Empty signals = 0
  // --------------------------------------------------------------------------
  console.log('--- TEST 1: Empty Signals Score Zero ---')
  const empty = computeHiringScore([], { now: NOW })
  const nullish = computeHiringScore(null, { now: NOW })
  assert(empty.score === 0 && empty.reasons.length === 0, 'Empty signals must score 0 with no reasons')
  assert(nullish.score === 0, 'Null signals must score 0')
  console.log('✓ Empty / null signal sets score exactly 0 with no reasons')

  // --------------------------------------------------------------------------
  // TEST 2: Recency decay (14-day half-life)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 2: Recency Decay (14-day half-life) ---')
  assert(Math.abs(decayFactor(14) - 0.5) < 1e-9, 'decayFactor(14d) must equal 0.5')
  assert(Math.abs(decayFactor(28) - 0.25) < 1e-9, 'decayFactor(28d) must equal 0.25')

  const fresh = computeHiringScore([signal('new_role_page', 1, 0)], { now: NOW })
  const older = computeHiringScore([signal('new_role_page', 1, 14)], { now: NOW })
  const oldest = computeHiringScore([signal('new_role_page', 1, 28)], { now: NOW })
  assert(fresh.score > older.score && older.score > oldest.score, `Older signals must score lower (${fresh.score} > ${older.score} > ${oldest.score})`)
  assert(Math.abs(older.score - 25) < 0.01, `14-day-old signal should score ~25, got ${older.score}`)
  console.log(`✓ Recency decay: fresh=${fresh.score}, 14d=${older.score}, 28d=${oldest.score}`)

  // --------------------------------------------------------------------------
  // TEST 3: Diminishing returns (same type does not scale linearly)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 3: Diminishing Returns ---')
  const one = computeHiringScore([signal('new_role_page')], { now: NOW }).score
  const two = computeHiringScore([signal('new_role_page'), signal('new_role_page')], { now: NOW }).score
  const ten = computeHiringScore(Array.from({ length: 10 }, () => signal('new_role_page')), { now: NOW }).score

  const firstIncrement = two - one
  const laterIncrement = ten - two
  assert(ten < 100, `Ten signals must stay below 100, got ${ten}`)
  assert(ten < one * 10, `Ten signals must be sublinear (${ten} < ${one * 10})`)
  assert(laterIncrement < firstIncrement, `Marginal gain must shrink (later ${laterIncrement} < first ${firstIncrement})`)
  console.log(`✓ Diminishing returns: 1=${one}, 2=${two}, 10=${ten} (increment ${firstIncrement} -> ${laterIncrement})`)

  // --------------------------------------------------------------------------
  // TEST 4: Weights drive relative strength
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 4: Signal Weights ---')
  const strong = computeHiringScore([signal('new_role_page')], { now: NOW }).score
  const weak = computeHiringScore([signal('gh_new_repo')], { now: NOW }).score
  assert(SIGNAL_WEIGHTS.new_role_page > SIGNAL_WEIGHTS.gh_new_repo, 'new_role_page weight must exceed gh_new_repo')
  assert(strong > weak, `Stronger-weighted signal must score higher (${strong} > ${weak})`)
  console.log(`✓ Weights applied: new_role_page=${strong} > gh_new_repo=${weak}`)

  // --------------------------------------------------------------------------
  // TEST 5: Top-3 plain-language reasons
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 5: Top-3 Reasons ---')
  const manySignals = [
    signal('new_role_page', 1, 0),
    signal('funding', 0.9, 1),
    signal('careers_change', 0.7, 2),
    signal('hn_mention', 0.5, 3),
    signal('gh_new_repo', 0.4, 4),
  ]
  const scored = computeHiringScore(manySignals, { now: NOW })
  assert(scored.reasons.length === 3, `Reasons must be capped at 3, got ${scored.reasons.length}`)
  assert(
    scored.reasons.every(r => typeof r.signal_type === 'string' && typeof r.weight === 'number' && typeof r.note === 'string' && r.note.length > 0),
    'Each reason must have signal_type, weight, and a plain-language note'
  )
  assert(scored.reasons[0].signal_type === 'new_role_page', 'Highest-contribution reason must be listed first')
  console.log(`✓ Reasons (top 3): ${scored.reasons.map(r => r.signal_type).join(', ')}`)
  console.log(`   e.g. "${scored.reasons[0].note}"`)

  // --------------------------------------------------------------------------
  // TEST 6: Alert on threshold crossing (first time only, no spam)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 6: Alert Threshold Crossing (no spam) ---')
  const crossing = evaluateAlert({ companyId: 'c-1', previousScore: 10, newScore: ALERT_THRESHOLD + 5, now: NOW })
  assert(crossing.alert === true && crossing.reason === 'threshold_crossed', 'Crossing threshold must alert once')

  // Already above threshold on the next run -> no repeated alert
  const repeat = evaluateAlert({ companyId: 'c-1', previousScore: ALERT_THRESHOLD + 5, newScore: ALERT_THRESHOLD + 6, now: NOW })
  assert(repeat.alert === false, 'Staying above threshold must NOT re-alert (no spam)')

  const below = evaluateAlert({ companyId: 'c-1', previousScore: 40, newScore: 42, now: NOW })
  assert(below.alert === false, 'Scores below threshold with no jump must not alert')

  // A +20 jump below the threshold is still a valid alert per spec ("ya +20 jump ho")
  const belowJump = evaluateAlert({ companyId: 'c-1', previousScore: 30, newScore: 52, now: NOW })
  assert(belowJump.alert === true && belowJump.reason === 'score_jump', 'A +20 jump alerts even below threshold')
  console.log('✓ Threshold crossing alerts once; staying high or below does not spam')

  // --------------------------------------------------------------------------
  // TEST 7: Alert on +20 jump + cooldown
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 7: Score Jump (+20) with Cooldown ---')
  const jump = evaluateAlert({
    companyId: 'c-2',
    previousScore: 70,
    newScore: 91,
    lastAlertScore: 70,
    lastAlertAt: daysAgo(5),
    now: NOW,
  })
  assert(jump.alert === true && jump.reason === 'score_jump', 'A +20 jump must alert')

  const cooldown = evaluateAlert({
    companyId: 'c-2',
    previousScore: 70,
    newScore: 91,
    lastAlertScore: 70,
    lastAlertAt: new Date(NOW.getTime() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    now: NOW,
  })
  assert(cooldown.alert === false && cooldown.reason === 'cooldown', 'Jump alerts must respect the cooldown window')
  console.log('✓ +20 jump alerts, but a recent alert suppresses repeat alerts (cooldown)')

  // --------------------------------------------------------------------------
  // TEST 8: Deterministic dedupe keys
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 8: Deterministic Dedupe Keys ---')
  const first = evaluateAlert({ companyId: 'c-3', previousScore: 5, newScore: 80, now: NOW })
  const second = evaluateAlert({ companyId: 'c-3', previousScore: 5, newScore: 80, now: NOW })
  const other = evaluateAlert({ companyId: 'c-4', previousScore: 5, newScore: 80, now: NOW })
  assert(first.dedupeKey && first.dedupeKey === second.dedupeKey, 'Same inputs must yield the same dedupe key')
  assert(first.dedupeKey !== other.dedupeKey, 'Different companies must yield different dedupe keys')
  console.log(`✓ Dedupe key deterministic and company-scoped: ${first.dedupeKey}`)

  // --------------------------------------------------------------------------
  // TEST 9: Migration 013 integrity (tables, RLS, rollback)
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 9: Migration 013 Integrity ---')
  const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '013_hiring_scores_alerts.sql')
  const sql = fs.readFileSync(migrationPath, 'utf8')
  assert(sql.includes('CREATE TABLE IF NOT EXISTS public.hiring_alerts'), 'Migration must create hiring_alerts')
  assert(sql.includes('CREATE TABLE IF NOT EXISTS public.hidden_market_settings'), 'Migration must create hidden_market_settings')
  assert(sql.includes('ENABLE ROW LEVEL SECURITY'), 'Migration must enable RLS')
  assert(sql.includes('unique_hiring_alert_dedupe'), 'Migration must enforce unique dedupe constraint')
  assert(sql.includes('Rollback Instructions'), 'Migration must document rollback')
  console.log('✓ Migration 013 defines both tables, RLS, dedupe constraint, and rollback notes')

  // --------------------------------------------------------------------------
  // TEST 10: DB-row shaped signals integrate with the pure scorer
  // --------------------------------------------------------------------------
  console.log('\n--- TEST 10: DB-row Shaped Signals Integrate ---')
  const dbRows = [
    { type: 'funding', strength: 0.85, summary: 'Series B raised', detected_at: daysAgo(2) },
    { type: 'new_role_page', strength: 0.9, summary: 'Staff Engineer', detected_at: daysAgo(0) },
    { type: 'careers_change', strength: 0.45, summary: 'Hiring banner', detected_at: daysAgo(5) },
  ]
  const integrated = computeHiringScore(dbRows, { now: NOW })
  assert(integrated.score > 0 && integrated.score <= 100, 'Integrated score must be within (0,100]')
  assert(integrated.reasons.length === 3, 'Integrated result must surface up to 3 reasons')
  console.log(`✓ DB-shaped signals scored ${integrated.score}/100 with ${integrated.reasons.length} reasons`)

  console.log('\n===============================================================')
  console.log('   ALL PHASE 3 SCORING VERIFICATION TESTS PASSED! (10/10)      ')
  console.log('===============================================================')
}

runPhase3Tests().catch(err => {
  console.error('Phase 3 test failed:', err)
  process.exit(1)
})
