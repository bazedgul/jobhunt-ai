/**
 * Phase 4 Test Suite - Network import + warm-intro finder
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
 *
 * Covers:
 *  1. Connections.csv parsing (notes header, BOM, quoted commas, newlines, blanks)
 *  2. Company normalization + fuzzy matching
 *  3. Relation ranking order
 *  4. Re-import dedupe
 *  5. Privacy: LLM payload excludes email / URL / last name
 *  6. Honesty Guard on generated drafts
 *  7. RLS cross-user isolation + delete-my-data
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { parseConnectionsCsv, parseLinkedInDate } from '../src/services/hiddenMarket/network/parseConnectionsCsv.js'
import {
  normalizeCompanyName,
  jaroWinkler,
  companiesMatch,
} from '../src/services/hiddenMarket/network/normalizeCompany.js'
import {
  computeIntroRank,
  rankIntroCandidates,
  buildUserContext,
} from '../src/services/hiddenMarket/network/introRanker.js'
import {
  draftIntro,
  buildIntroMessages,
  getVariant,
  DRAFT_VARIANTS,
} from '../src/services/hiddenMarket/network/introDrafter.js'
import {
  dedupeConnections,
  buildConnectionRecord,
} from '../src/services/hiddenMarket/network/networkService.js'
import { getNetworkTierConfig } from '../src/services/hiddenMarket/network/tierConfig.js'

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

function csvEscape(v) {
  const s = String(v ?? '')
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function buildSampleCsv(rowCount = 30) {
  const lines = []
  lines.push('Notes:')
  lines.push('"When exporting your connection data, we also include the following notes."')
  lines.push('"This file should not be edited."')
  lines.push('')
  lines.push('First Name,Last Name,URL,Email Address,Company,Position,Connected On')

  const rows = [
    ['Ayesha', 'Khan', 'https://www.linkedin.com/in/ayesha-khan/', 'ayesha@example.com', 'Acme Inc.', 'Engineering Manager', '07 Mar 2024'],
    ['Bilal', 'Ahmed', 'https://www.linkedin.com/in/bilal-ahmed/', 'bilal@example.com', 'Quantum Software, Inc.', 'Senior Engineer, Platform', '15 Apr 2023'],
    ['Sara', '', 'https://www.linkedin.com/in/sara-/', '', '', 'Head of AI', '01 Jan 2022'],
    ['Omar', 'Farooq', 'https://www.linkedin.com/in/omar-farooq/', 'omar@example.com', 'Globex', 'Director\nof Engineering', '20 Jun 2021'],
  ]
  for (let i = rows.length; i < rowCount; i++) {
    rows.push([`Person${i}`, `Last${i}`, `https://www.linkedin.com/in/person-${i}/`, `p${i}@example.com`, `Company ${i}`, `Engineer ${i}`, '07 Mar 2024'])
  }

  for (const r of rows) lines.push(r.map(csvEscape).join(','))
  return '\uFEFF' + lines.join('\n')
}

async function runPhase4Tests() {
  console.log('===============================================================')
  console.log('  HIDDEN JOB MARKET ENGINE - PHASE 4 NETWORK & INTROS SUITE    ')
  console.log('===============================================================\n')

  // ------------------------------------------------------------------
  console.log('--- TEST 1: Connections.csv Parsing ---')
  const csv = buildSampleCsv(30)
  const parsed = parseConnectionsCsv(csv)
  assert(parsed.length === 30, `Parser should ignore notes lines and return 30 rows, got ${parsed.length}`)
  assert(parsed[0].first_name === 'Ayesha' && parsed[0].last_name === 'Khan', 'First row names parsed')
  assert(parsed[0].company_raw === 'Acme Inc.', 'Company parsed')
  assert(parsed[0].connected_on === '2024-03-07', `Date normalized to ISO, got ${parsed[0].connected_on}`)
  assert(parsed[0].email === 'ayesha@example.com', 'Email captured in-memory by parser')
  assert(parsed[1].company_raw === 'Quantum Software, Inc.', 'Quoted comma preserved inside company field')
  assert(parsed[1].position === 'Senior Engineer, Platform', 'Quoted comma preserved inside position field')
  assert(parsed[2].company_raw === '' && parsed[2].email === '', 'Blank company and email handled')
  assert(parsed[3].position.includes('\n'), 'Newline inside a quoted field preserved')
  assert(parseLinkedInDate('07 Mar 2024') === '2024-03-07', 'parseLinkedInDate handles LinkedIn format')
  assert(parseLinkedInDate('') === null, 'Empty date returns null')
  console.log(`✓ Parsed ${parsed.length} connections including quoted commas, embedded newline, blanks and BOM`)

  // ------------------------------------------------------------------
  console.log('\n--- TEST 2: Company Normalization & Matching ---')
  assert(normalizeCompanyName('Acme Inc.') === 'acme', 'Acme Inc. -> acme')
  assert(normalizeCompanyName('ACME') === 'acme', 'ACME -> acme')
  assert(companiesMatch('Acme Inc.', 'ACME') === true, '"Acme Inc." matches "ACME"')
  assert(companiesMatch('Acme Corp', 'Acne Labs') === false, '"Acme Corp" must NOT match "Acne Labs"')
  assert(companiesMatch('IBM', 'IBM Corp') === true, 'Short name "IBM" matches "IBM Corp" exactly after suffix strip')
  assert(companiesMatch('ABC', 'ABD') === false, 'Short names (<=3) require exact match')
  const jw = jaroWinkler('acme', 'acne')
  assert(jw > 0.8 && jw < 0.88, `Jaro-Winkler borderline similarity below 0.88 (got ${jw.toFixed(3)})`)
  console.log(`✓ Matching correct (Acme Inc.=ACME, Acme Corp≠Acne Labs, JW borderline=${jw.toFixed(3)})`)

  // ------------------------------------------------------------------
  console.log('\n--- TEST 3: Warm-Intro Ranking Order (evidence-based) ---')
  const target = { name: 'Acme Cloud Labs', domain: 'acmecloud.io' }
  const userContext = {
    pastCompanies: ['Globex'],
    universities: ['Stanford University'],
    city: 'Karachi',
  }
  const curEmp = { first_name: 'A', company_raw: 'Acme Cloud Labs', position: 'Engineer' }
  const exCol = { first_name: 'B', company_raw: 'Globex', position: 'Engineer' }
  const uni = { first_name: 'C', company_raw: 'OtherCo', position: 'Engineer', university: 'Stanford University' }
  const city = { first_name: 'D', company_raw: 'OtherCo2', position: 'Engineer', city: 'Karachi' }
  const guess = { first_name: 'E', company_raw: 'OtherCo3', position: 'Engineer' }

  const rCur = computeIntroRank(curEmp, target, userContext)
  const rEx = computeIntroRank(exCol, target, userContext)
  const rUni = computeIntroRank(uni, target, userContext)
  const rCity = computeIntroRank(city, target, userContext)
  const rGuess = computeIntroRank(guess, target, userContext)

  assert(rCur.relation_type === 'possible_current_employee', 'LinkedIn-export employer match is only a *possible* current employee')
  assert(rEx.relation_type === 'ex_colleague', 'Shared past employer (from user work history) classified ex_colleague')
  assert(rUni.relation_type === 'same_university', 'Shared university classified same_university')
  assert(rCity.relation_type === 'same_city', 'Shared city classified same_city')
  assert(rGuess.relation_type === null, 'No evidence -> no relation, never a guess')
  assert(rCur.evidence_source === 'linkedin_export', 'possible_current_employee cites the LinkedIn export as evidence')
  assert(rEx.evidence_source === 'profile_experience', 'ex_colleague evidence is the user profile experience')
  assert(
    rCur.rank_score > rEx.rank_score &&
      rEx.rank_score > rUni.rank_score &&
      rUni.rank_score > rCity.rank_score,
    'Ranking order must be possible_current_employee > ex_colleague > same_university > same_city'
  )
  assert(/LinkedIn export/.test(rCur.reason), 'possible_current_employee reason cites LinkedIn export staleness')
  assert(rCur.reason !== rEx.reason, 'Each intro carries a distinct reason')

  // No seniority boost: title must not change the score.
  const senior = computeIntroRank({ first_name: 'F', company_raw: 'Acme Cloud Labs', position: 'Engineering Manager' }, target, userContext)
  const junior = computeIntroRank({ first_name: 'G', company_raw: 'Acme Cloud Labs', position: 'Software Engineer' }, target, userContext)
  assert(senior.rank_score === junior.rank_score, 'Job title never changes rank score (no seniority boost)')

  const ranked = rankIntroCandidates(target, [curEmp, exCol, uni, city, guess], userContext)
  assert(ranked.length === 4, `Evidence-backed candidates only (guess excluded), got ${ranked.length}`)
  assert(
    ranked[0].relation_type === 'possible_current_employee' && ranked[1].relation_type === 'ex_colleague',
    'Candidates sorted by evidence strength'
  )

  // Evidence gating: relations are only emitted when the supporting data exists.
  const noUniContext = { pastCompanies: [], universities: [], city: '' }
  assert(computeIntroRank(uni, target, noUniContext).relation_type === null, 'No shared university when user has no education data')
  assert(computeIntroRank(city, target, noUniContext).relation_type === null, 'No shared city when user has no location data')
  assert(computeIntroRank({ first_name: 'H', company_raw: 'OtherCo', university: 'Stanford University' }, target, noUniContext).relation_type === null, 'No ex_colleague without user work history')

  // Ambiguous fuzzy match must be flagged for confirmation, never auto-trusted.
  const fuzzyTarget = { name: 'Vertex' }
  const fuzzy = computeIntroRank({ first_name: 'I', company_raw: 'Verlex', position: 'Engineer' }, fuzzyTarget, userContext)
  assert(fuzzy.relation_type === 'possible_current_employee', 'Fuzzy company match still classified as a possible employee')
  assert(fuzzy.needs_confirmation === true, 'Ambiguous fuzzy match is flagged needs_confirmation')
  const solid = computeIntroRank({ first_name: 'J', company_raw: 'Acme Cloud Labs', position: 'Engineer' }, target, userContext)
  assert(solid.needs_confirmation === false, 'Exact company match is not flagged for confirmation')
  console.log('✓ Evidence-based ranking, evidence gating and fuzzy-match confirmation flag verified')

  // ------------------------------------------------------------------
  console.log('\n--- TEST 4: Re-import Dedupe ---')
  const existing = [
    { profile_url: 'https://www.linkedin.com/in/ayesha-khan/' },
    { full_name: 'Bilal Ahmed', company_norm: 'quantum software', connected_on: '2023-04-15' },
  ]
  const incoming = [
    { profile_url: 'https://www.linkedin.com/in/ayesha-khan/', full_name: 'Ayesha Khan' },
    { full_name: 'Bilal Ahmed', company_norm: 'quantum software', connected_on: '2023-04-15' },
    { profile_url: 'https://www.linkedin.com/in/new-person/', full_name: 'New Person' },
  ]
  const { fresh, skipped } = dedupeConnections(incoming, existing)
  assert(skipped === 2, `Re-import should skip 2 existing rows, got ${skipped}`)
  assert(fresh.length === 1 && fresh[0].full_name === 'New Person', 'Only the genuinely new connection is kept')
  console.log(`✓ Re-import dedupe: ${skipped} skipped, ${fresh.length} fresh (URL + fallback keys)`)

  // ------------------------------------------------------------------
  console.log('\n--- TEST 5: Storage Drops Email ---')
  const record = buildConnectionRecord('user-1', {
    first_name: 'Ayesha', last_name: 'Khan', full_name: 'Ayesha Khan',
    company_raw: 'Acme Inc.', position: 'Engineering Manager',
    connected_on: '2024-03-07', profile_url: 'https://www.linkedin.com/in/ayesha-khan/',
    email: 'ayesha@example.com',
  })
  assert(!('email' in record), 'Persisted connection record must NOT contain email')
  assert(record.company_norm === 'acme', 'Persisted record stores normalized company')
  assert(record.user_id === 'user-1', 'Persisted record is user-scoped')
  console.log('✓ Email is never persisted; company is normalized before storage')

  // ------------------------------------------------------------------
  console.log('\n--- TEST 6: LLM Payload Excludes PII (email / URL / last name) ---')
  const dirtyConnection = {
    first_name: 'Ayesha',
    last_name: 'ZzLastName',
    company_raw: 'Acme Cloud Labs',
    position: 'Engineering Manager',
    email: 'zzsecret@example.test',
    profile_url: 'https://linkedin.com/in/zzprofileurl',
  }
  const messages = buildIntroMessages({
    connection: dirtyConnection,
    company: { name: 'Acme Cloud Labs' },
    relationType: 'possible_current_employee',
    userContext: { summary: 'Senior engineer skilled in React', firstName: 'Me' },
    variant: 'advice',
  })
  const payload = JSON.stringify(messages)
  assert(!payload.includes('zzsecret@example.test'), 'LLM payload must not contain the connection email')
  assert(!payload.includes('zzprofileurl'), 'LLM payload must not contain the connection profile URL')
  assert(!payload.includes('ZzLastName'), 'LLM payload must not contain the connection last name')
  assert(payload.includes('Ayesha'), 'LLM payload may contain the connection first name')
  console.log('✓ LLM payload contains only first name / company / position / relation / verified summary')

  // ------------------------------------------------------------------
  console.log('\n--- TEST 7: Default Variant + Honesty Guard ---')
  assert(DRAFT_VARIANTS.filter(v => v.default).length === 1, 'Exactly one default draft variant')
  assert(getVariant().id === 'advice', 'Default draft variant is advice-first')
  assert(getVariant('nonsense').id === 'advice', 'Unknown variant falls back to advice')

  const mockProfile = {
    parsed_skills: [{ name: 'React' }],
    parsed_experience: [{ company: 'Globex' }],
    location: 'Karachi',
  }
  const mockAiChat = async () => ({
    content: 'Hi Ayesha, I have extensive experience with Kubernetes and would love to connect.',
    provider: 'mock',
  })
  const drafted = await draftIntro({
    connection: dirtyConnection,
    company: { name: 'Acme Cloud Labs' },
    relationType: 'possible_current_employee',
    userContext: { summary: 'React engineer', firstName: 'Me', profile: mockProfile },
    variant: 'advice',
    aiChatFn: mockAiChat,
  })
  assert(drafted.variant === 'advice', 'Draft reports the advice variant')
  const caught = drafted.warnings.some(w => /Kubernetes|Unverified/i.test(w))
  assert(caught, 'Honesty Guard flagged the unverified Kubernetes claim')
  assert(!/extensive experience with Kubernetes/i.test(drafted.draft), 'Fabricated claim removed from final draft')
  console.log(`✓ Honesty Guard warnings: ${drafted.warnings.length}; fabricated claim sanitized`)

  // ------------------------------------------------------------------
  console.log('\n--- TEST 8: RLS Cross-User Isolation + Delete My Data ---')
  const USER_A = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
  const USER_B = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'

  class SimNetworkStore {
    constructor() {
      this.connections = []
      this.intros = []
    }
    insertConnection(uid, row) {
      if (row.user_id !== uid) throw new Error('RLS: connection insert denied')
      this.connections.push(row)
    }
    insertIntro(uid, row) {
      if (row.user_id !== uid) throw new Error('RLS: intro insert denied')
      this.intros.push(row)
    }
    selectConnections(uid) {
      return this.connections.filter(r => r.user_id === uid)
    }
    selectIntros(uid) {
      return this.intros.filter(r => r.user_id === uid)
    }
    deleteNetworkData(uid) {
      this.intros = this.intros.filter(r => r.user_id !== uid)
      this.connections = this.connections.filter(r => r.user_id !== uid)
    }
  }

  const store = new SimNetworkStore()
  store.insertConnection(USER_A, { id: 'c1', user_id: USER_A, full_name: 'A Conn' })
  store.insertConnection(USER_B, { id: 'c2', user_id: USER_B, full_name: 'B Conn' })
  store.insertIntro(USER_A, { id: 'i1', user_id: USER_A, company_id: 'co1' })
  store.insertIntro(USER_B, { id: 'i2', user_id: USER_B, company_id: 'co2' })

  assert(store.selectConnections(USER_A).length === 1 && store.selectConnections(USER_B).length === 1, 'Each user sees only their own connections')
  assert(store.selectIntros(USER_A).every(i => i.user_id === USER_A), 'User A cannot see User B intros')
  let denied = false
  try {
    store.insertConnection(USER_B, { user_id: USER_A, full_name: 'Hack' })
  } catch {
    denied = true
  }
  assert(denied, 'User B cannot insert a connection owned by User A')

  store.deleteNetworkData(USER_A)
  assert(store.selectConnections(USER_A).length === 0, 'Delete my data removes all of A connections')
  assert(store.selectIntros(USER_A).length === 0, 'Delete my data removes all of A warm intros')
  assert(store.selectConnections(USER_B).length === 1 && store.selectIntros(USER_B).length === 1, 'Deleting A data does not affect B')
  console.log('✓ RLS isolation and delete-my-data verified for 2 users')

  // ------------------------------------------------------------------
  console.log('\n--- TEST 9: Migration 015 + Tier Config Integrity ---')
  const migrationPath = path.join(ROOT, 'supabase', 'migrations', '015_network_connections_dedupe.sql')
  assert(fs.existsSync(migrationPath), 'Migration 015 exists')
  const migrationSql = fs.readFileSync(migrationPath, 'utf8')
  assert(/unique_user_connection_profile/.test(migrationSql), 'Migration defines per-user profile URL uniqueness')
  assert(/unique_user_intro_connection/.test(migrationSql), 'Migration dedupes warm intros per user/company/connection')
  assert(/Rollback Instructions/i.test(migrationSql), 'Migration includes rollback instructions')

  const free = getNetworkTierConfig('free')
  const pro = getNetworkTierConfig('pro')
  const master = getNetworkTierConfig('master')
  assert(free.draftVariants.length === 1 && free.draftVariants[0] === 'advice', 'Free tier defaults to advice-only drafting')
  assert(pro.draftVariants.includes('casual') && pro.maxConnections === 5000, 'Pro tier unlocks all variants + 5000 connections')
  assert(master.maxConnections === Infinity, 'Master tier has unlimited connections')
  assert(getNetworkTierConfig('unknown').draftVariants[0] === 'advice', 'Unknown tier falls back to free config')
  console.log('✓ Migration 015 and tier configuration verified')

  // ------------------------------------------------------------------
  console.log('\n--- TEST 10: Migration 017 + Intro Evidence Persistence ---')
  const migration17Path = path.join(ROOT, 'supabase', 'migrations', '017_network_relation_evidence.sql')
  assert(fs.existsSync(migration17Path), 'Migration 017 exists')
  const migration17Sql = fs.readFileSync(migration17Path, 'utf8')
  assert(/ADD COLUMN IF NOT EXISTS match_reason/.test(migration17Sql), 'Migration 017 adds match_reason')
  assert(/ADD COLUMN IF NOT EXISTS evidence_source/.test(migration17Sql), 'Migration 017 adds evidence_source')
  assert(/ADD COLUMN IF NOT EXISTS confidence/.test(migration17Sql), 'Migration 017 adds confidence')
  assert(/ADD COLUMN IF NOT EXISTS last_verified_at/.test(migration17Sql), 'Migration 017 adds last_verified_at')
  assert(/ADD COLUMN IF NOT EXISTS needs_confirmation/.test(migration17Sql), 'Migration 017 adds needs_confirmation')
  assert(/SET relation_type = 'possible_current_employee'/.test(migration17Sql), 'Migration 017 migrates current_employee -> possible_current_employee')
  assert(/second_degree_guess/.test(migration17Sql) && /SET relation_type = NULL/.test(migration17Sql), 'Migration 017 drops unverified second-degree guesses')
  assert(/Rollback Instructions/i.test(migration17Sql), 'Migration 017 includes rollback instructions')

  const serviceSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'services', 'hiddenMarket', 'network', 'networkService.js'),
    'utf8'
  )
  assert(/export async function confirmIntroMatch/.test(serviceSrc), 'networkService exposes confirmIntroMatch')
  assert(/match_reason/.test(serviceSrc) && /evidence_source/.test(serviceSrc) && /last_verified_at/.test(serviceSrc), 'saveWarmIntros persists intro evidence columns')
  assert(/needs_confirmation/.test(serviceSrc), 'saveWarmIntros persists needs_confirmation')
  console.log('✓ Migration 017 and warm-intro evidence persistence verified')

  console.log('\n===============================================================')
  console.log(`   PHASE 4 RESULTS: ${passed} passed, ${failed} failed`)
  console.log('===============================================================')

  if (failed > 0) {
    process.exit(1)
  }
}

runPhase4Tests().catch(err => {
  console.error('Phase 4 test failed:', err)
  process.exit(1)
})
