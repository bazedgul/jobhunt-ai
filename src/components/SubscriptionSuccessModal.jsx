import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const Icons = {
  check: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  crown: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>
    </svg>
  ),
  zap: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

const planFeatures = {
  pro: {
    name: 'Pro',
    icon: 'zap',
    color: 'cyan',
    features: [
      'AI Job Analysis',
      'Cover Letter Generator',
      'Resume Matcher',
      'Google Calendar Sync',
      'Referral Network',
      'Market Insights',
      'Skill Gap Analysis',
      '50 Jobs Tracking',
    ]
  },
  master: {
    name: 'Master',
    icon: 'crown',
    color: 'purple',
    features: [
      'All Pro Features',
      'Premium AI (Claude/GPT-4)',
      'Unlimited Jobs',
      'Priority Support',
      'Early Access Features',
      'API Access',
    ]
  }
}

function SubscriptionSuccessModal({ isOpen, onClose, newPlan, previousPlan = 'free' }) {
  const { isDark } = useTheme()

  if (!isOpen || !newPlan || newPlan === 'free') return null

  const planInfo = planFeatures[newPlan] || planFeatures.pro
  const isPro = newPlan === 'pro'
  const isMaster = newPlan === 'master'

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
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Confetti Effect */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              initial={{
                y: -20,
                x: Math.random() * window.innerWidth,
                rotate: 0,
                opacity: 1
              }}
              animate={{
                y: window.innerHeight + 100,
                rotate: Math.random() * 360,
                opacity: 0
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                delay: Math.random() * 0.5,
                ease: 'linear'
              }}
              className={`absolute w-3 h-3 rounded-sm ${
                i % 3 === 0 ? 'bg-neon-cyan' : i % 3 === 1 ? 'bg-neon-purple' : 'bg-neon-orange'
              }`}
            />
          ))}
        </div>

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 20 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className={`relative w-full max-w-md rounded-2xl border overflow-hidden ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
          }`}
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className={`absolute top-4 right-4 p-2 rounded-lg transition-colors z-10 ${
              isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/5 text-gray-500'
            }`}
          >
            {Icons.x}
          </button>

          {/* Header with gradient */}
          <div className={`relative p-8 text-center bg-gradient-to-br ${
            isMaster
              ? 'from-purple-500/20 via-pink-500/10 to-purple-600/20'
              : 'from-cyan-500/20 via-blue-500/10 to-cyan-600/20'
          }`}>
            {/* Glow effect */}
            <div className={`absolute inset-0 ${
              isMaster ? 'bg-purple-500/10' : 'bg-cyan-500/10'
            } blur-3xl`} />

            {/* Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.2 }}
              className={`relative w-20 h-20 rounded-2xl mx-auto mb-4 flex items-center justify-center ${
                isMaster
                  ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white'
                  : 'bg-gradient-to-br from-cyan-500 to-blue-500 text-white'
              }`}
            >
              {isMaster ? Icons.crown : Icons.zap}
            </motion.div>

            {/* Title */}
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
            >
              Welcome to {planInfo.name}!
            </motion.h2>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
            >
              Congratulations! Your account has been upgraded.
            </motion.p>
          </div>

          {/* Features */}
          <div className="p-6">
            <h3 className={`text-sm font-semibold mb-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              You now have access to:
            </h3>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {planInfo.features.map((feature, index) => (
                <motion.div
                  key={feature}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className={`flex items-center gap-3 p-2 rounded-lg ${
                    isDark ? 'bg-white/5' : 'bg-gray-50'
                  }`}
                >
                  <span className={`flex-shrink-0 ${isMaster ? 'text-purple-400' : 'text-cyan-400'}`}>
                    {Icons.check}
                  </span>
                  <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {feature}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="p-6 pt-0">
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              onClick={onClose}
              className={`w-full py-3 rounded-xl font-semibold text-white transition-all ${
                isMaster
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600'
              }`}
            >
              Start Using {planInfo.name} Features
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default SubscriptionSuccessModal
