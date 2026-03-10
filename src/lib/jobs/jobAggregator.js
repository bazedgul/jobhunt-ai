/**
 * Job Aggregator - Combines multiple job sources
 */

import { fetchRemoteOkJobs } from './remoteOkAPI'
import { fetchArbeitnowJobs } from './arbeitnowAPI'
import { fetchTheMuseJobs } from './theMuseAPI'
import { fetchAdzunaJobs, isAdzunaConfigured } from './adzunaAPI'
import { fetchRemotiveJobs } from './remotiveAPI'
import { fetchJobicyJobs } from './jobicyAPI'

// Source configurations with tier requirements
const JOB_SOURCES = {
  remoteok: {
    name: 'RemoteOK',
    fetcher: fetchRemoteOkJobs,
    tier: 'free',
    enabled: true,
  },
  remotive: {
    name: 'Remotive',
    fetcher: fetchRemotiveJobs,
    tier: 'free',
    enabled: true,
  },
  jobicy: {
    name: 'Jobicy',
    fetcher: fetchJobicyJobs,
    tier: 'free',
    enabled: true,
  },
  arbeitnow: {
    name: 'Arbeitnow',
    fetcher: fetchArbeitnowJobs,
    tier: 'pro',
    enabled: true,
  },
  themuse: {
    name: 'The Muse',
    fetcher: fetchTheMuseJobs,
    tier: 'pro',
    enabled: true,
  },
  adzuna: {
    name: 'Adzuna',
    fetcher: fetchAdzunaJobs,
    tier: 'master',
    enabled: isAdzunaConfigured(),
  },
}

// Get sources available for user's tier
export const getAvailableSources = (userTier = 'free') => {
  const tierLevels = { free: 0, pro: 1, master: 2 }
  const userLevel = tierLevels[userTier] || 0

  return Object.entries(JOB_SOURCES)
    .filter(([_, source]) => {
      const sourceLevel = tierLevels[source.tier] || 0
      return sourceLevel <= userLevel && source.enabled
    })
    .map(([id, source]) => ({ id, ...source }))
}

/**
 * Fetch jobs from multiple sources
 * @param {Object} options
 * @param {string} options.query - Search query
 * @param {string} options.userTier - User subscription tier
 * @param {string[]} options.sources - Specific sources to use (optional)
 * @param {boolean} options.remote - Remote only
 * @param {boolean} options.visaSponsorship - Visa sponsorship only
 * @param {string} options.location - Location filter
 * @param {number} options.limit - Max results per source
 */
export const fetchAllJobs = async ({
  query = '',
  userTier = 'free',
  sources = null,
  remote = false,
  visaSponsorship = false,
  location = '',
  limit = 25,
} = {}) => {
  const availableSources = getAvailableSources(userTier)

  // Filter to requested sources if specified
  const sourcesToUse = sources
    ? availableSources.filter(s => sources.includes(s.id))
    : availableSources

  if (sourcesToUse.length === 0) {
    return { jobs: [], sources: [], errors: [] }
  }

  const results = await Promise.allSettled(
    sourcesToUse.map(async (source) => {
      const options = {
        query,
        remote,
        visaSponsorship,
        limit,
      }

      // Source-specific options
      if (source.id === 'themuse' && location) {
        options.location = location
      }
      if (source.id === 'adzuna' && location) {
        options.location = location
      }

      const jobs = await source.fetcher(options)
      return { source: source.id, jobs }
    })
  )

  // Process results
  const allJobs = []
  const successfulSources = []
  const errors = []

  results.forEach((result, index) => {
    const source = sourcesToUse[index]

    if (result.status === 'fulfilled') {
      allJobs.push(...result.value.jobs)
      successfulSources.push(source.id)
    } else {
      errors.push({
        source: source.id,
        error: result.reason?.message || 'Unknown error',
      })
    }
  })

  // Sort by posted date (newest first)
  allJobs.sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt))

  return {
    jobs: allJobs,
    sources: successfulSources,
    errors,
    total: allJobs.length,
  }
}

/**
 * Search jobs with filters
 */
export const searchJobs = async ({
  query,
  userTier,
  filters = {},
  page = 1,
  pageSize = 20,
}) => {
  const result = await fetchAllJobs({
    query,
    userTier,
    remote: filters.remote,
    visaSponsorship: filters.visaSponsorship,
    location: filters.location,
    limit: 50, // Get more, then paginate
  })

  let jobs = result.jobs

  // Apply additional filters
  if (filters.salaryMin) {
    jobs = jobs.filter(j => j.salaryMin && j.salaryMin >= filters.salaryMin)
  }

  if (filters.salaryMax) {
    jobs = jobs.filter(j => j.salaryMax && j.salaryMax <= filters.salaryMax)
  }

  if (filters.postedWithin) {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - filters.postedWithin)
    jobs = jobs.filter(j => new Date(j.postedAt) >= cutoff)
  }

  // Paginate
  const startIndex = (page - 1) * pageSize
  const paginatedJobs = jobs.slice(startIndex, startIndex + pageSize)

  return {
    jobs: paginatedJobs,
    total: jobs.length,
    page,
    pageSize,
    totalPages: Math.ceil(jobs.length / pageSize),
    sources: result.sources,
    errors: result.errors,
  }
}

export default {
  fetchAllJobs,
  searchJobs,
  getAvailableSources,
  JOB_SOURCES,
}
