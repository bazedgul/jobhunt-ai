import { useState } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useAIConfig } from '../../context/AIConfigContext'
import { useSubscription } from '../../hooks/useSubscription'

const Icons = {
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  ai: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
      <circle cx="8" cy="14" r="2"/><circle cx="16" cy="14" r="2"/>
    </svg>
  ),
}

// Feature names for per-feature override
const FEATURES = [
  { id: 'jobMatching', name: 'AI Job Finder' },
  { id: 'interviewPrep', name: 'Interview Prep' },
  { id: 'learning', name: 'Learning Paths' },
  { id: 'coverLetter', name: 'Cover Letter' },
  { id: 'jobAnalysis', name: 'Job Analysis' },
  { id: 'resumeMatcher', name: 'Resume Matcher' },
]

function AISettings() {
  const { isDark } = useTheme()
  const { isFree, isPro, isMaster } = useSubscription()
  const {
    settings,
    defaultProvider,
    autoFallback,
    availableProviders,
    allProviders,
    setDefaultProvider,
    setFeatureProvider,
    setAutoFallback,
    hasApiKey,
    getProviderStatus,
    isProviderAvailable,
  } = useAIConfig()

  const [showFeatureOverrides, setShowFeatureOverrides] = useState(false)

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${isDark ? 'bg-neon-cyan/10' : 'bg-cyan-100'}`}>
          {Icons.ai}
        </div>
        <div>
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            AI Provider
          </h3>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Choose default AI for all features
          </p>
        </div>
      </div>

      {/* Default Provider Selection */}
      <div className="space-y-2">
        {allProviders.map(provider => {
          const available = isProviderAvailable(provider.id)
          const isDefault = defaultProvider === provider.id

          return (
            <button
              key={provider.id}
              onClick={() => available && setDefaultProvider(provider.id)}
              disabled={!available}
              className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
                isDefault
                  ? 'border-neon-cyan bg-neon-cyan/10'
                  : available
                    ? isDark
                      ? 'border-white/10 hover:border-white/20'
                      : 'border-gray-200 hover:border-gray-300'
                    : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold ${
                  provider.id === 'groq' ? 'bg-purple-500/20 text-purple-400' :
                  provider.id === 'gemini' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-pink-500/20 text-pink-400'
                }`}>
                  {provider.name.charAt(0)}
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {provider.name}
                    </span>
                    {provider.tier !== 'free' && (
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        provider.tier === 'pro'
                          ? 'bg-neon-purple/20 text-neon-purple'
                          : 'bg-amber-500/20 text-amber-500'
                      }`}>
                        {provider.tier.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    {provider.model}
                  </p>
                </div>
              </div>
              {isDefault && (
                <span className="text-neon-cyan">{Icons.check}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Auto Fallback */}
      <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Auto Fallback
            </span>
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Try backup providers if primary fails
            </p>
          </div>
          <div
            className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
              autoFallback ? 'bg-neon-cyan' : isDark ? 'bg-white/20' : 'bg-gray-300'
            }`}
            onClick={() => setAutoFallback(!autoFallback)}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                autoFallback ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </div>
        </label>
      </div>

      {/* Per-Feature Override (Pro/Master) */}
      {(isPro || isMaster) && (
        <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
          <button
            onClick={() => setShowFeatureOverrides(!showFeatureOverrides)}
            className="w-full flex items-center justify-between"
          >
            <div className="text-left">
              <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Per-Feature Override
              </span>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                Different AI for each feature
              </p>
            </div>
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {showFeatureOverrides ? '▼' : '▶'}
            </span>
          </button>

          {showFeatureOverrides && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="mt-3 space-y-2 pt-3 border-t border-white/10"
            >
              {FEATURES.map(feature => (
                <div key={feature.id} className="flex items-center justify-between">
                  <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {feature.name}
                  </span>
                  <select
                    value={settings.featureProviders[feature.id] || ''}
                    onChange={(e) => setFeatureProvider(feature.id, e.target.value || null)}
                    className={`px-2 py-1 rounded text-xs ${
                      isDark
                        ? 'bg-white/10 border-white/10 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                    } border`}
                  >
                    <option value="">Default</option>
                    {availableProviders.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              ))}
            </motion.div>
          )}
        </div>
      )}
    </div>
  )
}

export default AISettings
