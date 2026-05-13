import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'

function EmptyState({ onAddJob }) {
  const { isDark } = useTheme()

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full flex flex-col items-center justify-center py-16 px-4 col-span-full"
    >
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
        isDark ? 'bg-white/5 text-gray-500' : 'bg-black/5 text-gray-400'
      }`}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M22 12h-6l-2 3h-4l-2-3H2"/>
          <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
        </svg>
      </div>
      <h3 className={`text-base font-medium mb-1 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>No jobs yet</h3>
      <p className={`text-sm mb-6 text-center max-w-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
        Add your first job manually or use the browser extension to save jobs from LinkedIn, Indeed & Glassdoor
      </p>
      <motion.button
        onClick={onAddJob}
        className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
          isDark
            ? 'bg-white/5 hover:bg-white/10 border border-white/10 text-white'
            : 'bg-black/5 hover:bg-black/10 border border-black/10 text-gray-900'
        }`}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Add Job
      </motion.button>
    </motion.div>
  )
}

export default EmptyState
