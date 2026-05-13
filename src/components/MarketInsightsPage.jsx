import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { generateAIResponse } from '../lib/ai'
import { useSubscription } from '../hooks/useSubscription.jsx'
import { useUserProfile } from '../context/UserProfileContext'
import UpgradeModal from './UpgradeModal'

function MarketInsightsPage({ jobs }) {
  const { isDark } = useTheme()
  const { canUseFeature, shouldShowUpgrade } = useSubscription()
  const { profile } = useUserProfile()
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [aiInsights, setAiInsights] = useState(null)
  const [selectedTimeRange, setSelectedTimeRange] = useState('all')
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)

  // Filter jobs by time range
  const filteredJobs = useMemo(() => {
    if (selectedTimeRange === 'all') return jobs

    const now = new Date()
    const ranges = {
      'week': 7,
      'month': 30,
      '3months': 90
    }
    const days = ranges[selectedTimeRange] || 0
    const cutoff = new Date(now.setDate(now.getDate() - days))

    return jobs.filter(j => new Date(j.created_at) >= cutoff)
  }, [jobs, selectedTimeRange])

  // Calculate market insights
  const insights = useMemo(() => {
    // Salary analysis
    const jobsWithSalary = filteredJobs.filter(j => j.salary_min || j.salary_max)
    const avgSalary = jobsWithSalary.length > 0
      ? Math.round(jobsWithSalary.reduce((acc, j) => acc + ((j.salary_min || 0) + (j.salary_max || 0)) / 2, 0) / jobsWithSalary.length)
      : 0
    const maxSalary = Math.max(...jobsWithSalary.map(j => j.salary_max || j.salary_min || 0), 0)
    const minSalary = Math.min(...jobsWithSalary.filter(j => j.salary_min).map(j => j.salary_min), Infinity)

    // Job type distribution
    const jobTypes = filteredJobs.reduce((acc, j) => {
      const type = j.job_type || 'unknown'
      acc[type] = (acc[type] || 0) + 1
      return acc
    }, {})

    // Experience level distribution
    const expLevels = filteredJobs.reduce((acc, j) => {
      const level = j.experience_level || 'mid'
      acc[level] = (acc[level] || 0) + 1
      return acc
    }, {})

    // Source distribution
    const sources = filteredJobs.reduce((acc, j) => {
      const source = j.source || 'manual'
      acc[source] = (acc[source] || 0) + 1
      return acc
    }, {})

    // Location analysis
    const locations = filteredJobs.reduce((acc, j) => {
      const loc = j.location || 'Unknown'
      const city = loc.split(',')[0].trim()
      acc[city] = (acc[city] || 0) + 1
      return acc
    }, {})

    // Top companies
    const companies = filteredJobs.reduce((acc, j) => {
      const company = j.company || 'Unknown'
      acc[company] = (acc[company] || 0) + 1
      return acc
    }, {})

    // Jobs over time (last 30 days)
    const jobsOverTime = []
    for (let i = 29; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      const count = filteredJobs.filter(j => {
        const jobDate = new Date(j.created_at).toISOString().split('T')[0]
        return jobDate === dateStr
      }).length
      jobsOverTime.push({ date: dateStr, count })
    }

    // Match score distribution
    const matchScores = {
      'Excellent (80+)': filteredJobs.filter(j => (j.match_score || 0) >= 80).length,
      'Good (60-79)': filteredJobs.filter(j => (j.match_score || 0) >= 60 && (j.match_score || 0) < 80).length,
      'Fair (40-59)': filteredJobs.filter(j => (j.match_score || 0) >= 40 && (j.match_score || 0) < 60).length,
      'Low (<40)': filteredJobs.filter(j => (j.match_score || 0) < 40).length,
    }

    return {
      total: filteredJobs.length,
      salary: { avg: avgSalary, max: maxSalary, min: minSalary === Infinity ? 0 : minSalary, count: jobsWithSalary.length },
      jobTypes,
      expLevels,
      sources,
      locations: Object.entries(locations).sort((a, b) => b[1] - a[1]).slice(0, 10),
      companies: Object.entries(companies).sort((a, b) => b[1] - a[1]).slice(0, 10),
      jobsOverTime,
      matchScores
    }
  }, [filteredJobs])

  // AI Market Analysis
  const runAIAnalysis = async () => {
    // Check if user can use full market insights (AI features)
    if (shouldShowUpgrade('marketInsights')) {
      setShowUpgradeModal(true)
      return
    }

    setIsAnalyzing(true)
    try {
      const topLocations = insights.locations.slice(0, 5).map(l => l[0]).join(', ')
      const topCompanies = insights.companies.slice(0, 5).map(c => c[0]).join(', ')
      const jobTypesStr = Object.entries(insights.jobTypes).map(([t, c]) => `${t}: ${c}`).join(', ')

      // User preferences from profile
      const targetRoles = profile?.target_roles?.join(', ') || 'Software Developer'
      const targetLocations = profile?.target_locations?.join(', ') || 'Not specified'
      const workType = profile?.work_type || 'any'
      const salaryRange = profile?.salary_min && profile?.salary_max
        ? `$${profile.salary_min.toLocaleString()} - $${profile.salary_max.toLocaleString()}`
        : 'Not specified'

      const prompt = `Analyze this job market data for a candidate:

MARKET DATA:
- Total Jobs Analyzed: ${insights.total}
- Average Salary: $${insights.salary.avg.toLocaleString()}
- Salary Range: $${insights.salary.min.toLocaleString()} - $${insights.salary.max.toLocaleString()}
- Job Types: ${jobTypesStr}
- Top Locations: ${topLocations}
- Top Companies: ${topCompanies}

CANDIDATE PREFERENCES:
- Target Roles: ${targetRoles}
- Preferred Locations: ${targetLocations}
- Work Type Preference: ${workType}
- Salary Expectation: ${salaryRange}

Provide PERSONALIZED market insights:
1. MARKET OVERVIEW - How does the market look for their target roles?
2. SALARY INSIGHTS - Are their expectations realistic? Negotiation tips?
3. LOCATION ANALYSIS - Best opportunities based on their preferences
4. REMOTE VS ONSITE - Opportunities matching their work type
5. TOP EMPLOYERS - Companies hiring for their target roles
6. ACTION PLAN - Specific next steps to maximize their job search

Be specific and actionable based on their preferences.`

      const response = await generateAIResponse(prompt)
      setAiInsights(response)
    } catch (error) {
      console.error('AI analysis error:', error)
      setAiInsights('Unable to generate market insights. Please try again.')
    }
    setIsAnalyzing(false)
  }

  const formatSalary = (num) => {
    if (!num) return '-'
    return `$${(num / 1000).toFixed(0)}k`
  }

  const getMaxActivity = () => Math.max(...insights.jobsOverTime.map(d => d.count), 1)

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Market Insights
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Job market trends from {insights.total} saved jobs
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedTimeRange}
            onChange={(e) => setSelectedTimeRange(e.target.value)}
            className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
              isDark
                ? 'bg-white/5 border-white/10 text-white'
                : 'bg-white border-black/10 text-gray-900'
            }`}
          >
            <option value="all">All Time</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
            <option value="3months">Last 3 Months</option>
          </select>
          <button
            onClick={runAIAnalysis}
            disabled={isAnalyzing || jobs.length === 0}
            className="px-4 py-2 bg-gradient-to-r from-neon-cyan to-neon-purple text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
          >
            {isAnalyzing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
                </svg>
                AI Analysis
              </>
            )}
          </button>
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className={`rounded-xl p-8 text-center border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'
        }`}>
          <div className="text-4xl mb-4">📈</div>
          <h3 className={`font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            No Market Data Available
          </h3>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Save jobs to see market insights and trends
          </p>
        </div>
      ) : (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className="text-2xl font-bold text-neon-green">{formatSalary(insights.salary.avg)}</div>
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Avg Salary</div>
              <div className={`text-[10px] mt-1 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                {formatSalary(insights.salary.min)} - {formatSalary(insights.salary.max)}
              </div>
            </div>
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className="text-2xl font-bold text-neon-cyan">
                {Math.round((insights.jobTypes.remote || 0) / insights.total * 100) || 0}%
              </div>
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Remote Jobs</div>
            </div>
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className="text-2xl font-bold text-neon-purple">{insights.locations[0]?.[0] || '-'}</div>
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Top Location</div>
            </div>
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className="text-2xl font-bold text-neon-orange">{insights.companies[0]?.[0]?.substring(0, 12) || '-'}</div>
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Top Employer</div>
            </div>
          </div>

          {/* Activity Chart */}
          <div className={`rounded-xl border overflow-hidden ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
              <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Job Activity (Last 30 Days)
              </h2>
            </div>
            <div className="p-4">
              <div className="flex items-end gap-1 h-24">
                {insights.jobsOverTime.map((day, index) => (
                  <motion.div
                    key={day.date}
                    initial={{ height: 0 }}
                    animate={{ height: `${(day.count / getMaxActivity()) * 100}%` }}
                    transition={{ delay: index * 0.02 }}
                    className={`flex-1 rounded-t transition-colors ${
                      day.count > 0 ? 'bg-neon-cyan' : isDark ? 'bg-white/5' : 'bg-gray-100'
                    }`}
                    style={{ minHeight: day.count > 0 ? '4px' : '2px' }}
                    title={`${day.date}: ${day.count} jobs`}
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2">
                <span className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>30 days ago</span>
                <span className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Today</span>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Job Type Distribution */}
            <div className={`rounded-xl border overflow-hidden ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Job Type Distribution
                </h2>
              </div>
              <div className="p-4 space-y-3">
                {Object.entries(insights.jobTypes).map(([type, count]) => {
                  const percentage = Math.round((count / insights.total) * 100)
                  const colors = {
                    remote: 'bg-neon-green',
                    hybrid: 'bg-neon-cyan',
                    onsite: 'bg-neon-purple',
                    unknown: 'bg-gray-500'
                  }
                  return (
                    <div key={type}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className={`capitalize ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{type}</span>
                        <span className={isDark ? 'text-white' : 'text-gray-900'}>{count} ({percentage}%)</span>
                      </div>
                      <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                        <div className={`h-full rounded-full ${colors[type] || 'bg-gray-500'}`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Experience Level */}
            <div className={`rounded-xl border overflow-hidden ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Experience Level
                </h2>
              </div>
              <div className="p-4 space-y-3">
                {Object.entries(insights.expLevels).map(([level, count]) => {
                  const percentage = Math.round((count / insights.total) * 100)
                  const colors = {
                    entry: 'bg-blue-500',
                    mid: 'bg-neon-cyan',
                    senior: 'bg-neon-purple'
                  }
                  const labels = { entry: 'Entry Level', mid: 'Mid Level', senior: 'Senior' }
                  return (
                    <div key={level}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>{labels[level] || level}</span>
                        <span className={isDark ? 'text-white' : 'text-gray-900'}>{count} ({percentage}%)</span>
                      </div>
                      <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                        <div className={`h-full rounded-full ${colors[level] || 'bg-gray-500'}`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Top Locations */}
            <div className={`rounded-xl border overflow-hidden ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Top Locations
                </h2>
              </div>
              <div className="p-4 space-y-2">
                {insights.locations.map(([location, count], index) => (
                  <div key={location} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded flex items-center justify-center text-xs ${
                        index < 3 ? 'bg-neon-cyan/10 text-neon-cyan' : isDark ? 'bg-white/5 text-gray-500' : 'bg-gray-100 text-gray-400'
                      }`}>
                        {index + 1}
                      </span>
                      <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{location}</span>
                    </div>
                    <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{count} jobs</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Companies */}
            <div className={`rounded-xl border overflow-hidden ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Top Employers
                </h2>
              </div>
              <div className="p-4 space-y-2">
                {insights.companies.map(([company, count], index) => (
                  <div key={company} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded flex items-center justify-center text-xs ${
                        index < 3 ? 'bg-neon-purple/10 text-neon-purple' : isDark ? 'bg-white/5 text-gray-500' : 'bg-gray-100 text-gray-400'
                      }`}>
                        {index + 1}
                      </span>
                      <span className={`text-sm truncate max-w-[180px] ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{company}</span>
                    </div>
                    <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{count} jobs</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Match Score Distribution */}
          <div className={`rounded-xl border overflow-hidden ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
              <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Match Score Distribution
              </h2>
            </div>
            <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(insights.matchScores).map(([label, count]) => {
                const percentage = Math.round((count / insights.total) * 100)
                const colors = {
                  'Excellent (80+)': 'bg-neon-green text-neon-green',
                  'Good (60-79)': 'bg-neon-cyan text-neon-cyan',
                  'Fair (40-59)': 'bg-neon-orange text-neon-orange',
                  'Low (<40)': 'bg-red-500 text-red-400'
                }
                return (
                  <div key={label} className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className={`text-xl font-bold ${colors[label]?.split(' ')[1] || 'text-gray-400'}`}>{count}</div>
                    <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</div>
                    <div className={`mt-2 h-1 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                      <div className={`h-full rounded-full ${colors[label]?.split(' ')[0] || 'bg-gray-500'}`} style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* AI Insights */}
          <AnimatePresence>
            {aiInsights && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`rounded-xl border overflow-hidden ${
                  isDark ? 'bg-gradient-to-br from-neon-cyan/5 to-neon-purple/5 border-white/10' : 'bg-gradient-to-br from-cyan-50 to-purple-50 border-black/5'
                }`}
              >
                <div className={`p-4 border-b flex items-center gap-3 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-neon-cyan to-neon-purple flex items-center justify-center">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      AI Market Analysis
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Based on your saved jobs data
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <div className={`text-sm leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {aiInsights}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        feature="marketInsights"
      />
    </div>
  )
}

export default MarketInsightsPage
