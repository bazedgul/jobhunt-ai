/**
 * Application Tracker API
 * Database functions for tracking job applications
 */

import { supabase } from './supabase'

// Stage configuration
export const STAGES = {
  saved: { label: 'Saved', color: 'gray', icon: 'bookmark', order: 1 },
  applied: { label: 'Applied', color: 'blue', icon: 'send', order: 2 },
  screen: { label: 'Screen', color: 'cyan', icon: 'phone', order: 3 },
  interview_1: { label: '1st Interview', color: 'purple', icon: 'users', order: 4 },
  interview_2: { label: '2nd Interview', color: 'purple', icon: 'users', order: 5 },
  technical: { label: 'Technical', color: 'orange', icon: 'code', order: 6 },
  final: { label: 'Final', color: 'pink', icon: 'building', order: 7 },
  offer: { label: 'Offer', color: 'green', icon: 'check-circle', order: 8 },
  rejected: { label: 'Rejected', color: 'red', icon: 'x-circle', order: 9 },
  withdrawn: { label: 'Withdrawn', color: 'gray', icon: 'minus-circle', order: 10 },
  accepted: { label: 'Accepted', color: 'green', icon: 'check', order: 11 },
  declined: { label: 'Declined', color: 'gray', icon: 'x', order: 12 },
}

/**
 * Get all applications with their latest stage
 */
export async function getApplications(userId, options = {}) {
  if (!supabase) return { data: [], error: 'Supabase not configured' }

  try {
    // Get jobs with their latest history entry
    let query = supabase
      .from('jobs')
      .select(`
        *,
        job_application_history (
          id,
          stage,
          source,
          created_at,
          metadata
        )
      `)
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })

    // Filter by status if provided
    if (options.status && options.status !== 'all') {
      query = query.eq('status', options.status)
    }

    // Limit
    if (options.limit) {
      query = query.limit(options.limit)
    }

    const { data, error } = await query

    if (error) throw error

    // Process data to get latest stage for each job
    const applications = (data || []).map(job => {
      const history = job.job_application_history || []
      // Sort by created_at desc to get latest
      const sortedHistory = history.sort((a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
      )

      const latestStage = sortedHistory[0]?.stage || mapStatusToStage(job.status)

      return {
        ...job,
        latest_stage: latestStage,
        history_count: history.length,
        last_update: sortedHistory[0]?.created_at || job.updated_at,
      }
    })

    return { data: applications, error: null }
  } catch (err) {
    console.error('Error getting applications:', err)
    return { data: [], error: err.message }
  }
}

/**
 * Map jobs.status to tracker stage
 */
function mapStatusToStage(status) {
  const mapping = {
    saved: 'saved',
    applied: 'applied',
    interview: 'interview_1',
    offer: 'offer',
    rejected: 'rejected',
  }
  return mapping[status] || 'saved'
}

/**
 * Get timeline for a specific job
 */
export async function getJobTimeline(jobId) {
  if (!supabase) return { data: [], error: 'Supabase not configured' }

  const { data, error } = await supabase
    .from('job_application_history')
    .select(`
      *,
      email_sync (
        id,
        subject,
        snippet,
        from_email,
        from_name,
        received_at
      )
    `)
    .eq('job_id', jobId)
    .order('created_at', { ascending: false })

  return { data: data || [], error }
}

/**
 * Add history entry manually
 */
export async function addHistoryEntry(userId, jobId, stage, options = {}) {
  if (!supabase) return { error: 'Supabase not configured' }

  // Get current stage first
  const { data: currentHistory } = await supabase
    .from('job_application_history')
    .select('stage')
    .eq('job_id', jobId)
    .order('created_at', { ascending: false })
    .limit(1)

  const previousStage = currentHistory?.[0]?.stage

  // Insert new history entry
  const { data, error } = await supabase
    .from('job_application_history')
    .insert({
      user_id: userId,
      job_id: jobId,
      stage,
      previous_stage: previousStage,
      source: options.source || 'manual',
      email_id: options.emailId,
      notes: options.notes,
      metadata: options.metadata || {},
    })
    .select()
    .single()

  if (error) return { data: null, error }

  // Update job status
  const statusMapping = {
    saved: 'saved',
    applied: 'applied',
    screen: 'interview',
    interview_1: 'interview',
    interview_2: 'interview',
    technical: 'interview',
    final: 'interview',
    offer: 'offer',
    rejected: 'rejected',
    accepted: 'offer',
    declined: 'rejected',
    withdrawn: 'rejected',
  }

  await supabase
    .from('jobs')
    .update({
      status: statusMapping[stage] || 'saved',
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId)

  return { data, error: null }
}

/**
 * Get application stats
 */
export async function getApplicationStats(userId) {
  if (!supabase) return { data: null, error: 'Supabase not configured' }

  try {
    // Get all jobs
    const { data: jobs, error: jobsError } = await supabase
      .from('jobs')
      .select('id, status, created_at')
      .eq('user_id', userId)

    if (jobsError) throw jobsError

    // Get all history entries
    const { data: history, error: historyError } = await supabase
      .from('job_application_history')
      .select('job_id, stage, source, created_at')
      .eq('user_id', userId)

    if (historyError) throw historyError

    // Calculate stats
    const stats = {
      total: jobs.length,
      by_status: {
        saved: 0,
        applied: 0,
        interview: 0,
        offer: 0,
        rejected: 0,
      },
      by_stage: {},
      from_email: 0,
      this_week: 0,
      this_month: 0,
    }

    // Count by status
    for (const job of jobs) {
      stats.by_status[job.status] = (stats.by_status[job.status] || 0) + 1

      // This week
      const daysSinceCreated = (Date.now() - new Date(job.created_at).getTime()) / (1000 * 60 * 60 * 24)
      if (daysSinceCreated <= 7) stats.this_week++
      if (daysSinceCreated <= 30) stats.this_month++
    }

    // Count by stage from history
    const latestStages = {}
    for (const entry of history) {
      if (!latestStages[entry.job_id] ||
        new Date(entry.created_at) > new Date(latestStages[entry.job_id].created_at)) {
        latestStages[entry.job_id] = entry
      }
      if (entry.source === 'email') stats.from_email++
    }

    for (const entry of Object.values(latestStages)) {
      stats.by_stage[entry.stage] = (stats.by_stage[entry.stage] || 0) + 1
    }

    return { data: stats, error: null }
  } catch (err) {
    console.error('Error getting stats:', err)
    return { data: null, error: err.message }
  }
}

/**
 * Delete history entry
 */
export async function deleteHistoryEntry(userId, entryId) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { error } = await supabase
    .from('job_application_history')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId)

  return { error }
}

/**
 * Update history entry notes
 */
export async function updateHistoryNotes(userId, entryId, notes) {
  if (!supabase) return { error: 'Supabase not configured' }

  const { error } = await supabase
    .from('job_application_history')
    .update({ notes })
    .eq('id', entryId)
    .eq('user_id', userId)

  return { error }
}

export default {
  STAGES,
  getApplications,
  getJobTimeline,
  addHistoryEntry,
  getApplicationStats,
  deleteHistoryEntry,
  updateHistoryNotes,
}
