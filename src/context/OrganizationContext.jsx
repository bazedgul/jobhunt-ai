import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import {
  organizationsApi,
  orgMembersApi,
  orgJobsApi,
  orgActivityApi,
  orgInvitesApi,
  orgRealtimeApi
} from '../lib/organizationApi'
import { ORG_PLANS } from '../lib/payments'
import { sendInviteEmail } from '../lib/emailService'
import toast from 'react-hot-toast'

const OrganizationContext = createContext({})

export const useOrganization = () => {
  const context = useContext(OrganizationContext)
  if (!context) {
    throw new Error('useOrganization must be used within an OrganizationProvider')
  }
  return context
}

export const OrganizationProvider = ({ children }) => {
  const { user } = useAuth()

  // Mode State: 'personal' or 'organization'
  const [activeMode, setActiveMode] = useState('personal')

  // State
  const [organizations, setOrganizations] = useState([])
  const [currentOrg, setCurrentOrg] = useState(null)
  const [members, setMembers] = useState([])
  const [sharedJobs, setSharedJobs] = useState([])
  const [activity, setActivity] = useState([])
  const [pendingInvites, setPendingInvites] = useState([])
  const [myInvites, setMyInvites] = useState([])
  const [orgStats, setOrgStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Real-time subscriptions
  const [subscriptions, setSubscriptions] = useState([])

  // Get current mode's plan features
  const getCurrentPlanFeatures = useCallback(() => {
    if (activeMode === 'organization' && currentOrg) {
      const plan = ORG_PLANS[currentOrg.plan] || ORG_PLANS.free
      return {
        mode: 'organization',
        planName: plan.name,
        planId: currentOrg.plan,
        jobsLimit: currentOrg.jobs_per_member,
        maxMembers: currentOrg.max_members,
        features: plan.limits || {},
        isUnlimited: currentOrg.jobs_per_member === -1
      }
    }
    // Personal mode - will be filled by useSubscription
    return {
      mode: 'personal',
      planName: 'Personal',
      planId: null,
      jobsLimit: null, // handled by useSubscription
      features: {},
      isUnlimited: false
    }
  }, [activeMode, currentOrg])

  // Switch to organization mode
  const switchToOrganization = useCallback(async (org) => {
    setActiveMode('organization')
    await selectOrganization(org)
    localStorage.setItem('jobhunt_mode', JSON.stringify({ mode: 'organization', orgId: org.id }))
  }, [])

  // Switch to personal mode
  const switchToPersonal = useCallback(() => {
    setActiveMode('personal')
    setCurrentOrg(null)
    setMembers([])
    setSharedJobs([])
    setActivity([])
    setPendingInvites([])
    setOrgStats(null)
    localStorage.setItem('jobhunt_mode', JSON.stringify({ mode: 'personal' }))
  }, [])

  // Restore mode from localStorage on mount
  useEffect(() => {
    const savedMode = localStorage.getItem('jobhunt_mode')
    if (savedMode) {
      try {
        const { mode, orgId } = JSON.parse(savedMode)
        if (mode === 'organization' && orgId) {
          // Will be loaded after organizations are fetched
          setActiveMode('organization')
        }
      } catch (e) {
        // Invalid saved mode, ignore
      }
    }
  }, [])

  // Load user's organizations
  const loadOrganizations = useCallback(async () => {
    if (!user) {
      setOrganizations([])
      setLoading(false)
      return
    }

    setLoading(true)
    const { data, error } = await organizationsApi.getMyOrganizations(user.id)

    if (error) {
      console.error('Error loading organizations:', error)
      setError(error)
    } else {
      setOrganizations(data || [])

      // Restore saved org mode
      const savedMode = localStorage.getItem('jobhunt_mode')
      if (savedMode && data?.length > 0) {
        try {
          const { mode, orgId } = JSON.parse(savedMode)
          if (mode === 'organization' && orgId) {
            const savedOrg = data.find(o => o.id === orgId)
            if (savedOrg) {
              setCurrentOrg(savedOrg)
              setActiveMode('organization')
              // Load org data will be called by useEffect
            }
          }
        } catch (e) {
          // Invalid saved mode, ignore
        }
      }
    }
    setLoading(false)
  }, [user])

  // Load my pending invites
  const loadMyInvites = useCallback(async () => {
    if (!user?.email) return

    const { data } = await orgInvitesApi.getForUser(user.email)
    setMyInvites(data || [])
  }, [user?.email])

  // Load current organization data
  const loadOrgData = useCallback(async (orgId) => {
    if (!orgId) return

    try {
      // Load all data in parallel for better performance
      const [membersResult, jobsResult, activityResult, invitesResult, statsResult] = await Promise.allSettled([
        orgMembersApi.getAll(orgId),
        orgJobsApi.getAll(orgId),
        orgActivityApi.getRecent(orgId, 20),
        orgInvitesApi.getPending(orgId),
        organizationsApi.getStats(orgId)
      ])

      // Set members
      if (membersResult.status === 'fulfilled') {
        setMembers(membersResult.value?.data || [])
      }

      // Set shared jobs
      if (jobsResult.status === 'fulfilled') {
        setSharedJobs(jobsResult.value?.data || [])
      }

      // Set activity (may fail due to user_profiles join)
      if (activityResult.status === 'fulfilled') {
        setActivity(activityResult.value?.data || [])
      } else {
        console.warn('Activity load failed:', activityResult.reason)
        setActivity([])
      }

      // Set pending invites
      if (invitesResult.status === 'fulfilled') {
        setPendingInvites(invitesResult.value?.data || [])
      }

      // Set stats
      if (statsResult.status === 'fulfilled') {
        setOrgStats(statsResult.value?.data)
      }
    } catch (err) {
      console.error('Error loading org data:', err)
    }
  }, [])

  // Set current organization
  const selectOrganization = useCallback(async (org) => {
    if (!org) {
      setCurrentOrg(null)
      setMembers([])
      setSharedJobs([])
      setActivity([])
      setPendingInvites([])
      setOrgStats(null)
      return
    }

    setCurrentOrg(org)
    await loadOrgData(org.id)
  }, [loadOrgData])

  // Setup real-time subscriptions
  const setupRealtimeSubscriptions = useCallback((orgId) => {
    // Clear existing subscriptions
    subscriptions.forEach(sub => orgRealtimeApi.unsubscribe(sub))

    if (!orgId) {
      setSubscriptions([])
      return
    }

    const newSubs = []

    // Subscribe to jobs changes
    const jobsSub = orgRealtimeApi.subscribeToJobs(orgId, (payload) => {
      console.log('Jobs change:', payload)
      if (payload.eventType === 'INSERT') {
        // Reload jobs to get full data with joins
        orgJobsApi.getAll(orgId).then(({ data }) => setSharedJobs(data || []))
      } else if (payload.eventType === 'DELETE') {
        setSharedJobs(prev => prev.filter(j => j.id !== payload.old.id))
      } else if (payload.eventType === 'UPDATE') {
        orgJobsApi.getAll(orgId).then(({ data }) => setSharedJobs(data || []))
      }
    })
    if (jobsSub) newSubs.push(jobsSub)

    // Subscribe to members changes
    const membersSub = orgRealtimeApi.subscribeToMembers(orgId, (payload) => {
      console.log('Members change:', payload)
      orgMembersApi.getAll(orgId).then(({ data }) => setMembers(data || []))
      organizationsApi.getStats(orgId).then(({ data }) => setOrgStats(data))
    })
    if (membersSub) newSubs.push(membersSub)

    // Subscribe to activity
    const activitySub = orgRealtimeApi.subscribeToActivity(orgId, (payload) => {
      console.log('New activity:', payload)
      if (payload.new) {
        // Show toast for new activity
        const action = payload.new.action
        const details = payload.new.details || {}

        let message = ''
        switch (action) {
          case 'member_joined':
            message = `New member joined!`
            break
          case 'job_shared':
            message = `New job shared: ${details.title || 'Unknown'}`
            break
          case 'job_deleted':
            message = `Job deleted: ${details.title || 'Unknown'}`
            break
          default:
            message = `Activity: ${action}`
        }

        toast(message, { icon: 'i' })

        // Add to activity list
        setActivity(prev => [payload.new, ...prev].slice(0, 50))
      }
    })
    if (activitySub) newSubs.push(activitySub)

    // Subscribe to org updates
    const orgSub = orgRealtimeApi.subscribeToOrg(orgId, (payload) => {
      console.log('Org update:', payload)
      if (payload.new) {
        setCurrentOrg(prev => ({ ...prev, ...payload.new }))
        // Update in organizations list too
        setOrganizations(prev =>
          prev.map(o => o.id === orgId ? { ...o, ...payload.new } : o)
        )
      }
    })
    if (orgSub) newSubs.push(orgSub)

    setSubscriptions(newSubs)
  }, [subscriptions])

  // Initialize
  useEffect(() => {
    loadOrganizations()
    loadMyInvites()
  }, [loadOrganizations, loadMyInvites])

  // Setup realtime when org changes
  useEffect(() => {
    if (currentOrg?.id) {
      setupRealtimeSubscriptions(currentOrg.id)
    }

    return () => {
      subscriptions.forEach(sub => orgRealtimeApi.unsubscribe(sub))
    }
  }, [currentOrg?.id])

  // =============================================
  // ORGANIZATION ACTIONS
  // =============================================

  const createOrganization = async (orgData) => {
    if (!user) return { error: 'Not authenticated' }

    const { data, error } = await organizationsApi.create(orgData, user.id)

    if (!error && data) {
      // Reload organizations
      await loadOrganizations()
      toast.success(`Organization "${data.name}" created!`)
    }

    return { data, error }
  }

  const updateOrganization = async (orgId, updates) => {
    const { data, error } = await organizationsApi.update(orgId, updates)

    if (!error && data) {
      setCurrentOrg(prev => prev?.id === orgId ? { ...prev, ...data } : prev)
      setOrganizations(prev =>
        prev.map(o => o.id === orgId ? { ...o, ...data } : o)
      )
      toast.success('Organization updated!')
    }

    return { data, error }
  }

  const deleteOrganization = async (orgId) => {
    const { error } = await organizationsApi.delete(orgId)

    if (!error) {
      setOrganizations(prev => prev.filter(o => o.id !== orgId))
      if (currentOrg?.id === orgId) {
        setCurrentOrg(null)
      }
      toast.success('Organization deleted')
    }

    return { error }
  }

  // =============================================
  // MEMBER ACTIONS
  // =============================================

  const inviteMember = async (email, role = 'member') => {
    if (!currentOrg || !user) return { error: 'No organization selected' }

    const { data, error } = await orgInvitesApi.create(currentOrg.id, email, role, user.id)

    if (!error && data) {
      setPendingInvites(prev => [data, ...prev])

      // Generate invite link and send email
      const inviteLink = `${window.location.origin}/invite/${data.token}`
      const inviterName = user.email?.split('@')[0] || 'A team member'

      const emailResult = await sendInviteEmail(email, currentOrg.name, inviteLink, inviterName)

      if (emailResult.success) {
        toast.success(`Invite sent to ${email}`)
      } else {
        // Invite created but email failed - still show success but with note
        toast.success(`Invite created! Share link manually: ${inviteLink}`, { duration: 6000 })
        console.warn('Email send failed:', emailResult.error)
      }
    }

    return { data, error }
  }

  const cancelInvite = async (inviteId) => {
    const { error } = await orgInvitesApi.cancel(inviteId)

    if (!error) {
      setPendingInvites(prev => prev.filter(i => i.id !== inviteId))
      toast.success('Invite cancelled')
    }

    return { error }
  }

  const acceptInvite = async (token) => {
    if (!user) return { error: 'Not authenticated' }

    const { data, error } = await orgInvitesApi.accept(token, user.id)

    if (error) {
      toast.error(error)
      return { data: null, error }
    }

    // Success - update state immediately
    // Remove from my invites list
    setMyInvites(prev => prev.filter(i => i.token !== token))

    // Reload organizations to get the new one
    await loadOrganizations()

    toast.success(`Joined ${data?.organization?.name || 'organization'}!`)

    return { data, error: null }
  }

  const declineInvite = async (token) => {
    if (!user) return { error: 'Not authenticated' }

    const { error } = await orgInvitesApi.decline(token)

    if (error) {
      toast.error('Failed to decline invite')
      return { error }
    }

    // Remove from my invites list
    setMyInvites(prev => prev.filter(i => i.token !== token))
    toast.success('Invite declined')

    return { error: null }
  }

  const updateMemberRole = async (userId, newRole) => {
    if (!currentOrg) return { error: 'No organization selected' }

    const { data, error } = await orgMembersApi.updateRole(currentOrg.id, userId, newRole)

    if (!error) {
      setMembers(prev =>
        prev.map(m => m.userId === userId ? { ...m, role: newRole } : m)
      )
      toast.success('Member role updated')
    }

    return { data, error }
  }

  const removeMember = async (userId) => {
    if (!currentOrg || !user) return { error: 'No organization selected' }

    const { error } = await orgMembersApi.remove(currentOrg.id, userId)

    if (!error) {
      setMembers(prev => prev.filter(m => m.userId !== userId))
      organizationsApi.getStats(currentOrg.id).then(({ data }) => setOrgStats(data))

      // If removing self, also update organizations list and clear current org
      if (userId === user.id) {
        setOrganizations(prev => prev.filter(o => o.id !== currentOrg.id))
        setCurrentOrg(null)
        setActiveMode('personal')
        localStorage.setItem('jobhunt_mode', JSON.stringify({ mode: 'personal' }))
      }

      toast.success('Member removed')
    }

    return { error }
  }

  const leaveOrganization = async () => {
    if (!currentOrg || !user) return { error: 'No organization selected' }

    const myRole = members.find(m => m.userId === user.id)?.role
    if (myRole === 'owner') {
      return { error: 'Owner cannot leave. Transfer ownership or delete the organization.' }
    }

    const { error } = await orgMembersApi.remove(currentOrg.id, user.id)

    if (!error) {
      // Clear current org first
      setCurrentOrg(null)
      setMembers([])
      setSharedJobs([])
      setActivity([])
      setPendingInvites([])
      setOrgStats(null)
      setActiveMode('personal')
      localStorage.setItem('jobhunt_mode', JSON.stringify({ mode: 'personal' }))

      // Reload organizations to remove this one from list
      await loadOrganizations()
      toast.success('Left organization')
    }

    return { error }
  }

  // =============================================
  // JOB SHARING ACTIONS
  // =============================================

  const shareJob = async (jobId, teamNotes = null) => {
    if (!currentOrg || !user) return { error: 'No organization selected' }

    // Check if already shared
    const isShared = await orgJobsApi.isShared(currentOrg.id, jobId)
    if (isShared) {
      return { error: 'This job is already shared with the team' }
    }

    const { data, error } = await orgJobsApi.share(currentOrg.id, jobId, user.id, teamNotes)

    if (!error && data) {
      // Realtime will handle the update, but we can also reload
      const { data: jobs } = await orgJobsApi.getAll(currentOrg.id)
      setSharedJobs(jobs || [])
      toast.success('Job shared with team!')
    }

    return { data, error }
  }

  const updateSharedJob = async (sharedJobId, updates) => {
    const { data, error } = await orgJobsApi.update(sharedJobId, updates)

    if (!error) {
      const { data: jobs } = await orgJobsApi.getAll(currentOrg.id)
      setSharedJobs(jobs || [])
    }

    return { data, error }
  }

  const assignJob = async (sharedJobId, assignToUserId) => {
    if (!user) return { error: 'Not authenticated' }

    const { data, error } = await orgJobsApi.assign(sharedJobId, assignToUserId, user.id)

    if (!error) {
      const { data: jobs } = await orgJobsApi.getAll(currentOrg.id)
      setSharedJobs(jobs || [])
      toast.success('Job assigned!')
    }

    return { data, error }
  }

  const deleteSharedJob = async (sharedJobId) => {
    if (!user) return { error: 'Not authenticated' }

    const { error } = await orgJobsApi.delete(sharedJobId, user.id)

    if (!error) {
      setSharedJobs(prev => prev.filter(j => j.id !== sharedJobId))
      organizationsApi.getStats(currentOrg.id).then(({ data }) => setOrgStats(data))
      toast.success('Job deleted from team')
    }

    return { error }
  }

  // =============================================
  // ACTIVITY
  // =============================================

  const loadMoreActivity = async () => {
    if (!currentOrg) return

    const { data } = await orgActivityApi.getAll(currentOrg.id, 50, activity.length)
    if (data?.length) {
      setActivity(prev => [...prev, ...data])
    }
  }

  const getMyActivity = async () => {
    if (!currentOrg || !user) return []

    const { data } = await orgActivityApi.getByUser(currentOrg.id, user.id)
    return data || []
  }

  // =============================================
  // HELPERS
  // =============================================

  const isOrgAdmin = () => {
    if (!currentOrg || !user) return false
    const myMembership = members.find(m => m.userId === user.id)
    return myMembership?.role === 'owner' || myMembership?.role === 'admin'
  }

  const isOrgOwner = () => {
    if (!currentOrg || !user) return false
    return currentOrg.owner_id === user.id
  }

  const getMyOrgRole = () => {
    if (!currentOrg || !user) return null
    const myMembership = members.find(m => m.userId === user.id)
    return myMembership?.role || null
  }

  const getMyJobsRemaining = () => {
    if (!currentOrg || !user) return 0
    const myMembership = members.find(m => m.userId === user.id)
    const limit = currentOrg.jobs_per_member
    if (limit === -1) return Infinity // Unlimited
    return Math.max(0, limit - (myMembership?.jobsSharedThisMonth || 0))
  }

  const canInviteMembers = () => {
    if (!currentOrg || !orgStats) return false
    return isOrgAdmin() && orgStats.memberCount < currentOrg.max_members
  }

  const getRemainingSeats = () => {
    if (!currentOrg || !orgStats) return 0
    return Math.max(0, currentOrg.max_members - orgStats.memberCount)
  }

  // =============================================
  // CONTEXT VALUE
  // =============================================

  const value = {
    // Mode
    activeMode,
    switchToOrganization,
    switchToPersonal,
    getCurrentPlanFeatures,
    isOrgMode: activeMode === 'organization',
    isPersonalMode: activeMode === 'personal',

    // State
    organizations,
    currentOrg,
    members,
    sharedJobs,
    activity,
    pendingInvites,
    myInvites,
    orgStats,
    loading,
    error,

    // Organization actions
    loadOrganizations,
    selectOrganization,
    createOrganization,
    updateOrganization,
    deleteOrganization,

    // Member actions
    inviteMember,
    cancelInvite,
    acceptInvite,
    declineInvite,
    updateMemberRole,
    removeMember,
    leaveOrganization,

    // Job actions
    shareJob,
    updateSharedJob,
    assignJob,
    deleteSharedJob,

    // Activity
    loadMoreActivity,
    getMyActivity,

    // Helpers
    isOrgAdmin,
    isOrgOwner,
    getMyOrgRole,
    getMyJobsRemaining,
    canInviteMembers,
    getRemainingSeats,

    // Refresh
    refresh: () => {
      loadOrganizations()
      if (currentOrg) loadOrgData(currentOrg.id)
    }
  }

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  )
}

export default OrganizationContext
