/**
 * Universal AI Client
 * Routes requests to the correct provider based on settings
 * Production-ready with timeouts and error handling
 */

import {
  AI_PROVIDERS,
  PROVIDER_PRIORITY,
  FEATURE_PROVIDERS,
  getProvider,
  getProviderApiKey,
  getAllProviderKeys,
  hasValidApiKey,
} from './providers.js'
import { fetchWithTimeout } from '../utils/fetchWithTimeout.js'
import { sanitizeMessages } from './piiStripper.js'
import { isOverDailyBudget, recordProviderUsage } from './budgetGuard.js'
import { safeStorage } from './envHelper.js'

// Default timeout for AI calls
const AI_TIMEOUT = 45000 // 45 seconds

// AI Settings storage key
const AI_SETTINGS_KEY = 'ai_settings'

// Get current AI settings
export const getAISettings = () => {
  const defaults = {
    defaultProvider: 'groq',
    featureProviders: {}, // { featureName: providerId }
    autoFallback: true,
  }

  try {
    const stored = safeStorage.getItem(AI_SETTINGS_KEY)
    return stored ? { ...defaults, ...JSON.parse(stored) } : defaults
  } catch {
    return defaults
  }
}

// Save AI settings
export const saveAISettings = (settings) => {
  safeStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings))
}

// Get provider for a specific feature
export const getProviderForFeature = (featureName) => {
  const settings = getAISettings()
  // Priority: user settings > feature-specific defaults > default provider
  const providerId =
    settings.featureProviders[featureName] ||
    FEATURE_PROVIDERS[featureName] ||
    settings.defaultProvider ||
    FEATURE_PROVIDERS.default
  return getProvider(providerId)
}

/**
 * Universal AI Chat Completion
 * @param {Object} options
 * @param {string} options.feature - Feature name for provider selection
 * @param {Array} options.messages - Chat messages
 * @param {boolean} options.jsonMode - Enable JSON response format
 * @param {number} options.temperature - Temperature (0-1)
 * @param {number} options.maxTokens - Max tokens
 * @param {string} options.providerId - Override provider (optional)
 * @param {boolean} [options.stripCandidatePII=true] - Scrub PII from prompt
 * @param {string} [options.userId=null] - User ID for usage accounting
 * @returns {Promise<Object>} - AI response
 */
export const aiChat = async ({
  feature = 'default',
  messages,
  jsonMode = false,
  temperature = 0.7,
  maxTokens = 4000,
  providerId = null,
  stripCandidatePII = true,
  userId = null,
}) => {
  const settings = getAISettings()

  // Sanitize candidate PII to protect privacy
  const sanitizedMessages = stripCandidatePII ? sanitizeMessages(messages) : messages

  // Get provider (override > feature-specific > default)
  let provider = providerId
    ? getProvider(providerId)
    : getProviderForFeature(feature)

  // Try providers in order until one works
  const providersToTry = settings.autoFallback
    ? [provider.id, ...PROVIDER_PRIORITY.filter(p => p !== provider.id)]
    : [provider.id]

  let lastError = null

  for (const tryProviderId of providersToTry) {
    // Check 80% daily budget guard
    if (isOverDailyBudget(tryProviderId)) {
      continue
    }

    const tryProvider = getProvider(tryProviderId)

    // Get all available keys for this provider
    const allKeys = getAllProviderKeys(tryProviderId)

    if (allKeys.length === 0) {
      console.log(`Skipping ${tryProviderId}: No API key`)
      continue
    }

    // Try each key for this provider
    for (const apiKey of allKeys) {
      try {
        const response = await callProvider(tryProvider, apiKey, {
          messages: sanitizedMessages,
          jsonMode,
          temperature,
          maxTokens,
        })

        // Record successful call towards daily budget
        recordProviderUsage(tryProviderId, response.usage?.total_tokens || 0, userId)

        return {
          ...response,
          provider: tryProviderId,
        }
      } catch (error) {
        console.error(`AI Error (${tryProviderId}):`, error.message)
        lastError = error

        // If rate limited, try next key
        if (error.message?.toLowerCase().includes('rate limit')) {
          console.log(`Rate limited on ${tryProviderId}, trying next key...`)
          continue
        }

        if (!settings.autoFallback) {
          throw error
        }
        // Continue to next key/provider
      }
    }
  }

  throw lastError || new Error('No AI providers available. Please configure at least one API key: VITE_GROQ_API_KEY, VITE_GEMINI_API_KEY, or VITE_OPENROUTER_API_KEY')
}

/**
 * Call a specific AI provider
 */
const callProvider = async (provider, apiKey, options) => {
  const { messages, jsonMode, temperature, maxTokens } = options

  // Handle Google Gemini separately (different API format)
  if (provider.isGemini) {
    return callGemini(provider, apiKey, options)
  }

  // Handle Cohere separately (different API format)
  if (provider.isCohere) {
    return callCohere(provider, apiKey, options)
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
    ...(provider.extraHeaders || {}),
  }

  const body = {
    model: provider.model,
    messages,
    temperature,
    max_tokens: maxTokens,
  }

  // Add JSON mode if supported
  if (jsonMode && provider.features?.jsonMode) {
    body.response_format = { type: 'json_object' }
  }

  const response = await fetchWithTimeout(provider.url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  }, AI_TIMEOUT)

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error?.message || `${provider.name} API error: ${response.status}`)
  }

  const data = await response.json()
  const content = data.choices?.[0]?.message?.content

  if (!content) {
    throw new Error('No content in AI response')
  }

  return {
    content,
    parsed: jsonMode ? JSON.parse(content) : null,
    usage: data.usage,
    model: data.model,
  }
}

/**
 * Call Cohere API (different format)
 */
const callCohere = async (provider, apiKey, options) => {
  const { messages, temperature, maxTokens } = options

  // Convert messages to Cohere format
  const chatHistory = messages.slice(0, -1).map(msg => ({
    role: msg.role === 'assistant' ? 'CHATBOT' : 'USER',
    message: msg.content,
  }))

  const lastMessage = messages[messages.length - 1]

  const body = {
    model: provider.model,
    message: lastMessage.content,
    chat_history: chatHistory,
    temperature,
    max_tokens: maxTokens,
  }

  const response = await fetchWithTimeout(provider.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  }, AI_TIMEOUT)

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || `Cohere API error: ${response.status}`)
  }

  const data = await response.json()
  const content = data.text

  if (!content) {
    throw new Error('No content in Cohere response')
  }

  return {
    content,
    parsed: null, // Cohere doesn't support JSON mode natively
    usage: data.meta?.tokens,
    model: provider.model,
  }
}

/**
 * Call Google Gemini API (different format)
 */
const callGemini = async (provider, apiKey, options) => {
  const { messages, jsonMode, temperature, maxTokens } = options

  // Convert OpenAI messages to Gemini format
  const contents = messages.map(msg => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }))

  // Gemini uses query param for API key
  const url = `${provider.url}?key=${apiKey}`

  const body = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
    },
  }

  // Add JSON mode instruction
  if (jsonMode) {
    body.generationConfig.responseMimeType = 'application/json'
  }

  const response = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, AI_TIMEOUT)

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error?.message || `Gemini API error: ${response.status}`)
  }

  const data = await response.json()
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text

  if (!content) {
    throw new Error('No content in Gemini response')
  }

  return {
    content,
    parsed: jsonMode ? JSON.parse(content) : null,
    usage: data.usageMetadata,
    model: provider.model,
  }
}

/**
 * Quick helper for JSON responses
 */
export const aiJSON = async (options) => {
  const response = await aiChat({ ...options, jsonMode: true })

  // If already parsed, return it
  if (response.parsed) {
    return response.parsed
  }

  // Otherwise, try to parse the content manually
  try {
    // Extract JSON from content (handle markdown code blocks)
    let content = response.content
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (jsonMatch) {
      content = jsonMatch[1]
    }
    return JSON.parse(content.trim())
  } catch (e) {
    console.error('Failed to parse JSON from response:', e)
    throw new Error('Failed to parse JSON response from AI')
  }
}

/**
 * Test provider connection
 */
export const testProvider = async (providerId) => {
  const provider = getProvider(providerId)
  const apiKey = getProviderApiKey(providerId)

  if (!apiKey) {
    return { success: false, error: 'No API key configured' }
  }

  try {
    const response = await callProvider(provider, apiKey, {
      messages: [{ role: 'user', content: 'Say "OK" in one word.' }],
      jsonMode: false,
      temperature: 0,
      maxTokens: 10,
    })

    return { success: true, model: response.model }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

/**
 * Get provider status (has key, is working)
 */
export const getProviderStatus = async (providerId) => {
  const hasKey = hasValidApiKey(providerId)

  if (!hasKey) {
    return { hasKey: false, working: false, error: 'No API key' }
  }

  const test = await testProvider(providerId)
  return {
    hasKey: true,
    working: test.success,
    error: test.error || null,
    model: test.model || null,
  }
}

export default {
  aiChat,
  aiJSON,
  getAISettings,
  saveAISettings,
  getProviderForFeature,
  testProvider,
  getProviderStatus,
}
