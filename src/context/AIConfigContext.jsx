import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { useSubscription } from '../hooks/useSubscription'
import {
  AI_PROVIDERS,
  getProvidersForTier,
  isProviderAvailable,
  getProviderApiKey,
  saveProviderApiKey,
  removeProviderApiKey,
  hasValidApiKey,
} from '../lib/ai/providers'
import {
  getAISettings,
  saveAISettings,
  testProvider,
} from '../lib/ai/aiClient'

const AIConfigContext = createContext(null)

export function AIConfigProvider({ children }) {
  const { user } = useAuth()
  const { subscription } = useSubscription()
  const userTier = subscription?.plan || 'free'

  // State
  const [settings, setSettings] = useState(getAISettings())
  const [providerStatuses, setProviderStatuses] = useState({})
  const [testing, setTesting] = useState(null)

  // Load settings on mount
  useEffect(() => {
    setSettings(getAISettings())
  }, [user])

  // Get available providers for current tier
  const availableProviders = getProvidersForTier(userTier)

  // Update default provider
  const setDefaultProvider = useCallback((providerId) => {
    if (!isProviderAvailable(providerId, userTier)) {
      console.warn(`Provider ${providerId} not available for tier ${userTier}`)
      return false
    }

    const newSettings = { ...settings, defaultProvider: providerId }
    setSettings(newSettings)
    saveAISettings(newSettings)
    return true
  }, [settings, userTier])

  // Set provider for specific feature
  const setFeatureProvider = useCallback((feature, providerId) => {
    if (providerId && !isProviderAvailable(providerId, userTier)) {
      console.warn(`Provider ${providerId} not available for tier ${userTier}`)
      return false
    }

    const newSettings = {
      ...settings,
      featureProviders: {
        ...settings.featureProviders,
        [feature]: providerId || null, // null means use default
      },
    }
    setSettings(newSettings)
    saveAISettings(newSettings)
    return true
  }, [settings, userTier])

  // Toggle auto-fallback
  const setAutoFallback = useCallback((enabled) => {
    const newSettings = { ...settings, autoFallback: enabled }
    setSettings(newSettings)
    saveAISettings(newSettings)
  }, [settings])

  // Save API key for provider
  const saveApiKey = useCallback((providerId, apiKey) => {
    saveProviderApiKey(providerId, apiKey)
    // Retest provider after saving key
    testProviderConnection(providerId)
  }, [])

  // Remove API key
  const removeApiKey = useCallback((providerId) => {
    removeProviderApiKey(providerId)
    setProviderStatuses(prev => ({
      ...prev,
      [providerId]: { hasKey: false, working: false },
    }))
  }, [])

  // Test provider connection
  const testProviderConnection = useCallback(async (providerId) => {
    setTesting(providerId)
    try {
      const result = await testProvider(providerId)
      setProviderStatuses(prev => ({
        ...prev,
        [providerId]: {
          hasKey: hasValidApiKey(providerId),
          working: result.success,
          error: result.error,
          model: result.model,
          testedAt: new Date().toISOString(),
        },
      }))
      return result
    } finally {
      setTesting(null)
    }
  }, [])

  // Test all providers
  const testAllProviders = useCallback(async () => {
    const results = {}
    for (const provider of availableProviders) {
      if (hasValidApiKey(provider.id)) {
        results[provider.id] = await testProviderConnection(provider.id)
      }
    }
    return results
  }, [availableProviders, testProviderConnection])

  // Get current provider for a feature
  const getProviderForFeature = useCallback((feature) => {
    const providerId = settings.featureProviders[feature] || settings.defaultProvider
    return AI_PROVIDERS[providerId] || AI_PROVIDERS.groq
  }, [settings])

  // Check if provider has API key configured
  const hasApiKey = useCallback((providerId) => {
    return hasValidApiKey(providerId)
  }, [])

  // Get provider status
  const getProviderStatus = useCallback((providerId) => {
    return providerStatuses[providerId] || {
      hasKey: hasValidApiKey(providerId),
      working: null,
      error: null,
    }
  }, [providerStatuses])

  const value = {
    // Settings
    settings,
    defaultProvider: settings.defaultProvider,
    autoFallback: settings.autoFallback,

    // Available providers
    availableProviders,
    allProviders: Object.values(AI_PROVIDERS),

    // Actions
    setDefaultProvider,
    setFeatureProvider,
    setAutoFallback,
    saveApiKey,
    removeApiKey,
    testProviderConnection,
    testAllProviders,

    // Helpers
    getProviderForFeature,
    hasApiKey,
    getProviderStatus,
    isProviderAvailable: (providerId) => isProviderAvailable(providerId, userTier),

    // State
    testing,
    userTier,
  }

  return (
    <AIConfigContext.Provider value={value}>
      {children}
    </AIConfigContext.Provider>
  )
}

export function useAIConfig() {
  const context = useContext(AIConfigContext)
  if (!context) {
    throw new Error('useAIConfig must be used within AIConfigProvider')
  }
  return context
}

export default AIConfigContext
