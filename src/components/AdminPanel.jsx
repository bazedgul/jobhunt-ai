import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import UserManagement from './UserManagement'

// Icons
const Icons = {
  users: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  shield: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  briefcase: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  chart: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  calendar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  checkCircle: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
  activity: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
    </svg>
  ),
  database: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <ellipse cx="12" cy="5" rx="9" ry="3"/>
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
    </svg>
  ),
}

// Stat Card Component
const StatCard = ({ title, value, icon, color, subtitle, isDark }) => {
  const colors = {
    cyan: 'from-neon-cyan/10 to-neon-cyan/5 text-neon-cyan border-neon-cyan/20',
    purple: 'from-neon-purple/10 to-neon-purple/5 text-neon-purple border-neon-purple/20',
    orange: 'from-orange-500/10 to-orange-500/5 text-orange-400 border-orange-500/20',
    green: 'from-green-500/10 to-green-500/5 text-green-400 border-green-500/20',
    blue: 'from-blue-500/10 to-blue-500/5 text-blue-400 border-blue-500/20',
    red: 'from-red-500/10 to-red-500/5 text-red-400 border-red-500/20',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-4 rounded-xl bg-gradient-to-br ${colors[color]} border backdrop-blur-sm`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="opacity-80">{Icons[icon]}</span>
      </div>
      <p className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</p>
      <p className="text-xs text-gray-400 mt-1">{title}</p>
      {subtitle && (
        <p className="text-[10px] text-gray-500 mt-0.5">{subtitle}</p>
      )}
    </motion.div>
  )
}

const AdminPanel = () => {
  const { isDark } = useTheme()
  const { isSuperAdmin } = useAuth()
  const [activeSection, setActiveSection] = useState('overview')
  const [stats, setStats] = useState({
    totalUsers: 0,
    superAdmins: 0,
    regularUsers: 0,
    totalJobs: 0,
    savedJobs: 0,
    appliedJobs: 0,
    interviews: 0,
    offers: 0,
    rejected: 0,
  })
  const [recentActivity, setRecentActivity] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  // Fetch system stats
  const fetchStats = async () => {
    if (!supabase) {
      setIsLoading(false)
      return
    }

    try {
      // Fetch users
      const { data: users, error: usersError } = await supabase
        .from('user_roles')
        .select('*')

      if (usersError) throw usersError

      // Fetch jobs
      const { data: jobs, error: jobsError } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false })

      if (jobsError) throw jobsError

      // Calculate stats
      setStats({
        totalUsers: users?.length || 0,
        superAdmins: users?.filter(u => u.role === 'super_admin').length || 0,
        regularUsers: users?.filter(u => u.role === 'user').length || 0,
        totalJobs: jobs?.length || 0,
        savedJobs: jobs?.filter(j => j.status === 'saved').length || 0,
        appliedJobs: jobs?.filter(j => j.status === 'applied').length || 0,
        interviews: jobs?.filter(j => j.status === 'interview').length || 0,
        offers: jobs?.filter(j => j.status === 'offer').length || 0,
        rejected: jobs?.filter(j => j.status === 'rejected').length || 0,
      })

      // Get recent activity (last 5 jobs and users combined)
      const recentJobs = (jobs || []).slice(0, 5).map(job => ({
        type: 'job',
        title: job.title,
        company: job.company,
        status: job.status,
        date: job.created_at,
      }))

      const recentUsers = (users || []).slice(0, 5).map(user => ({
        type: 'user',
        email: user.email,
        role: user.role,
        date: user.created_at,
      }))

      // Combine and sort by date
      const combined = [...recentJobs, ...recentUsers]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 8)

      setRecentActivity(combined)
    } catch (err) {
      console.error('Error fetching stats:', err)
    }

    setIsLoading(false)
  }

  useEffect(() => {
    fetchStats()
  }, [])

  // Access denied for non-super admins
  if (!isSuperAdmin) {
    return (
      <div className={`min-h-[60vh] flex items-center justify-center p-4 transition-colors`}>
        <div className="text-center">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400">
              <rect x="3" y="11" width="18" height="11" rx="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Admin Access Required
          </h2>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            You need super admin privileges to access this page.
          </p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-neon-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Loading admin panel...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl lg:text-2xl font-semibold flex items-center gap-3 ${
            isDark ? 'text-white' : 'text-gray-900'
          }`}>
            <span className="w-10 h-10 bg-neon-purple/10 rounded-xl flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-neon-purple">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="M9 12l2 2 4-4"/>
              </svg>
            </span>
            Admin Panel
          </h1>
          <p className="text-gray-500 text-sm mt-1">System overview and user management</p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            onClick={fetchStats}
            whileTap={{ scale: 0.95 }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors ${
              isDark
                ? 'bg-white/5 hover:bg-white/10 text-gray-300'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 4v6h-6"/>
              <path d="M1 20v-6h6"/>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
            </svg>
            Refresh
          </motion.button>
          <span className="px-3 py-1.5 bg-neon-purple/10 border border-neon-purple/20 rounded-lg text-neon-purple text-xs font-medium">
            Super Admin
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className={`flex gap-2 border-b pb-3 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
        {[
          { id: 'overview', label: 'Overview', icon: 'chart' },
          { id: 'users', label: 'User Management', icon: 'users' },
        ].map((tab) => (
          <motion.button
            key={tab.id}
            onClick={() => setActiveSection(tab.id)}
            whileTap={{ scale: 0.98 }}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
              activeSection === tab.id
                ? isDark
                  ? 'bg-neon-purple/10 text-neon-purple border border-neon-purple/20'
                  : 'bg-purple-50 text-purple-600 border border-purple-200'
                : isDark
                  ? 'text-gray-400 hover:text-white hover:bg-white/5'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-black/5'
            }`}
          >
            <span className={activeSection === tab.id ? 'text-neon-purple' : ''}>
              {Icons[tab.icon]}
            </span>
            {tab.label}
          </motion.button>
        ))}
      </div>

      {/* Overview Section */}
      {activeSection === 'overview' && (
        <div className="space-y-6">
          {/* Stats Grid */}
          <div>
            <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              System Statistics
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard
                title="Total Users"
                value={stats.totalUsers}
                icon="users"
                color="cyan"
                isDark={isDark}
              />
              <StatCard
                title="Super Admins"
                value={stats.superAdmins}
                icon="shield"
                color="purple"
                isDark={isDark}
              />
              <StatCard
                title="Total Jobs"
                value={stats.totalJobs}
                icon="briefcase"
                color="orange"
                isDark={isDark}
              />
              <StatCard
                title="Interviews"
                value={stats.interviews}
                icon="calendar"
                color="green"
                isDark={isDark}
              />
            </div>
          </div>

          {/* Job Status Breakdown */}
          <div className={`rounded-xl p-5 border transition-colors ${
            isDark
              ? 'bg-white/[0.02] border-white/5'
              : 'bg-white border-black/5 shadow-sm'
          }`}>
            <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Job Status Breakdown
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { label: 'Saved', value: stats.savedJobs, color: 'blue' },
                { label: 'Applied', value: stats.appliedJobs, color: 'orange' },
                { label: 'Interviews', value: stats.interviews, color: 'purple' },
                { label: 'Offers', value: stats.offers, color: 'green' },
                { label: 'Rejected', value: stats.rejected, color: 'red' },
              ].map((item) => {
                const colorClasses = {
                  blue: isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600',
                  orange: isDark ? 'bg-orange-500/10 text-orange-400' : 'bg-orange-50 text-orange-600',
                  purple: isDark ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-50 text-purple-600',
                  green: isDark ? 'bg-green-500/10 text-green-400' : 'bg-green-50 text-green-600',
                  red: isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600',
                }
                return (
                  <div
                    key={item.label}
                    className={`p-3 rounded-lg text-center ${colorClasses[item.color]}`}
                  >
                    <p className="text-xl font-semibold">{item.value}</p>
                    <p className="text-xs opacity-80">{item.label}</p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Recent Activity */}
          <div className={`rounded-xl p-5 border transition-colors ${
            isDark
              ? 'bg-white/[0.02] border-white/5'
              : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Recent Activity
              </h3>
              <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                Last updates
              </span>
            </div>

            {recentActivity.length > 0 ? (
              <div className="space-y-2">
                {recentActivity.map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                      isDark ? 'bg-white/[0.02] hover:bg-white/[0.04]' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      item.type === 'job'
                        ? 'bg-neon-cyan/10 text-neon-cyan'
                        : 'bg-neon-purple/10 text-neon-purple'
                    }`}>
                      {item.type === 'job' ? Icons.briefcase : Icons.users}
                    </div>
                    <div className="flex-1 min-w-0">
                      {item.type === 'job' ? (
                        <>
                          <p className={`text-sm truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {item.title}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {item.company} - <span className="capitalize">{item.status}</span>
                          </p>
                        </>
                      ) : (
                        <>
                          <p className={`text-sm truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {item.email}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.role === 'super_admin' ? 'Super Admin' : 'User'} joined
                          </p>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 shrink-0">
                      {item.date ? new Date(item.date).toLocaleDateString() : 'N/A'}
                    </p>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className={`w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center ${
                  isDark ? 'bg-white/5' : 'bg-gray-100'
                }`}>
                  {Icons.activity}
                </div>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  No recent activity
                </p>
              </div>
            )}
          </div>

          {/* Quick Stats Summary */}
          <div className={`rounded-xl p-5 border transition-colors ${
            isDark
              ? 'bg-white/[0.02] border-white/5'
              : 'bg-white border-black/5 shadow-sm'
          }`}>
            <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Quick Summary
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className={`p-4 rounded-lg ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'}`}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-neon-cyan">{Icons.database}</span>
                  <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Database Status
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {supabase ? 'Connected to Supabase' : 'Running in demo mode'}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`w-2 h-2 rounded-full ${supabase ? 'bg-green-400' : 'bg-yellow-400'}`} />
                  <span className="text-xs text-gray-400">{supabase ? 'Online' : 'Offline'}</span>
                </div>
              </div>
              <div className={`p-4 rounded-lg ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'}`}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-neon-purple">{Icons.checkCircle}</span>
                  <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Application Rate
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {stats.totalJobs > 0
                    ? `${Math.round((stats.appliedJobs / stats.totalJobs) * 100)}% of jobs applied`
                    : 'No jobs tracked yet'
                  }
                </p>
                <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-neon-purple rounded-full transition-all"
                    style={{
                      width: stats.totalJobs > 0
                        ? `${(stats.appliedJobs / stats.totalJobs) * 100}%`
                        : '0%'
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Management Section */}
      {activeSection === 'users' && (
        <div className={`rounded-xl p-5 border transition-colors ${
          isDark
            ? 'bg-white/[0.02] border-white/5'
            : 'bg-white border-black/5 shadow-sm'
        }`}>
          <UserManagement />
        </div>
      )}
    </div>
  )
}

export default AdminPanel
