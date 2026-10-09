/**
 * PII Stripper for LLM Prompts
 * Ensures candidate private details (email, phone, home address, social profile links)
 * are never transmitted to external AI providers.
 */

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
const PHONE_REGEX = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/g
const URL_REGEX = /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_+.~#?&//=]*)/gi
const ADDRESS_STREET_REGEX = /\b\d+\s+[A-Za-z0-9\s,.'-]{3,30}\s+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct)\b/gi

/**
 * Strip personally identifiable information from a text string
 * @param {string} text
 * @returns {string} Sanitized text
 */
export function stripPII(text = '') {
  if (!text || typeof text !== 'string') return ''

  return text
    .replace(EMAIL_REGEX, '[EMAIL REDACTED]')
    .replace(PHONE_REGEX, (match) => {
      // Don't redact simple years or numbers like 2024 or 1234
      const digitsOnly = match.replace(/\D/g, '')
      if (digitsOnly.length >= 7 && digitsOnly.length <= 15) {
        return '[PHONE REDACTED]'
      }
      return match
    })
    .replace(ADDRESS_STREET_REGEX, '[ADDRESS REDACTED]')
    .replace(URL_REGEX, (match) => {
      // Don't redact general domain references if needed, but redact personal profiles
      if (
        match.includes('linkedin.com') ||
        match.includes('github.com') ||
        match.includes('twitter.com') ||
        match.includes('x.com') ||
        match.includes('vercel.app') ||
        match.includes('portfolio')
      ) {
        return '[LINK REDACTED]'
      }
      return match
    })
}

/**
 * Sanitize all messages in an OpenAI-format messages array
 * @param {Array<{role: string, content: string}>} messages
 * @returns {Array<{role: string, content: string}>}
 */
export function sanitizeMessages(messages = []) {
  return messages.map(msg => ({
    ...msg,
    content: stripPII(msg.content),
  }))
}

export default {
  stripPII,
  sanitizeMessages,
}
