import { supabase } from './supabase'

/**
 * Organization API - CRUD operations for organizations and related entities
 * Column names match database: organization_id (not org_id)
 * Table names: organization_shared_jobs (not organization_jobs)
 */

// =============================================
// ORGANIZATIONS
// =============================================
export const organizationsApi = {
  // Get all organizations user is member of
  async getMyOrganizations(userId) {
    if (!supabase) return { data: [], error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organizations')
      .select(`
        *,
        organization_members!inner (
          role,
          user_id
        )
      `)
      .eq('organization_members.user_id', userId)
      .order('created_at', { ascending: false })

    if (error) return { data: [], error }

    // Transform to include user's role
    const orgsWithRole = data?.map(org => ({
      ...org,
      myRole: org.organization_members?.[0]?.role,
      myJobsShared: 0
    })) || []

    return { data: orgsWithRole, error: null }
  },

  // Get single organization by ID
  async getById(orgId) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .single()

    return { data, error }
  },

  // Create new organization
  async create(orgData, userId) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const newOrg = {
      name: orgData.name,
      owner_id: userId,
      plan: orgData.plan || 'free',
      max_members: orgData.plan === 'master' ? 30 : orgData.plan === 'pro' ? 10 : 3,
      jobs_per_member: orgData.plan === 'master' ? -1 : orgData.plan === 'pro' ? 100 : 20,
      description: orgData.description || null,
      logo_url: orgData.logo_url || null,
    }

    const { data, error } = await supabase
      .from('organizations')
      .insert(newOrg)
      .select()
      .single()

    return { data, error }
  },

  // Update organization
  async update(orgId, updates) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    // If plan changes, update limits
    if (updates.plan) {
      updates.max_members = updates.plan === 'master' ? 30 : updates.plan === 'pro' ? 10 : 3
      updates.jobs_per_member = updates.plan === 'master' ? -1 : updates.plan === 'pro' ? 100 : 20
    }

    const { data, error } = await supabase
      .from('organizations')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', orgId)
      .select()
      .single()

    return { data, error }
  },

  // Delete organization
  async delete(orgId) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { error } = await supabase
      .from('organizations')
      .delete()
      .eq('id', orgId)

    return { error }
  },

  // Get organization stats
  async getStats(orgId) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    // Get member count
    const { count: memberCount } = await supabase
      .from('organization_members')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId)

    // Get shared jobs count
    const { count: jobsCount } = await supabase
      .from('organization_shared_jobs')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId)

    // Get pending invites count
    const { count: invitesCount } = await supabase
      .from('organization_invites')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId)
      .eq('status', 'pending')

    return {
      data: {
        memberCount: memberCount || 0,
        jobsCount: jobsCount || 0,
        pendingInvites: invitesCount || 0,
        jobsByStatus: {
          saved: 0,
          applied: 0,
          interview: 0,
          offer: 0,
          rejected: 0
        }
      },
      error: null
    }
  }
}

// =============================================
// ORGANIZATION MEMBERS
// =============================================
export const orgMembersApi = {
  // Get all members of an organization
  async getAll(orgId) {
    if (!supabase) return { data: [], error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_members')
      .select('*')
      .eq('organization_id', orgId)
      .order('joined_at', { ascending: true })

    if (error) return { data: [], error }

    // Get user profiles for member info
    const userIds = data?.map(m => m.user_id).filter(Boolean) || []
    let userMap = {}

    if (userIds.length > 0) {
      // Try to get from user_profiles first
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('user_id, full_name, email')
        .in('user_id', userIds)

      profiles?.forEach(p => {
        userMap[p.user_id] = {
          email: p.email,
          name: p.full_name || p.email?.split('@')[0] || null
        }
      })

      // For users without profiles, try to get from auth metadata via invite email
      const missingUsers = userIds.filter(id => !userMap[id]?.email)

      if (missingUsers.length > 0) {
        // Get emails from organization_invites for these users
        const { data: invites } = await supabase
          .from('organization_invites')
          .select('email')
          .eq('organization_id', orgId)
          .eq('status', 'accepted')

        // Also check user_subscriptions as backup
        const { data: subs } = await supabase
          .from('user_subscriptions')
          .select('user_id, email')
          .in('user_id', missingUsers)

        subs?.forEach(s => {
          if (!userMap[s.user_id]) {
            userMap[s.user_id] = {
              email: s.email,
              name: s.email?.split('@')[0] || null
            }
          }
        })
      }
    }

    // Transform to cleaner format
    const members = data?.map(m => ({
      id: m.id,
      orgId: m.organization_id,
      userId: m.user_id,
      role: m.role,
      joinedAt: m.joined_at,
      email: userMap[m.user_id]?.email || 'Member',
      name: userMap[m.user_id]?.name || userMap[m.user_id]?.email?.split('@')[0] || 'Team Member'
    })) || []

    return { data: members, error: null }
  },

  // Get single member
  async get(orgId, userId) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_members')
      .select('*')
      .eq('organization_id', orgId)
      .eq('user_id', userId)
      .single()

    return { data, error }
  },

  // Add member (usually called after invite accepted)
  async add(orgId, userId, role = 'member') {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_members')
      .insert({
        organization_id: orgId,
        user_id: userId,
        role
      })
      .select()
      .single()

    return { data, error }
  },

  // Update member role
  async updateRole(orgId, userId, newRole) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_members')
      .update({ role: newRole })
      .eq('organization_id', orgId)
      .eq('user_id', userId)
      .select()
      .single()

    return { data, error }
  },

  // Remove member
  async remove(orgId, userId) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { error } = await supabase
      .from('organization_members')
      .delete()
      .eq('organization_id', orgId)
      .eq('user_id', userId)

    return { error }
  },

  // Check if user is member
  async isMember(orgId, userId) {
    if (!supabase) return false

    const { data } = await supabase
      .from('organization_members')
      .select('id')
      .eq('organization_id', orgId)
      .eq('user_id', userId)
      .maybeSingle()

    return !!data
  },

  // Get member's role
  async getRole(orgId, userId) {
    if (!supabase) return null

    const { data } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', orgId)
      .eq('user_id', userId)
      .single()

    return data?.role || null
  }
}

// =============================================
// ORGANIZATION INVITES
// =============================================
export const orgInvitesApi = {
  // Get all invites for an organization
  async getAll(orgId) {
    if (!supabase) return { data: [], error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_invites')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })

    return { data: data || [], error }
  },

  // Get pending invites
  async getPending(orgId) {
    if (!supabase) return { data: [], error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_invites')
      .select('*')
      .eq('organization_id', orgId)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })

    return { data: data || [], error }
  },

  // Create invite
  async create(orgId, email, role, invitedBy) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    // Generate unique token
    const token = crypto.randomUUID() + '-' + Date.now().toString(36)

    const { data, error } = await supabase
      .from('organization_invites')
      .insert({
        organization_id: orgId,
        email: email.toLowerCase(),
        role,
        invited_by: invitedBy,
        token,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
      })
      .select()
      .single()

    return { data, error }
  },

  // Get invite by token
  async getByToken(token) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_invites')
      .select(`
        *,
        organization:organization_id (
          id,
          name,
          logo_url,
          plan
        )
      `)
      .eq('token', token)
      .single()

    return { data, error }
  },

  // Accept invite
  async accept(token, userId) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    // Get invite
    const { data: invite, error: inviteError } = await this.getByToken(token)

    if (inviteError || !invite) {
      return { data: null, error: 'Invalid or expired invite' }
    }

    if (invite.status !== 'pending') {
      return { data: null, error: 'This invite has already been used' }
    }

    if (new Date(invite.expires_at) < new Date()) {
      return { data: null, error: 'This invite has expired' }
    }

    // Check if already a member
    const isMember = await orgMembersApi.isMember(invite.organization_id, userId)
    if (isMember) {
      // Already a member - just mark invite as accepted and return success
      await supabase
        .from('organization_invites')
        .update({ status: 'accepted' })
        .eq('id', invite.id)
      return { data: { organization: invite.organization }, error: null }
    }

    // Add as member first
    const { data: memberData, error: memberError } = await orgMembersApi.add(invite.organization_id, userId, invite.role)
    if (memberError) {
      console.error('Failed to add member:', memberError)
      return { data: null, error: memberError.message || 'Failed to join organization' }
    }

    // Update invite status - don't fail if this fails (member was added successfully)
    const { data, error } = await supabase
      .from('organization_invites')
      .update({ status: 'accepted' })
      .eq('id', invite.id)
      .select()
      .single()

    if (error) {
      console.warn('Failed to update invite status, but member was added:', error)
      // Return success anyway since member was added
      return { data: { organization: invite.organization }, error: null }
    }

    return { data: { ...data, organization: invite.organization }, error: null }
  },

  // Decline invite
  async decline(token) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { error } = await supabase
      .from('organization_invites')
      .update({ status: 'declined' })
      .eq('token', token)

    return { error }
  },

  // Cancel invite (by admin)
  async cancel(inviteId) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { error } = await supabase
      .from('organization_invites')
      .update({ status: 'cancelled' })
      .eq('id', inviteId)

    return { error }
  },

  // Get invites for a user (by email)
  async getForUser(email) {
    if (!supabase) return { data: [], error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_invites')
      .select(`
        *,
        organization:organization_id (
          id,
          name,
          logo_url,
          plan
        )
      `)
      .eq('email', email.toLowerCase())
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())

    return { data: data || [], error }
  }
}

// =============================================
// ORGANIZATION JOBS (Shared Jobs)
// =============================================
export const orgJobsApi = {
  // Get all shared jobs for an organization
  async getAll(orgId) {
    if (!supabase) return { data: [], error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_shared_jobs')
      .select('*')
      .eq('organization_id', orgId)
      .order('shared_at', { ascending: false })

    if (error) return { data: [], error }

    // Get user profiles for sharer info
    const userIds = [...new Set(data?.map(item => item.shared_by).filter(Boolean))]
    let userMap = {}

    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('user_id, full_name, email')
        .in('user_id', userIds)

      profiles?.forEach(p => {
        userMap[p.user_id] = { id: p.user_id, email: p.email, name: p.full_name || p.email?.split('@')[0] }
      })
    }

    // Transform to cleaner format
    const jobs = data?.map(item => ({
      id: item.id,
      orgId: item.organization_id,
      jobId: item.job_id,
      notes: item.notes,
      status: item.status,
      sharedAt: item.shared_at,
      sharedBy: userMap[item.shared_by] || { id: item.shared_by, email: 'Unknown', name: 'User' }
    })) || []

    return { data: jobs, error: null }
  },

  // Share a job to organization
  async share(orgId, jobId, userId, notes = null) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_shared_jobs')
      .insert({
        organization_id: orgId,
        job_id: jobId,
        shared_by: userId,
        notes
      })
      .select()
      .single()

    return { data, error }
  },

  // Update shared job
  async update(sharedJobId, updates) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_shared_jobs')
      .update(updates)
      .eq('id', sharedJobId)
      .select()
      .single()

    return { data, error }
  },

  // Delete shared job
  async delete(sharedJobId) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { error } = await supabase
      .from('organization_shared_jobs')
      .delete()
      .eq('id', sharedJobId)

    return { error }
  },

  // Check if job is already shared to org
  async isShared(orgId, jobId) {
    if (!supabase) return false

    const { data } = await supabase
      .from('organization_shared_jobs')
      .select('id')
      .eq('organization_id', orgId)
      .eq('job_id', jobId)
      .maybeSingle()

    return !!data
  }
}

// =============================================
// ORGANIZATION ACTIVITY
// =============================================
export const orgActivityApi = {
  // Log activity
  async log(orgId, userId, action, details = {}) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { error } = await supabase
      .from('organization_activity')
      .insert({
        organization_id: orgId,
        user_id: userId,
        action,
        details
      })

    return { error }
  },

  // Get recent activity
  async getRecent(orgId, limit = 20) {
    if (!supabase) return { data: [], error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('organization_activity')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) return { data: [], error }

    // Get user profiles
    const userIds = [...new Set(data?.map(a => a.user_id).filter(Boolean))]
    let userMap = {}

    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('user_id, full_name, email')
        .in('user_id', userIds)

      profiles?.forEach(p => {
        userMap[p.user_id] = { id: p.user_id, email: p.email, name: p.full_name || p.email?.split('@')[0] }
      })
    }

    const activities = data?.map(a => ({
      id: a.id,
      action: a.action,
      details: a.details,
      createdAt: a.created_at,
      user: userMap[a.user_id] || { id: a.user_id, email: 'Unknown', name: 'User' }
    })) || []

    return { data: activities, error: null }
  }
}

// =============================================
// REAL-TIME SUBSCRIPTIONS
// =============================================
export const orgRealtimeApi = {
  subscribeToJobs(orgId, callback) {
    if (!supabase) return null

    return supabase
      .channel(`org-jobs-${orgId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'organization_shared_jobs',
        filter: `organization_id=eq.${orgId}`
      }, callback)
      .subscribe()
  },

  subscribeToMembers(orgId, callback) {
    if (!supabase) return null

    return supabase
      .channel(`org-members-${orgId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'organization_members',
        filter: `organization_id=eq.${orgId}`
      }, callback)
      .subscribe()
  },

  subscribeToActivity(orgId, callback) {
    if (!supabase) return null

    return supabase
      .channel(`org-activity-${orgId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'organization_activity',
        filter: `organization_id=eq.${orgId}`
      }, callback)
      .subscribe()
  },

  subscribeToOrg(orgId, callback) {
    if (!supabase) return null

    return supabase
      .channel(`org-${orgId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'organizations',
        filter: `id=eq.${orgId}`
      }, callback)
      .subscribe()
  },

  unsubscribe(subscription) {
    if (subscription && supabase) {
      supabase.removeChannel(subscription)
    }
  }
}

export default {
  organizations: organizationsApi,
  members: orgMembersApi,
  invites: orgInvitesApi,
  jobs: orgJobsApi,
  activity: orgActivityApi,
  realtime: orgRealtimeApi
}
