/**
 * Safe public-web fetch helpers for Hiring Contact Discovery.
 *
 * This module deliberately uses Web Platform APIs only so it can run in an
 * Edge Function and be unit-tested in Node. Hostnames are also resolved via a
 * trusted DNS-over-HTTPS resolver before every request/redirect hop. This
 * reduces DNS-rebinding risk, although the final TCP connection is still made
 * by the runtime and cannot be pinned to the checked address in this layer.
 */

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])
const DOH_ENDPOINT = 'https://cloudflare-dns.com/dns-query'
const DEFAULT_CONTENT_TYPES = ['text/html', 'text/plain', 'application/xhtml+xml', 'text/xml', 'application/xml']
const SHARED_HOSTING_SUFFIXES = ['vercel.app', 'netlify.app', 'github.io', 'herokuapp.com', 'pages.dev', 'web.app', 'firebaseapp.com', 'onrender.com', 'fly.dev', 'azurewebsites.net']

class SafeFetchError extends Error {
  constructor(reason, message = reason) {
    super(message)
    this.name = 'SafeFetchError'
    this.reason = reason
  }
}

function normalizedHost(hostname) {
  return String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
}

function validateAllowedRootDomain(allowedRootDomain) {
  const raw = String(allowedRootDomain || '').trim().toLowerCase().replace(/\.$/, '')
  if (!raw || /[\/:@]/.test(raw) || !raw.includes('.') || isPrivateOrLocalHost(raw)) {
    throw new SafeFetchError('root_domain_not_allowed')
  }
  let parsed
  try {
    parsed = new URL(`https://${raw}`)
  } catch {
    throw new SafeFetchError('root_domain_not_allowed')
  }
  if (parsed.hostname !== raw || SHARED_HOSTING_SUFFIXES.some(suffix => raw === suffix || raw.endsWith(`.${suffix}`))) {
    throw new SafeFetchError('root_domain_not_allowed')
  }
  return raw
}

function isIpLiteral(hostname) {
  const host = normalizedHost(hostname)
  if (!host) return false
  if (host.includes(':')) return true // IPv6 literals, including IPv4-mapped IPv6.
  if (/^\d+(?:\.\d+){0,3}$/.test(host)) return true
  // Defense in depth for a caller passing an unnormalised host directly.
  return /^(?:0x[0-9a-f]+|0[0-7]+)(?:\.(?:0x[0-9a-f]+|0[0-7]+|\d+)){0,3}$/i.test(host)
}

function isValidIpv4(address) {
  const parts = String(address || '').split('.')
  return parts.length === 4 && parts.every(part => /^\d{1,3}$/.test(part) && Number(part) >= 0 && Number(part) <= 255)
}

/** True for private, loopback, link-local, unspecified, or malformed IPs. */
export function isForbiddenResolvedIp(address) {
  const value = normalizedHost(address)
  if (!value) return true

  if (isValidIpv4(value)) {
    const [first, second] = value.split('.').map(Number)
    return first === 0 || first === 10 || first === 127 ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168) ||
      (first === 169 && second === 254)
  }

  if (!value.includes(':')) return true
  if (value === '::' || value === '::1') return true
  if (/^::ffff:/i.test(value)) return isForbiddenResolvedIp(value.slice(7))
  const firstHextet = value.split(':')[0]
  if (!/^[0-9a-f]{1,4}$/i.test(firstHextet)) return true
  const first = Number.parseInt(firstHextet, 16)
  return (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80
}

async function resolveRecordType(hostname, type, dohFetch, dohEndpoint, signal) {
  const endpoint = new URL(dohEndpoint)
  endpoint.searchParams.set('name', hostname)
  endpoint.searchParams.set('type', type)
  const response = await dohFetch(endpoint.toString(), {
    method: 'GET',
    headers: { Accept: 'application/dns-json' },
    signal,
  })
  if (!response || !response.ok || typeof response.json !== 'function') {
    throw new SafeFetchError('dns_resolution_failed')
  }
  const payload = await response.json()
  if (payload?.Status && payload.Status !== 0) throw new SafeFetchError('dns_resolution_failed')
  const expectedType = type === 'A' ? 1 : 28
  return (Array.isArray(payload?.Answer) ? payload.Answer : [])
    .filter(record => record?.type === expectedType && typeof record.data === 'string')
    .map(record => record.data.trim())
}

/**
 * Resolve both A and AAAA records through DNS-over-HTTPS. Resolution errors
 * fail closed, and any forbidden answer blocks the hostname.
 */
export async function resolveHostPublic(hostname, {
  dohFetch = globalThis.fetch,
  dohEndpoint = DOH_ENDPOINT,
  signal,
} = {}) {
  const host = normalizedHost(hostname)
  if (!host || isPrivateOrLocalHost(host) || typeof dohFetch !== 'function') {
    return failure('dns_resolution_failed')
  }

  try {
    const [ipv4, ipv6] = await Promise.all([
      resolveRecordType(host, 'A', dohFetch, dohEndpoint, signal),
      resolveRecordType(host, 'AAAA', dohFetch, dohEndpoint, signal),
    ])
    const addresses = [...ipv4, ...ipv6]
    if (!addresses.length) return failure('dns_no_records')
    if (addresses.some(isForbiddenResolvedIp)) return failure('dns_private_address')
    return { ok: true, addresses }
  } catch {
    return failure('dns_resolution_failed')
  }
}

function isPrivateOrLocalHost(hostname) {
  const host = normalizedHost(hostname)
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return true
  if (isIpLiteral(host)) return true // All literal IPs are forbidden, public or private.
  return false
}

function isAllowedHost(hostname, allowedRootDomain) {
  const host = normalizedHost(hostname)
  const root = normalizedHost(allowedRootDomain)
  return Boolean(root) && (host === root || host.endsWith(`.${root}`))
}

/**
 * Validate a URL before any network request.
 * @returns {URL} a parsed, normalized URL when allowed
 * @throws {SafeFetchError} for blocked URLs
 */
export function assertAllowedUrl(url, allowedRootDomain) {
  const allowedRoot = validateAllowedRootDomain(allowedRootDomain)
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new SafeFetchError('invalid_url')
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new SafeFetchError('invalid_scheme')
  }
  if (parsed.username || parsed.password) {
    throw new SafeFetchError('credentials_not_allowed')
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new SafeFetchError('port_not_allowed')
  }
  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw new SafeFetchError('private_host')
  }
  if (!isAllowedHost(parsed.hostname, allowedRoot)) {
    throw new SafeFetchError('domain_not_allowed')
  }

  return parsed
}

function getHeader(headers, name) {
  if (!headers) return null
  if (typeof headers.get === 'function') return headers.get(name)
  return headers[name] || headers[name.toLowerCase()] || null
}

function toPositiveInteger(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

async function readBoundedBody(response, maxBytes) {
  const declaredLength = Number(getHeader(response.headers, 'content-length'))
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new SafeFetchError('max_bytes_exceeded')
  }

  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader()
    const chunks = []
    let total = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = value instanceof Uint8Array ? value : new Uint8Array(value)
        total += chunk.byteLength
        if (total > maxBytes) {
          await reader.cancel()
          throw new SafeFetchError('max_bytes_exceeded')
        }
        chunks.push(chunk)
      }
    } finally {
      reader.releaseLock()
    }

    const bytes = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }
    return bytes
  }

  if (typeof response.arrayBuffer === 'function') {
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (bytes.byteLength > maxBytes) throw new SafeFetchError('max_bytes_exceeded')
    return bytes
  }

  return new Uint8Array()
}

function failure(reason, extra = {}) {
  return { ok: false, reason, ...extra }
}

async function cancelResponseBody(response) {
  try {
    if (response?.body && typeof response.body.cancel === 'function') await response.body.cancel()
  } catch {
    // Cancellation is best-effort; the original structured error wins.
  }
}

function contentTypeAllowed(response, allowedContentTypes, allowMissingContentType) {
  const raw = getHeader(response?.headers, 'content-type')
  if (!raw) return allowMissingContentType
  const mediaType = raw.split(';', 1)[0].trim().toLowerCase()
  return allowedContentTypes.map(type => String(type).toLowerCase()).includes(mediaType)
}

/**
 * Fetch a public URL without following redirects automatically. Every hop is
 * re-validated so a permitted company URL cannot redirect to an internal host.
 */
export async function safeFetch(url, {
  allowedRootDomain,
  fetchImpl = globalThis.fetch,
  dohFetch = globalThis.fetch,
  maxRedirects = 3,
  timeoutMs = 10000,
  totalTimeoutMs = 15000,
  maxBytes = 1048576,
  userAgent = 'JobHuntAI-SafeFetch/1.0',
  allowedContentTypes = DEFAULT_CONTENT_TYPES,
  allowMissingContentType = false,
} = {}) {
  if (typeof fetchImpl !== 'function') return failure('fetch_unavailable')

  const redirectsAllowed = Math.max(0, Number(maxRedirects) || 0)
  const byteLimit = toPositiveInteger(maxBytes, 1048576)
  const timeout = toPositiveInteger(timeoutMs, 10000)
  const totalTimeout = toPositiveInteger(totalTimeoutMs, 15000)
  const startedAt = Date.now()
  let currentUrl
  try {
    currentUrl = assertAllowedUrl(url, allowedRootDomain)
  } catch (error) {
    return failure(error instanceof SafeFetchError ? error.reason : 'invalid_url')
  }

  for (let redirects = 0; ; ) {
    const controller = new AbortController()
    let timerId
    try {
      const remaining = totalTimeout - (Date.now() - startedAt)
      if (remaining <= 0) return failure('total_timeout')
      const hopTimeout = Math.min(timeout, remaining)
      const timeoutReason = hopTimeout === remaining && remaining < timeout ? 'total_timeout' : 'timeout'
      const timeoutPromise = new Promise((_, reject) => {
        timerId = setTimeout(() => {
          controller.abort()
          reject(new SafeFetchError(timeoutReason))
        }, hopTimeout)
      })
      const dnsResult = await Promise.race([
        resolveHostPublic(currentUrl.hostname, { dohFetch, signal: controller.signal }),
        timeoutPromise,
      ])
      if (!dnsResult.ok) return failure(dnsResult.reason)
      const response = await Promise.race([
        fetchImpl(currentUrl.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: { 'User-Agent': userAgent, Accept: '*/*' },
        }),
        timeoutPromise,
      ])

      if (REDIRECT_STATUSES.has(response.status)) {
        await cancelResponseBody(response)
        if (redirects >= redirectsAllowed) return failure('redirect_limit', { status: response.status })
        const location = getHeader(response.headers, 'location')
        if (!location) return failure('redirect_missing_location', { status: response.status })
        try {
          currentUrl = assertAllowedUrl(new URL(location, currentUrl).toString(), allowedRootDomain)
        } catch (error) {
          return failure(error instanceof SafeFetchError ? error.reason : 'invalid_redirect')
        }
        redirects += 1
        continue
      }

      if (!response || response.status < 200 || response.status >= 300) {
        await cancelResponseBody(response)
        return failure('http_error', { status: response?.status ?? null })
      }

      if (!contentTypeAllowed(response, Array.isArray(allowedContentTypes) ? allowedContentTypes : DEFAULT_CONTENT_TYPES, allowMissingContentType)) {
        await cancelResponseBody(response)
        return failure('content_type_not_allowed', { status: response.status })
      }

      const body = await Promise.race([readBoundedBody(response, byteLimit), timeoutPromise])
      return {
        ok: true,
        status: response.status,
        url: currentUrl.toString(),
        headers: response.headers,
        body,
        bytes: body.byteLength,
      }
    } catch (error) {
      if (controller.signal.aborted) return failure(error instanceof SafeFetchError ? error.reason : 'timeout')
      if (error instanceof SafeFetchError) return failure(error.reason)
      return failure('network_error')
    } finally {
      clearTimeout(timerId)
    }
  }
}

function escapeRegex(value) {
  return value.replace(/[|\\{}()[\]^$+?.]/g, '\\$&')
}

function pathMatches(path, rulePath) {
  const anchored = rulePath.endsWith('$')
  const rawPattern = anchored ? rulePath.slice(0, -1) : rulePath
  const pattern = escapeRegex(rawPattern).replace(/\*/g, '.*')
  return new RegExp(`^${pattern}${anchored ? '$' : ''}`).test(path)
}

/**
 * Evaluate a robots.txt string for a path. Longest matching rule wins; an
 * Allow rule wins ties. This intentionally supports the common Allow,
 * Disallow and `*` wildcard directives only.
 */
export function isAllowedByRobots(robotsText, path = '/', userAgent = '') {
  if (!robotsText || typeof robotsText !== 'string') return true
  const groups = []
  let group = { agents: [], rules: [] }
  const flush = () => {
    if (group.agents.length) groups.push(group)
    group = { agents: [], rules: [] }
  }

  for (const rawLine of robotsText.split(/\r?\n/)) {
    const line = rawLine.split('#')[0].trim()
    if (!line) continue
    const divider = line.indexOf(':')
    if (divider < 0) continue
    const key = line.slice(0, divider).trim().toLowerCase()
    const value = line.slice(divider + 1).trim()
    if (key === 'user-agent') {
      if (group.rules.length) flush()
      group.agents.push(value.toLowerCase())
    } else if ((key === 'allow' || key === 'disallow') && group.agents.length && value) {
      group.rules.push({ allow: key === 'allow', path: value })
    }
  }
  flush()

  const agent = String(userAgent || '').toLowerCase()
  const specificLength = groups.reduce((best, candidate) => {
    const match = candidate.agents.filter(name => name !== '*' && agent.includes(name)).reduce((longest, name) => Math.max(longest, name.length), 0)
    return Math.max(best, match)
  }, 0)
  const applicable = groups.filter(candidate => candidate.agents.some(name =>
    specificLength > 0 ? name !== '*' && agent.includes(name) && name.length === specificLength : name === '*'
  ))

  let winningRule = null
  for (const candidate of applicable) {
    for (const rule of candidate.rules) {
      if (!pathMatches(path, rule.path)) continue
      if (!winningRule || rule.path.length > winningRule.path.length || (rule.path.length === winningRule.path.length && rule.allow)) {
        winningRule = rule
      }
    }
  }
  return !winningRule || winningRule.allow
}

/** Fetch and return robots.txt through the same URL guard and limits. */
export async function fetchRobots(url, options = {}) {
  let robotsUrl
  try {
    const target = assertAllowedUrl(url, options.allowedRootDomain)
    robotsUrl = new URL('/robots.txt', target).toString()
  } catch (error) {
    return failure(error instanceof SafeFetchError ? error.reason : 'invalid_url', { robotsText: '' })
  }

  const result = await safeFetch(robotsUrl, {
    ...options,
    // robots files are commonly plain text and occasionally omit a type.
    allowedContentTypes: [...DEFAULT_CONTENT_TYPES, 'application/octet-stream'],
    allowMissingContentType: true,
  })
  if (!result.ok && result.status >= 400 && result.status < 500) {
    return { ok: true, status: result.status, robotsText: '', missing: true }
  }
  if (!result.ok) return { ...result, robotsText: '', failClosed: true }
  return {
    ok: true,
    status: result.status,
    robotsText: new TextDecoder().decode(result.body),
    url: result.url,
  }
}
