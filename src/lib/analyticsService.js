/**
 * Analytics Service - Data aggregation and reporting
 */

import { supabase } from './supabase'

// Get pipeline conversion stats
export const getPipelineStats = async (userId, dateRange = 'last_30_days') => {
  try {
    const { startDate, endDate } = getDateRange(dateRange)

    const { data: clients, error } = await supabase
      .from('freelancing_clients')
      .select('status, estimated_value, created_at, status_changed_at')
      .eq('user_id', userId)
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())

    if (error) throw error

    const stats = {
      lead: 0,
      contacted: 0,
      replied: 0,
      meeting: 0,
      proposal: 0,
      won: 0,
      lost: 0
    }

    let totalValue = 0
    let wonValue = 0

    clients?.forEach(client => {
      stats[client.status] = (stats[client.status] || 0) + 1
      totalValue += parseFloat(client.estimated_value || 0)
      if (client.status === 'won') {
        wonValue += parseFloat(client.estimated_value || 0)
      }
    })

    const totalClients = clients?.length || 0
    const conversionRate = totalClients > 0 ? ((stats.won / totalClients) * 100).toFixed(1) : 0

    return {
      data: {
        stats,
        totalClients,
        totalValue,
        wonValue,
        conversionRate,
        avgDealSize: stats.won > 0 ? (wonValue / stats.won).toFixed(0) : 0
      },
      error: null
    }
  } catch (error) {
    console.error('Error getting pipeline stats:', error)
    return { data: null, error: error.message }
  }
}

// Get activity timeline
export const getActivityTimeline = async (userId, limit = 20) => {
  try {
    const { data, error } = await supabase
      .from('freelancing_activity_log')
      .select(`
        *,
        client:freelancing_clients(id, company_name)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error getting activity timeline:', error)
    return { data: [], error: error.message }
  }
}

// Get conversion funnel data
export const getConversionFunnel = async (userId, dateRange = 'last_30_days') => {
  try {
    const { startDate, endDate } = getDateRange(dateRange)

    const { data: clients, error } = await supabase
      .from('freelancing_clients')
      .select('status, created_at')
      .eq('user_id', userId)
      .gte('created_at', startDate.toISOString())

    if (error) throw error

    // Calculate funnel - each stage includes clients who passed through it
    const funnel = {
      lead: 0,
      contacted: 0,
      replied: 0,
      meeting: 0,
      proposal: 0,
      won: 0
    }

    const stageOrder = ['lead', 'contacted', 'replied', 'meeting', 'proposal', 'won']

    clients?.forEach(client => {
      const clientStageIndex = stageOrder.indexOf(client.status)
      // Count client in all stages up to and including their current stage
      for (let i = 0; i <= clientStageIndex && i < stageOrder.length; i++) {
        funnel[stageOrder[i]]++
      }
    })

    return { data: funnel, error: null }
  } catch (error) {
    console.error('Error getting conversion funnel:', error)
    return { data: null, error: error.message }
  }
}

// Get trends over time
export const getTrends = async (userId, dateRange = 'last_30_days', groupBy = 'day') => {
  try {
    const { startDate, endDate } = getDateRange(dateRange)

    const { data: clients, error } = await supabase
      .from('freelancing_clients')
      .select('id, status, estimated_value, created_at')
      .eq('user_id', userId)
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())
      .order('created_at', { ascending: true })

    if (error) throw error

    // Group by date
    const grouped = {}
    clients?.forEach(client => {
      const date = new Date(client.created_at)
      let key
      if (groupBy === 'day') {
        key = date.toISOString().split('T')[0]
      } else if (groupBy === 'week') {
        const weekStart = new Date(date)
        weekStart.setDate(date.getDate() - date.getDay())
        key = weekStart.toISOString().split('T')[0]
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      }

      if (!grouped[key]) {
        grouped[key] = { date: key, leads: 0, won: 0, value: 0 }
      }
      grouped[key].leads++
      if (client.status === 'won') {
        grouped[key].won++
        grouped[key].value += parseFloat(client.estimated_value || 0)
      }
    })

    return { data: Object.values(grouped), error: null }
  } catch (error) {
    console.error('Error getting trends:', error)
    return { data: [], error: error.message }
  }
}

// Get source breakdown
export const getSourceBreakdown = async (userId, dateRange = 'last_30_days') => {
  try {
    const { startDate, endDate } = getDateRange(dateRange)

    const { data: clients, error } = await supabase
      .from('freelancing_clients')
      .select('source, status, estimated_value')
      .eq('user_id', userId)
      .gte('created_at', startDate.toISOString())

    if (error) throw error

    const sources = {}
    clients?.forEach(client => {
      const source = client.source || 'unknown'
      if (!sources[source]) {
        sources[source] = { source, total: 0, won: 0, value: 0 }
      }
      sources[source].total++
      if (client.status === 'won') {
        sources[source].won++
        sources[source].value += parseFloat(client.estimated_value || 0)
      }
    })

    // Calculate conversion rate for each source
    Object.values(sources).forEach(s => {
      s.conversionRate = s.total > 0 ? ((s.won / s.total) * 100).toFixed(1) : 0
    })

    return { data: Object.values(sources), error: null }
  } catch (error) {
    console.error('Error getting source breakdown:', error)
    return { data: [], error: error.message }
  }
}

// Log activity
export const logActivity = async (userId, clientId, actionType, oldValue = null, newValue = null, metadata = {}) => {
  try {
    const { error } = await supabase
      .from('freelancing_activity_log')
      .insert({
        id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        user_id: userId,
        client_id: clientId,
        action_type: actionType,
        old_value: oldValue,
        new_value: newValue,
        metadata
      })

    if (error) throw error
    return { error: null }
  } catch (error) {
    console.error('Error logging activity:', error)
    return { error: error.message }
  }
}

// Helper function to get date range
function getDateRange(range) {
  const endDate = new Date()
  let startDate = new Date()

  switch (range) {
    case 'last_7_days':
      startDate.setDate(endDate.getDate() - 7)
      break
    case 'last_30_days':
      startDate.setDate(endDate.getDate() - 30)
      break
    case 'last_90_days':
      startDate.setDate(endDate.getDate() - 90)
      break
    case 'last_year':
      startDate.setFullYear(endDate.getFullYear() - 1)
      break
    case 'this_month':
      startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1)
      break
    case 'this_year':
      startDate = new Date(endDate.getFullYear(), 0, 1)
      break
    default:
      startDate.setDate(endDate.getDate() - 30)
  }

  return { startDate, endDate }
}

// Generate PDF Report (returns data for PDF generation)
export const generateReportData = async (userId, reportType = 'pipeline', dateRange = 'last_30_days') => {
  try {
    const [pipelineResult, trendsResult, sourcesResult] = await Promise.all([
      getPipelineStats(userId, dateRange),
      getTrends(userId, dateRange),
      getSourceBreakdown(userId, dateRange)
    ])

    return {
      data: {
        pipeline: pipelineResult.data,
        trends: trendsResult.data,
        sources: sourcesResult.data,
        generatedAt: new Date().toISOString(),
        dateRange
      },
      error: null
    }
  } catch (error) {
    console.error('Error generating report data:', error)
    return { data: null, error: error.message }
  }
}
