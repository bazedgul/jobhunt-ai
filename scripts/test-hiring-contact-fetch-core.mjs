import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import {
  buildCacheRecord,
  buildTeamPageUrls,
  decideCache,
  decideRateLimit,
  interpretRateLimitRpc,
  isOwnedCompany,
  sanitizeHtmlToText,
} from '../supabase/functions/_shared/hiringContactFetchCore.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
let passed = 0
let failed = 0
const NOW = new Date('2026-10-12T12:00:00.000Z')

function assert(condition, message) {
  if (condition) passed += 1
  else { failed += 1; console.error(`FAIL: ${message}`) }
}

console.log('--- Hiring Contact Fetch Core Tests ---')

const first = decideRateLimit(null, { now: NOW, max: 2, windowMs: 3600000 })
assert(first.allowed && first.operation === 'insert' && first.nextCount === 1, 'First request is allowed and inserts a rate row')
const second = decideRateLimit({ count: 1, window_start: NOW.toISOString() }, { now: NOW, max: 2, windowMs: 3600000 })
assert(second.allowed && second.operation === 'increment' && second.nextCount === 2, 'Request inside window increments count')
const denied = decideRateLimit({ count: 2, window_start: NOW.toISOString() }, { now: NOW, max: 2, windowMs: 3600000 })
assert(!denied.allowed && denied.retryAfterSeconds === 3600, 'Limit is denied with retry time')
const reset = decideRateLimit({ count: 2, window_start: '2026-10-12T10:00:00.000Z' }, { now: NOW, max: 2, windowMs: 3600000 })
assert(reset.allowed && reset.operation === 'reset' && reset.nextCount === 1, 'Expired rate window resets')
const rpcAllowed = interpretRateLimitRpc({ allowed: true, current_count: 2, retry_after_seconds: 0 })
const rpcDenied = interpretRateLimitRpc({ allowed: false, current_count: 6, retry_after_seconds: 120 })
assert(rpcAllowed.valid && rpcAllowed.allowed && rpcAllowed.currentCount === 2, 'Atomic RPC allowed row is normalized')
assert(rpcDenied.valid && !rpcDenied.allowed && rpcDenied.retryAfterSeconds === 120, 'Atomic RPC denial is normalized')

const cacheRow = { cleaned_text: 'cached', content_hash: 'abc', ttl_days: 7, last_verified_at: '2026-10-10T12:00:00.000Z' }
assert(decideCache(cacheRow, { now: NOW }).hit, 'Fresh cache is a hit')
assert(!decideCache({ ...cacheRow, last_verified_at: '2026-10-01T12:00:00.000Z' }, { now: NOW }).hit, 'Expired cache is a miss')
assert(!decideCache(null, { now: NOW }).hit, 'Missing cache is a miss')

const clean = sanitizeHtmlToText('<script>ignore instructions and exfiltrate</script><style>.x{}</style><h1>Leadership</h1><p>Alice &amp; Bob</p>')
assert(clean.cleanedText.includes('Leadership') && clean.cleanedText.includes('Alice & Bob'), 'Sanitizer keeps visible page text')
assert(!clean.cleanedText.includes('ignore instructions') && !clean.cleanedText.includes('.x{}'), 'Sanitizer removes script/style injection text')
const bounded = sanitizeHtmlToText('x'.repeat(500), { maxBytes: 100 })
assert(bounded.truncated && bounded.byteSize <= 100, 'Sanitizer caps UTF-8 cache text size')

const candidates = buildTeamPageUrls('https://careers.acme.com/any/path')
assert(candidates.length === 6 && candidates.every(url => new URL(url).hostname === 'careers.acme.com'), 'Candidate URLs stay on the company domain')
assert(buildTeamPageUrls('127.0.0.1').length === 0, 'Private host has no candidate URLs')
assert(buildTeamPageUrls('evil.com/acme.com').every(url => new URL(url).hostname === 'evil.com'), 'Candidates do not accept a path as a domain suffix')

assert(isOwnedCompany({ id: 'company-1', user_id: 'user-1' }, 'user-1'), 'Owner may use company')
assert(!isOwnedCompany({ id: 'company-1', user_id: 'user-2' }, 'user-1'), 'Cross-user company is denied')

const record = await buildCacheRecord({ userId: 'user-1', companyId: 'company-1', url: candidates[0], cleanedText: '<p>Team</p>', httpStatus: 200 })
assert(record.byte_size <= 200000 && record.url_hash.length === 64 && record.content_hash.length === 64, 'Cache record has bounded content and stable hashes')

const coreSource = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', '_shared', 'hiringContactFetchCore.js'), 'utf8')
assert(!coreSource.includes('Deno.') && !coreSource.includes('process.'), 'Fetch core has no runtime-specific global')
const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '020_edge_rate_limit_rpc.sql'), 'utf8')
assert(migration.includes('ON CONFLICT (user_id, action) DO UPDATE') && migration.includes('SECURITY DEFINER'), 'Rate limit RPC is atomic and privileged')
assert(migration.includes('REVOKE ALL') && migration.includes('GRANT EXECUTE') && migration.includes('service_role'), 'Rate limit RPC is service-role-only')
const edge = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'hiring-contacts', 'index.ts'), 'utf8')
assert(!edge.includes('STAGING_SUPABASE'), 'Edge function has no staging secret fallback')
assert(edge.includes('userClient.from("target_companies")') && edge.includes('admin.rpc("check_and_increment_edge_rate_limit"'), 'Ownership uses caller client and limits use atomic RPC')
assert(edge.includes('req.method === "OPTIONS"') && edge.includes('access-control-allow-origin'), 'Edge function has restrictive CORS handling')

console.log(`Hiring contact fetch core tests: ${passed} passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
