/**
 * Fetch with Timeout Utility
 * Production-ready fetch wrapper with timeout and retry support
 */

/**
 * Fetch with timeout support
 * @param {string} url - The URL to fetch
 * @param {Object} options - Fetch options
 * @param {number} timeout - Timeout in milliseconds (default: 30000)
 * @returns {Promise<Response>}
 */
export const fetchWithTimeout = async (url, options = {}, timeout = 30000) => {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    return response
  } catch (error) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      throw new Error(`Request timed out after ${timeout / 1000}s`)
    }
    throw error
  }
}

/**
 * Fetch with retry support
 * @param {string} url - The URL to fetch
 * @param {Object} options - Fetch options
 * @param {Object} config - Retry configuration
 * @param {number} config.timeout - Timeout per request (default: 30000)
 * @param {number} config.retries - Number of retries (default: 2)
 * @param {number} config.retryDelay - Delay between retries in ms (default: 1000)
 * @returns {Promise<Response>}
 */
export const fetchWithRetry = async (url, options = {}, config = {}) => {
  const { timeout = 30000, retries = 2, retryDelay = 1000 } = config
  let lastError = null

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fetchWithTimeout(url, options, timeout)
    } catch (error) {
      lastError = error
      console.warn(`Fetch attempt ${attempt + 1} failed:`, error.message)

      if (attempt < retries) {
        // Wait before retry, with exponential backoff
        await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)))
      }
    }
  }

  throw lastError
}

/**
 * Safe JSON fetch - returns parsed JSON or error object
 * @param {string} url - The URL to fetch
 * @param {Object} options - Fetch options
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Promise<{data: any, error: Error|null}>}
 */
export const safeFetchJSON = async (url, options = {}, timeout = 30000) => {
  try {
    const response = await fetchWithTimeout(url, options, timeout)

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error')
      return {
        data: null,
        error: new Error(`HTTP ${response.status}: ${errorText}`),
        status: response.status,
      }
    }

    const data = await response.json()
    return { data, error: null, status: response.status }
  } catch (error) {
    return {
      data: null,
      error,
      status: 0,
    }
  }
}

/**
 * Validation utilities for form inputs
 */
export const validators = {
  // Required field
  required: (value, fieldName = 'Field') => {
    if (!value || (typeof value === 'string' && !value.trim())) {
      return `${fieldName} is required`
    }
    return null
  },

  // Min length
  minLength: (value, min, fieldName = 'Field') => {
    if (value && value.length < min) {
      return `${fieldName} must be at least ${min} characters`
    }
    return null
  },

  // Max length
  maxLength: (value, max, fieldName = 'Field') => {
    if (value && value.length > max) {
      return `${fieldName} must be less than ${max} characters`
    }
    return null
  },

  // Email format
  email: (value) => {
    if (!value) return null
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(value)) {
      return 'Please enter a valid email address'
    }
    return null
  },

  // URL format
  url: (value, fieldName = 'URL') => {
    if (!value) return null
    try {
      new URL(value)
      return null
    } catch {
      return `Please enter a valid ${fieldName}`
    }
    return null
  },

  // LinkedIn URL
  linkedinUrl: (value) => {
    if (!value) return null
    if (!value.includes('linkedin.com')) {
      return 'Please enter a valid LinkedIn URL'
    }
    return validators.url(value, 'LinkedIn URL')
  },

  // Phone format (basic)
  phone: (value) => {
    if (!value) return null
    // Remove all non-digit characters for validation
    const digits = value.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) {
      return 'Please enter a valid phone number'
    }
    return null
  },

  // GitHub username
  githubUsername: (value) => {
    if (!value) return null
    // GitHub usernames: alphanumeric and hyphens, no consecutive hyphens, max 39 chars
    const usernameRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/
    if (!usernameRegex.test(value)) {
      return 'Please enter a valid GitHub username'
    }
    return null
  },

  // Salary (positive number)
  salary: (value, fieldName = 'Salary') => {
    if (value === null || value === undefined || value === '') return null
    const num = Number(value)
    if (isNaN(num) || num < 0) {
      return `${fieldName} must be a positive number`
    }
    if (num > 10000000) {
      return `${fieldName} seems too high`
    }
    return null
  },

  // Salary range (min < max)
  salaryRange: (min, max) => {
    if (!min || !max) return null
    if (Number(min) > Number(max)) {
      return 'Minimum salary cannot be greater than maximum'
    }
    return null
  },
}

/**
 * Validate form data against rules
 * @param {Object} data - Form data
 * @param {Object} rules - Validation rules { fieldName: [validator, ...args] }
 * @returns {Object} - { isValid: boolean, errors: { fieldName: string } }
 */
export const validateForm = (data, rules) => {
  const errors = {}

  for (const [field, fieldRules] of Object.entries(rules)) {
    for (const rule of fieldRules) {
      const [validatorName, ...args] = Array.isArray(rule) ? rule : [rule]
      const validator = validators[validatorName]

      if (validator) {
        const error = validator(data[field], ...args)
        if (error) {
          errors[field] = error
          break // Stop at first error for this field
        }
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Sanitize input data for database
 * @param {Object} data - Input data
 * @param {Object} fieldTypes - Field type definitions
 * @returns {Object} - Sanitized data
 */
export const sanitizeForDB = (data, fieldTypes = {}) => {
  const sanitized = { ...data }

  // Integer fields - convert empty to null
  const integerFields = fieldTypes.integers || []
  integerFields.forEach(field => {
    if (field in sanitized) {
      if (sanitized[field] === '' || sanitized[field] === undefined) {
        sanitized[field] = null
      } else {
        const num = parseInt(sanitized[field], 10)
        sanitized[field] = isNaN(num) ? null : num
      }
    }
  })

  // Array fields - ensure valid arrays
  const arrayFields = fieldTypes.arrays || []
  arrayFields.forEach(field => {
    if (field in sanitized) {
      if (!Array.isArray(sanitized[field])) {
        sanitized[field] = []
      }
    }
  })

  // Object fields - ensure valid objects
  const objectFields = fieldTypes.objects || []
  objectFields.forEach(field => {
    if (field in sanitized) {
      if (sanitized[field] === undefined || sanitized[field] === null) {
        sanitized[field] = {}
      }
    }
  })

  // String fields - trim and sanitize
  const stringFields = fieldTypes.strings || []
  stringFields.forEach(field => {
    if (field in sanitized && typeof sanitized[field] === 'string') {
      sanitized[field] = sanitized[field].trim()
    }
  })

  // Remove undefined values
  Object.keys(sanitized).forEach(key => {
    if (sanitized[key] === undefined) {
      delete sanitized[key]
    }
  })

  return sanitized
}

export default {
  fetchWithTimeout,
  fetchWithRetry,
  safeFetchJSON,
  validators,
  validateForm,
  sanitizeForDB,
}
