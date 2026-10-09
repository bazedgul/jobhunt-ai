/**
 * Collector 2: GitHub Signals Collector
 * Analyzes company GitHub org repositories for new project launches (last 30 days)
 * and contributor / repository activity trends.
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
 */

import { generateDedupeKey, enforceDomainRateLimit } from './collectorUtils.js'

// Simple in-memory ETag cache
const etagCache = new Map()

/**
 * Collect signals from GitHub Organization activity
 * @param {Object} company
 * @param {string} company.id
 * @param {string} company.name
 * @param {string} [company.github_org]
 * @param {Object} [config={}]
 * @param {string} [config.githubToken]
 * @param {Function} [config.fetchJson] - Mock fetcher for testing fixtures
 * @returns {Promise<Array>}
 */
export async function collect(company, config = {}) {
  const org = company?.github_org?.trim()
  if (!org) {
    return []
  }

  // 1. Enforce per-domain rate limit
  await enforceDomainRateLimit('api.github.com', config.rateLimitMs ?? 1500)

  const url = `https://api.github.com/orgs/${encodeURIComponent(org)}/repos?sort=created&direction=desc&per_page=15`
  const cachedEtag = etagCache.get(url)

  let repos = []
  let status = 200

  if (typeof config.fetchJson === 'function') {
    const res = await config.fetchJson(url)
    repos = res.data || []
    status = res.status || 200
  } else {
    const headers = {
      'User-Agent': 'JobHuntAI-SignalScanner/1.0',
      'Accept': 'application/vnd.github.v3+json',
    }
    if (config.githubToken) {
      headers['Authorization'] = `token ${config.githubToken}`
    }
    if (cachedEtag) {
      headers['If-None-Match'] = cachedEtag
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs || 10000)
    try {
      const response = await fetch(url, { headers, signal: controller.signal })
      status = response.status

      // Check rate limits
      const remaining = response.headers.get('x-ratelimit-remaining')
      if (remaining && parseInt(remaining, 10) === 0) {
        console.warn(`[GitHubCollector] Rate limit exhausted for GitHub API`)
        return []
      }

      if (status === 304) {
        // Not modified since last ETag check
        return []
      }

      const newEtag = response.headers.get('etag')
      if (newEtag) {
        etagCache.set(url, newEtag)
      }

      if (response.ok) {
        repos = await response.json()
      } else {
        return []
      }
    } catch (err) {
      return []
    } finally {
      clearTimeout(timeout)
    }
  }

  if (!Array.isArray(repos)) {
    return []
  }

  const signals = []
  const now = new Date()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const monthBucket = now.toISOString().slice(0, 7) // e.g. '2026-10'

  for (const repo of repos) {
    if (!repo || !repo.created_at) continue

    const createdAt = new Date(repo.created_at)

    // 2. New repo created within last 30 days
    if (createdAt >= thirtyDaysAgo && !repo.fork) {
      signals.push({
        type: 'gh_new_repo',
        strength: 0.65,
        summary: `New public repository launched by ${company.name}: "${repo.name}" (${repo.language || 'Code'})`,
        evidence_url: repo.html_url || `https://github.com/${org}/${repo.name}`,
        dedupe_key: generateDedupeKey('gh_new_repo', company.id, repo.name, repo.created_at.slice(0, 10)),
        detected_at: new Date().toISOString(),
      })
    }

    // 3. Contributor/Activity growth indicator (recently pushed with notable forks/watchers)
    const pushedRecently = repo.pushed_at && new Date(repo.pushed_at) >= thirtyDaysAgo
    if (pushedRecently && (repo.open_issues_count > 10 || repo.forks_count > 5)) {
      signals.push({
        type: 'gh_contrib_growth',
        strength: 0.45,
        summary: `High repository activity & issue velocity in ${company.name}'s "${repo.name}"`,
        evidence_url: repo.html_url || `https://github.com/${org}/${repo.name}`,
        dedupe_key: generateDedupeKey('gh_contrib_growth', company.id, repo.name, monthBucket),
        detected_at: new Date().toISOString(),
      })
    }
  }

  return signals
}

export default {
  collect,
}
