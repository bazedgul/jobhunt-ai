/**
 * Auto Discovery Fetchers & Deduplication Engine
 * Implements the JobFetcher interface across all sources
 */

import { fetchGreenhouseJobs, fetchAllGreenhouseBoards } from './greenhouseAPI'
import { fetchLeverJobs, fetchAllLeverCompanies } from './leverAPI'
import { fetchHiringCafeJobs } from './hiringCafeAPI'
import { fetchRemoteOkJobs } from './remoteOkAPI'
import { fetchRemotiveJobs } from './remotiveAPI'
import { fetchJobicyJobs } from './jobicyAPI'
import { deduplicateJobs, generateJobFingerprint } from './jobUtils'
import { DEFAULT_GREENHOUSE_BOARDS, DEFAULT_LEVER_COMPANIES } from './defaultJobSources'
import { supabase } from '../supabase'

/**
 * Registry of JobFetchers
 */
export const FETCHERS_REGISTRY = {
  greenhouse: {
    type: 'greenhouse',
    name: 'Greenhouse ATS',
    async fetch(config = {}) {
      const boards = config.boards || DEFAULT_GREENHOUSE_BOARDS
      return fetchAllGreenhouseBoards(boards, config.options)
    },
  },

  lever: {
    type: 'lever',
    name: 'Lever ATS',
    async fetch(config = {}) {
      const companies = config.companies || DEFAULT_LEVER_COMPANIES
      return fetchAllLeverCompanies(companies, config.options)
    },
  },

  hiringcafe: {
    type: 'hiringcafe',
    name: 'Hiring Cafe',
    async fetch(config = {}) {
      return fetchHiringCafeJobs(config)
    },
  },

  remoteok: {
    type: 'remoteok',
    name: 'RemoteOK',
    async fetch() {
      const jobs = await fetchRemoteOkJobs({ limit: 50 })
      return (Array.isArray(jobs) ? jobs : []).map(normalizeGenericSourceJob('remoteok'))
    },
  },

  remotive: {
    type: 'remotive',
    name: 'Remotive',
    async fetch() {
      const jobs = await fetchRemotiveJobs({ limit: 50 })
      return (Array.isArray(jobs) ? jobs : []).map(normalizeGenericSourceJob('remotive'))
    },
  },

  jobicy: {
    type: 'jobicy',
    name: 'Jobicy',
    async fetch() {
      const jobs = await fetchJobicyJobs({ limit: 50 })
      return (Array.isArray(jobs) ? jobs : []).map(normalizeGenericSourceJob('jobicy'))
    },
  },
}

function normalizeGenericSourceJob(sourceName) {
  return (job) => {
    const company = job.company || 'Unknown'
    const title = job.title || ''
    const location = job.location || (job.remote ? 'Remote' : 'Unspecified')
    const fp = job.fingerprint || generateJobFingerprint(company, title, location)

    return {
      ...job,
      source: sourceName,
      fingerprint: fp,
      fetched_at: new Date().toISOString(),
    }
  }
}

/**
 * Run discovery across all requested sources
 * @param {Object} [options]
 * @param {string[]} [options.sources] - Sources to run (default: ['greenhouse', 'lever', 'hiringcafe', 'remoteok'])
 * @param {Object} [options.config] - Per-source configuration override
 * @param {string} [options.userId] - Current user ID to persist to Supabase
 * @param {Function} [options.onProgress] - Callback for progress reporting
 * @returns {Promise<{ jobs: Array, totalFetched: number, uniqueCount: number, duplicatesSkipped: number, errors: Array }>}
 */
export async function runAutoDiscoveryFetch(options = {}) {
  const {
    sources = ['greenhouse', 'lever', 'hiringcafe', 'remoteok'],
    config = {},
    userId = null,
    onProgress = () => {},
  } = options

  onProgress({ stage: 'starting', message: 'Starting job discovery across sources...' })

  const rawResults = []
  const errors = []

  for (const src of sources) {
    const fetcher = FETCHERS_REGISTRY[src]
    if (!fetcher) {
      console.warn(`[AutoDiscovery] Unknown source: ${src}`)
      continue
    }

    try {
      onProgress({ stage: 'fetching', source: src, message: `Fetching from ${fetcher.name}...` })
      const sourceConfig = config[src] || {}
      const jobs = await fetcher.fetch(sourceConfig)
      rawResults.push(...jobs)
      onProgress({ stage: 'fetched', source: src, count: jobs.length })
    } catch (err) {
      console.error(`[AutoDiscovery] Error fetching source ${src}:`, err)
      errors.push({ source: src, error: err.message })
    }
  }

  // Deduplicate discovered jobs
  const uniqueJobs = deduplicateJobs(rawResults)
  const duplicatesSkipped = rawResults.length - uniqueJobs.length

  onProgress({
    stage: 'deduplicated',
    totalFetched: rawResults.length,
    uniqueCount: uniqueJobs.length,
    duplicatesSkipped,
  })

  // Optionally persist new unique jobs to Supabase if available
  let persistedCount = 0
  if (supabase && userId && uniqueJobs.length > 0) {
    try {
      persistedCount = await persistDiscoveredJobs(uniqueJobs, userId)
    } catch (dbErr) {
      console.warn('[AutoDiscovery] Persistence notice:', dbErr.message)
    }
  }

  return {
    jobs: uniqueJobs,
    totalFetched: rawResults.length,
    uniqueCount: uniqueJobs.length,
    duplicatesSkipped,
    persistedCount,
    errors,
  }
}

/**
 * Persist discovered jobs into Supabase `jobs` table with deduplication check
 */
async function persistDiscoveredJobs(jobs, userId) {
  if (!supabase || !userId || !jobs.length) return 0

  // Check which fingerprints already exist
  const fingerprints = jobs.map(j => j.fingerprint).filter(Boolean)
  const chunkSize = 100
  const existingFps = new Set()

  for (let i = 0; i < fingerprints.length; i += chunkSize) {
    const chunk = fingerprints.slice(i, i + chunkSize)
    const { data } = await supabase
      .from('jobs')
      .select('fingerprint')
      .eq('user_id', userId)
      .in('fingerprint', chunk)

    if (data) {
      data.forEach(row => row.fingerprint && existingFps.add(row.fingerprint))
    }
  }

  // Filter to truly new jobs
  const newJobs = jobs.filter(j => !existingFps.has(j.fingerprint))
  if (newJobs.length === 0) return 0

  // Prepare database rows
  const rows = newJobs.map(j => ({
    user_id: userId,
    title: j.title,
    company: j.company,
    location: j.location,
    description: j.description?.slice(0, 8000) || '',
    url: j.url,
    status: 'saved',
    source: j.source,
    external_id: j.external_id || null,
    remote_type: j.remote_type || (j.remote ? 'remote' : 'onsite'),
    posted_at: j.posted_at || new Date().toISOString(),
    fetched_at: j.fetched_at || new Date().toISOString(),
    fingerprint: j.fingerprint,
    tags: j.tags || [],
  }))

  const { error } = await supabase.from('jobs').insert(rows)
  if (error) {
    console.warn('[AutoDiscovery] Supabase insert warning:', error.message)
    return 0
  }

  return rows.length
}

export default {
  FETCHERS_REGISTRY,
  runAutoDiscoveryFetch,
}
