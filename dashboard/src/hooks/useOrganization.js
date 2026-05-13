/**
 * Organization Hooks
 * Re-exports from OrganizationContext for convenience
 */

export { useOrganization } from '../context/OrganizationContext'

/**
 * Hook to check organization permissions
 */
import { useCallback } from 'react'
import { useOrganization } from '../context/OrganizationContext'

export const useOrgPermissions = () => {
  const { currentOrg, members, isOrgAdmin, isOrgOwner, getMyOrgRole } = useOrganization()
  const { user } = require('../context/AuthContext').useAuth()

  const canManageMembers = useCallback(() => {
    return isOrgAdmin()
  }, [isOrgAdmin])

  const canEditOrg = useCallback(() => {
    return isOrgOwner()
  }, [isOrgOwner])

  const canDeleteOrg = useCallback(() => {
    return isOrgOwner()
  }, [isOrgOwner])

  const canInvite = useCallback(() => {
    if (!currentOrg) return false
    const memberCount = members.length
    return isOrgAdmin() && memberCount < currentOrg.max_members
  }, [currentOrg, members, isOrgAdmin])

  const canShareJobs = useCallback(() => {
    if (!currentOrg || !user) return false
    const myMember = members.find(m => m.userId === user.id)
    if (!myMember) return false

    // Check limit
    const limit = currentOrg.jobs_per_member
    if (limit === -1) return true // Unlimited
    return myMember.jobsSharedThisMonth < limit
  }, [currentOrg, members, user])

  const canAssignJobs = useCallback(() => {
    return isOrgAdmin()
  }, [isOrgAdmin])

  const canRemoveMember = useCallback((targetUserId) => {
    if (!currentOrg || !user) return false

    // Can always remove yourself (leave)
    if (targetUserId === user.id) {
      // But owner can't leave
      return !isOrgOwner()
    }

    // Admins can remove members
    return isOrgAdmin()
  }, [currentOrg, user, isOrgAdmin, isOrgOwner])

  const canChangeRole = useCallback((targetUserId) => {
    if (!currentOrg || !user) return false

    // Can't change own role
    if (targetUserId === user.id) return false

    // Only owner can change roles
    return isOrgOwner()
  }, [currentOrg, user, isOrgOwner])

  return {
    canManageMembers,
    canEditOrg,
    canDeleteOrg,
    canInvite,
    canShareJobs,
    canAssignJobs,
    canRemoveMember,
    canChangeRole,
    role: getMyOrgRole(),
    isAdmin: isOrgAdmin(),
    isOwner: isOrgOwner()
  }
}

/**
 * Hook for organization stats
 */
export const useOrgStats = () => {
  const { orgStats, currentOrg, members, sharedJobs } = useOrganization()

  const getProgressPercent = useCallback((current, max) => {
    if (max === -1) return 0 // Unlimited
    return Math.min(100, Math.round((current / max) * 100))
  }, [])

  return {
    stats: orgStats,
    memberCount: members.length,
    maxMembers: currentOrg?.max_members || 3,
    memberPercent: getProgressPercent(members.length, currentOrg?.max_members || 3),
    jobCount: sharedJobs.length,
    jobsByStatus: orgStats?.jobsByStatus || {},
    pendingInvites: orgStats?.pendingInvites || 0
  }
}

export default { useOrganization, useOrgPermissions, useOrgStats }
