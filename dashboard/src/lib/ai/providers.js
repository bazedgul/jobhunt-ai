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
  together: {
    id: 'together',
    name: 'Together AI',
    model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    url: 'https://api.together.xyz/v1/chat/completions',
    keyEnv: 'VITE_TOGETHER_API_KEY',
    description: '$25 free credits, Llama 3.3 70B',
    tier: 'free',
    rateLimit: '$25 free credits',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    model: 'gemini-2.0-flash',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
    keyEnv: 'VITE_GEMINI_API_KEY',
    description: 'Fast & free, Gemini 2.0 Flash',
    tier: 'free',
    rateLimit: '15 req/min free',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
    isGemini: true,
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    model: 'meta-llama/llama-3.2-3b-instruct:free',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    keyEnv: 'VITE_OPENROUTER_API_KEY',
    description: 'Free Llama 3.2 3B model',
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
  cohere: {
    id: 'cohere',
    name: 'Cohere',
    model: 'command-a-03-2025',
    url: 'https://api.cohere.ai/v2/chat',
    keyEnv: 'VITE_COHERE_API_KEY',
    description: 'Command A - strongest model',
    tier: 'free',
    rateLimit: '5000 calls/month',
    features: {
      jsonMode: false,
      streaming: true,
      maxTokens: 4096,
    },
    isCohere: true,
  },
  kimi: {
    id: 'kimi',
    name: 'Kimi (Moonshot)',
    model: 'moonshot-v1-8k',
    url: 'https://api.moonshot.cn/v1/chat/completions',
    keyEnv: 'VITE_KIMI_API_KEY',
    description: 'Chinese AI, OpenAI-compatible',
    tier: 'free',
    rateLimit: 'Free tier available',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
  },
  glm: {
    id: 'glm',
    name: 'GLM (Zhipu)',
    model: 'glm-4.7-flash',
    url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    keyEnv: 'VITE_GLM_API_KEY',
    description: 'Chinese AI, GLM-4.7 Flash free',
    tier: 'free',
    rateLimit: 'Free tier available',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    model: 'deepseek-chat',
    url: 'https://api.deepseek.com/v1/chat/completions',
    keyEnv: 'VITE_DEEPSEEK_API_KEY',
    description: 'DeepSeek V3, very capable',
    tier: 'free',
    rateLimit: 'Pay as you go',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
  },
  cerebras: {
    id: 'cerebras',
    name: 'Cerebras',
    model: 'llama-3.3-70b',
    url: 'https://api.cerebras.ai/v1/chat/completions',
    keyEnv: 'VITE_CEREBRAS_API_KEY',
    description: 'Fastest inference, Llama 3.3 70B',
    tier: 'free',
    rateLimit: 'Free tier available',
    features: {
      jsonMode: true,
      streaming: true,
      maxTokens: 8192,
    },
  },
  huggingface: {
    id: 'huggingface',
    name: 'Hugging Face',
    model: 'meta-llama/Llama-3.1-8B-Instruct',
    url: 'https://api-inference.huggingface.co/v1/chat/completions',
    keyEnv: 'VITE_HUGGINGFACE_API_KEY',
    description: 'Open source models',
    tier: 'free',
    rateLimit: 'Free tier available',
    features: {
      jsonMode: false,
      streaming: true,
      maxTokens: 4096,
    },
  },
}

// Default provider order (fallback chain)
// Groq → DeepSeek → Cerebras → Together → Gemini → OpenRouter → Cohere → HuggingFace → Kimi → GLM
export const PROVIDER_PRIORITY = ['groq', 'deepseek', 'cerebras', 'together', 'gemini', 'openrouter', 'cohere', 'huggingface', 'kimi', 'glm']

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

// Track which key index to use for each provider (for rotation)
const keyRotationIndex = {}

// Get API key for provider from environment or localStorage
// Supports multiple keys with rotation
export const getProviderApiKey = (providerId, keyIndex = null) => {
  const provider = AI_PROVIDERS[providerId]
  if (!provider) return null

  // Get all keys for this provider
  const allKeys = getAllProviderApiKeys(providerId)

  if (allKeys.length === 0) return null

  // Use specified index, or current rotation index, or 0
  const index = keyIndex ?? (keyRotationIndex[providerId] || 0)
  return allKeys[index % allKeys.length] || allKeys[0]
}

// Get ALL API keys for a provider (supports multiple)
export const getAllProviderApiKeys = (providerId) => {
  const provider = AI_PROVIDERS[providerId]
  if (!provider) return []

  const keys = []

  // Check primary environment variable
  const envKey = import.meta.env[provider.keyEnv]
  if (envKey) keys.push(envKey)

  // Check secondary environment variable (e.g., VITE_GROQ_API_KEY_2)
  const envKey2 = import.meta.env[`${provider.keyEnv}_2`]
  if (envKey2) keys.push(envKey2)

  // Check tertiary environment variable
  const envKey3 = import.meta.env[`${provider.keyEnv}_3`]
  if (envKey3) keys.push(envKey3)

  // Check localStorage for user-provided keys (can be array)
  try {
    const storedKeys = JSON.parse(localStorage.getItem('ai_api_keys') || '{}')
    const storedKey = storedKeys[providerId]

    if (storedKey) {
      if (Array.isArray(storedKey)) {
        keys.push(...storedKey)
      } else {
        keys.push(storedKey)
      }
    }
  } catch (e) {
    // Ignore localStorage errors
  }

  // Remove duplicates
  return [...new Set(keys.filter(Boolean))]
}

// Rotate to next API key for a provider
export const rotateProviderApiKey = (providerId) => {
  const allKeys = getAllProviderApiKeys(providerId)
  if (allKeys.length <= 1) return // No rotation needed

  const currentIndex = keyRotationIndex[providerId] || 0
  keyRotationIndex[providerId] = (currentIndex + 1) % allKeys.length
  return keyRotationIndex[providerId]
}

// Get current key index for provider
export const getCurrentKeyIndex = (providerId) => {
  return keyRotationIndex[providerId] || 0
}

// Get count of available keys for provider
export const getProviderKeyCount = (providerId) => {
  return getAllProviderApiKeys(providerId).length
}

// Save API key to localStorage
export const saveProviderApiKey = (providerId, apiKey) => {
  try {
    const storedKeys = JSON.parse(localStorage.getItem('ai_api_keys') || '{}')
    storedKeys[providerId] = apiKey
    localStorage.setItem('ai_api_keys', JSON.stringify(storedKeys))
  } catch (e) {
    console.error('Error saving API key:', e)
  }
}

// Remove API key from localStorage
export const removeProviderApiKey = (providerId) => {
  try {
    const storedKeys = JSON.parse(localStorage.getItem('ai_api_keys') || '{}')
    delete storedKeys[providerId]
    localStorage.setItem('ai_api_keys', JSON.stringify(storedKeys))
  } catch (e) {
    // Ignore
  }
}

// Check if provider has valid API key
export const hasValidApiKey = (providerId) => {
  const key = getProviderApiKey(providerId)
  return key && key.length > 10
}

export default AI_PROVIDERS
