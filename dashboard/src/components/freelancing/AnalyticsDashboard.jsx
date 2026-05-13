/**
 * Analytics Dashboard - Charts and metrics for freelancing
 */

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import {
  getPipelineStats,
  getConversionFunnel,
  getTrends,
  getSourceBreakdown,
  generateReportData
} from '../../lib/analyticsService'

const Icons = {
  users: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  trending: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  target: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  download: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  refresh: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  )
}

const DATE_RANGES = [
  { id: 'last_7_days', label: 'Last 7 Days' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'last_90_days', label: 'Last 90 Days' },
  { id: 'this_year', label: 'This Year' }
]

const STAGE_COLORS = {
  lead: '#6B7280',
  contacted: '#3B82F6',
  replied: '#06B6D4',
  meeting: '#8B5CF6',
  proposal: '#F59E0B',
  won: '#10B981',
  lost: '#EF4444'
}

const STAGE_LABELS = {
  lead: 'Lead',
  contacted: 'Contacted',
  replied: 'Replied',
  meeting: 'Meeting',
  proposal: 'Proposal',
  won: 'Won',
  lost: 'Lost'
}

export default function AnalyticsDashboard({ className = '' }) {
  const { isDark } = useTheme()
  const { user } = useAuth()

  const [dateRange, setDateRange] = useState('last_30_days')
  const [isLoading, setIsLoading] = useState(true)
  const [pipelineData, setPipelineData] = useState(null)
  const [funnelData, setFunnelData] = useState(null)
  const [trendsData, setTrendsData] = useState([])
  const [sourcesData, setSourcesData] = useState([])

  const loadData = async () => {
    if (!user?.id) return
    setIsLoading(true)

    try {
      const [pipeline, funnel, trends, sources] = await Promise.all([
        getPipelineStats(user.id, dateRange),
        getConversionFunnel(user.id, dateRange),
        getTrends(user.id, dateRange),
        getSourceBreakdown(user.id, dateRange)
      ])

      setPipelineData(pipeline.data)
      setFunnelData(funnel.data)
      setTrendsData(trends.data || [])
      setSourcesData(sources.data || [])
    } catch (error) {
      console.error('Error loading analytics:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [user?.id, dateRange])

  const handleExportReport = async () => {
    if (!user?.id) return

    const { data } = await generateReportData(user.id, 'pipeline', dateRange)
    if (data) {
      // Create a simple text report
      const report = `
FREELANCING ANALYTICS REPORT
Generated: ${new Date().toLocaleString()}
Period: ${DATE_RANGES.find(r => r.id === dateRange)?.label}

=== PIPELINE OVERVIEW ===
Total Clients: ${data.pipeline?.totalClients || 0}
Total Value: $${(data.pipeline?.totalValue || 0).toLocaleString()}
Won Value: $${(data.pipeline?.wonValue || 0).toLocaleString()}
Conversion Rate: ${data.pipeline?.conversionRate || 0}%
Avg Deal Size: $${data.pipeline?.avgDealSize || 0}

=== STAGE BREAKDOWN ===
${Object.entries(data.pipeline?.stats || {}).map(([stage, count]) =>
  `${STAGE_LABELS[stage] || stage}: ${count}`
).join('\n')}

=== SOURCE PERFORMANCE ===
${data.sources?.map(s =>
  `${s.source}: ${s.total} leads, ${s.won} won (${s.conversionRate}%)`
).join('\n') || 'No data'}
      `.trim()

      // Download as text file
      const blob = new Blob([report], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `analytics-report-${dateRange}.txt`
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  const maxFunnelValue = funnelData ? Math.max(...Object.values(funnelData)) : 0

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Analytics Dashboard
        </h2>

        <div className="flex items-center gap-3">
          {/* Date Range Selector */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className={`px-3 py-2 rounded-lg border text-sm ${
              isDark
                ? 'bg-white/5 border-white/10 text-white'
                : 'bg-white border-gray-200 text-gray-900'
            }`}
          >
            {DATE_RANGES.map(range => (
              <option key={range.id} value={range.id}>{range.label}</option>
            ))}
          </select>

          <button
            onClick={loadData}
            className={`p-2 rounded-lg border transition-colors ${
              isDark
                ? 'border-white/10 hover:bg-white/10 text-gray-400'
                : 'border-gray-200 hover:bg-gray-100 text-gray-600'
            }`}
            title="Refresh"
          >
            {Icons.refresh}
          </button>

          <button
            onClick={handleExportReport}
            className={`px-3 py-2 rounded-lg border flex items-center gap-2 text-sm transition-colors ${
              isDark
                ? 'border-white/10 hover:bg-white/10 text-gray-300'
                : 'border-gray-200 hover:bg-gray-100 text-gray-600'
            }`}
          >
            {Icons.download}
            Export
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              icon={Icons.users}
              label="Total Clients"
              value={pipelineData?.totalClients || 0}
              isDark={isDark}
              color="blue"
            />
            <MetricCard
              icon={Icons.dollar}
              label="Pipeline Value"
              value={`$${(pipelineData?.totalValue || 0).toLocaleString()}`}
              isDark={isDark}
              color="green"
            />
            <MetricCard
              icon={Icons.trending}
              label="Won Revenue"
              value={`$${(pipelineData?.wonValue || 0).toLocaleString()}`}
              isDark={isDark}
              color="cyan"
            />
            <MetricCard
              icon={Icons.target}
              label="Conversion Rate"
              value={`${pipelineData?.conversionRate || 0}%`}
              isDark={isDark}
              color="purple"
            />
          </div>

          {/* Conversion Funnel */}
          <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'}`}>
            <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Conversion Funnel
            </h3>
            <div className="space-y-3">
              {['lead', 'contacted', 'replied', 'meeting', 'proposal', 'won'].map(stage => (
                <div key={stage} className="flex items-center gap-3">
                  <div className={`w-20 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {STAGE_LABELS[stage]}
                  </div>
                  <div className="flex-1 h-6 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${maxFunnelValue > 0 ? ((funnelData?.[stage] || 0) / maxFunnelValue) * 100 : 0}%` }}
                      transition={{ duration: 0.5, delay: 0.1 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: STAGE_COLORS[stage] }}
                    />
                  </div>
                  <div className={`w-10 text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {funnelData?.[stage] || 0}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Source Performance */}
          <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'}`}>
            <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Lead Source Performance
            </h3>
            {sourcesData.length === 0 ? (
              <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>No data available</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                      <th className="text-left pb-3 font-medium">Source</th>
                      <th className="text-right pb-3 font-medium">Leads</th>
                      <th className="text-right pb-3 font-medium">Won</th>
                      <th className="text-right pb-3 font-medium">Conv %</th>
                      <th className="text-right pb-3 font-medium">Value</th>
                    </tr>
                  </thead>
                  <tbody className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                    {sourcesData.map(source => (
                      <tr key={source.source} className={`border-t ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
                        <td className="py-2 capitalize">{source.source.replace('_', ' ')}</td>
                        <td className="py-2 text-right">{source.total}</td>
                        <td className="py-2 text-right text-green-500">{source.won}</td>
                        <td className="py-2 text-right">{source.conversionRate}%</td>
                        <td className="py-2 text-right font-medium">${source.value.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pipeline Breakdown */}
          <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'}`}>
            <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Pipeline Breakdown
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {Object.entries(pipelineData?.stats || {}).map(([stage, count]) => (
                <div
                  key={stage}
                  className={`p-3 rounded-lg text-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}
                >
                  <div
                    className="w-3 h-3 rounded-full mx-auto mb-2"
                    style={{ backgroundColor: STAGE_COLORS[stage] }}
                  />
                  <div className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {count}
                  </div>
                  <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                    {STAGE_LABELS[stage]}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Trends Chart (Simple) */}
          {trendsData.length > 0 && (
            <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'}`}>
              <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Activity Trend
              </h3>
              <div className="flex items-end gap-1 h-32">
                {trendsData.slice(-14).map((day, i) => (
                  <div
                    key={day.date}
                    className="flex-1 flex flex-col items-center gap-1"
                  >
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max((day.leads / Math.max(...trendsData.map(d => d.leads), 1)) * 100, 5)}%` }}
                      transition={{ duration: 0.3, delay: i * 0.05 }}
                      className="w-full bg-cyan-500 rounded-t"
                      title={`${day.date}: ${day.leads} leads`}
                    />
                    <span className={`text-[10px] ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                      {new Date(day.date).getDate()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function MetricCard({ icon, label, value, isDark, color }) {
  const colorClasses = {
    blue: isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600',
    green: isDark ? 'bg-green-500/10 text-green-400' : 'bg-green-50 text-green-600',
    cyan: isDark ? 'bg-cyan-500/10 text-cyan-400' : 'bg-cyan-50 text-cyan-600',
    purple: isDark ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-50 text-purple-600'
  }

  return (
    <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'}`}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${colorClasses[color]}`}>
        {icon}
      </div>
      <div className={`text-2xl font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {value}
      </div>
      <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
        {label}
      </div>
    </div>
  )
}
