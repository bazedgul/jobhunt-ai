/**
 * Lead Score Badge Component
 * Visual indicator for recruiter lead score
 */

import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { getScoreColor, getScoreLabel } from '../../services/outreachAIService'

const LeadScoreBadge = ({ score, size = 'md', showLabel = true }) => {
  const { isDark } = useTheme()
  const color = getScoreColor(score)
  const label = getScoreLabel(score)

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base',
  }

  const colorClasses = {
    green: {
      bg: isDark ? 'bg-green-500/20' : 'bg-green-100',
      border: isDark ? 'border-green-500/30' : 'border-green-300',
      text: isDark ? 'text-green-400' : 'text-green-600',
      ring: 'ring-green-500/30',
    },
    cyan: {
      bg: isDark ? 'bg-cyan-500/20' : 'bg-cyan-100',
      border: isDark ? 'border-cyan-500/30' : 'border-cyan-300',
      text: isDark ? 'text-cyan-400' : 'text-cyan-600',
      ring: 'ring-cyan-500/30',
    },
    yellow: {
      bg: isDark ? 'bg-yellow-500/20' : 'bg-yellow-100',
      border: isDark ? 'border-yellow-500/30' : 'border-yellow-300',
      text: isDark ? 'text-yellow-400' : 'text-yellow-600',
      ring: 'ring-yellow-500/30',
    },
    gray: {
      bg: isDark ? 'bg-gray-500/20' : 'bg-gray-100',
      border: isDark ? 'border-gray-500/30' : 'border-gray-300',
      text: isDark ? 'text-gray-400' : 'text-gray-600',
      ring: 'ring-gray-500/30',
    },
  }

  const colors = colorClasses[color]

  return (
    <div className="flex items-center gap-2">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`
          ${sizeClasses[size]}
          ${colors.bg}
          ${colors.border}
          ${colors.text}
          flex items-center justify-center
          rounded-full border-2 font-bold
          ring-2 ${colors.ring}
        `}
        title={`Lead Score: ${score}/100 - ${label}`}
      >
        {score}
      </motion.div>

      {showLabel && (
        <span className={`text-xs font-medium ${colors.text}`}>
          {label}
        </span>
      )}
    </div>
  )
}

export default LeadScoreBadge
