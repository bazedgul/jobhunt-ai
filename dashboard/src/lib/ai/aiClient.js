/**
 * Universal AI Client
 * Routes requests to the correct provider based on settings
 * Production-ready with timeouts and error handling
 * Supports multiple API keys with auto-rotation on rate limit
 */

import {
  AI_PROVIDERS,
  PROVIDER_PRIORITY,
  FEATURE_PROVIDERS,
  getProvider,
  getProviderApiKey,
  getAllProviderApiKeys,
  rotateProviderApiKey,
  getProviderKeyCount,
  hasValidApiKey,
} from './providers'
import { fetchWithTimeout } from '../utils/fetchWithTimeout'

// Default timeout for AI calls
const AI_TIMEOUT = 45000 // 45 seconds

// Helper to clean markdown code blocks from JSON responses
const cleanJsonResponse = (content) => {
  if (!content) return content
  // Remove ```json and ``` wrappers
  let cleaned = content.trim()
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7)
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3)
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3)
  }
  return cleaned.trim()
}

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
    const stored = localStorage.getItem(AI_SETTINGS_KEY)
    return stored ? { ...defaults, ...JSON.parse(stored) } : defaults
  } catch {
    return defaults
  }
}

// Save AI settings
export const saveAISettings = (settings) => {
  localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings))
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
 * @returns {Promise<Object>} - AI response
 */
export const aiChat = async ({
  feature = 'default',
  messages,
  jsonMode = false,
  temperature = 0.7,
  maxTokens = 4000,
  providerId = null,
}) => {
  const settings = getAISettings()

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
    const tryProvider = getProvider(tryProviderId)
    const keyCount = getProviderKeyCount(tryProviderId)

    if (keyCount === 0) {
      continue
    }

    // Try the provider once (key rotation doesn't help if same org)
    const apiKey = getProviderApiKey(tryProviderId)

    if (!apiKey) {
      continue
    }

    try {
      const response = await callProvider(tryProvider, apiKey, {
        messages,
        jsonMode,
        temperature,
        maxTokens,
      })

      return {
        ...response,
        provider: tryProviderId,
      }
    } catch (error) {
      console.error(`✗ ${tryProviderId} failed:`, error.message)
      lastError = error

      // Check if it's an error that means "try next provider"
      const shouldTryNextProvider =
        error.message?.includes('429') ||
        error.message?.includes('402') ||
        error.message?.includes('rate limit') ||
        error.message?.includes('Rate limit') ||
        error.message?.includes('quota') ||
        error.message?.includes('Credit limit') ||
        error.message?.includes('Payment Required') ||
        error.message?.includes('insufficient') ||
        error.message?.includes('exceeded')

      if (shouldTryNextProvider && settings.autoFallback) {
        continue // Try next provider
      }

      if (!settings.autoFallback) {
        throw error
      }

      // For other errors, still try next provider
      continue
    }
  }

  throw lastError || new Error('No AI providers available')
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
    parsed: jsonMode ? JSON.parse(cleanJsonResponse(content)) : null,
    usage: data.usage,
    model: data.model,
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
    parsed: jsonMode ? JSON.parse(cleanJsonResponse(content)) : null,
    usage: data.usageMetadata,
    model: provider.model,
  }
}

/**
 * Call Cohere API v2 (different format)
 */
const callCohere = async (provider, apiKey, options) => {
  const { messages, jsonMode, temperature, maxTokens } = options

  // Cohere v2 uses messages array similar to OpenAI
  const cohereMessages = messages.map(msg => ({
    role: msg.role === 'assistant' ? 'assistant' : msg.role === 'system' ? 'system' : 'user',
    content: msg.content,
  }))

  const body = {
    model: provider.model,
    messages: cohereMessages,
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
  const content = data.message?.content?.[0]?.text || data.text

  if (!content) {
    throw new Error('No content in Cohere response')
  }

  return {
    content,
    parsed: jsonMode ? JSON.parse(cleanJsonResponse(content)) : null,
    usage: data.usage,
    model: provider.model,
  }
}

/**
 * Quick helper for JSON responses
 */
export const aiJSON = async (options) => {
  const response = await aiChat({ ...options, jsonMode: true })
  return response.parsed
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
