/**
 * Analytics Dashboard
 * Phase 6: Comprehensive analytics for freelance platform performance
 * Tracks: Jobs, Proposals, Win Rates, Revenue, Platform Comparison
 */

import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useFreelancePlatform } from '../../context/FreelancePlatformContext'

// =====================================================
// ICONS
// =====================================================
const Icons = {
  trendingUp: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  trendingDown: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>
    </svg>
  ),
  barChart: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="16"/>
    </svg>
  ),
  pieChart: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>
    </svg>
  ),
  calendar: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  target: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  dollarSign: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  users: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  clock: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  award: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>
    </svg>
  ),
}

// =====================================================
// MINI CHART COMPONENT (Simple Bar)
// =====================================================
function MiniBarChart({ data, height = 40, color = '#6366f1' }) {
  const max = Math.max(...data, 1)

  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {data.map((value, i) => (
        <div
          key={i}
          className="flex-1 rounded-t transition-all hover:opacity-80"
          style={{
            height: `${(value / max) * 100}%`,
            background: color,
            minHeight: value > 0 ? 4 : 0,
          }}
          title={`${value}`}
        />
      ))}
    </div>
  )
}

// =====================================================
// PROGRESS RING COMPONENT
// =====================================================
function ProgressRing({ progress, size = 80, strokeWidth = 8, color = '#10b981' }) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (progress / 100) * circumference

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-gray-700"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-500"
      />
    </svg>
  )
}

// =====================================================
// STAT CARD WITH TREND
// =====================================================
function StatCardWithTrend({ label, value, trend, trendLabel, icon, color, isDark }) {
  const isPositive = trend >= 0
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    cyan: 'from-cyan-500 to-cyan-600',
    emerald: 'from-emerald-500 to-emerald-600',
    pink: 'from-pink-500 to-pink-600',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-4 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</p>
          <p className={`text-2xl font-bold mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {value}
          </p>
          {trend !== undefined && (
            <div className={`flex items-center gap-1 mt-1 text-sm ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
              {isPositive ? Icons.trendingUp : Icons.trendingDown}
              <span>{Math.abs(trend)}%</span>
              <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{trendLabel}</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-br ${colorClasses[color]} text-white`}>
          {icon}
        </div>
      </div>
    </motion.div>
  )
}

// =====================================================
// PLATFORM PERFORMANCE CARD
// =====================================================
function PlatformPerformanceCard({ platform, stats, isDark }) {
  const winRate = stats.proposals > 0 ? Math.round((stats.won / stats.proposals) * 100) : 0

  return (
    <div className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800/30 border-gray-700' : 'bg-white border-gray-200'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: platform.color || '#6b7280' }}
          >
            {platform.display_name?.[0] || 'P'}
          </div>
          <div>
            <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {platform.display_name}
            </h4>
            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {stats.jobs} jobs found
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            ${stats.revenue.toLocaleString()}
          </p>
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>revenue</p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className={`p-2 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.proposals}</p>
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Proposals</p>
        </div>
        <div className={`p-2 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.responses}</p>
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Responses</p>
        </div>
        <div className={`p-2 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
          <p className={`text-sm font-medium text-green-500`}>{stats.won}</p>
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Won</p>
        </div>
        <div className={`p-2 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
          <p className={`text-sm font-medium ${winRate >= 20 ? 'text-green-500' : winRate >= 10 ? 'text-yellow-500' : 'text-red-500'}`}>
            {winRate}%
          </p>
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Win Rate</p>
        </div>
      </div>

      {/* Win rate bar */}
      <div className="mt-3">
        <div className={`h-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
          <div
            className="h-full rounded-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all"
            style={{ width: `${winRate}%` }}
          />
        </div>
      </div>
    </div>
  )
}

// =====================================================
// WEEKLY ACTIVITY CHART
// =====================================================
function WeeklyActivityChart({ data, isDark }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const maxJobs = Math.max(...data.map(d => d.jobs), 1)
  const maxProposals = Math.max(...data.map(d => d.proposals), 1)

  return (
    <div className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'}`}>
      <h3 className={`font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {Icons.barChart}
        Weekly Activity
      </h3>

      <div className="flex items-end gap-2 h-32">
        {data.map((day, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            {/* Bars container */}
            <div className="w-full flex gap-1 items-end h-24">
              {/* Jobs bar */}
              <div
                className="flex-1 bg-blue-500 rounded-t transition-all"
                style={{ height: `${(day.jobs / maxJobs) * 100}%`, minHeight: day.jobs > 0 ? 4 : 0 }}
                title={`${day.jobs} jobs`}
              />
              {/* Proposals bar */}
              <div
                className="flex-1 bg-purple-500 rounded-t transition-all"
                style={{ height: `${(day.proposals / maxProposals) * 100}%`, minHeight: day.proposals > 0 ? 4 : 0 }}
                title={`${day.proposals} proposals`}
              />
            </div>
            {/* Day label */}
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{days[i]}</span>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-3">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-blue-500" />
          <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Jobs Found</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-purple-500" />
          <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Proposals Sent</span>
        </div>
      </div>
    </div>
  )
}

// =====================================================
// FUNNEL CHART
// =====================================================
function FunnelChart({ data, isDark }) {
  const stages = [
    { key: 'jobs', label: 'Jobs Found', color: '#3b82f6' },
    { key: 'qualified', label: 'Qualified (70+)', color: '#8b5cf6' },
    { key: 'proposals', label: 'Proposals Sent', color: '#6366f1' },
    { key: 'responses', label: 'Responses', color: '#14b8a6' },
    { key: 'interviews', label: 'Interviews', color: '#f59e0b' },
    { key: 'won', label: 'Won', color: '#10b981' },
  ]

  const maxValue = Math.max(...Object.values(data), 1)

  return (
    <div className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'}`}>
      <h3 className={`font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {Icons.target}
        Conversion Funnel
      </h3>

      <div className="space-y-2">
        {stages.map((stage, i) => {
          const value = data[stage.key] || 0
          const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0
          const conversionRate = i > 0 && data[stages[i - 1].key] > 0
            ? Math.round((value / data[stages[i - 1].key]) * 100)
            : null

          return (
            <div key={stage.key} className="relative">
              <div className="flex items-center justify-between mb-1">
                <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  {stage.label}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {value}
                  </span>
                  {conversionRate !== null && (
                    <span className={`text-xs px-1.5 py-0.5 rounded ${
                      conversionRate >= 50 ? 'bg-green-500/20 text-green-500' :
                      conversionRate >= 20 ? 'bg-yellow-500/20 text-yellow-500' :
                      'bg-red-500/20 text-red-500'
                    }`}>
                      {conversionRate}%
                    </span>
                  )}
                </div>
              </div>
              <div className={`h-6 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                <div
                  className="h-full rounded transition-all flex items-center justify-center"
                  style={{ width: `${Math.max(percentage, 2)}%`, backgroundColor: stage.color }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// =====================================================
// MAIN ANALYTICS DASHBOARD
// =====================================================
function AnalyticsDashboard({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const {
    jobs,
    proposals,
    platforms,
    connectedPlatforms,
    stats,
  } = useFreelancePlatform()

  const [timeRange, setTimeRange] = useState('7d') // 7d, 30d, 90d, all

  // Calculate analytics data
  const analyticsData = useMemo(() => {
    const now = new Date()
    const ranges = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      'all': 365 * 10,
    }
    const daysBack = ranges[timeRange]
    const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000)

    // Filter data by time range
    const filteredJobs = jobs.filter(j => new Date(j.created_at || j.scraped_at) >= startDate)
    const filteredProposals = proposals.filter(p => new Date(p.created_at) >= startDate)

    // Calculate platform stats
    const platformStats = {}
    connectedPlatforms.forEach(cp => {
      const platformJobs = filteredJobs.filter(j => j.platform_id === cp.platform_id)
      const platformProposals = filteredProposals.filter(p => {
        const job = jobs.find(j => j.id === p.job_id)
        return job?.platform_id === cp.platform_id
      })

      platformStats[cp.platform_id] = {
        jobs: platformJobs.length,
        proposals: platformProposals.length,
        responses: platformProposals.filter(p => ['responded', 'interviewing', 'won', 'lost'].includes(p.status)).length,
        interviews: platformProposals.filter(p => p.status === 'interviewing').length,
        won: platformProposals.filter(p => p.status === 'won').length,
        revenue: platformProposals.filter(p => p.status === 'won').reduce((sum, p) => sum + (p.contract_value || 0), 0),
      }
    })

    // Weekly activity (last 7 days)
    const weeklyActivity = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const dayStart = new Date(date.setHours(0, 0, 0, 0))
      const dayEnd = new Date(date.setHours(23, 59, 59, 999))

      weeklyActivity.push({
        date: dayStart,
        jobs: jobs.filter(j => {
          const d = new Date(j.created_at || j.scraped_at)
          return d >= dayStart && d <= dayEnd
        }).length,
        proposals: proposals.filter(p => {
          const d = new Date(p.created_at)
          return d >= dayStart && d <= dayEnd
        }).length,
      })
    }

    // Funnel data
    const funnelData = {
      jobs: filteredJobs.length,
      qualified: filteredJobs.filter(j => (j.composite_score || 0) >= 70).length,
      proposals: filteredProposals.length,
      responses: filteredProposals.filter(p => ['responded', 'interviewing', 'won', 'lost'].includes(p.status)).length,
      interviews: filteredProposals.filter(p => p.status === 'interviewing').length,
      won: filteredProposals.filter(p => p.status === 'won').length,
    }

    // Calculate trends (compare to previous period)
    const prevStartDate = new Date(startDate.getTime() - daysBack * 24 * 60 * 60 * 1000)
    const prevJobs = jobs.filter(j => {
      const d = new Date(j.created_at || j.scraped_at)
      return d >= prevStartDate && d < startDate
    })
    const prevProposals = proposals.filter(p => {
      const d = new Date(p.created_at)
      return d >= prevStartDate && d < startDate
    })

    const calcTrend = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0
      return Math.round(((current - previous) / previous) * 100)
    }

    return {
      platformStats,
      weeklyActivity,
      funnelData,
      trends: {
        jobs: calcTrend(filteredJobs.length, prevJobs.length),
        proposals: calcTrend(filteredProposals.length, prevProposals.length),
        winRate: calcTrend(
          filteredProposals.length > 0 ? (funnelData.won / filteredProposals.length) * 100 : 0,
          prevProposals.length > 0 ? (prevProposals.filter(p => p.status === 'won').length / prevProposals.length) * 100 : 0
        ),
      },
      totals: {
        jobs: filteredJobs.length,
        proposals: filteredProposals.length,
        won: funnelData.won,
        revenue: filteredProposals.filter(p => p.status === 'won').reduce((sum, p) => sum + (p.contract_value || 0), 0),
        avgResponseTime: 2.5, // Placeholder - would need actual data
        responseRate: filteredProposals.length > 0
          ? Math.round((funnelData.responses / filteredProposals.length) * 100)
          : 0,
        winRate: filteredProposals.length > 0
          ? Math.round((funnelData.won / filteredProposals.length) * 100)
          : 0,
      },
    }
  }, [jobs, proposals, connectedPlatforms, timeRange])

  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-6xl rounded-2xl overflow-hidden ${isDark ? 'bg-gray-900' : 'bg-white'} max-h-[90vh] flex flex-col`}
      >
        {/* Header */}
        <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
          <div>
            <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {Icons.barChart}
              Analytics Dashboard
            </h2>
            <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Track your freelance performance and conversion rates
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Time Range Selector */}
            <div className="flex items-center gap-1">
              {[
                { id: '7d', label: '7 Days' },
                { id: '30d', label: '30 Days' },
                { id: '90d', label: '90 Days' },
                { id: 'all', label: 'All Time' },
              ].map(range => (
                <button
                  key={range.id}
                  onClick={() => setTimeRange(range.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    timeRange === range.id
                      ? 'bg-cyan-500/20 text-cyan-500'
                      : isDark
                        ? 'hover:bg-gray-800 text-gray-400'
                        : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCardWithTrend
              label="Jobs Found"
              value={analyticsData.totals.jobs}
              trend={analyticsData.trends.jobs}
              trendLabel="vs prev"
              icon={Icons.barChart}
              color="blue"
              isDark={isDark}
            />
            <StatCardWithTrend
              label="Proposals Sent"
              value={analyticsData.totals.proposals}
              trend={analyticsData.trends.proposals}
              trendLabel="vs prev"
              icon={Icons.target}
              color="purple"
              isDark={isDark}
            />
            <StatCardWithTrend
              label="Win Rate"
              value={`${analyticsData.totals.winRate}%`}
              trend={analyticsData.trends.winRate}
              trendLabel="vs prev"
              icon={Icons.award}
              color="green"
              isDark={isDark}
            />
            <StatCardWithTrend
              label="Revenue"
              value={`$${analyticsData.totals.revenue.toLocaleString()}`}
              icon={Icons.dollarSign}
              color="orange"
              isDark={isDark}
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <WeeklyActivityChart data={analyticsData.weeklyActivity} isDark={isDark} />
            <FunnelChart data={analyticsData.funnelData} isDark={isDark} />
          </div>

          {/* Platform Performance */}
          <div>
            <h3 className={`font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {Icons.pieChart}
              Platform Performance
            </h3>
            {connectedPlatforms.length === 0 ? (
              <div className={`text-center py-8 rounded-xl border ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'}`}>
                <p className={`${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Connect platforms to see performance data
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {connectedPlatforms.map(cp => (
                  <PlatformPerformanceCard
                    key={cp.id}
                    platform={cp.platform || platforms.find(p => p.id === cp.platform_id) || { display_name: 'Unknown', color: '#6b7280' }}
                    stats={analyticsData.platformStats[cp.platform_id] || { jobs: 0, proposals: 0, responses: 0, won: 0, revenue: 0 }}
                    isDark={isDark}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Quick Insights */}
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-gradient-to-r from-cyan-900/20 to-blue-900/20 border-cyan-500/30' : 'bg-gradient-to-r from-cyan-50 to-blue-50 border-cyan-200'}`}>
            <h3 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Quick Insights
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-green-500/20 text-green-500">
                  {Icons.trendingUp}
                </div>
                <div>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Best Performing
                  </p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {Object.entries(analyticsData.platformStats)
                      .sort((a, b) => b[1].won - a[1].won)[0]?.[0]
                      ? connectedPlatforms.find(cp => cp.platform_id === Object.entries(analyticsData.platformStats).sort((a, b) => b[1].won - a[1].won)[0]?.[0])?.platform?.display_name || 'N/A'
                      : 'No data yet'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-500/20 text-blue-500">
                  {Icons.clock}
                </div>
                <div>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Avg Response Time
                  </p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    ~{analyticsData.totals.avgResponseTime} days
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-purple-500/20 text-purple-500">
                  {Icons.users}
                </div>
                <div>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Response Rate
                  </p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {analyticsData.totals.responseRate}% of proposals
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default AnalyticsDashboard
