import { useState } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const Icons = {
  chrome: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
      <circle cx="12" cy="12" r="4" fill="currentColor"/>
      <path d="M21.17 8H12" stroke="currentColor" strokeWidth="2"/>
      <path d="M3.95 6.06L8.54 14" stroke="currentColor" strokeWidth="2"/>
      <path d="M10.88 21.94L15.46 14" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  download: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  puzzle: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.452-.968-.908a2.5 2.5 0 0 0-4.76 0c-.166.456-.498.838-.968.908a.98.98 0 0 1-.837-.276L9.682 13.68a2.5 2.5 0 0 0-4.76 0c-.166.456-.498.838-.968.908a.98.98 0 0 1-.837-.276L1.506 12.7a2.41 2.41 0 0 1-.706-1.704c0-.617.235-1.233.706-1.704l1.568-1.568c.23-.23.338-.556.29-.878-.313-2.074.886-4.066 2.856-4.847 1.97-.781 4.24-.122 5.427 1.57.292.417.775.654 1.282.654h.142c.507 0 .99-.237 1.282-.654 1.187-1.692 3.457-2.351 5.427-1.57 1.97.781 3.17 2.773 2.856 4.847z"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  externalLink: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/>
      <line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  folder: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
}

const EXTENSION_DOWNLOAD_URL = '/jobhunt-extension.zip'
const GITHUB_EXTENSION_URL = 'https://github.com/bazedgul/jobhunt-ai/tree/main/dashboard/extension'

function ExtensionPage() {
  const { isDark } = useTheme()
  const [downloadStarted, setDownloadStarted] = useState(false)

  const handleDownload = () => {
    // Create a link to download the extension
    // In production, this would be a real ZIP file
    setDownloadStarted(true)

    // Open GitHub releases or extension folder
    window.open(GITHUB_EXTENSION_URL, '_blank')
  }

  const features = [
    { icon: '🔍', title: 'Auto-Detect Jobs', desc: 'Automatically detects job postings on LinkedIn, Indeed, Glassdoor' },
    { icon: '💾', title: 'One-Click Save', desc: 'Save jobs to your dashboard with a single click' },
    { icon: '📊', title: 'Real-time Sync', desc: 'Jobs sync instantly to your dashboard' },
    { icon: '✅', title: 'Track Applications', desc: 'Auto-detect when you apply to a job' },
  ]

  const installSteps = [
    {
      step: 1,
      title: 'Download Extension',
      desc: 'Click the download button above to get the extension ZIP file',
      icon: Icons.download,
    },
    {
      step: 2,
      title: 'Extract ZIP',
      desc: 'Extract the downloaded ZIP file to a folder on your computer',
      icon: Icons.folder,
    },
    {
      step: 3,
      title: 'Open Chrome Extensions',
      desc: 'Go to chrome://extensions in your browser or Menu → More Tools → Extensions',
      icon: Icons.puzzle,
    },
    {
      step: 4,
      title: 'Enable Developer Mode',
      desc: 'Toggle ON the "Developer mode" switch in the top right corner',
      icon: Icons.settings,
    },
    {
      step: 5,
      title: 'Load Extension',
      desc: 'Click "Load unpacked" and select the extracted extension folder',
      icon: Icons.folder,
    },
    {
      step: 6,
      title: 'Pin Extension',
      desc: 'Click the puzzle icon in Chrome toolbar and pin JobHunt AI',
      icon: Icons.check,
    },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className={`rounded-2xl p-8 text-center ${
        isDark
          ? 'bg-gradient-to-br from-neon-cyan/10 via-neon-purple/10 to-neon-orange/10 border border-white/10'
          : 'bg-gradient-to-br from-cyan-50 via-purple-50 to-orange-50 border border-black/5'
      }`}>
        <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 ${
          isDark ? 'bg-white/10' : 'bg-white shadow-lg'
        }`}>
          <span className="text-4xl">🧩</span>
        </div>

        <h1 className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          JobHunt AI Chrome Extension
        </h1>

        <p className={`text-sm mb-6 max-w-md mx-auto ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Save jobs from LinkedIn, Indeed, and Glassdoor directly to your dashboard with one click.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleDownload}
            className="px-6 py-3 bg-neon-cyan text-black rounded-xl font-medium flex items-center gap-2 hover:bg-neon-cyan/90 transition-colors"
          >
            {Icons.download}
            Download Extension
          </motion.button>

          <a
            href={GITHUB_EXTENSION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`px-6 py-3 rounded-xl font-medium flex items-center gap-2 transition-colors ${
              isDark
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            View on GitHub
            {Icons.externalLink}
          </a>
        </div>

        {downloadStarted && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`text-sm mt-4 ${isDark ? 'text-neon-green' : 'text-green-600'}`}
          >
            ✓ Opening GitHub repository. Download the extension folder!
          </motion.p>
        )}
      </div>

      {/* Features */}
      <div>
        <h2 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Features
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {features.map((feature, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`p-4 rounded-xl border ${
                isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">{feature.icon}</span>
                <div>
                  <h3 className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {feature.title}
                  </h3>
                  <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    {feature.desc}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Installation Guide */}
      <div>
        <h2 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Installation Guide
        </h2>
        <div className={`rounded-xl border overflow-hidden ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'
        }`}>
          {installSteps.map((step, idx) => (
            <div
              key={step.step}
              className={`p-4 flex items-start gap-4 ${
                idx !== installSteps.length - 1
                  ? isDark ? 'border-b border-white/5' : 'border-b border-black/5'
                  : ''
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                isDark ? 'bg-neon-cyan/20 text-neon-cyan' : 'bg-cyan-100 text-cyan-600'
              }`}>
                {step.step}
              </div>
              <div className="flex-1">
                <h3 className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {step.title}
                </h3>
                <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {step.desc}
                </p>
              </div>
              <div className={isDark ? 'text-gray-600' : 'text-gray-300'}>
                {step.icon}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Access URL */}
      <div className={`p-4 rounded-xl border ${
        isDark ? 'bg-neon-purple/5 border-neon-purple/20' : 'bg-purple-50 border-purple-200'
      }`}>
        <div className="flex items-start gap-3">
          <span className="text-xl">💡</span>
          <div>
            <h3 className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Quick Tip: Chrome Extensions Page
            </h3>
            <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Copy and paste this URL in your browser to open Extensions page:
            </p>
            <code className={`block mt-2 px-3 py-2 rounded-lg text-sm font-mono ${
              isDark ? 'bg-black/30 text-neon-cyan' : 'bg-white text-purple-600'
            }`}>
              chrome://extensions
            </code>
          </div>
        </div>
      </div>

      {/* Support */}
      <div className={`p-4 rounded-xl border text-center ${
        isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'
      }`}>
        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Having trouble? Check our{' '}
          <a
            href="https://github.com/bazedgul/jobhunt-ai/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neon-cyan hover:underline"
          >
            GitHub Issues
          </a>
          {' '}or contact support.
        </p>
      </div>
    </div>
  )
}

export default ExtensionPage
