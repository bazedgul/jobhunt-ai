import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

// SVG Icons
const Icons = {
  briefcase: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="7" width="20" height="14" rx="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  send: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M22 2L11 13"/>
      <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
    </svg>
  ),
  users: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  target: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  ),
}

const iconMap = {
  'briefcase': Icons.briefcase,
  'send': Icons.send,
  'users': Icons.users,
  'target': Icons.target,
}

const StatsCard = ({ title, value, icon, color, trend }) => {
  const { isDark } = useTheme()

  const colorClasses = {
    cyan: isDark
      ? 'border-white/5 hover:border-neon-cyan/20'
      : 'border-black/5 hover:border-neon-cyan/30',
    purple: isDark
      ? 'border-white/5 hover:border-neon-purple/20'
      : 'border-black/5 hover:border-neon-purple/30',
    green: isDark
      ? 'border-white/5 hover:border-neon-green/20'
      : 'border-black/5 hover:border-neon-green/30',
    orange: isDark
      ? 'border-white/5 hover:border-neon-orange/20'
      : 'border-black/5 hover:border-neon-orange/30',
  }

  const iconColors = {
    cyan: 'text-neon-cyan',
    purple: 'text-neon-purple',
    green: 'text-neon-green',
    orange: 'text-neon-orange',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className={`p-4 lg:p-5 rounded-xl border transition-all ${
        isDark
          ? `bg-white/[0.02] ${colorClasses[color]}`
          : `bg-white shadow-sm ${colorClasses[color]}`
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-xs uppercase tracking-wider mb-2 ${
            isDark ? 'text-gray-500' : 'text-gray-500'
          }`}>{title}</p>
          <p className={`text-2xl lg:text-3xl font-semibold ${
            isDark ? 'text-white' : 'text-gray-900'
          }`}>{value}</p>
          {trend && (
            <p className={`text-xs mt-2 flex items-center gap-1 ${trend > 0 ? 'text-neon-green' : 'text-red-400'}`}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {trend > 0
                  ? <path d="M18 15l-6-6-6 6"/>
                  : <path d="M6 9l6 6 6-6"/>
                }
              </svg>
              {Math.abs(trend)}%
            </p>
          )}
        </div>
        <div className={`p-2 rounded-lg ${iconColors[color]} ${
          isDark ? 'bg-white/5' : 'bg-gray-100'
        }`}>
          {iconMap[icon] || Icons.briefcase}
        </div>
      </div>
    </motion.div>
  )
}

export default StatsCard
