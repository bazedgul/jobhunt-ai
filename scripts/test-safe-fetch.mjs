import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { assertAllowedUrl, safeFetch, fetchRobots, isAllowedByRobots } from '../supabase/functions/_shared/safeFetch.js'
import { resolveHostPublic } from '../supabase/functions/_shared/safeFetch.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
let passed = 0
let failed = 0

function assert(condition, message) {
  if (condition) passed += 1
  else {
    failed += 1
    console.error(`FAIL: ${message}`)
  }
}

function rejectsUrl(url, expectedReason) {
  try {
    assertAllowedUrl(url, 'acme.com')
    assert(false, `${url} must be rejected`)
  } catch (error) {
    assert(error.reason === expectedReason, `${url} must have reason ${expectedReason}, got ${error.reason}`)
  }
}

function mockResponse(status, body = '', headers = {}) {
  return new Response(body, { status, headers })
}

function publicDohFetch(url) {
  const type = new URL(url).searchParams.get('type')
  return Promise.resolve({
    ok: true,
    json: async () => ({ Status: 0, Answer: type === 'A' ? [{ type: 1, data: '93.184.216.34' }] : [] }),
  })
}

console.log('--- Safe Fetch Layer Tests ---')

// URL / SSRF validation, including WHATWG-normalised numeric representations.
for (const url of [
  'http://127.0.0.1/',
  'http://0x7f.1/',
  'http://2130706433/',
  'http://169.254.169.254/latest/meta-data',
  'http://[::1]/',
  'http://10.0.0.5/',
]) rejectsUrl(url, 'private_host')
rejectsUrl('file:///etc/passwd', 'invalid_scheme')
rejectsUrl('ftp://acme.com/file', 'invalid_scheme')
rejectsUrl('https://evil.com/', 'domain_not_allowed')
rejectsUrl('https://acme.com.evil.com/', 'domain_not_allowed')
rejectsUrl('https://evilacme.com/', 'domain_not_allowed')
assert(assertAllowedUrl('https://careers.acme.com/jobs', 'acme.com').hostname === 'careers.acme.com', 'Allowed subdomain accepted')
assert(assertAllowedUrl('https://acme.com/jobs', 'acme.com').hostname === 'acme.com', 'Allowed root domain accepted')

// Safe request carries the caller UA and accepts a successful bounded body.
let requestInit
const success = await safeFetch('https://careers.acme.com/jobs', {
  allowedRootDomain: 'acme.com',
  dohFetch: publicDohFetch,
  userAgent: 'JobHuntAI-TestBot/1.0',
  fetchImpl: async (_url, init) => {
    requestInit = init
    return mockResponse(200, 'public jobs')
  },
})
assert(success.ok && new TextDecoder().decode(success.body) === 'public jobs', 'Successful public response returned')
assert(requestInit.redirect === 'manual' && requestInit.headers['User-Agent'] === 'JobHuntAI-TestBot/1.0', 'Manual redirects and clear user agent are used')

// Redirect targets are validated on every hop.
const redirectedPrivate = await safeFetch('https://acme.com/start', {
  allowedRootDomain: 'acme.com',
  dohFetch: publicDohFetch,
  fetchImpl: async () => mockResponse(302, '', { location: 'http://127.0.0.1/private' }),
})
assert(!redirectedPrivate.ok && redirectedPrivate.reason === 'private_host', 'Redirect to private IP is rejected before fetch')

let redirectCalls = 0
const redirectLimit = await safeFetch('https://acme.com/one', {
  allowedRootDomain: 'acme.com',
  maxRedirects: 3,
  dohFetch: publicDohFetch,
  fetchImpl: async () => {
    redirectCalls += 1
    return mockResponse(302, '', { location: `/hop-${redirectCalls}` })
  },
})
assert(!redirectLimit.ok && redirectLimit.reason === 'redirect_limit' && redirectCalls === 4, 'Fourth redirect fails at configured limit')

const oversize = await safeFetch('https://acme.com/large', {
  allowedRootDomain: 'acme.com',
  maxBytes: 4,
  dohFetch: publicDohFetch,
  fetchImpl: async () => mockResponse(200, '12345'),
})
assert(!oversize.ok && oversize.reason === 'max_bytes_exceeded', 'Body cap rejects oversized streamed response')

const timedOut = await safeFetch('https://acme.com/slow', {
  allowedRootDomain: 'acme.com',
  timeoutMs: 10,
  dohFetch: publicDohFetch,
  fetchImpl: async () => new Promise(() => {}),
})
assert(!timedOut.ok && timedOut.reason === 'timeout', 'Timeout returns structured failure')

const failedFetch = await safeFetch('https://acme.com/down', {
  allowedRootDomain: 'acme.com',
  dohFetch: publicDohFetch,
  fetchImpl: async () => { throw new Error('network unavailable') },
})
assert(!failedFetch.ok && failedFetch.reason === 'network_error', 'Network failure never throws')

// robots parser honors path specificity, Allow ties, and wildcard groups.
const robots = `
  User-agent: *
  Disallow: /private
  Disallow: /team/*/internal
  Allow: /private/public
`
assert(!isAllowedByRobots(robots, '/private/roles', 'JobHuntAI-TestBot/1.0'), 'robots Disallow blocks path')
assert(isAllowedByRobots(robots, '/private/public/jobs', 'JobHuntAI-TestBot/1.0'), 'More-specific Allow permits path')
assert(!isAllowedByRobots(robots, '/team/platform/internal', 'JobHuntAI-TestBot/1.0'), 'robots wildcard blocks matching path')
assert(isAllowedByRobots(robots, '/team/platform', 'JobHuntAI-TestBot/1.0'), 'Unmatched path is allowed')

const robotsFetch = await fetchRobots('https://jobs.acme.com/openings', {
  allowedRootDomain: 'acme.com',
  dohFetch: publicDohFetch,
  fetchImpl: async (url) => {
    assert(url === 'https://jobs.acme.com/robots.txt', 'fetchRobots requests same-origin robots.txt')
    return mockResponse(200, 'User-agent: *\nDisallow: /blocked')
  },
})
assert(robotsFetch.ok && !isAllowedByRobots(robotsFetch.robotsText, '/blocked', 'bot'), 'fetchRobots returns parseable text')

const robotsFailure = await fetchRobots('https://jobs.acme.com/openings', {
  allowedRootDomain: 'acme.com',
  dohFetch: publicDohFetch,
  fetchImpl: async () => { throw new Error('offline') },
})
assert(!robotsFailure.ok && robotsFailure.robotsText === '', 'fetchRobots fails gracefully')

// DoH resolver rejects a single unsafe answer, including cloud metadata ranges.
for (const privateAddress of ['10.0.0.5', '169.254.169.254']) {
  const resolved = await resolveHostPublic('careers.acme.com', {
    dohFetch: async (url) => ({
      ok: true,
      json: async () => ({ Status: 0, Answer: new URL(url).searchParams.get('type') === 'A' ? [{ type: 1, data: privateAddress }] : [] }),
    }),
  })
  assert(!resolved.ok && resolved.reason === 'dns_private_address', `DoH private address ${privateAddress} is rejected`)
}

const publicResolution = await resolveHostPublic('careers.acme.com', { dohFetch: publicDohFetch })
assert(publicResolution.ok && publicResolution.addresses.includes('93.184.216.34'), 'Public DoH record is allowed')
const dohFailure = await resolveHostPublic('careers.acme.com', { dohFetch: async () => { throw new Error('resolver unavailable') } })
assert(!dohFailure.ok && dohFailure.reason === 'dns_resolution_failed', 'DoH error fails closed')

const source = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', '_shared', 'safeFetch.js'), 'utf8')
assert(!source.includes('Deno.'), 'safeFetch has no Deno global reference')
assert(!source.includes('process.'), 'safeFetch has no process global reference')

console.log(`Safe fetch tests: ${passed} passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
