import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { PLANS } from '../hooks/useSubscription.jsx'
import { openCheckout, isPaymentConfigured } from '../lib/payments'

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
  star: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  zap: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  crown: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>
    </svg>
  ),
  badge: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2L9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2z"/>
    </svg>
  ),
}

const featureDescriptions = {
  aiAnalysis: {
    title: 'AI Job Analysis',
    description: 'Get instant AI-powered insights about job requirements, company culture, and how well you match.',
    icon: '🤖',
  },
  coverLetters: {
    title: 'Cover Letter Generator',
    description: 'Generate tailored cover letters in seconds using AI. Customize and export as PDF.',
    icon: '✉️',
  },
  resumeMatcher: {
    title: 'Resume Matcher',
    description: 'See how well your resume matches job requirements and get suggestions to improve.',
    icon: '📄',
  },
  calendarSync: {
    title: 'Google Calendar Sync',
    description: 'Sync interviews, deadlines, and follow-ups directly to your Google Calendar.',
    icon: '📅',
  },
  referrals: {
    title: 'Referral Network',
    description: 'Track contacts, manage referrals, and leverage your network for job opportunities.',
    icon: '👥',
  },
  marketInsights: {
    title: 'Market Insights',
    description: 'Get salary trends, demand analysis, and industry insights to make informed decisions.',
    icon: '📊',
  },
  skillGap: {
    title: 'Skill Gap Analysis',
    description: 'Identify missing skills and get recommendations to improve your profile.',
    icon: '🎯',
  },
  jobs: {
    title: 'Job Limit Reached',
    description: 'You\'ve reached your job tracking limit. Upgrade to track more opportunities.',
    icon: '💼',
  },
  aiJobFinder: {
    title: 'AI Job Finder',
    description: 'Search jobs from multiple sources (RemoteOK, Remotive, Jobicy) with AI-powered matching.',
    icon: '🔍',
  },
  aiProvider: {
    title: 'Premium AI Provider',
    description: 'Access faster AI models like Gemini (Pro) and Groq (Master) for better results.',
    icon: '⚡',
  },
  interviewPrep: {
    title: 'Interview Prep',
    description: 'AI-powered interview preparation with practice questions and feedback.',
    icon: '🎤',
  },
  learningHub: {
    title: 'Learning Hub',
    description: 'Personalized learning paths to help you acquire skills for your dream job.',
    icon: '📚',
  },
  general: {
    title: 'Upgrade Your Plan',
    description: 'Unlock all premium features and supercharge your job hunt with AI-powered tools.',
    icon: '🚀',
  },
}

// All 4 subscription plans
const subscriptionPlans = [
  {
    id: 'pro_monthly',
    name: 'Pro Monthly',
    price: 9,
    period: 'month',
    icon: 'zap',
    color: 'cyan',
    popular: true,
    trial: true,
    features: ['50 jobs tracking', 'AI Job Finder + Gemini', 'Cover Letter Generator', 'Resume Matcher', 'Calendar Sync'],
  },
  {
    id: 'pro_yearly',
    name: 'Pro Yearly',
    price: 84,
    priceMonthly: 7,
    period: 'year',
    icon: 'zap',
    color: 'cyan',
    savings: '22%',
    features: ['Everything in Pro Monthly', 'Save $24/year', 'Annual billing'],
  },
  {
    id: 'master_monthly',
    name: 'Master Monthly',
    price: 19,
    period: 'month',
    icon: 'crown',
    color: 'purple',
    features: ['Unlimited jobs', 'Premium AI (Groq)', 'Interview Prep', 'Learning Hub', 'Priority support'],
  },
  {
    id: 'master_yearly',
    name: 'Master Yearly',
    price: 180,
    priceMonthly: 15,
    period: 'year',
    icon: 'crown',
    color: 'purple',
    savings: '21%',
    features: ['Everything in Master Monthly', 'Save $48/year', 'Annual billing'],
  },
]

function UpgradeModal({ isOpen, onClose, feature, currentPlan = 'free' }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const [showComingSoon, setShowComingSoon] = useState(false)

  const featureInfo = featureDescriptions[feature] || {
    title: 'Premium Feature',
    description: 'This feature is available on higher plans.',
    icon: '⭐',
  }

  // Prepare user data for checkout
  const getUserCheckoutOptions = () => ({
    email: user?.email,
    userId: user?.id,
    name: user?.user_metadata?.full_name || user?.user_metadata?.name,
  })

  const handleUpgrade = (planId) => {
    // Check if payment is configured
    if (!isPaymentConfigured()) {
      setShowComingSoon(true)
      return
    }

    openCheckout(planId, getUserCheckoutOptions())
    onClose()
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
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className={`relative w-full max-w-lg max-h-[90vh] rounded-2xl border overflow-hidden flex flex-col ${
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
          <div className="relative p-5 pb-4 text-center bg-gradient-to-br from-neon-cyan/10 via-neon-purple/10 to-neon-orange/10 flex-shrink-0">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 flex items-center justify-center mx-auto mb-3 text-2xl">
              {featureInfo.icon}
            </div>
            <h2 className={`text-lg font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Unlock {featureInfo.title}
            </h2>
            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {featureInfo.description}
            </p>
          </div>

          {/* Coming Soon Message */}
          {showComingSoon && (
            <div className={`mx-5 mt-4 p-3 rounded-lg text-center ${
              isDark ? 'bg-neon-orange/10 border border-neon-orange/30' : 'bg-orange-50 border border-orange-200'
            }`}>
              <p className={`text-sm font-medium ${isDark ? 'text-neon-orange' : 'text-orange-600'}`}>
                Coming Soon!
              </p>
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Payment integration is being set up. Check back soon!
              </p>
            </div>
          )}

          {/* Plans - Scrollable */}
          <div className="p-5 space-y-3 overflow-y-auto flex-1">
            {subscriptionPlans.map((plan) => {
              const isPro = plan.id.includes('pro')
              const isMaster = plan.id.includes('master')
              const isYearly = plan.id.includes('yearly')

              return (
                <div
                  key={plan.id}
                  className={`p-3 rounded-xl border-2 transition-all cursor-pointer hover:scale-[1.01] relative ${
                    isPro
                      ? isDark
                        ? 'border-neon-cyan/50 bg-neon-cyan/5 hover:bg-neon-cyan/10'
                        : 'border-cyan-300 bg-cyan-50 hover:bg-cyan-100'
                      : isDark
                        ? 'border-neon-purple/50 bg-neon-purple/5 hover:bg-neon-purple/10'
                        : 'border-purple-300 bg-purple-50 hover:bg-purple-100'
                  }`}
                  onClick={() => handleUpgrade(plan.id)}
                >
                  {/* Popular/Savings Badge */}
                  {(plan.popular || plan.savings) && (
                    <div className={`absolute -top-2 right-3 px-2 py-0.5 rounded-full text-xs font-semibold ${
                      plan.popular
                        ? 'bg-neon-orange text-white'
                        : 'bg-neon-green text-white'
                    }`}>
                      {plan.popular ? 'Most Popular' : `Save ${plan.savings}`}
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={isPro ? 'text-neon-cyan' : 'text-neon-purple'}>
                        {isPro ? Icons.zap : Icons.crown}
                      </span>
                      <div>
                        <h3 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {plan.name}
                        </h3>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {plan.trial ? '7-day free trial' : isYearly ? 'Billed annually' : 'Billed monthly'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {isYearly ? (
                        <>
                          <span className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            ${plan.priceMonthly}
                          </span>
                          <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>/mo</span>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            ${plan.price}/year
                          </p>
                        </>
                      ) : (
                        <>
                          <span className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            ${plan.price}
                          </span>
                          <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>/mo</span>
                        </>
                      )}
                    </div>
                  </div>

                  <ul className="space-y-1">
                    {plan.features.slice(0, 3).map((f, i) => (
                      <li key={i} className={`flex items-center gap-2 text-xs ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        <span className="text-neon-green">{Icons.check}</span>
                        {f}
                      </li>
                    ))}
                    {plan.features.length > 3 && (
                      <li className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        +{plan.features.length - 3} more features
                      </li>
                    )}
                  </ul>
                </div>
              )
            })}
          </div>

          {/* Footer */}
          <div className={`px-5 py-3 border-t flex-shrink-0 ${isDark ? 'border-white/5 bg-white/[0.02]' : 'border-black/5 bg-gray-50'}`}>
            <p className={`text-xs text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Cancel anytime • 30-day money-back guarantee • Secure payment
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default UpgradeModal
