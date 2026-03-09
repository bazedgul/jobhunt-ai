import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useUserProfile } from '../context/UserProfileContext'
import StatsCard from '../components/StatsCard'
import ApplicationStreak from '../components/ApplicationStreak'
import UpcomingDeadlines from '../components/UpcomingDeadlines'
import JobCard from '../components/JobCard'
import EmptyState from '../components/common/EmptyState'
import { statusConfig } from '../lib/mockData'

function DashboardPage({
  jobs,
  stats,
  isBlacklisted,
  blacklist,
  selectedForComparison,
  onAddJob,
  onStatusChange,
  onDeleteJob,
  onViewJob,
  onAIAnalysis,
  onCoverLetter,
  onResumeMatcher,
  onCompanyResearch,
  onToggleComparison,
  onOpenComparison,
  onClearComparison,
  onBlacklist,
  onWeeklyReport,
  onEmailTemplates,
  setActiveTab,
}) {
  const { isDark } = useTheme()
  const { profile, getProfileCompletion, getAllSkills } = useUserProfile()

  const filteredJobs = jobs.filter(j => !isBlacklisted(j.company))
  const profileCompletion = getProfileCompletion ? getProfileCompletion() : 0
  const skillsCount = getAllSkills ? getAllSkills().length : 0

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatsCard title="Total Jobs" value={stats.total} icon="briefcase" color="cyan" />
        <StatsCard title="Applied" value={stats.applied} icon="send" color="purple" trend={stats.applied > 0 ? 12 : 0} />
        <StatsCard title="Interviews" value={stats.interview} icon="users" color="orange" />
        <StatsCard title="Avg Match" value={`${stats.avgMatch}%`} icon="target" color="green" />
      </div>

      {/* Profile Completion Widget */}
      {profileCompletion < 100 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-xl p-4 border ${
            isDark
              ? 'bg-gradient-to-r from-neon-cyan/5 to-neon-purple/5 border-white/10'
              : 'bg-gradient-to-r from-cyan-50 to-purple-50 border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isDark ? 'bg-white/5' : 'bg-white'
              }`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-neon-cyan">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
              </div>
              <div>
                <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Complete Your Profile
                </h3>
                <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {skillsCount > 0 ? `${skillsCount} skills detected` : 'Add your skills to get better job matches'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className={`text-xl font-bold ${
                profileCompletion >= 70 ? 'text-neon-green' :
                profileCompletion >= 40 ? 'text-yellow-500' : 'text-neon-orange'
              }`}>
                {profileCompletion}%
              </span>
            </div>
          </div>
          <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${profileCompletion}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className={`h-full rounded-full ${
                profileCompletion >= 70 ? 'bg-neon-green' :
                profileCompletion >= 40 ? 'bg-yellow-500' : 'bg-neon-orange'
              }`}
            />
          </div>
          <button
            onClick={() => setActiveTab('settings')}
            className="mt-3 text-xs text-neon-cyan hover:underline flex items-center gap-1"
          >
            Update Profile
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14m-7-7 7 7-7 7"/>
            </svg>
          </button>
        </motion.div>
      )}

      {/* Pipeline Overview */}
      <div className={`rounded-xl p-4 lg:p-5 border transition-colors ${
        isDark
          ? 'bg-white/[0.02] border-white/5'
          : 'bg-white border-black/5 shadow-sm'
      }`}>
        <h2 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Application Pipeline
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 lg:gap-3">
          {['saved', 'applied', 'interview', 'offer', 'rejected'].map((status) => {
            const config = statusConfig[status]
            const count = stats[status] || 0
            return (
              <motion.div
                key={status}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveTab(status === 'offer' ? 'offers' : status)}
                className={`p-3 lg:p-4 rounded-lg cursor-pointer transition-all border ${
                  isDark
                    ? 'bg-white/[0.02] hover:bg-white/[0.04] border-white/5 hover:border-white/10'
                    : 'bg-gray-50 hover:bg-gray-100 border-black/5 hover:border-black/10'
                }`}
              >
                <div className="text-xl mb-1">{config.icon}</div>
                <div className={`text-xl lg:text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {count}
                </div>
                <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{config.label}</div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Application Streak */}
      <div className="grid md:grid-cols-2 gap-6">
        <ApplicationStreak jobs={jobs} />

        {/* Quick Actions */}
        <div className={`rounded-xl border overflow-hidden ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
            <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Quick Actions
            </h3>
          </div>
          <div className="p-4 grid grid-cols-2 gap-2">
            <button
              onClick={onAddJob}
              className={`p-3 rounded-lg text-left transition-colors ${
                isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg mb-1 block">➕</span>
              <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Add Job</span>
            </button>
            <button
              onClick={onBlacklist}
              className={`p-3 rounded-lg text-left transition-colors ${
                isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg mb-1 block">🚫</span>
              <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Blacklist</span>
              {blacklist.length > 0 && (
                <span className="ml-1 text-[10px] text-red-400">({blacklist.length})</span>
              )}
            </button>
            <button
              onClick={onWeeklyReport}
              className={`p-3 rounded-lg text-left transition-colors ${
                isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg mb-1 block">📊</span>
              <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Weekly Report</span>
            </button>
            <button
              onClick={onEmailTemplates}
              className={`p-3 rounded-lg text-left transition-colors ${
                isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg mb-1 block">📧</span>
              <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Email Templates</span>
            </button>
          </div>
        </div>
      </div>

      {/* Upcoming Deadlines */}
      <UpcomingDeadlines jobs={jobs} onViewJob={onViewJob} />

      {/* Comparison Bar for Dashboard */}
      {selectedForComparison.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-3 rounded-xl border flex items-center justify-between ${
            isDark ? 'bg-neon-purple/10 border-neon-purple/20' : 'bg-purple-50 border-purple-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-neon-purple text-lg">⚖️</span>
            <span className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {selectedForComparison.length} job{selectedForComparison.length !== 1 ? 's' : ''} selected for comparison
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClearComparison}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
                isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Clear
            </button>
            <button
              onClick={onOpenComparison}
              disabled={selectedForComparison.length < 2}
              className="px-4 py-1.5 bg-neon-purple text-white rounded-lg text-xs font-medium hover:bg-neon-purple/80 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Compare Jobs
            </button>
          </div>
        </motion.div>
      )}

      {/* Recent Jobs */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Recent Jobs</h2>
          <button
            onClick={() => setActiveTab('jobs')}
            className="text-xs text-neon-cyan hover:underline"
          >
            View All
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredJobs.length > 0 ? (
            filteredJobs.slice(0, 6).map((job) => (
              <JobCard
                key={job.id}
                job={job}
                onStatusChange={onStatusChange}
                onDelete={onDeleteJob}
                onView={onViewJob}
                onAIAnalysis={onAIAnalysis}
                onCoverLetter={onCoverLetter}
                onResumeMatcher={onResumeMatcher}
                onCompanyResearch={onCompanyResearch}
                onToggleComparison={onToggleComparison}
                isSelectedForComparison={selectedForComparison.some(j => j.id === job.id)}
              />
            ))
          ) : (
            <EmptyState onAddJob={onAddJob} />
          )}
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
