/**
 * AI Provider Configurations
 * All providers use OpenAI-compatible API format
 */

export const AI_PROVIDERS = {
  groq: {
    id: 'groq',
    name: 'Groq',
    model: 'llama-3.3-70b-versatile',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    keyEnv: 'VITE_GROQ_API_KEY',
    description: 'Fastest inference, LLaMA 3.3 70B',
    tier: 'free',
    rateLimit: '14,400 req/day',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    model: 'gemini-1.5-flash',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
    keyEnv: 'VITE_GEMINI_API_KEY',
    description: 'Fast & free, Gemini 1.5 Flash',
    tier: 'free',
    rateLimit: '15 req/min free',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
    // Gemini uses different API format
    isGemini: true,
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    model: 'meta-llama/llama-3.1-70b-instruct:free',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    keyEnv: 'VITE_OPENROUTER_API_KEY',
    description: 'Free LLaMA 3.1 70B model',
    tier: 'free',
    rateLimit: 'Free model available',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
    extraHeaders: {
      'HTTP-Referer': 'https://jobhunt-ai.vercel.app',
      'X-Title': 'JobHunt AI',
    },
  },
}

// Default provider order (fallback chain)
export const PROVIDER_PRIORITY = ['openrouter', 'groq', 'gemini']

// Feature-specific default providers
export const FEATURE_PROVIDERS = {
  jobMatching: 'openrouter', // Job AI uses OpenRouter (free LLaMA)
  interviewPrep: 'groq',     // Interview uses Groq
  coverLetter: 'groq',       // Cover letter uses Groq
  learning: 'groq',          // Learning uses Groq
  businessAnalysis: 'groq',  // Client business analysis uses Groq
  default: 'groq',           // General default
}

// Get provider by ID
export const getProvider = (providerId) => {
  return AI_PROVIDERS[providerId] || AI_PROVIDERS.groq
}

// Get available providers for a subscription tier
export const getProvidersForTier = (tier) => {
  const tierLevels = { free: 0, pro: 1, master: 2 }
  const userLevel = tierLevels[tier] || 0

  return Object.values(AI_PROVIDERS).filter(provider => {
    const providerLevel = tierLevels[provider.tier] || 0
    return providerLevel <= userLevel
  })
}

// Check if provider is available for tier
export const isProviderAvailable = (providerId, tier) => {
  const provider = AI_PROVIDERS[providerId]
  if (!provider) return false

  const tierLevels = { free: 0, pro: 1, master: 2 }
  const userLevel = tierLevels[tier] || 0
  const providerLevel = tierLevels[provider.tier] || 0

  return providerLevel <= userLevel
}

// Get API key for provider from environment or localStorage
export const getProviderApiKey = (providerId) => {
  const provider = AI_PROVIDERS[providerId]
  if (!provider) return null

  // Check environment variable first
  const envKey = import.meta.env[provider.keyEnv]
  if (envKey) return envKey

  // Check localStorage for user-provided keys
  const storedKeys = JSON.parse(localStorage.getItem('ai_api_keys') || '{}')
  return storedKeys[providerId] || null
}

// Save API key to localStorage
export const saveProviderApiKey = (providerId, apiKey) => {
  const storedKeys = JSON.parse(localStorage.getItem('ai_api_keys') || '{}')
  storedKeys[providerId] = apiKey
  localStorage.setItem('ai_api_keys', JSON.stringify(storedKeys))
}

// Remove API key from localStorage
export const removeProviderApiKey = (providerId) => {
  const storedKeys = JSON.parse(localStorage.getItem('ai_api_keys') || '{}')
  delete storedKeys[providerId]
  localStorage.setItem('ai_api_keys', JSON.stringify(storedKeys))
}

// Check if provider has valid API key
export const hasValidApiKey = (providerId) => {
  const key = getProviderApiKey(providerId)
  return key && key.length > 10
}

export default AI_PROVIDERS
