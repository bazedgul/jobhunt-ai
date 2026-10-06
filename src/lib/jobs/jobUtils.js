/**
 * Job Utilities & Fingerprinting
 * Shared normalization, deduplication, and parsing helpers
 */

/**
 * Generate a deterministic job fingerprint for deduplication
 * hash/string format: normalized_company|normalized_title|normalized_location
 * @param {string} company
 * @param {string} title
 * @param {string} location
 * @returns {string}
 */
export function generateJobFingerprint(company, title, location) {
  const norm = (str) => (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim()

  const c = norm(company)
  const t = norm(title)
  const l = norm(location)

  return `${c}|${t}|${l}`
}

/**
 * Deduplicate an array of jobs using their fingerprint
 * @param {Array} jobs
 * @returns {Array} unique jobs
 */
export function deduplicateJobs(jobs = []) {
  const seen = new Set()
  const unique = []

  for (const job of jobs) {
    const fp = job.fingerprint || generateJobFingerprint(job.company, job.title, job.location)
    if (!seen.has(fp)) {
      seen.add(fp)
      unique.push({ ...job, fingerprint: fp })
    }
  }

  return unique
}

/**
 * Strip HTML tags from job description
 */
export function stripHtmlTags(html = '') {
  if (!html) return ''
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}
