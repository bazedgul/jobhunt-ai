import { useState, useEffect, useCallback, createContext, useContext } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

// Plan Configuration
export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    period: null,
    limits: {
      jobs: 10,
      aiAnalysis: 0,
      coverLetters: 0,
      resumeMatcher: false,
      calendarSync: false,
      referrals: false,
      marketInsights: 'view_only', // can view but not full features
      skillGap: false,
      interviewPrep: 'basic', // only quick practice
      learningPaths: false,
      aiJobFinder: 'basic', // 1 source only
    },
    features: [
      '10 jobs via extension',
      'Basic job tracking',
      'Application pipeline',
      'View analytics',
      'Basic Interview Practice',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: 9,
    period: 'month',
    trialDays: 7,
    limits: {
      jobs: 50,
      aiAnalysis: -1, // unlimited
      coverLetters: -1,
      resumeMatcher: true,
      calendarSync: true,
      referrals: true,
      marketInsights: true,
      skillGap: true,
      interviewPrep: true, // full access
      learningPaths: true,
      aiJobFinder: true, // 3 sources + AI matching
    },
    features: [
      '50 jobs via extension',
      'AI Job Analysis (Groq)',
      'Cover Letter Generator',
      'Resume Matcher',
      'Google Calendar Sync',
      'Referral Network',
      'Market Insights',
      'Skill Gap Analysis',
      'AI Interview Coach',
      'Learning Path Generator',
      'AI Job Finder (3 sources)',
      '7-day free trial',
    ],
    aiModel: 'groq', // Basic AI
  },
  master: {
    id: 'master',
    name: 'Master',
    price: 19,
    period: 'month',
    limits: {
      jobs: -1, // unlimited
      aiAnalysis: -1,
      coverLetters: -1,
      resumeMatcher: true,
      calendarSync: true,
      referrals: true,
      marketInsights: true,
      skillGap: true,
      interviewPrep: true, // full access
      learningPaths: true,
      aiJobFinder: 'full', // all 4 sources + advanced AI
    },
    features: [
      'Unlimited jobs',
      'Premium AI (Claude/GPT-4)',
      'All Pro features',
      'AI Interview Coach',
      'Learning Path Generator',
      'AI Job Finder (4 sources)',
      'Priority support',
      'Early access features',
      'API access',
    ],
    aiModel: 'premium', // Claude/GPT-4
  },
}

// Subscription Context
const SubscriptionContext = createContext(null)

export function SubscriptionProvider({ children }) {
  const { user } = useAuth()
  const [subscription, setSubscription] = useState({
    plan: 'free',
    status: 'active', // 'active', 'trial', 'expired', 'cancelled'
    trialEndsAt: null,
    expiresAt: null,
    usage: {
      jobs: 0,
      aiAnalysis: 0,
      coverLetters: 0,
    },
  })
  const [loading, setLoading] = useState(true)
  const [planChanged, setPlanChanged] = useState({ changed: false, from: null, to: null })

  // Load subscription from localStorage or Supabase
  useEffect(() => {
    if (user) {
      loadSubscription()
    } else {
      setSubscription({
        plan: 'free',
        status: 'active',
        trialEndsAt: null,
        expiresAt: null,
        usage: { jobs: 0, aiAnalysis: 0, coverLetters: 0 },
      })
      setLoading(false)
    }
  }, [user])

  const loadSubscription = async () => {
    // Hard timeout - no matter what, stop loading after 5s
    const hardTimeout = setTimeout(() => {
      console.log('Subscription hard timeout - using defaults')
      setLoading(false)
    }, 5000)

    try {
      // First check localStorage (for quick load)
      const cached = localStorage.getItem(`subscription_${user.id}`)
      if (cached) {
        try {
          const parsed = JSON.parse(cached)
          setSubscription(parsed)
          // If we have cached data, we can set loading false immediately
          setLoading(false)
        } catch (e) {
          // Invalid cached data, clear it
          localStorage.removeItem(`subscription_${user.id}`)
        }
      }

      // Check if Supabase is available
      if (!supabase) {
        console.log('Supabase not configured, using free plan')
        clearTimeout(hardTimeout)
        setLoading(false)
        return
      }

      // Try to load from Supabase
      const { data: subData, error: subError } = await supabase
        .from('user_subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      clearTimeout(hardTimeout)

      let userPlan = 'free'
      let userStatus = 'active'
      let trialEndsAt = null
      let expiresAt = null

      if (subData && !subError) {
        // Use Supabase data
        userPlan = subData.plan || 'free'
        userStatus = subData.status || 'active'
        trialEndsAt = subData.trial_ends_at
        expiresAt = subData.current_period_end
      } else {
        // User not in subscription table, add them as free user
        const { error: insertError } = await supabase
          .from('user_subscriptions')
          .insert({
            user_id: user.id,
            email: user.email,
            plan: 'free',
            status: 'active'
          })

        if (insertError && !insertError.message?.includes('duplicate')) {
          console.error('Error adding user to subscriptions:', insertError)
        }

        // Fallback to user metadata
        userPlan = user.user_metadata?.subscription_plan || 'free'
        userStatus = user.user_metadata?.subscription_status || 'active'
        trialEndsAt = user.user_metadata?.trial_ends_at || null
      }

      // Check if trial expired
      let status = userStatus
      if (status === 'trial' && trialEndsAt) {
        if (new Date(trialEndsAt) < new Date()) {
          status = 'expired'
        }
      }

      // Load usage from localStorage
      const usageKey = `usage_${user.id}_${new Date().toISOString().slice(0, 7)}` // monthly key
      const usage = JSON.parse(localStorage.getItem(usageKey) || '{}')

      const sub = {
        plan: userPlan,
        status,
        trialEndsAt,
        expiresAt,
        usage: {
          jobs: usage.jobs || 0,
          aiAnalysis: usage.aiAnalysis || 0,
          coverLetters: usage.coverLetters || 0,
        },
      }

      // Check if plan changed (upgrade) - only show modal once per upgrade
      const previousPlan = localStorage.getItem(`last_plan_${user.id}`)
      const shownUpgradeModal = localStorage.getItem(`shown_upgrade_modal_${user.id}`)

      if (previousPlan && previousPlan !== userPlan && userPlan !== 'free') {
        // Plan upgraded! But only show modal if we haven't shown it for this plan
        if (shownUpgradeModal !== userPlan) {
          setPlanChanged({ changed: true, from: previousPlan, to: userPlan })
        }
      }
      localStorage.setItem(`last_plan_${user.id}`, userPlan)

      setSubscription(sub)
      localStorage.setItem(`subscription_${user.id}`, JSON.stringify(sub))
    } catch (error) {
      console.error('Error loading subscription:', error)
    } finally {
      setLoading(false)
    }
  }

  // Get current plan config
  const getPlan = useCallback(() => {
    return PLANS[subscription.plan] || PLANS.free
  }, [subscription.plan])

  // Check if feature is available
  const canUseFeature = useCallback((feature) => {
    const plan = getPlan()
    const limit = plan.limits[feature]

    // Boolean features
    if (typeof limit === 'boolean') {
      return limit
    }

    // String features (like 'view_only')
    if (typeof limit === 'string') {
      return limit
    }

    // Numeric limits (-1 = unlimited)
    if (limit === -1) {
      return true
    }

    // Check usage
    const used = subscription.usage[feature] || 0
    return used < limit
  }, [getPlan, subscription.usage])

  // Check remaining for a feature
  const getRemaining = useCallback((feature) => {
    const plan = getPlan()
    const limit = plan.limits[feature]

    if (typeof limit !== 'number') {
      return null
    }

    if (limit === -1) {
      return -1 // unlimited
    }

    const used = subscription.usage[feature] || 0
    return Math.max(0, limit - used)
  }, [getPlan, subscription.usage])

  // Increment usage
  const incrementUsage = useCallback((feature) => {
    if (!user) return

    const usageKey = `usage_${user.id}_${new Date().toISOString().slice(0, 7)}`
    const usage = JSON.parse(localStorage.getItem(usageKey) || '{}')
    usage[feature] = (usage[feature] || 0) + 1
    localStorage.setItem(usageKey, JSON.stringify(usage))

    setSubscription(prev => ({
      ...prev,
      usage: {
        ...prev.usage,
        [feature]: (prev.usage[feature] || 0) + 1,
      },
    }))
  }, [user])

  // Check if user is on trial
  const isOnTrial = useCallback(() => {
    return subscription.status === 'trial'
  }, [subscription.status])

  // Check if trial expired
  const isTrialExpired = useCallback(() => {
    if (subscription.status !== 'trial') return false
    if (!subscription.trialEndsAt) return false
    return new Date(subscription.trialEndsAt) < new Date()
  }, [subscription])

  // Get trial days remaining
  const getTrialDaysRemaining = useCallback(() => {
    if (!subscription.trialEndsAt) return 0
    const diff = new Date(subscription.trialEndsAt) - new Date()
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
  }, [subscription.trialEndsAt])

  // Check if should show upgrade prompt
  const shouldShowUpgrade = useCallback((feature) => {
    const canUse = canUseFeature(feature)
    if (canUse === true) return false
    if (canUse === 'view_only') return true
    return !canUse
  }, [canUseFeature])

  // Is user on free plan
  const isFree = subscription.plan === 'free'
  const isPro = subscription.plan === 'pro'
  const isMaster = subscription.plan === 'master'

  // Acknowledge plan change (dismiss success modal)
  const acknowledgePlanChange = useCallback(() => {
    // Mark that we've shown the modal for this plan
    if (user && planChanged.to) {
      localStorage.setItem(`shown_upgrade_modal_${user.id}`, planChanged.to)
    }
    setPlanChanged({ changed: false, from: null, to: null })
  }, [user, planChanged.to])

  const value = {
    subscription,
    loading,
    plan: getPlan(),
    isFree,
    isPro,
    isMaster,
    isOnTrial,
    isTrialExpired,
    getTrialDaysRemaining,
    canUseFeature,
    getRemaining,
    incrementUsage,
    shouldShowUpgrade,
    refreshSubscription: loadSubscription,
    planChanged,
    acknowledgePlanChange,
  }

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  )
}

export function useSubscription() {
  const context = useContext(SubscriptionContext)
  if (!context) {
    throw new Error('useSubscription must be used within SubscriptionProvider')
  }
  return context
}

export default useSubscription
