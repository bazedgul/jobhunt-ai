/**
 * LinkedIn Connections.csv Parser (Phase 4)
 * Pure, browser-side parser. No upload to any server; the file never leaves the
 * device except as anonymized rows the user chooses to store in Supabase.
 *
 * LinkedIn exports begin with a few "Notes:" lines before the real header row:
 *   Notes:
 *   "When exporting your connection data, you may notice ..."
 *   First Name,Last Name,URL,Email Address,Company,Position,Connected On
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
 */

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
}

/**
 * RFC-4180-ish CSV tokenizer. Handles BOM, quoted fields, escaped quotes ("")
 * and embedded commas / newlines inside quotes.
 * @param {string} text
 * @returns {Array<Array<string>>}
 */
export function parseCsv(text = '') {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (ch === '\r') {
      // swallow CR (handles CRLF)
    } else {
      field += ch
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  // Drop wholly-empty rows.
  return rows.filter(r => r.some(c => String(c).trim() !== ''))
}

const HEADER_ALIASES = {
  'first name': 'first_name',
  'last name': 'last_name',
  'url': 'profile_url',
  'email address': 'email',
  'company': 'company_raw',
  'position': 'position',
  'connected on': 'connected_on',
}

/**
 * Normalize a header cell to a known key.
 * @param {string} cell
 * @returns {string}
 */
function headerKey(cell = '') {
  const clean = String(cell).replace(/^\uFEFF/, '').trim().toLowerCase()
  return HEADER_ALIASES[clean] || clean
}

/**
 * Parse LinkedIn "Connected On" values (e.g. "07 Mar 2024") into ISO YYYY-MM-DD.
 * @param {string} value
 * @returns {string|null}
 */
export function parseLinkedInDate(value = '') {
  const s = String(value).trim()
  if (!s) return null

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s

  const m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/)
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()]
    if (month) {
      return `${m[3]}-${String(month).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`
    }
  }

  const d = new Date(s)
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10)

  return null
}

/**
 * Locate the header row (first row containing both "first name" and "last name").
 * @param {Array<Array<string>>} rows
 * @returns {number} index or -1
 */
function findHeaderIndex(rows) {
  return rows.findIndex(r => {
    const keys = r.map(headerKey)
    return keys.includes('first_name') && keys.includes('last_name')
  })
}

/**
 * Parse raw Connections.csv content into normalized connection objects.
 * @param {string} content
 * @returns {Array<{ first_name: string, last_name: string, full_name: string, company_raw: string, position: string, connected_on: string|null, profile_url: string, email: string }>}
 */
export function parseConnectionsCsv(content = '') {
  if (!content || typeof content !== 'string') return []

  const rows = parseCsv(content)
  const headerIdx = findHeaderIndex(rows)
  if (headerIdx === -1) return []

  const headers = rows[headerIdx].map(headerKey)
  const dataRows = rows.slice(headerIdx + 1)
  const indexOf = (key) => headers.indexOf(key)

  const connections = []
  for (const r of dataRows) {
    const get = (key) => {
      const i = indexOf(key)
      return i === -1 ? '' : String(r[i] ?? '').trim()
    }

    const first = get('first_name')
    const last = get('last_name')
    if (!first && !last) continue

    connections.push({
      first_name: first,
      last_name: last,
      full_name: [first, last].filter(Boolean).join(' '),
      company_raw: get('company_raw'),
      position: get('position'),
      connected_on: parseLinkedInDate(get('connected_on')),
      profile_url: get('profile_url'),
      // Captured in-memory only; storage intentionally drops this by default.
      email: get('email'),
    })
  }

  return connections
}

export default {
  parseCsv,
  parseConnectionsCsv,
  parseLinkedInDate,
}
