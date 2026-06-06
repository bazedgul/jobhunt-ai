/**
 * Multi-Provider AI Service
 *
 * Supports multiple AI providers with automatic fallback and load balancing
 * Rotates between providers to distribute load and handle rate limits
 */

// Provider configurations
const PROVIDERS = {
  groq: {
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile',
    keys: [
      import.meta.env.VITE_GROQ_API_KEY,
      import.meta.env.VITE_GROQ_API_KEY_2,
    ].filter(Boolean),
    maxTokens: 4000,
    supportsJson: true,
  },
  cerebras: {
    name: 'Cerebras',
    baseUrl: 'https://api.cerebras.ai/v1/chat/completions',
    model: 'llama-3.3-70b',
    keys: [
      import.meta.env.VITE_CEREBRAS_API_KEY,
      import.meta.env.VITE_CEREBRAS_API_KEY_2,
    ].filter(Boolean),
    maxTokens: 4000,
    supportsJson: true,
  },
  sambanova: {
    name: 'SambaNova',
    baseUrl: 'https://api.sambanova.ai/v1/chat/completions',
    model: 'Meta-Llama-3.1-70B-Instruct',
    keys: [
      import.meta.env.VITE_SAMBANOVA_API_KEY,
      import.meta.env.VITE_SAMBANOVA_API_KEY_2,
    ].filter(Boolean),
    maxTokens: 4000,
    supportsJson: true,
  },
  openrouter: {
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    keys: [
      import.meta.env.VITE_OPENROUTER_API_KEY,
      import.meta.env.VITE_OPENROUTER_API_KEY_2,
    ].filter(Boolean),
    maxTokens: 4000,
    supportsJson: false, // OpenRouter free models may not support JSON mode
    headers: (key) => ({
      'Authorization': `Bearer ${key}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'JobHunt AI',
    }),
  },
  deepseek: {
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1/chat/completions',
    model: 'deepseek-chat',
    keys: [
      import.meta.env.VITE_DEEPSEEK_API_KEY,
      import.meta.env.VITE_DEEPSEEK_API_KEY_2,
    ].filter(Boolean),
    maxTokens: 4000,
    supportsJson: true,
  },
  cohere: {
    name: 'Cohere',
    baseUrl: 'https://api.cohere.ai/v1/chat',
    model: 'command-r-plus',
    keys: [
      import.meta.env.VITE_COHERE_API_KEY,
      import.meta.env.VITE_COHERE_API_KEY_2,
    ].filter(Boolean),
    maxTokens: 4000,
    supportsJson: false,
    isCohere: true, // Different API format
  },
  gemini: {
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    model: 'gemini-1.5-flash',
    keys: [
      import.meta.env.VITE_GEMINI_API_KEY,
      import.meta.env.VITE_GEMINI_API_KEY_2,
    ].filter(Boolean),
    maxTokens: 4000,
    supportsJson: true,
    isGemini: true, // Different API format
  },
}

// Provider priority order (fastest/most reliable first)
const PROVIDER_ORDER = ['groq', 'cerebras', 'sambanova', 'deepseek', 'openrouter', 'cohere', 'gemini']

// Track current key index for each provider
const keyIndices = {}
PROVIDER_ORDER.forEach(p => keyIndices[p] = 0)

// Track provider errors for smart rotation
const providerErrors = {}
PROVIDER_ORDER.forEach(p => providerErrors[p] = 0)

// Current provider index for round-robin
let currentProviderIndex = 0

/**
 * Get available providers (those with at least one key)
 */
export const getAvailableProviders = () => {
  return PROVIDER_ORDER.filter(p => PROVIDERS[p].keys.length > 0)
}

/**
 * Get next provider using round-robin with error tracking
 */
const getNextProvider = () => {
  const available = getAvailableProviders()
  if (available.length === 0) return null

  // Sort by error count (prefer providers with fewer errors)
  const sorted = [...available].sort((a, b) => providerErrors[a] - providerErrors[b])

  // Pick the first provider with fewest errors
  return sorted[0]
}

/**
 * Rotate to next key for a provider
 */
const rotateKey = (providerName) => {
  const provider = PROVIDERS[providerName]
  if (!provider || provider.keys.length <= 1) return
  keyIndices[providerName] = (keyIndices[providerName] + 1) % provider.keys.length
  console.log(`[AI] Rotated ${providerName} to key ${keyIndices[providerName] + 1}`)
}

/**
 * Get current key for a provider
 */
const getKey = (providerName) => {
  const provider = PROVIDERS[providerName]
  if (!provider || provider.keys.length === 0) return null
  return provider.keys[keyIndices[providerName]]
}

/**
 * Call Cohere API (different format)
 */
const callCohere = async (provider, key, messages, options) => {
  const response = await fetch(provider.baseUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: provider.model,
      message: messages[messages.length - 1].content,
      preamble: messages[0]?.role === 'system' ? messages[0].content : undefined,
      temperature: options.temperature || 0.3,
      max_tokens: options.maxTokens || provider.maxTokens,
    }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || `Cohere API error: ${response.status}`)
  }

  const data = await response.json()
  return data.text || ''
}

/**
 * Call Gemini API (different format)
 */
const callGemini = async (provider, key, messages, options) => {
  const url = `${provider.baseUrl}/${provider.model}:generateContent?key=${key}`

  // Convert messages to Gemini format
  const contents = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }))

  const systemInstruction = messages.find(m => m.role === 'system')?.content

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
      generationConfig: {
        temperature: options.temperature || 0.3,
        maxOutputTokens: options.maxTokens || provider.maxTokens,
        responseMimeType: options.jsonMode ? 'application/json' : 'text/plain',
      },
    }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error?.message || `Gemini API error: ${response.status}`)
  }

  const data = await response.json()
  return data.candidates?.[0]?.content?.parts?.[0]?.text || ''
}

/**
 * Call OpenAI-compatible API
 */
const callOpenAICompatible = async (provider, key, messages, options) => {
  const headers = provider.headers
    ? provider.headers(key)
    : {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      }

  if (!headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  const body = {
    model: provider.model,
    messages,
    temperature: options.temperature || 0.3,
    max_tokens: options.maxTokens || provider.maxTokens,
  }

  // Add JSON mode if supported and requested
  if (options.jsonMode && provider.supportsJson) {
    body.response_format = { type: 'json_object' }
  }

  const response = await fetch(provider.baseUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error?.message || `API error: ${response.status}`)
  }

  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}

/**
 * Main AI call function with automatic provider fallback
 */
export const callAI = async (messages, options = {}) => {
  const {
    timeout = 45000,
    maxRetries = 3,
    jsonMode = false,
    preferredProvider = null,
  } = options

  const available = getAvailableProviders()
  if (available.length === 0) {
    throw new Error('No AI providers configured. Add API keys to .env file.')
  }

  // Start with preferred provider or get next in rotation
  let providersToTry = preferredProvider && available.includes(preferredProvider)
    ? [preferredProvider, ...available.filter(p => p !== preferredProvider)]
    : available

  let lastError = null

  for (const providerName of providersToTry) {
    const provider = PROVIDERS[providerName]
    const key = getKey(providerName)

    if (!key) continue

    console.log(`[AI] Trying ${provider.name}...`)

    try {
      let result

      // Create timeout promise
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Request timeout')), timeout)
      )

      // Call appropriate API
      const callPromise = provider.isCohere
        ? callCohere(provider, key, messages, { ...options, jsonMode })
        : provider.isGemini
          ? callGemini(provider, key, messages, { ...options, jsonMode })
          : callOpenAICompatible(provider, key, messages, { ...options, jsonMode })

      result = await Promise.race([callPromise, timeoutPromise])

      // Success! Reset error count for this provider
      providerErrors[providerName] = Math.max(0, providerErrors[providerName] - 1)

      console.log(`[AI] Success with ${provider.name}`)
      return result

    } catch (error) {
      lastError = error
      console.warn(`[AI] ${provider.name} failed:`, error.message)

      // Increment error count
      providerErrors[providerName]++

      // If it's an API key error, rotate the key
      if (error.message.includes('Invalid API Key') ||
          error.message.includes('401') ||
          error.message.includes('403') ||
          error.message.includes('Unauthorized')) {
        rotateKey(providerName)
      }

      // Continue to next provider
    }
  }

  throw new Error(`All AI providers failed. Last error: ${lastError?.message || 'Unknown error'}`)
}

/**
 * Convenience function for text generation
 */
export const generateText = async (prompt, systemPrompt = '', options = {}) => {
  const messages = []
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt })
  }
  messages.push({ role: 'user', content: prompt })

  return callAI(messages, options)
}

/**
 * Convenience function for JSON generation
 */
export const generateJSON = async (prompt, systemPrompt = '', options = {}) => {
  const result = await generateText(prompt, systemPrompt, { ...options, jsonMode: true })

  // Try to parse JSON from response
  try {
    // Clean up response (remove markdown code blocks if present)
    let jsonStr = result
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim()

    return JSON.parse(jsonStr)
  } catch (e) {
    console.error('Failed to parse JSON:', e)
    throw new Error('AI response was not valid JSON')
  }
}

/**
 * Check if any AI provider is configured
 */
export const isAIConfigured = () => {
  return getAvailableProviders().length > 0
}

export default {
  callAI,
  generateText,
  generateJSON,
  isAIConfigured,
  getAvailableProviders,
}
