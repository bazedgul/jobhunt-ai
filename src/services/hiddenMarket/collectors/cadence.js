/**
 * Hidden Job Market - Per-source cadence (Phase 2 retrofit)
 * Not every source needs daily polling. ATS/careers/news boards change fast and
 * run daily; slower developer/community sources (GitHub, Hacker News) run weekly.
 * Pure helpers so the runner stays testable without a database.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000

// Minimum number of days between runs for each source.
export const SOURCE_CADENCE_DAYS = {
  ats: 1,
  careers: 1,
  news: 1,
  funding: 1,
  github: 7,
  hn: 7,
}

/**
 * Decide whether a source is due to run.
 * @param {string} source
 * @param {string|Date|null} lastRunAt
 * @param {Date|string} [now]
 * @returns {boolean}
 */
export function shouldRunSource(source, lastRunAt, now = new Date()) {
  const cadenceDays = SOURCE_CADENCE_DAYS[source]
  if (cadenceDays === undefined) return true // unknown source => always run
  if (!lastRunAt) return true // never run before

  const last = new Date(lastRunAt).getTime()
  if (Number.isNaN(last)) return true

  const elapsedDays = (new Date(now).getTime() - last) / MS_PER_DAY
  return elapsedDays >= cadenceDays
}

/**
 * List the sources that are due given a map of last-run timestamps.
 * @param {Object<string,string>} [lastRunMap]
 * @param {Date|string} [now]
 * @returns {Array<string>}
 */
export function selectDueSources(lastRunMap = {}, now = new Date()) {
  return Object.keys(SOURCE_CADENCE_DAYS).filter(source =>
    shouldRunSource(source, lastRunMap[source], now)
  )
}

/**
 * Build an updated last-run map for the sources that ran this cycle.
 * @param {Object<string,string>} [previous]
 * @param {Array<string>} executedSources
 * @param {Date|string} [now]
 * @returns {Object<string,string>}
 */
export function recordSourceRuns(previous = {}, executedSources = [], now = new Date()) {
  const iso = new Date(now).toISOString()
  const next = { ...previous }
  for (const source of executedSources) next[source] = iso
  return next
}

export default {
  SOURCE_CADENCE_DAYS,
  shouldRunSource,
  selectDueSources,
  recordSourceRuns,
}
