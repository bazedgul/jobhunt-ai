/**
 * Freelancing Analytics Page
 * Dashboard with pipeline stats and performance metrics
 */

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useFreelancing, PIPELINE_STAGES } from '../context/FreelancingContext'

const Icons = {
  trendUp: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
      <polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  trendDown: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/>
      <polyline points="17 18 23 18 23 12"/>
    </svg>
  ),
  users: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/>
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  check: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  percent: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="19" y1="5" x2="5" y2="19"/>
      <circle cx="6.5" cy="6.5" r="2.5"/>
      <circle cx="17.5" cy="17.5" r="2.5"/>
    </svg>
  ),
}

const stageColors = {
  lead: { bg: 'bg-gray-500/20', text: 'text-gray-400', bar: 'bg-gray-500' },
  contacted: { bg: 'bg-blue-500/20', text: 'text-blue-400', bar: 'bg-blue-500' },
  replied: { bg: 'bg-cyan-500/20', text: 'text-cyan-400', bar: 'bg-cyan-500' },
  meeting: { bg: 'bg-purple-500/20', text: 'text-purple-400', bar: 'bg-purple-500' },
  proposal: { bg: 'bg-orange-500/20', text: 'text-orange-400', bar: 'bg-orange-500' },
  won: { bg: 'bg-green-500/20', text: 'text-green-400', bar: 'bg-green-500' },
  lost: { bg: 'bg-red-500/20', text: 'text-red-400', bar: 'bg-red-500' },
}

function StatCard({ title, value, icon, trend, trendValue, color, isDark }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-5 rounded-2xl border ${
        isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-xl ${color}`}>
          <span className="text-current">{icon}</span>
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-medium ${
            trend === 'up' ? 'text-green-400' : 'text-red-400'
          }`}>
            {trend === 'up' ? Icons.trendUp : Icons.trendDown}
            {trendValue}%
          </div>
        )}
      </div>
      <p className={`text-2xl font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {value}
      </p>
      <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
        {title}
      </p>
    </motion.div>
  )
}

function PipelineFunnel({ stats, isDark }) {
  const stages = PIPELINE_STAGES.filter(s => s.id !== 'lost')
  const maxCount = Math.max(...stages.map(s => stats[s.id] || 0), 1)

  return (
    <div className={`p-5 rounded-2xl border ${
      isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200'
    }`}>
      <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        Pipeline Funnel
      </h3>
      <div className="space-y-3">
        {stages.map((stage, index) => {
          const count = stats[stage.id] || 0
          const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0
          const colors = stageColors[stage.id]

          return (
            <div key={stage.id}>
              <div className="flex items-center justify-between mb-1">
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {stage.label}
                </span>
                <span className={`text-sm font-medium ${colors.text}`}>
                  {count}
                </span>
              </div>
              <div className={`h-3 rounded-full overflow-hidden ${
                isDark ? 'bg-white/5' : 'bg-gray-100'
              }`}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className={`h-full rounded-full ${colors.bar}`}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ConversionRates({ stats, isDark }) {
  const conversions = [
    { from: 'Lead', to: 'Contacted', rate: stats.lead > 0 ? ((stats.contacted + stats.replied + stats.meeting + stats.proposal + stats.won) / stats.lead * 100).toFixed(1) : 0 },
    { from: 'Contacted', to: 'Replied', rate: stats.contacted > 0 ? ((stats.replied + stats.meeting + stats.proposal + stats.won) / (stats.contacted + stats.replied + stats.meeting + stats.proposal + stats.won) * 100).toFixed(1) : 0 },
    { from: 'Replied', to: 'Meeting', rate: (stats.replied + stats.meeting + stats.proposal + stats.won) > 0 ? ((stats.meeting + stats.proposal + stats.won) / (stats.replied + stats.meeting + stats.proposal + stats.won) * 100).toFixed(1) : 0 },
    { from: 'Meeting', to: 'Proposal', rate: (stats.meeting + stats.proposal + stats.won) > 0 ? ((stats.proposal + stats.won) / (stats.meeting + stats.proposal + stats.won) * 100).toFixed(1) : 0 },
    { from: 'Proposal', to: 'Won', rate: (stats.proposal + stats.won) > 0 ? (stats.won / (stats.proposal + stats.won) * 100).toFixed(1) : 0 },
  ]

  return (
    <div className={`p-5 rounded-2xl border ${
      isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200'
    }`}>
      <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        Conversion Rates
      </h3>
      <div className="space-y-3">
        {conversions.map((conv, index) => (
          <div key={index} className="flex items-center justify-between">
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {conv.from} → {conv.to}
            </span>
            <span className={`text-sm font-medium ${
              parseFloat(conv.rate) >= 50 ? 'text-green-400' :
              parseFloat(conv.rate) >= 25 ? 'text-yellow-400' : 'text-red-400'
            }`}>
              {conv.rate}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function IndustryBreakdown({ clients, isDark }) {
  const industryStats = useMemo(() => {
    const grouped = {}
    clients.forEach(client => {
      const industry = client.industry || 'Other'
      if (!grouped[industry]) {
        grouped[industry] = { count: 0, value: 0, won: 0 }
      }
      grouped[industry].count++
      grouped[industry].value += parseFloat(client.estimated_value) || 0
      if (client.status === 'won') {
        grouped[industry].won++
      }
    })
    return Object.entries(grouped)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
  }, [clients])

  return (
    <div className={`p-5 rounded-2xl border ${
      isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200'
    }`}>
      <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        Industry Breakdown
      </h3>
      <div className="space-y-3">
        {industryStats.length > 0 ? (
          industryStats.map((industry, index) => (
            <div key={industry.name} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${
                  ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-cyan-500', 'bg-pink-500'][index % 6]
                }`} />
                <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  {industry.name}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {industry.count} clients
                </span>
                <span className={`text-sm font-medium text-green-400`}>
                  ${industry.value.toLocaleString()}
                </span>
              </div>
            </div>
          ))
        ) : (
          <p className={`text-sm text-center py-4 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
            No data yet
          </p>
        )}
      </div>
    </div>
  )
}

function RecentActivity({ clients, isDark }) {
  const recentClients = useMemo(() => {
    return [...clients]
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .slice(0, 5)
  }, [clients])

  const getStatusColor = (status) => stageColors[status] || stageColors.lead

  return (
    <div className={`p-5 rounded-2xl border ${
      isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200'
    }`}>
      <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        Recent Activity
      </h3>
      <div className="space-y-3">
        {recentClients.length > 0 ? (
          recentClients.map(client => {
            const colors = getStatusColor(client.status)
            const stage = PIPELINE_STAGES.find(s => s.id === client.status)
            return (
              <div key={client.id} className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {client.company_name}
                  </p>
                  <p className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                    {new Date(client.updated_at).toLocaleDateString()}
                  </p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${colors.bg} ${colors.text}`}>
                  {stage?.label || client.status}
                </span>
              </div>
            )
          })
        ) : (
          <p className={`text-sm text-center py-4 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
            No activity yet
          </p>
        )}
      </div>
    </div>
  )
}

function FreelancingAnalyticsPage() {
  const { isDark } = useTheme()
  const { clients, stats } = useFreelancing()

  const winRate = stats.total > 0
    ? ((stats.won / stats.total) * 100).toFixed(1)
    : 0

  const avgDealValue = stats.won > 0
    ? clients
        .filter(c => c.status === 'won')
        .reduce((sum, c) => sum + (parseFloat(c.estimated_value) || 0), 0) / stats.won
    : 0

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Clients"
          value={stats.total}
          icon={Icons.users}
          color={isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'}
          isDark={isDark}
        />
        <StatCard
          title="Pipeline Value"
          value={`$${stats.totalValue.toLocaleString()}`}
          icon={Icons.dollar}
          color={isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'}
          isDark={isDark}
        />
        <StatCard
          title="Won Deals"
          value={stats.won}
          icon={Icons.check}
          color={isDark ? 'bg-neon-cyan/20 text-neon-cyan' : 'bg-cyan-100 text-cyan-600'}
          isDark={isDark}
        />
        <StatCard
          title="Win Rate"
          value={`${winRate}%`}
          icon={Icons.percent}
          trend={parseFloat(winRate) >= 20 ? 'up' : 'down'}
          trendValue={winRate}
          color={isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-600'}
          isDark={isDark}
        />
      </div>

      {/* Pipeline & Conversions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PipelineFunnel stats={stats} isDark={isDark} />
        <ConversionRates stats={stats} isDark={isDark} />
      </div>

      {/* Industry & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <IndustryBreakdown clients={clients} isDark={isDark} />
        <RecentActivity clients={clients} isDark={isDark} />
      </div>

      {/* Summary Stats */}
      <div className={`p-5 rounded-2xl border ${
        isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200'
      }`}>
        <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Summary
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Active Pipeline</p>
            <p className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {stats.total - stats.won - stats.lost}
            </p>
          </div>
          <div>
            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Lost Deals</p>
            <p className={`text-xl font-bold text-red-400`}>
              {stats.lost}
            </p>
          </div>
          <div>
            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Avg Deal Value</p>
            <p className={`text-xl font-bold text-green-400`}>
              ${avgDealValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
          <div>
            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>In Meetings</p>
            <p className={`text-xl font-bold text-purple-400`}>
              {stats.meeting}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FreelancingAnalyticsPage
