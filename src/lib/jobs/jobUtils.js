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

/**
 * Intelligent job query matching
 * Supports multi-word queries, skills, titles, and company names
 * @param {Object} job
 * @param {string} query
 * @returns {boolean}
 */
export function matchesJobQuery(job, query = '') {
  if (!query || !query.trim()) return true
  const q = query.toLowerCase().trim()

  const toStr = (v) => (Array.isArray(v) ? v.join(' ') : (typeof v === 'string' ? v : (v ? String(v) : ''))).toLowerCase()
  const title = toStr(job.title || job.position || job.jobTitle)
  const company = toStr(job.company || job.company_name || job.companyName)
  const desc = toStr(job.description || job.jobDescription)
  const tags = toStr(job.tags)
  const category = toStr(job.category || job.jobIndustry)

  const fullHaystack = `${title} ${company} ${desc} ${tags} ${category}`
  const titleAndTags = `${title} ${tags} ${category}`

  // 1. Direct exact phrase match
  if (fullHaystack.includes(q)) return true

  // 2. Tokenize words (e.g. "React Developer" -> ["react", "developer"])
  const words = q.split(/[\s,+/]+/).filter(w => w.length > 1)
  if (words.length === 0) return true

  // 3. If all keywords appear across the job
  if (words.every(w => fullHaystack.includes(w))) return true

  // 4. If any non-stopword keyword matches the title, tags, or company
  const stopWords = new Set(['developer', 'engineer', 'specialist', 'lead', 'senior', 'junior', 'remote', 'manager', 'fullstack', 'full-stack', 'intern'])
  const specificWords = words.filter(w => !stopWords.has(w))

  if (specificWords.length > 0) {
    if (specificWords.some(w => titleAndTags.includes(w) || company.includes(w))) {
      return true
    }
  } else {
    // If user only searched "Developer" or "Engineer", match on title
    if (words.some(w => title.includes(w))) {
      return true
    }
  }

  return false
}

/**
 * Intelligent region matching
 * Ensures candidates do not get regional locks ('Sorry, this job is not available in your region')
 * @param {string} jobLocation - Location string from job post (e.g. 'Worldwide', 'USA Only', 'UK, Europe')
 * @param {string} targetRegion - User selected region ('worldwide', 'us', 'europe', 'asia', 'latam', 'all')
 * @returns {boolean}
 */
export function matchesRegion(jobLocation = '', targetRegion = 'worldwide') {
  if (!targetRegion || targetRegion === 'all') return true
  const l = (jobLocation || '').toLowerCase().trim()
  if (!l) return targetRegion === 'worldwide'

  const isWorldwide =
    l.includes('worldwide') ||
    l.includes('anywhere') ||
    l.includes('everywhere') ||
    l.includes('global') ||
    l === 'remote' ||
    l.includes('remote (worldwide)') ||
    l.includes('worldwide remote')

  // Worldwide / Anywhere filter
  if (targetRegion === 'worldwide') {
    const strictLocks = [
      'usa only', 'us only', 'u.s. only', 'united states only',
      'uk only', 'canada only', 'europe only', 'france only',
      'germany only', 'north america only', 'emea only', 'latam only', 'apac only'
    ]
    if (strictLocks.some(lock => l.includes(lock))) return false

    // Explicit single-country strings with no worldwide tag
    const singleCountries = ['usa', 'united states', 'us', 'uk', 'united kingdom', 'london', 'germany', 'berlin', 'france', 'paris', 'europe']
    if (singleCountries.includes(l)) return false

    if (isWorldwide) return true

    // Multi-country lists with global spread (e.g., USA, UK, India, Pakistan...)
    if (l.includes('pakistan') || l.includes('india') || l.includes('apac') || l.includes('asia') || (l.includes('europe') && l.includes('americas'))) {
      return true
    }
    return false
  }

  // US only or US-eligible
  if (targetRegion === 'us') {
    return isWorldwide || l.includes('us') || l.includes('usa') || l.includes('united states') || l.includes('america')
  }

  // Europe / UK
  if (targetRegion === 'europe') {
    return isWorldwide || l.includes('europe') || l.includes('uk') || l.includes('united kingdom') || l.includes('germany') || l.includes('london') || l.includes('berlin') || l.includes('emea')
  }

  // Asia / Pakistan / APAC
  if (targetRegion === 'asia') {
    return isWorldwide || l.includes('asia') || l.includes('apac') || l.includes('pakistan') || l.includes('india') || l.includes('singapore') || l.includes('philippines')
  }

  // Latin America
  if (targetRegion === 'latam') {
    return isWorldwide || l.includes('latam') || l.includes('latin america') || l.includes('brazil') || l.includes('mexico') || l.includes('argentina')
  }

  // Canada
  if (targetRegion === 'canada') {
    return isWorldwide || l.includes('canada') || l.includes('toronto') || l.includes('vancouver')
  }

  return true
}

