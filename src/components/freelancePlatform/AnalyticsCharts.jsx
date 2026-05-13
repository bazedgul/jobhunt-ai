/**
 * Analytics Charts Component
 * Visual charts for freelance platform analytics
 */

import { useState, useMemo } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { useFreelancePlatform } from '../../context/FreelancePlatformContext'

// Simple chart components (no external dependency needed)
function BarChart({ data, height = 200, barColor = '#8b5cf6' }) {
  const { isDark } = useTheme()
  const maxValue = Math.max(...data.map(d => d.value), 1)

  return (
    <div className="flex items-end justify-between gap-2" style={{ height }}>
      {data.map((item, index) => (
        <div key={index} className="flex-1 flex flex-col items-center gap-1">
          <div
            className="w-full rounded-t-lg transition-all hover:opacity-80"
            style={{
              height: `${(item.value / maxValue) * 100}%`,
              minHeight: item.value > 0 ? '4px' : '0',
              backgroundColor: item.color || barColor,
            }}
            title={`${item.label}: ${item.value}`}
          />
          <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {item.label}
          </span>
        </div>
      ))}
    </div>
  )
}

function DonutChart({ data, size = 150 }) {
  const { isDark } = useTheme()
  const total = data.reduce((sum, d) => sum + d.value, 0)
  let currentAngle = 0

  const segments = data.map(item => {
    const angle = total > 0 ? (item.value / total) * 360 : 0
    const segment = {
      ...item,
      startAngle: currentAngle,
      endAngle: currentAngle + angle,
    }
    currentAngle += angle
    return segment
  })

  const createArcPath = (startAngle, endAngle, radius, innerRadius) => {
    const start = polarToCartesian(size / 2, size / 2, radius, endAngle)
    const end = polarToCartesian(size / 2, size / 2, radius, startAngle)
    const innerStart = polarToCartesian(size / 2, size / 2, innerRadius, endAngle)
    const innerEnd = polarToCartesian(size / 2, size / 2, innerRadius, startAngle)
    const largeArc = endAngle - startAngle > 180 ? 1 : 0

    return [
      'M', start.x, start.y,
      'A', radius, radius, 0, largeArc, 0, end.x, end.y,
      'L', innerEnd.x, innerEnd.y,
      'A', innerRadius, innerRadius, 0, largeArc, 1, innerStart.x, innerStart.y,
      'Z'
    ].join(' ')
  }

  const polarToCartesian = (cx, cy, r, angle) => {
    const rad = (angle - 90) * Math.PI / 180
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad)
    }
  }

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        {segments.map((segment, index) => (
          segment.value > 0 && (
            <path
              key={index}
              d={createArcPath(segment.startAngle, segment.endAngle, size / 2 - 5, size / 4)}
              fill={segment.color}
              className="hover:opacity-80 transition-opacity cursor-pointer"
            >
              <title>{segment.label}: {segment.value}</title>
            </path>
          )
        ))}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {total}
          </p>
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Total</p>
        </div>
      </div>
    </div>
  )
}

function FunnelChart({ data, height = 250 }) {
  const { isDark } = useTheme()
  const maxValue = data[0]?.value || 1

  return (
    <div className="space-y-2" style={{ minHeight: height }}>
      {data.map((item, index) => {
        const widthPercent = (item.value / maxValue) * 100
        const conversionRate = index > 0 && data[index - 1].value > 0
          ? ((item.value / data[index - 1].value) * 100).toFixed(0)
          : null

        return (
          <div key={index} className="relative">
            <div className="flex items-center gap-3">
              <div
                className="h-10 rounded-lg flex items-center justify-between px-3 transition-all"
                style={{
                  width: `${Math.max(widthPercent, 20)}%`,
                  backgroundColor: item.color,
                }}
              >
                <span className="text-white text-sm font-medium truncate">
                  {item.label}
                </span>
                <span className="text-white text-sm font-bold">
                  {item.value}
                </span>
              </div>
              {conversionRate && (
                <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {conversionRate}% →
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function LineChart({ data, height = 200, lineColor = '#8b5cf6' }) {
  const { isDark } = useTheme()
  const maxValue = Math.max(...data.map(d => d.value), 1)
  const minValue = 0
  const range = maxValue - minValue

  const points = data.map((item, index) => ({
    x: (index / (data.length - 1 || 1)) * 100,
    y: 100 - ((item.value - minValue) / (range || 1)) * 100,
    ...item
  }))

  const pathD = points.length > 0
    ? `M ${points.map(p => `${p.x},${p.y}`).join(' L ')}`
    : ''

  return (
    <div className="relative" style={{ height }}>
      <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {/* Grid lines */}
        {[0, 25, 50, 75, 100].map(y => (
          <line
            key={y}
            x1="0" y1={y} x2="100" y2={y}
            stroke={isDark ? '#374151' : '#e5e7eb'}
            strokeWidth="0.5"
          />
        ))}

        {/* Line */}
        <path
          d={pathD}
          fill="none"
          stroke={lineColor}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />

        {/* Points */}
        {points.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r="1.5"
            fill={lineColor}
            className="hover:r-3 transition-all"
          >
            <title>{point.label}: {point.value}</title>
          </circle>
        ))}
      </svg>

      {/* X-axis labels */}
      <div className="flex justify-between mt-2">
        {data.filter((_, i) => i % Math.ceil(data.length / 5) === 0 || i === data.length - 1).map((item, index) => (
          <span key={index} className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * Main Analytics Charts Component
 */
export default function AnalyticsCharts() {
  const { isDark } = useTheme()
  const { jobs, proposals, extensionJobs, stats } = useFreelancePlatform()

  const [timeRange, setTimeRange] = useState('week') // week, month, all

  // Calculate analytics data
  const analyticsData = useMemo(() => {
    const allJobs = [...(jobs || []), ...(extensionJobs || [])]
    const allProposals = proposals || []

    // Jobs by platform
    const platformCounts = {}
    allJobs.forEach(job => {
      const platform = job.source || job.platform || 'Unknown'
      platformCounts[platform] = (platformCounts[platform] || 0) + 1
    })

    const jobsByPlatform = Object.entries(platformCounts)
      .map(([platform, count]) => ({
        label: platform,
        value: count,
        color: getPlatformColor(platform)
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)

    // Jobs by score
    const scoreRanges = {
      '90-100': { count: 0, color: '#10b981' },
      '75-89': { count: 0, color: '#22c55e' },
      '60-74': { count: 0, color: '#eab308' },
      '40-59': { count: 0, color: '#f97316' },
      '0-39': { count: 0, color: '#ef4444' },
    }

    allJobs.forEach(job => {
      const score = job.match_score || job.composite_score || 0
      if (score >= 90) scoreRanges['90-100'].count++
      else if (score >= 75) scoreRanges['75-89'].count++
      else if (score >= 60) scoreRanges['60-74'].count++
      else if (score >= 40) scoreRanges['40-59'].count++
      else scoreRanges['0-39'].count++
    })

    const jobsByScore = Object.entries(scoreRanges).map(([range, data]) => ({
      label: range,
      value: data.count,
      color: data.color
    }))

    // Proposal funnel
    const proposalFunnel = [
      { label: 'Jobs Found', value: allJobs.length, color: '#6366f1' },
      { label: 'Qualified (70+)', value: allJobs.filter(j => (j.match_score || j.composite_score || 0) >= 70).length, color: '#8b5cf6' },
      { label: 'Proposals Created', value: allProposals.length, color: '#a855f7' },
      { label: 'Pending Review', value: allProposals.filter(p => p.status === 'pending_review').length, color: '#d946ef' },
      { label: 'Submitted/Queued', value: allProposals.filter(p => ['submitted', 'queued'].includes(p.status)).length, color: '#ec4899' },
    ]

    // Proposal status breakdown
    const statusCounts = {
      draft: 0,
      pending_review: 0,
      approved: 0,
      queued: 0,
      submitted: 0,
      won: 0,
      lost: 0,
    }
    allProposals.forEach(p => {
      if (statusCounts.hasOwnProperty(p.status)) {
        statusCounts[p.status]++
      }
    })

    const proposalsByStatus = [
      { label: 'Draft', value: statusCounts.draft, color: '#6b7280' },
      { label: 'Review', value: statusCounts.pending_review, color: '#f59e0b' },
      { label: 'Queued', value: statusCounts.queued, color: '#3b82f6' },
      { label: 'Submitted', value: statusCounts.submitted, color: '#8b5cf6' },
      { label: 'Won', value: statusCounts.won, color: '#10b981' },
    ].filter(s => s.value > 0)

    // Daily activity (last 7 days)
    const dailyActivity = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      const dayName = date.toLocaleDateString('en', { weekday: 'short' })

      const jobsOnDay = allJobs.filter(j => {
        const jobDate = new Date(j.created_at || j.savedAt || j.scraped_at)
        return jobDate.toISOString().split('T')[0] === dateStr
      }).length

      dailyActivity.push({
        label: dayName,
        value: jobsOnDay,
      })
    }

    return {
      jobsByPlatform,
      jobsByScore,
      proposalFunnel,
      proposalsByStatus,
      dailyActivity,
      totals: {
        jobs: allJobs.length,
        qualified: allJobs.filter(j => (j.match_score || j.composite_score || 0) >= 70).length,
        proposals: allProposals.length,
        submitted: allProposals.filter(p => ['submitted', 'queued'].includes(p.status)).length,
        won: allProposals.filter(p => p.status === 'won').length,
      }
    }
  }, [jobs, proposals, extensionJobs])

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Jobs Found', value: analyticsData.totals.jobs, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'Qualified', value: analyticsData.totals.qualified, color: 'text-green-500', bg: 'bg-green-500/10' },
          { label: 'Proposals', value: analyticsData.totals.proposals, color: 'text-purple-500', bg: 'bg-purple-500/10' },
          { label: 'Submitted', value: analyticsData.totals.submitted, color: 'text-pink-500', bg: 'bg-pink-500/10' },
          { label: 'Won', value: analyticsData.totals.won, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
        ].map((metric, index) => (
          <div
            key={index}
            className={`p-4 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
          >
            <div className={`text-3xl font-bold ${metric.color}`}>{metric.value}</div>
            <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{metric.label}</div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Jobs by Platform */}
        <div className={`p-5 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Jobs by Platform
          </h3>
          {analyticsData.jobsByPlatform.length > 0 ? (
            <BarChart data={analyticsData.jobsByPlatform} height={180} />
          ) : (
            <div className={`h-[180px] flex items-center justify-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              No data yet
            </div>
          )}
        </div>

        {/* Jobs by Score */}
        <div className={`p-5 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Jobs by Match Score
          </h3>
          <BarChart data={analyticsData.jobsByScore} height={180} />
        </div>

        {/* Conversion Funnel */}
        <div className={`p-5 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Conversion Funnel
          </h3>
          <FunnelChart data={analyticsData.proposalFunnel} height={220} />
        </div>

        {/* Proposal Status */}
        <div className={`p-5 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Proposal Status
          </h3>
          <div className="flex items-center justify-center">
            {analyticsData.proposalsByStatus.length > 0 ? (
              <div className="flex items-center gap-6">
                <DonutChart data={analyticsData.proposalsByStatus} size={160} />
                <div className="space-y-2">
                  {analyticsData.proposalsByStatus.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        {item.label}: {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className={`h-[160px] flex items-center justify-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                No proposals yet
              </div>
            )}
          </div>
        </div>

        {/* Daily Activity */}
        <div className={`p-5 rounded-xl lg:col-span-2 ${isDark ? 'bg-gray-800/50' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Jobs Found (Last 7 Days)
          </h3>
          <LineChart data={analyticsData.dailyActivity} height={150} lineColor="#8b5cf6" />
        </div>
      </div>

      {/* Platform Legend */}
      <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800/50' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
        <h4 className={`text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          Platforms
        </h4>
        <div className="flex flex-wrap gap-3">
          {analyticsData.jobsByPlatform.map((platform, index) => (
            <div key={index} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: platform.color }} />
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {platform.label} ({platform.value})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function getPlatformColor(platform) {
  const colors = {
    'RemoteOK': '#ff6347',
    'remoteok': '#ff6347',
    'Arbeitnow': '#3b82f6',
    'arbeitnow': '#3b82f6',
    'Jobicy': '#10b981',
    'jobicy': '#10b981',
    'Himalayas': '#8b5cf6',
    'himalayas': '#8b5cf6',
    'FindWork': '#f59e0b',
    'findwork': '#f59e0b',
    'CryptoJobs': '#eab308',
    'cryptojobs': '#eab308',
    'Web3Career': '#06b6d4',
    'web3career': '#06b6d4',
    'JoBoard': '#ec4899',
    'joboard': '#ec4899',
    '4DayWeek': '#14b8a6',
    'fourDayWeek': '#14b8a6',
    'DynamiteJobs': '#f97316',
    'dynamite': '#f97316',
    'Upwork': '#14a800',
    'upwork': '#14a800',
    'Freelancer': '#0e76a8',
    'freelancer': '#0e76a8',
    'Fiverr': '#1dbf73',
    'fiverr': '#1dbf73',
    'WeWorkRemotely': '#3b82f6',
    'weworkremotely': '#3b82f6',
    'Guru': '#4285f4',
    'guru': '#4285f4',
  }
  return colors[platform] || '#6b7280'
}
