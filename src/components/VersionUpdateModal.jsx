import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const CURRENT_VERSION = '1.2.0'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  rocket: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/>
      <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/>
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>
    </svg>
  ),
}

const updateFeatures = [
  {
    title: 'AI Job Finder',
    description: 'Search jobs from RemoteOK, Remotive & Jobicy with AI-powered matching',
    icon: '🔍',
    color: 'cyan',
  },
  {
    title: 'Multiple AI Providers',
    description: 'Choose between OpenRouter (Free), Gemini (Pro), or Groq (Master)',
    icon: '⚡',
    color: 'purple',
  },
  {
    title: 'Search Pagination',
    description: '10 jobs per page with easy navigation and result caching',
    icon: '📄',
    color: 'green',
  },
  {
    title: 'Job Source Badges',
    description: 'Visual indicators showing where each job came from',
    icon: '🏷️',
    color: 'orange',
  },
  {
    title: 'Search History',
    description: 'Quick access to recent searches with result counts',
    icon: '📜',
    color: 'cyan',
  },
  {
    title: 'Cache Management',
    description: 'Clear AI Finder cache from Settings or directly on the page',
    icon: '🗑️',
    color: 'red',
  },
]

function VersionUpdateModal() {
  const { isDark } = useTheme()
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const lastSeenVersion = localStorage.getItem('lastSeenVersion')
    if (lastSeenVersion !== CURRENT_VERSION) {
      setIsOpen(true)
    }
  }, [])

  const handleClose = () => {
    localStorage.setItem('lastSeenVersion', CURRENT_VERSION)
    setIsOpen(false)
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={handleClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className={`relative w-full max-w-md max-h-[85vh] rounded-2xl border overflow-hidden flex flex-col ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
          }`}
        >
          {/* Close Button */}
          <button
            onClick={handleClose}
            className={`absolute top-4 right-4 p-2 rounded-lg transition-colors z-10 ${
              isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/5 text-gray-500'
            }`}
          >
            {Icons.x}
          </button>

          {/* Header */}
          <div className="relative p-6 pb-4 text-center bg-gradient-to-br from-neon-cyan/10 via-neon-purple/10 to-neon-orange/10 flex-shrink-0">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center mx-auto mb-4 text-white">
              {Icons.rocket}
            </div>
            <h2 className={`text-xl font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              What's New in v{CURRENT_VERSION}
            </h2>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Check out the latest features and improvements
            </p>
          </div>

          {/* Features List */}
          <div className="p-4 space-y-3 overflow-y-auto flex-1">
            {updateFeatures.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`p-3 rounded-xl border ${
                  isDark
                    ? 'bg-white/5 border-white/10'
                    : 'bg-gray-50 border-gray-100'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-xl">{feature.icon}</span>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {feature.title}
                    </h3>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {feature.description}
                    </p>
                  </div>
                  <span className="text-neon-green flex-shrink-0">{Icons.check}</span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Footer */}
          <div className={`p-4 border-t flex-shrink-0 ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
            <button
              onClick={handleClose}
              className="w-full py-3 bg-gradient-to-r from-neon-cyan to-neon-purple text-white rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Got it, let's go!
            </button>
            <p className={`text-xs text-center mt-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              View full changelog in Settings
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default VersionUpdateModal
