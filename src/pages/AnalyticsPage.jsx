import { useTheme } from '../context/ThemeContext'

function AnalyticsPage({ jobs, stats }) {
  const { isDark } = useTheme()

  // Calculate analytics data
  const sourceStats = jobs.reduce((acc, job) => {
    acc[job.source] = (acc[job.source] || 0) + 1
    return acc
  }, {})

  const jobTypeStats = jobs.reduce((acc, job) => {
    acc[job.job_type || 'unknown'] = (acc[job.job_type || 'unknown'] || 0) + 1
    return acc
  }, {})

  const avgMatchBySource = () => {
    const sourceTotals = {}
    const sourceCounts = {}
    jobs.forEach(job => {
      if (job.match_score) {
        sourceTotals[job.source] = (sourceTotals[job.source] || 0) + job.match_score
        sourceCounts[job.source] = (sourceCounts[job.source] || 0) + 1
      }
    })
    return Object.keys(sourceTotals).map(source => ({
      source,
      avg: Math.round(sourceTotals[source] / sourceCounts[source])
    }))
  }

  const responseRate = stats.applied > 0 ? Math.round(((stats.interview + stats.offer) / stats.applied) * 100) : 0

  const appliedJobs = jobs.filter(j => j.status === 'applied' && j.applied_date)
  const avgDaysSinceApply = appliedJobs.length > 0
    ? Math.round(appliedJobs.reduce((acc, j) => {
        return acc + Math.floor((new Date() - new Date(j.applied_date)) / (1000 * 60 * 60 * 24))
      }, 0) / appliedJobs.length)
    : 0

  const followUpsDue = jobs.filter(j => {
    if (!j.follow_up_date) return false
    return new Date(j.follow_up_date) <= new Date()
  }).length

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className="text-2xl font-bold text-neon-cyan">{responseRate}%</div>
          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Response Rate</div>
        </div>
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className="text-2xl font-bold text-neon-purple">{avgDaysSinceApply}</div>
          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Avg Days Since Apply</div>
        </div>
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className="text-2xl font-bold text-neon-green">{stats.avgMatch}%</div>
          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Avg Match Score</div>
        </div>
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className={`text-2xl font-bold ${followUpsDue > 0 ? 'text-neon-orange' : 'text-gray-400'}`}>
            {followUpsDue}
          </div>
          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Follow-ups Due</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Jobs by Source */}
        <div className={`p-5 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Jobs by Source</h3>
          <div className="space-y-3">
            {Object.entries(sourceStats).map(([source, count]) => {
              const percentage = Math.round((count / jobs.length) * 100)
              const colors = {
                linkedin: 'bg-blue-500',
                indeed: 'bg-purple-500',
                glassdoor: 'bg-green-500',
                manual: 'bg-gray-500'
              }
              return (
                <div key={source}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className={`capitalize ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{source}</span>
                    <span className={isDark ? 'text-white' : 'text-gray-900'}>{count} ({percentage}%)</span>
                  </div>
                  <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                    <div
                      className={`h-full rounded-full ${colors[source] || 'bg-gray-500'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Jobs by Type */}
        <div className={`p-5 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Jobs by Type</h3>
          <div className="space-y-3">
            {Object.entries(jobTypeStats).map(([type, count]) => {
              const percentage = Math.round((count / jobs.length) * 100)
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
                    <div
                      className={`h-full rounded-full ${colors[type] || 'bg-gray-500'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Application Pipeline */}
        <div className={`p-5 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Application Funnel</h3>
          <div className="space-y-2">
            {[
              { label: 'Saved', count: stats.saved, color: 'bg-gray-500' },
              { label: 'Applied', count: stats.applied, color: 'bg-neon-cyan' },
              { label: 'Interview', count: stats.interview, color: 'bg-neon-purple' },
              { label: 'Offer', count: stats.offer, color: 'bg-neon-green' },
              { label: 'Rejected', count: stats.rejected, color: 'bg-red-500' },
            ].map((item) => {
              const maxCount = Math.max(stats.saved, stats.applied, stats.interview, stats.offer, stats.rejected, 1)
              const width = Math.max((item.count / maxCount) * 100, item.count > 0 ? 10 : 0)
              return (
                <div key={item.label} className="flex items-center gap-3">
                  <span className={`w-20 text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{item.label}</span>
                  <div className={`flex-1 h-6 rounded ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                    <div
                      className={`h-full rounded ${item.color} flex items-center justify-end pr-2`}
                      style={{ width: `${width}%` }}
                    >
                      {item.count > 0 && (
                        <span className="text-xs font-medium text-white">{item.count}</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Match Score by Source */}
        <div className={`p-5 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Avg Match Score by Source</h3>
          <div className="grid grid-cols-2 gap-3">
            {avgMatchBySource().map(({ source, avg }) => (
              <div key={source} className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className={`text-lg font-bold ${
                  avg >= 80 ? 'text-neon-green' : avg >= 60 ? 'text-neon-cyan' : 'text-gray-400'
                }`}>
                  {avg}%
                </div>
                <div className={`text-xs capitalize ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{source}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Salary Comparison */}
      {(() => {
        const jobsWithSalary = jobs.filter(j => j.salary_min || j.salary_max)
        if (jobsWithSalary.length === 0) return null

        const maxSalary = Math.max(...jobsWithSalary.map(j => j.salary_max || j.salary_min || 0))
        const avgSalary = Math.round(
          jobsWithSalary.reduce((acc, j) => acc + ((j.salary_min || 0) + (j.salary_max || 0)) / 2, 0) / jobsWithSalary.length
        )
        const sortedBySalary = [...jobsWithSalary].sort((a, b) =>
          ((b.salary_max || b.salary_min || 0) - (a.salary_max || a.salary_min || 0))
        ).slice(0, 8)

        return (
          <div className={`p-5 rounded-xl border ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Salary Comparison</h3>
              <span className={`text-xs px-2 py-1 rounded-full ${
                isDark ? 'bg-neon-green/10 text-neon-green' : 'bg-green-50 text-green-700'
              }`}>
                Avg: ${(avgSalary / 1000).toFixed(0)}k
              </span>
            </div>
            <div className="space-y-3">
              {sortedBySalary.map((job) => {
                const salary = job.salary_max || job.salary_min || 0
                const width = Math.round((salary / maxSalary) * 100)
                const isAboveAvg = salary >= avgSalary
                return (
                  <div key={job.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className={`truncate max-w-[60%] ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        {job.title} • {job.company}
                      </span>
                      <span className={isAboveAvg ? 'text-neon-green' : isDark ? 'text-gray-400' : 'text-gray-500'}>
                        ${job.salary_min ? `${(job.salary_min/1000).toFixed(0)}k` : ''}
                        {job.salary_min && job.salary_max ? ' - ' : ''}
                        {job.salary_max ? `${(job.salary_max/1000).toFixed(0)}k` : ''}
                      </span>
                    </div>
                    <div className={`h-3 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                      <div
                        className={`h-full rounded-full transition-all ${
                          isAboveAvg
                            ? 'bg-gradient-to-r from-neon-green to-neon-cyan'
                            : isDark ? 'bg-gray-500' : 'bg-gray-400'
                        }`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            {jobsWithSalary.length > 8 && (
              <p className={`text-xs mt-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                Showing top 8 of {jobsWithSalary.length} jobs with salary info
              </p>
            )}
          </div>
        )
      })()}

      {/* Tips */}
      <div className={`p-5 rounded-xl border ${
        isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
      }`}>
        <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>Insights</h3>
        <div className="space-y-2">
          {responseRate < 20 && stats.applied >= 5 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-yellow-500/10 text-yellow-400' : 'bg-yellow-50 text-yellow-700'}`}>
              Your response rate is below 20%. Consider tailoring your resume for each application.
            </div>
          )}
          {avgDaysSinceApply > 14 && appliedJobs.length > 0 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-orange-500/10 text-orange-400' : 'bg-orange-50 text-orange-700'}`}>
              Some applications are over 2 weeks old. Consider following up!
            </div>
          )}
          {followUpsDue > 0 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-700'}`}>
              You have {followUpsDue} follow-up{followUpsDue > 1 ? 's' : ''} due! Check your saved jobs.
            </div>
          )}
          {stats.total === 0 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-cyan-500/10 text-cyan-400' : 'bg-cyan-50 text-cyan-700'}`}>
              Start adding jobs to see your analytics! Use the browser extension to save jobs easily.
            </div>
          )}
          {stats.total > 0 && responseRate >= 20 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-green-500/10 text-green-400' : 'bg-green-50 text-green-700'}`}>
              Great job! Your response rate is healthy. Keep up the good work!
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AnalyticsPage
