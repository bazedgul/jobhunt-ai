/**
 * Outreach Stats Panel
 * Shows key metrics for AI outbound agent performance
 */

import { motion } from 'framer-motion'
import { useTheme } from '../../../context/ThemeContext'

const Icons = {
  send: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  eye: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  reply: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>
    </svg>
  ),
  calendar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  queue: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  ),
}

const statConfigs = [
  { key: 'totalSent', label: 'Total Sent', icon: 'send', color: 'blue' },
  { key: 'opened', label: 'Opened', icon: 'eye', color: 'purple' },
  { key: 'replied', label: 'Replied', icon: 'reply', color: 'green' },
  { key: 'meetings', label: 'Meetings', icon: 'calendar', color: 'orange' },
  { key: 'closed', label: 'Deals Closed', icon: 'dollar', color: 'emerald' },
  { key: 'pendingQueue', label: 'In Queue', icon: 'queue', color: 'gray' },
]

const colorClasses = {
  blue: {
    icon: 'text-blue-500',
    bg: 'bg-blue-500/10',
    bgLight: 'bg-blue-100',
  },
  purple: {
    icon: 'text-purple-500',
    bg: 'bg-purple-500/10',
    bgLight: 'bg-purple-100',
  },
  green: {
    icon: 'text-green-500',
    bg: 'bg-green-500/10',
    bgLight: 'bg-green-100',
  },
  orange: {
    icon: 'text-orange-500',
    bg: 'bg-orange-500/10',
    bgLight: 'bg-orange-100',
  },
  emerald: {
    icon: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
    bgLight: 'bg-emerald-100',
  },
  gray: {
    icon: 'text-gray-500',
    bg: 'bg-gray-500/10',
    bgLight: 'bg-gray-100',
  },
}

function OutreachStatsPanel({ stats }) {
  const { isDark } = useTheme()

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {statConfigs.map((config, index) => {
        const colors = colorClasses[config.color]
        const value = stats[config.key] || 0

        return (
          <motion.div
            key={config.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`
              p-4 rounded-xl
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className={`p-1.5 rounded-lg ${isDark ? colors.bg : colors.bgLight} ${colors.icon}`}>
                {Icons[config.icon]}
              </div>
            </div>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {value.toLocaleString()}
            </p>
            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {config.label}
            </p>
          </motion.div>
        )
      })}
    </div>
  )
}

export default OutreachStatsPanel
