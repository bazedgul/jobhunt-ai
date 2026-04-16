import { useMemo } from 'react'
import { useSubscription, PLANS } from './useSubscription.jsx'
import { useOrganization } from '../context/OrganizationContext'
import { ORG_PLANS } from '../lib/payments'

/**
 * useActivePlan - Returns the active plan based on current mode (Personal or Organization)
 *
 * In Personal mode: Returns individual subscription plan
 * In Organization mode: Returns organization's plan (overrides personal)
 */
export function useActivePlan() {
  const { subscription, plan: personalPlan, canUseFeature: personalCanUse } = useSubscription()
  const { activeMode, currentOrg, isOrgMode } = useOrganization()

  // Get the effective plan based on mode
  const activePlan = useMemo(() => {
    if (isOrgMode && currentOrg) {
      // In org mode - use org plan
      const orgPlanConfig = ORG_PLANS[currentOrg.plan] || ORG_PLANS.free
      return {
        id: currentOrg.plan,
        name: orgPlanConfig.name,
        price: orgPlanConfig.pricePerSeat,
        mode: 'organization',
        orgName: currentOrg.name,
        limits: {
          jobs: currentOrg.jobs_per_member,
          aiAnalysis: currentOrg.plan === 'master' ? -1 : currentOrg.plan === 'pro' ? -1 : 0,
          coverLetters: currentOrg.plan === 'master' ? -1 : currentOrg.plan === 'pro' ? -1 : 0,
          resumeMatcher: currentOrg.plan !== 'free',
          calendarSync: currentOrg.plan !== 'free',
          referrals: currentOrg.plan !== 'free',
          marketInsights: currentOrg.plan !== 'free',
          skillGap: currentOrg.plan !== 'free',
          interviewPrep: currentOrg.plan === 'free' ? 'basic' : true,
          learningPaths: currentOrg.plan !== 'free',
          aiJobFinder: currentOrg.plan === 'master' ? 'full' : currentOrg.plan === 'pro' ? true : 'basic',
        },
        isUnlimited: currentOrg.jobs_per_member === -1,
      }
    }

    // Personal mode - use individual plan
    return {
      ...personalPlan,
      mode: 'personal',
      isUnlimited: personalPlan.limits?.jobs === -1,
    }
  }, [isOrgMode, currentOrg, personalPlan])

  // Check if a feature is available based on active mode
  const canUseFeature = (feature) => {
    const limit = activePlan.limits?.[feature]

    // Boolean features
    if (typeof limit === 'boolean') {
      return limit
    }

    // String features (like 'view_only', 'basic', 'full')
    if (typeof limit === 'string') {
      return limit
    }

    // Numeric limits (-1 = unlimited)
    if (limit === -1) {
      return true
    }

    // For jobs, check against the limit
    if (feature === 'jobs') {
      // In org mode, limit is checked per member via context
      // In personal mode, check subscription usage
      return limit > 0 || limit === -1
    }

    // Check usage for personal mode
    if (!isOrgMode) {
      return personalCanUse(feature)
    }

    return limit > 0 || limit === -1
  }

  // Get remaining for a feature
  const getRemaining = (feature) => {
    const limit = activePlan.limits?.[feature]

    if (typeof limit !== 'number') {
      return null
    }

    if (limit === -1) {
      return -1 // unlimited
    }

    // For jobs in org mode, this is handled differently
    if (isOrgMode && feature === 'jobs') {
      // Return org's job limit per member
      return currentOrg?.jobs_per_member || 0
    }

    return limit
  }

  // Check if should show upgrade
  const shouldShowUpgrade = (feature) => {
    const canUse = canUseFeature(feature)
    if (canUse === true) return false
    if (canUse === 'view_only') return true
    if (canUse === 'basic') return false // basic is allowed but limited
    return !canUse
  }

  // Get upgrade type based on mode
  const getUpgradeType = () => {
    return isOrgMode ? 'organization' : 'personal'
  }

  return {
    // Plan info
    activePlan,
    planName: activePlan.name,
    planId: activePlan.id,
    mode: activePlan.mode,
    isOrgMode,
    isPersonalMode: !isOrgMode,

    // Organization info (if in org mode)
    orgName: isOrgMode ? currentOrg?.name : null,
    currentOrg,

    // Feature checks
    canUseFeature,
    getRemaining,
    shouldShowUpgrade,
    getUpgradeType,

    // Quick checks
    isFree: activePlan.id === 'free',
    isPro: activePlan.id === 'pro',
    isMaster: activePlan.id === 'master',
    isUnlimited: activePlan.isUnlimited,
  }
}

export default useActivePlan
