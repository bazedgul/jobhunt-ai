/**
 * AI Provider Configurations
 * All providers use OpenAI-compatible API format
 * Multiple keys supported for load balancing
 */

export const AI_PROVIDERS = {
  // ===== GROQ (Fast, Free) =====
  groq: {
    id: 'groq',
    name: 'Groq',
    model: 'llama-3.1-8b-instant',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    keyEnv: 'VITE_GROQ_API_KEY',
    keyEnv2: 'VITE_GROQ_API_KEY_2',
    description: 'Fast LLaMA 3.1 8B (500k tokens/day)',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 8192 },
  },
  groq_large: {
    id: 'groq_large',
    name: 'Groq 70B',
    model: 'llama-3.3-70b-versatile',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    keyEnv: 'VITE_GROQ_API_KEY',
    keyEnv2: 'VITE_GROQ_API_KEY_2',
    description: 'LLaMA 3.3 70B (100k tokens/day)',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 8192 },
  },

  // ===== CEREBRAS (Very Fast, Free) =====
  cerebras: {
    id: 'cerebras',
    name: 'Cerebras',
    model: 'llama3.1-8b',
    url: 'https://api.cerebras.ai/v1/chat/completions',
    keyEnv: 'VITE_CEREBRAS_API_KEY',
    keyEnv2: 'VITE_CEREBRAS_API_KEY_2',
    description: 'Fastest inference, LLaMA 3.1 8B',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 8192 },
  },

  // ===== SAMBANOVA (Fast, Free) =====
  sambanova: {
    id: 'sambanova',
    name: 'SambaNova',
    model: 'Meta-Llama-3.1-8B-Instruct',
    url: 'https://api.sambanova.ai/v1/chat/completions',
    keyEnv: 'VITE_SAMBANOVA_API_KEY',
    keyEnv2: 'VITE_SAMBANOVA_API_KEY_2',
    description: 'Fast LLaMA 3.1 8B',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 4096 },
  },

  // ===== DEEPSEEK (Cheap, Good) =====
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    model: 'deepseek-chat',
    url: 'https://api.deepseek.com/v1/chat/completions',
    keyEnv: 'VITE_DEEPSEEK_API_KEY',
    keyEnv2: 'VITE_DEEPSEEK_API_KEY_2',
    description: 'DeepSeek Chat (very cheap)',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 8192 },
  },

  // ===== TOGETHER AI (Free credits) =====
  together: {
    id: 'together',
    name: 'Together AI',
    model: 'meta-llama/Llama-3.2-11B-Vision-Instruct-Turbo',
    url: 'https://api.together.xyz/v1/chat/completions',
    keyEnv: 'VITE_TOGETHER_API_KEY',
    description: '$25 free credit',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 4096 },
  },

  // ===== COHERE (5000 calls/month free) =====
  cohere: {
    id: 'cohere',
    name: 'Cohere',
    model: 'command-r',
    url: 'https://api.cohere.ai/v1/chat',
    keyEnv: 'VITE_COHERE_API_KEY',
    keyEnv2: 'VITE_COHERE_API_KEY_2',
    description: '5000 calls/month free',
    tier: 'free',
    features: { jsonMode: false, streaming: true, maxTokens: 4096 },
    isCohere: true,
  },

  // ===== OPENROUTER (Multiple models) =====
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    model: 'mistralai/mistral-7b-instruct:free',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    keyEnv: 'VITE_OPENROUTER_API_KEY',
    keyEnv2: 'VITE_OPENROUTER_API_KEY_2',
    description: 'Free Mistral 7B',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 8192 },
    extraHeaders: {
      'HTTP-Referer': 'https://jobhunt-ai.vercel.app',
      'X-Title': 'JobHunt AI',
    },
  },

  // ===== HUGGINGFACE (Free) =====
  huggingface: {
    id: 'huggingface',
    name: 'HuggingFace',
    model: 'mistralai/Mistral-7B-Instruct-v0.3',
    url: 'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3/v1/chat/completions',
    keyEnv: 'VITE_HUGGINGFACE_API_KEY',
    description: 'Free Mistral 7B',
    tier: 'free',
    features: { jsonMode: false, streaming: false, maxTokens: 4096 },
  },

  // ===== FIREWORKS (Fast) =====
  fireworks: {
    id: 'fireworks',
    name: 'Fireworks',
    model: 'accounts/fireworks/models/llama-v3p1-8b-instruct',
    url: 'https://api.fireworks.ai/inference/v1/chat/completions',
    keyEnv: 'VITE_FIREWORKS_API_KEY',
    description: 'Fast LLaMA 3.1 8B',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 8192 },
  },

  // ===== KIMI/MOONSHOT =====
  kimi: {
    id: 'kimi',
    name: 'Kimi',
    model: 'moonshot-v1-8k',
    url: 'https://api.moonshot.cn/v1/chat/completions',
    keyEnv: 'VITE_KIMI_API_KEY',
    description: 'Moonshot AI',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 8192 },
  },

  // ===== GEMINI (Disabled - invalid keys) =====
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    model: 'gemini-1.5-flash',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
    keyEnv: 'VITE_GEMINI_API_KEY',
    description: 'Gemini 1.5 Flash',
    tier: 'free',
    features: { jsonMode: true, streaming: true, maxTokens: 8192 },
    isGemini: true,
  },
}

// Default provider order (fallback chain) - fastest first
export const PROVIDER_PRIORITY = [
  'groq',        // Fast, 500k tokens/day
  'cerebras',    // Very fast
  'sambanova',   // Fast
  'deepseek',    // Good quality, cheap
  'together',    // $25 free
  'fireworks',   // Fast
  'cohere',      // 5000/month
  'openrouter',  // Free models
  'huggingface', // Free
  'kimi',        // Moonshot
  'groq_large',  // Fallback to 70B if 8B fails
]

// Feature-specific default providers
export const FEATURE_PROVIDERS = {
  jobMatching: 'groq',
  interviewPrep: 'groq',
  coverLetter: 'groq',
  learning: 'groq',
  businessAnalysis: 'groq',
  default: 'groq',
}

// Track which key was used last for rotation
import { safeEnv, safeStorage } from './envHelper.js'

const keyRotation = {}

// Get provider by ID
export const getProvider = (providerId) => {
  return AI_PROVIDERS[providerId] || AI_PROVIDERS.groq
}

// Get API key for provider with rotation support
export const getProviderApiKey = (providerId) => {
  const provider = AI_PROVIDERS[providerId]
  if (!provider) return null

  // Get both keys safely
  const key1 = safeEnv(provider.keyEnv)
  const key2 = provider.keyEnv2 ? safeEnv(provider.keyEnv2) : null

  // Check storage for user-provided keys
  const storedKeys = JSON.parse(safeStorage.getItem('ai_api_keys') || '{}')
  const storedKey = storedKeys[providerId]

  // If stored key exists, use it
  if (storedKey) return storedKey

  // If we have two keys, rotate between them
  if (key1 && key2) {
    const lastUsed = keyRotation[providerId] || 1
    const nextKey = lastUsed === 1 ? 2 : 1
    keyRotation[providerId] = nextKey
    return nextKey === 1 ? key1 : key2
  }

  return key1 || null
}

// Get all available keys for a provider (for retry logic)
export const getAllProviderKeys = (providerId) => {
  const provider = AI_PROVIDERS[providerId]
  if (!provider) return []

  const keys = []
  const key1 = safeEnv(provider.keyEnv)
  const key2 = provider.keyEnv2 ? safeEnv(provider.keyEnv2) : null

  if (key1) keys.push(key1)
  if (key2) keys.push(key2)

  // Check storage
  const storedKeys = JSON.parse(safeStorage.getItem('ai_api_keys') || '{}')
  if (storedKeys[providerId]) keys.push(storedKeys[providerId])

  return [...new Set(keys)] // Remove duplicates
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

// Save API key to storage
export const saveProviderApiKey = (providerId, apiKey) => {
  const storedKeys = JSON.parse(safeStorage.getItem('ai_api_keys') || '{}')
  storedKeys[providerId] = apiKey
  safeStorage.setItem('ai_api_keys', JSON.stringify(storedKeys))
}

// Remove API key from storage
export const removeProviderApiKey = (providerId) => {
  const storedKeys = JSON.parse(safeStorage.getItem('ai_api_keys') || '{}')
  delete storedKeys[providerId]
  safeStorage.setItem('ai_api_keys', JSON.stringify(storedKeys))
}

// Check if provider has valid API key
export const hasValidApiKey = (providerId) => {
  const key = getProviderApiKey(providerId)
  return key && key.length > 10
}

export default AI_PROVIDERS
