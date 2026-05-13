import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  download: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
}

const WeeklyReportModal = ({ isOpen, jobs, stats, onClose }) => {
  const { isDark } = useTheme()

  const reportData = useMemo(() => {
    const today = new Date()
    const oneWeekAgo = new Date(today)
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

    // This week's activity
    const thisWeekJobs = jobs.filter(j => new Date(j.created_at) >= oneWeekAgo)
    const thisWeekApplied = jobs.filter(j =>
      j.status !== 'saved' &&
      j.applied_date &&
      new Date(j.applied_date) >= oneWeekAgo
    )
    const thisWeekInterviews = jobs.filter(j =>
      j.status === 'interview' &&
      new Date(j.created_at) >= oneWeekAgo
    )
    const thisWeekOffers = jobs.filter(j =>
      j.status === 'offer' &&
      new Date(j.created_at) >= oneWeekAgo
    )

    // Daily breakdown
    const dailyStats = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      const dayJobs = jobs.filter(j =>
        j.created_at?.split('T')[0] === dateStr ||
        j.applied_date?.split('T')[0] === dateStr
      )
      dailyStats.push({
        date: dateStr,
        day: date.toLocaleDateString('en', { weekday: 'short' }),
        count: dayJobs.length,
        saved: dayJobs.filter(j => j.status === 'saved').length,
        applied: dayJobs.filter(j => j.status !== 'saved').length,
      })
    }

    // Source breakdown this week
    const sourceBreakdown = thisWeekJobs.reduce((acc, job) => {
      acc[job.source] = (acc[job.source] || 0) + 1
      return acc
    }, {})

    // Top companies applied to
    const companyCount = thisWeekApplied.reduce((acc, job) => {
      acc[job.company] = (acc[job.company] || 0) + 1
      return acc
    }, {})
    const topCompanies = Object.entries(companyCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)

    // Average match score this week
    const matchScores = thisWeekJobs.filter(j => j.match_score).map(j => j.match_score)
    const avgMatch = matchScores.length > 0
      ? Math.round(matchScores.reduce((a, b) => a + b, 0) / matchScores.length)
      : 0

    // Follow-ups due
    const followUpsDue = jobs.filter(j => {
      if (!j.follow_up_date) return false
      const followUp = new Date(j.follow_up_date)
      return followUp >= oneWeekAgo && followUp <= today
    })

    // Response rate (interviews + offers from applied)
    const totalApplied = jobs.filter(j => j.status !== 'saved').length
    const responses = jobs.filter(j => ['interview', 'offer'].includes(j.status)).length
    const responseRate = totalApplied > 0 ? Math.round((responses / totalApplied) * 100) : 0

    return {
      weekRange: {
        start: oneWeekAgo.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        end: today.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' }),
      },
      totalSaved: thisWeekJobs.filter(j => j.status === 'saved').length,
      totalApplied: thisWeekApplied.length,
      totalInterviews: thisWeekInterviews.length,
      totalOffers: thisWeekOffers.length,
      dailyStats,
      sourceBreakdown,
      topCompanies,
      avgMatch,
      followUpsDue,
      responseRate,
      allTimeStats: stats,
    }
  }, [jobs, stats])

  const downloadReport = () => {
    const report = `
WEEKLY JOB HUNT REPORT
======================
${reportData.weekRange.start} - ${reportData.weekRange.end}

SUMMARY
-------
Jobs Saved: ${reportData.totalSaved}
Applications Sent: ${reportData.totalApplied}
Interviews Scheduled: ${reportData.totalInterviews}
Offers Received: ${reportData.totalOffers}
Average Match Score: ${reportData.avgMatch}%
Response Rate: ${reportData.responseRate}%

DAILY BREAKDOWN
---------------
${reportData.dailyStats.map(d =>
  `${d.day} (${d.date}): ${d.count} jobs (${d.saved} saved, ${d.applied} applied)`
).join('\n')}

SOURCE BREAKDOWN
----------------
${Object.entries(reportData.sourceBreakdown).map(([source, count]) =>
  `${source}: ${count} jobs`
).join('\n')}

TOP COMPANIES
-------------
${reportData.topCompanies.map(([company, count], i) =>
  `${i + 1}. ${company} (${count} applications)`
).join('\n')}

FOLLOW-UPS DUE
--------------
${reportData.followUpsDue.length > 0
  ? reportData.followUpsDue.map(j => `- ${j.title} at ${j.company}`).join('\n')
  : 'No follow-ups due this week'}

ALL-TIME STATS
--------------
Total Jobs: ${reportData.allTimeStats.total}
Total Applied: ${reportData.allTimeStats.applied}
Total Interviews: ${reportData.allTimeStats.interview}
Total Offers: ${reportData.allTimeStats.offer}
Average Match: ${reportData.allTimeStats.avgMatch}%

---
Generated by JobHunt AI
${new Date().toLocaleString()}
`.trim()

    const blob = new Blob([report], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `weekly-report-${reportData.weekRange.end.replace(/[^a-zA-Z0-9]/g, '-')}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col rounded-xl border shadow-2xl pointer-events-auto ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between p-5 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-neon-orange/10' : 'bg-orange-50'}`}>
                    <span className="text-neon-orange text-xl">📊</span>
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Weekly Report
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      {reportData.weekRange.start} - {reportData.weekRange.end}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={downloadReport}
                    className="px-3 py-1.5 bg-neon-green/10 text-neon-green rounded-lg text-sm font-medium hover:bg-neon-green/20 flex items-center gap-1"
                  >
                    {Icons.download}
                    Download
                  </button>
                  <button
                    onClick={onClose}
                    className={`p-2 rounded-lg transition-colors ${
                      isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/10 text-gray-500'
                    }`}
                  >
                    {Icons.close}
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-4 gap-3">
                  <div className={`p-3 rounded-lg text-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className="text-2xl font-bold text-neon-cyan">{reportData.totalSaved}</div>
                    <div className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Saved</div>
                  </div>
                  <div className={`p-3 rounded-lg text-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className="text-2xl font-bold text-neon-purple">{reportData.totalApplied}</div>
                    <div className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Applied</div>
                  </div>
                  <div className={`p-3 rounded-lg text-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className="text-2xl font-bold text-neon-orange">{reportData.totalInterviews}</div>
                    <div className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Interviews</div>
                  </div>
                  <div className={`p-3 rounded-lg text-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className="text-2xl font-bold text-neon-green">{reportData.totalOffers}</div>
                    <div className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Offers</div>
                  </div>
                </div>

                {/* Daily Activity */}
                <div className={`rounded-xl border p-4 ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                  <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Daily Activity
                  </h3>
                  <div className="flex justify-between items-end h-24">
                    {reportData.dailyStats.map((day, i) => {
                      const maxCount = Math.max(...reportData.dailyStats.map(d => d.count), 1)
                      const height = (day.count / maxCount) * 100
                      return (
                        <div key={day.date} className="flex flex-col items-center flex-1">
                          <div className="relative w-full flex justify-center" style={{ height: '80px' }}>
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${Math.max(height, day.count > 0 ? 10 : 0)}%` }}
                              transition={{ delay: i * 0.05 }}
                              className={`w-6 rounded-t ${
                                day.count > 0
                                  ? 'bg-gradient-to-t from-neon-cyan to-neon-purple'
                                  : isDark ? 'bg-white/10' : 'bg-gray-200'
                              }`}
                              style={{ position: 'absolute', bottom: 0 }}
                            />
                            {day.count > 0 && (
                              <span className={`absolute -top-5 text-xs font-medium ${
                                isDark ? 'text-white' : 'text-gray-900'
                              }`}>
                                {day.count}
                              </span>
                            )}
                          </div>
                          <span className={`text-[10px] mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                            {day.day}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {/* Source Breakdown */}
                  <div className={`rounded-xl border p-4 ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                    <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Jobs by Source
                    </h3>
                    {Object.keys(reportData.sourceBreakdown).length > 0 ? (
                      <div className="space-y-2">
                        {Object.entries(reportData.sourceBreakdown).map(([source, count]) => (
                          <div key={source} className="flex items-center justify-between">
                            <span className={`text-xs capitalize ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                              {source}
                            </span>
                            <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {count}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        No jobs added this week
                      </p>
                    )}
                  </div>

                  {/* Key Metrics */}
                  <div className={`rounded-xl border p-4 ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                    <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Key Metrics
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          Avg Match Score
                        </span>
                        <span className={`text-sm font-medium ${
                          reportData.avgMatch >= 70 ? 'text-neon-green' : 'text-neon-orange'
                        }`}>
                          {reportData.avgMatch}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          Response Rate
                        </span>
                        <span className={`text-sm font-medium ${
                          reportData.responseRate >= 20 ? 'text-neon-green' : 'text-neon-orange'
                        }`}>
                          {reportData.responseRate}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          Follow-ups Due
                        </span>
                        <span className={`text-sm font-medium ${
                          reportData.followUpsDue.length > 0 ? 'text-red-400' : isDark ? 'text-white' : 'text-gray-900'
                        }`}>
                          {reportData.followUpsDue.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Top Companies */}
                {reportData.topCompanies.length > 0 && (
                  <div className={`rounded-xl border p-4 ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                    <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Top Companies Applied
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {reportData.topCompanies.map(([company, count], i) => (
                        <span
                          key={company}
                          className={`px-3 py-1.5 rounded-lg text-xs ${
                            isDark ? 'bg-white/5 text-white' : 'bg-gray-100 text-gray-900'
                          }`}
                        >
                          {i === 0 && '🥇 '}
                          {i === 1 && '🥈 '}
                          {i === 2 && '🥉 '}
                          {company} ({count})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Follow-ups Due */}
                {reportData.followUpsDue.length > 0 && (
                  <div className={`rounded-xl border p-4 ${
                    isDark ? 'border-red-500/20 bg-red-500/5' : 'border-red-200 bg-red-50'
                  }`}>
                    <h3 className={`text-sm font-medium mb-3 flex items-center gap-2 ${
                      isDark ? 'text-red-400' : 'text-red-600'
                    }`}>
                      <span>🔔</span> Follow-ups Due This Week
                    </h3>
                    <div className="space-y-2">
                      {reportData.followUpsDue.map(job => (
                        <div key={job.id} className="flex items-center justify-between">
                          <div>
                            <span className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {job.title}
                            </span>
                            <span className={`text-xs ml-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                              at {job.company}
                            </span>
                          </div>
                          <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {new Date(job.follow_up_date).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className={`p-4 border-t ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                <p className={`text-xs text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Keep up the great work! Consistency is key to landing your dream job.
                </p>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export default WeeklyReportModal
