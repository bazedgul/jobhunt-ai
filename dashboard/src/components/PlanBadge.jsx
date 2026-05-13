import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useSubscription } from '../hooks/useSubscription.jsx'
import UpgradeModal from './UpgradeModal'

const Icons = {
  zap: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  crown: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>
    </svg>
  ),
  sparkle: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
    </svg>
  ),
  chevronUp: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="18 15 12 9 6 15"/>
    </svg>
  ),
}

function PlanBadge() {
  const { isDark } = useTheme()
  const { subscription, isFree, isPro, isMaster, isOnTrial, getTrialDaysRemaining } = useSubscription()
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)

  const getPlanConfig = () => {
    if (isMaster) {
      return {
        name: 'Master',
        icon: Icons.crown,
        bgClass: 'bg-gradient-to-r from-purple-500 to-pink-500',
        textClass: 'text-white',
        borderClass: 'border-purple-400/50',
        glow: 'shadow-lg shadow-purple-500/20',
      }
    }
    if (isPro) {
      return {
        name: isOnTrial() ? 'Pro Trial' : 'Pro',
        icon: Icons.zap,
        bgClass: 'bg-gradient-to-r from-cyan-500 to-blue-500',
        textClass: 'text-white',
        borderClass: 'border-cyan-400/50',
        glow: 'shadow-lg shadow-cyan-500/20',
      }
    }
    return {
      name: 'Free',
      icon: Icons.sparkle,
      bgClass: isDark ? 'bg-white/10' : 'bg-gray-100',
      textClass: isDark ? 'text-gray-300' : 'text-gray-600',
      borderClass: isDark ? 'border-white/10' : 'border-gray-200',
      glow: '',
    }
  }

  const config = getPlanConfig()
  const trialDays = getTrialDaysRemaining()

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => isFree && setShowUpgradeModal(true)}
        className={`
          flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold
          border transition-all cursor-pointer
          ${config.bgClass} ${config.textClass} ${config.borderClass} ${config.glow}
          ${isFree ? 'hover:opacity-90' : ''}
        `}
      >
        <span className="flex-shrink-0">{config.icon}</span>
        <span>{config.name}</span>

        {/* Trial days remaining */}
        {isOnTrial() && trialDays > 0 && (
          <span className="ml-1 px-1.5 py-0.5 bg-white/20 rounded text-[10px]">
            {trialDays}d left
          </span>
        )}

        {/* Upgrade arrow for free users */}
        {isFree && (
          <span className="ml-0.5 text-neon-cyan">{Icons.chevronUp}</span>
        )}
      </motion.button>

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        feature="general"
      />
    </>
  )
}

export default PlanBadge
