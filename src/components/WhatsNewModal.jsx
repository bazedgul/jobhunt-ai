import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

// Current app version - UPDATE THIS with each release
export const APP_VERSION = '1.4.0'

// Changelog data - ADD NEW VERSIONS at the top
const changelog = [
  {
    version: '1.4.0',
    date: 'March 2026',
    title: 'Platform Features',
    highlights: [
      { emoji: '📱', title: 'PWA Support', desc: 'Install app on mobile & desktop, works offline' },
      { emoji: '🔔', title: 'Notifications', desc: 'Interview & follow-up reminders with browser alerts' },
      { emoji: '🌓', title: 'Auto Theme', desc: 'Schedule dark/light mode based on time' },
      { emoji: '💰', title: 'Salary Negotiation AI', desc: 'Get AI-powered negotiation strategies & scripts' },
    ]
  },
  {
    version: '1.3.0',
    date: 'March 2026',
    title: 'AI Tools Suite',
    highlights: [
      { emoji: '📊', title: 'Skill Gap Analysis', desc: 'Identify missing skills from job postings' },
      { emoji: '📈', title: 'Market Insights', desc: 'Job market trends & salary analysis' },
      { emoji: '📝', title: 'AI Resume Builder', desc: 'Generate tailored resume sections' },
      { emoji: '📅', title: 'Interview Calendar', desc: 'Track & schedule your interviews' },
    ]
  },
  {
    version: '1.2.0',
    date: 'March 2026',
    title: 'Productivity Features',
    highlights: [
      { emoji: '🔥', title: 'Application Streak', desc: 'Gamification to keep you motivated' },
      { emoji: '🚫', title: 'Company Blacklist', desc: 'Block unwanted companies from view' },
      { emoji: '⚖️', title: 'Job Comparison', desc: 'Compare up to 4 jobs side-by-side' },
      { emoji: '📋', title: 'Weekly Report', desc: 'Download your progress summary' },
    ]
  },
  {
    version: '1.1.0',
    date: 'March 2026',
    title: 'Quick Features',
    highlights: [
      { emoji: '⚡', title: 'Quick Filters', desc: 'One-click filtering options' },
      { emoji: '📧', title: 'Email Templates', desc: 'Professional templates for job search' },
      { emoji: '💵', title: 'Salary Chart', desc: 'Visual salary comparison' },
    ]
  },
  {
    version: '1.0.0',
    date: 'March 2026',
    title: 'Initial Release',
    highlights: [
      { emoji: '🚀', title: 'Job Tracking', desc: 'Save & manage job applications' },
      { emoji: '🤖', title: 'AI Analysis', desc: 'Smart job matching & insights' },
      { emoji: '🔌', title: 'Browser Extension', desc: 'Save from LinkedIn, Indeed, Glassdoor' },
      { emoji: '📊', title: 'Analytics', desc: 'Track your application progress' },
    ]
  }
]

function WhatsNewModal({ forceShow = false, onClose }) {
  const { isDark } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const [showAllVersions, setShowAllVersions] = useState(false)

  useEffect(() => {
    if (forceShow) {
      setIsOpen(true)
      return
    }

    // Check if user has seen this version
    const lastSeenVersion = localStorage.getItem('jobhunt_last_version')

    if (!lastSeenVersion || lastSeenVersion !== APP_VERSION) {
      // Show modal for new or updated users
      setIsOpen(true)
    }
  }, [forceShow])

  const handleClose = () => {
    // Save that user has seen this version
    localStorage.setItem('jobhunt_last_version', APP_VERSION)
    setIsOpen(false)
    if (onClose) onClose()
  }

  const currentVersion = changelog[0]
  const previousVersions = changelog.slice(1)

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg max-h-[85vh] rounded-2xl overflow-hidden border shadow-2xl flex flex-col ${
              isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
            }`}
          >
            {/* Header with gradient */}
            <div className="relative p-6 pb-4 bg-gradient-to-br from-neon-cyan/20 via-neon-purple/10 to-transparent">
              <div className="absolute top-4 right-4">
                <button
                  onClick={handleClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/10 text-gray-500'
                  }`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center">
                  <span className="text-2xl">✨</span>
                </div>
                <div>
                  <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    What's New
                  </h2>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    JobHunt AI v{APP_VERSION}
                  </p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 pt-2">
              {/* Current Version */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-neon-cyan/10 text-neon-cyan`}>
                    v{currentVersion.version}
                  </span>
                  <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    {currentVersion.date}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-neon-green/10 text-neon-green`}>
                    Latest
                  </span>
                </div>
                <h3 className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {currentVersion.title}
                </h3>
                <div className="space-y-2">
                  {currentVersion.highlights.map((item, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className={`flex items-start gap-3 p-3 rounded-lg ${
                        isDark ? 'bg-white/5' : 'bg-gray-50'
                      }`}
                    >
                      <span className="text-xl">{item.emoji}</span>
                      <div>
                        <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {item.title}
                        </p>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {item.desc}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Previous Versions Toggle */}
              {previousVersions.length > 0 && (
                <div>
                  <button
                    onClick={() => setShowAllVersions(!showAllVersions)}
                    className={`w-full py-2 text-sm font-medium flex items-center justify-center gap-2 rounded-lg transition-colors ${
                      isDark ? 'text-gray-400 hover:bg-white/5' : 'text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {showAllVersions ? 'Hide' : 'Show'} Previous Versions
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className={`transition-transform ${showAllVersions ? 'rotate-180' : ''}`}
                    >
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>

                  <AnimatePresence>
                    {showAllVersions && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-4 space-y-4">
                          {previousVersions.map((version) => (
                            <div key={version.version} className={`p-3 rounded-lg border ${
                              isDark ? 'border-white/5 bg-white/[0.02]' : 'border-black/5 bg-gray-50'
                            }`}>
                              <div className="flex items-center gap-2 mb-2">
                                <span className={`px-2 py-0.5 rounded text-xs ${
                                  isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-200 text-gray-600'
                                }`}>
                                  v{version.version}
                                </span>
                                <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                  {version.date}
                                </span>
                              </div>
                              <p className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {version.title}
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {version.highlights.map((h, i) => (
                                  <span key={i} className={`text-xs px-2 py-0.5 rounded ${
                                    isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-600'
                                  }`}>
                                    {h.emoji} {h.title}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className={`p-4 border-t ${isDark ? 'border-white/5' : 'border-black/5'}`}>
              <button
                onClick={handleClose}
                className="w-full py-3 bg-gradient-to-r from-neon-cyan to-neon-purple text-white rounded-xl font-medium hover:opacity-90 transition-opacity"
              >
                Got it, let's go!
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default WhatsNewModal
