import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const AdminDashboard = () => {
  const { isDark } = useTheme()
  const [users, setUsers] = useState([])
  const [allJobs, setAllJobs] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('users')
  const [searchTerm, setSearchTerm] = useState('')
  const { isSuperAdmin } = useAuth()

  // Fetch all users and their roles
  const fetchUsers = async () => {
    if (!supabase) return

    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setUsers(data || [])
    } catch (err) {
      console.error('Error fetching users:', err)
    }
  }

  // Fetch all jobs (admin can see all)
  const fetchAllJobs = async () => {
    if (!supabase) return

    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setAllJobs(data || [])
    } catch (err) {
      console.error('Error fetching jobs:', err)
    }
  }

  // Update user role
  const updateUserRole = async (userId, newRole) => {
    if (!supabase) return

    try {
      const { error } = await supabase
        .from('user_roles')
        .update({ role: newRole })
        .eq('user_id', userId)

      if (error) throw error

      // Refresh users list
      fetchUsers()
    } catch (err) {
      console.error('Error updating user role:', err)
    }
  }

  // Delete user (only removes from user_roles, actual user deletion requires admin API)
  const deleteUser = async (userId) => {
    if (!supabase || !confirm('Are you sure you want to remove this user?')) return

    try {
      // Delete user's jobs first
      await supabase
        .from('jobs')
        .delete()
        .eq('user_id', userId)

      // Delete from user_roles
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)

      if (error) throw error

      // Refresh data
      fetchUsers()
      fetchAllJobs()
    } catch (err) {
      console.error('Error deleting user:', err)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      await Promise.all([fetchUsers(), fetchAllJobs()])
      setIsLoading(false)
    }
    loadData()
  }, [])

  // Filter users based on search
  const filteredUsers = users.filter(user =>
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Get jobs for selected user
  const userJobs = selectedUser
    ? allJobs.filter(job => job.user_id === selectedUser.user_id)
    : allJobs

  // Stats
  const stats = {
    totalUsers: users.length,
    superAdmins: users.filter(u => u.role === 'super_admin').length,
    regularUsers: users.filter(u => u.role === 'user').length,
    totalJobs: allJobs.length,
    appliedJobs: allJobs.filter(j => j.status === 'applied').length,
    interviews: allJobs.filter(j => j.status === 'interview').length,
  }

  if (!isSuperAdmin) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 transition-colors ${
        isDark ? 'bg-dark-900' : 'bg-light-100'
      }`}>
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
      <div className={`min-h-screen flex items-center justify-center transition-colors ${
        isDark ? 'bg-dark-900' : 'bg-light-100'
      }`}>
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Loading admin dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl lg:text-2xl font-semibold flex items-center gap-2 ${
            isDark ? 'text-white' : 'text-gray-900'
          }`}>
            <span className="w-8 h-8 bg-neon-purple/10 rounded-lg flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-neon-purple">
                <path d="M12 4.354a4 4 0 1 1 0 5.292M15 21H3v-1a6 6 0 0 1 12 0v1zm0 0h6v-1a6 6 0 0 0-9-5.197M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z"/>
              </svg>
            </span>
            Admin Dashboard
          </h1>
          <p className="text-gray-500 text-sm mt-1">Manage users and view all jobs</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-neon-purple/10 border border-neon-purple/20 rounded-lg text-neon-purple text-xs font-medium">
            Super Admin
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Total Users" value={stats.totalUsers} icon="users" color="cyan" isDark={isDark} />
        <StatCard title="Super Admins" value={stats.superAdmins} icon="shield" color="purple" isDark={isDark} />
        <StatCard title="Total Jobs" value={stats.totalJobs} icon="briefcase" color="orange" isDark={isDark} />
        <StatCard title="Interviews" value={stats.interviews} icon="calendar" color="green" isDark={isDark} />
      </div>

      {/* Tabs */}
      <div className={`flex gap-2 border-b pb-3 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'users'
              ? isDark ? 'bg-white/10 text-white' : 'bg-black/10 text-gray-900'
              : isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-gray-500 hover:text-gray-900 hover:bg-black/5'
          }`}
        >
          Users ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('jobs')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'jobs'
              ? isDark ? 'bg-white/10 text-white' : 'bg-black/10 text-gray-900'
              : isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-gray-500 hover:text-gray-900 hover:bg-black/5'
          }`}
        >
          All Jobs ({allJobs.length})
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/>
          <path d="M21 21l-4.35-4.35"/>
        </svg>
        <input
          type="text"
          placeholder={activeTab === 'users' ? 'Search users by email...' : 'Search jobs...'}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={`w-full pl-10 pr-4 py-2.5 border rounded-lg placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none text-sm transition-colors ${
            isDark
              ? 'bg-white/5 border-white/10 text-white'
              : 'bg-gray-50 border-gray-200 text-gray-900'
          }`}
        />
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className={`rounded-xl border overflow-hidden transition-colors ${
          isDark
            ? 'bg-white/[0.02] border-white/5'
            : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                  <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>User</th>
                  <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Role</th>
                  <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Jobs</th>
                  <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Joined</th>
                  <th className={`text-right px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-white/5' : 'divide-black/5'}`}>
                {filteredUsers.map((user) => {
                  const jobCount = allJobs.filter(j => j.user_id === user.user_id).length
                  return (
                    <motion.tr
                      key={user.user_id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-gray-50'}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border flex items-center justify-center text-sm font-medium ${
                            isDark ? 'border-white/10 text-white' : 'border-black/10 text-gray-900'
                          }`}>
                            {user.email?.[0]?.toUpperCase() || '?'}
                          </div>
                          <div>
                            <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.email}</p>
                            <p className="text-xs text-gray-500">{user.user_id?.slice(0, 8)}...</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                          user.role === 'super_admin'
                            ? 'bg-neon-purple/10 text-neon-purple'
                            : 'bg-neon-cyan/10 text-neon-cyan'
                        }`}>
                          {user.role === 'super_admin' ? 'Super Admin' : 'User'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => {
                            setSelectedUser(user)
                            setActiveTab('jobs')
                          }}
                          className="text-sm text-neon-cyan hover:underline"
                        >
                          {jobCount} jobs
                        </button>
                      </td>
                      <td className={`px-4 py-3 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <select
                            value={user.role}
                            onChange={(e) => updateUserRole(user.user_id, e.target.value)}
                            className={`border rounded-md px-2 py-1 text-xs focus:outline-none ${
                              isDark
                                ? 'bg-white/5 border-white/10 text-white'
                                : 'bg-gray-50 border-gray-200 text-gray-900'
                            }`}
                          >
                            <option value="user">User</option>
                            <option value="super_admin">Super Admin</option>
                          </select>
                          {user.email !== 'bazedmmii@gmail.com' && (
                            <button
                              onClick={() => deleteUser(user.user_id)}
                              className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-md transition-colors"
                              title="Delete user"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M3 6h18"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
                                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {filteredUsers.length === 0 && (
            <div className="p-8 text-center text-gray-500 text-sm">
              No users found
            </div>
          )}
        </div>
      )}

      {/* Jobs Tab */}
      {activeTab === 'jobs' && (
        <div>
          {selectedUser && (
            <div className={`mb-4 p-3 rounded-lg flex items-center justify-between ${
              isDark
                ? 'bg-neon-cyan/5 border border-neon-cyan/20'
                : 'bg-cyan-50 border border-cyan-200'
            }`}>
              <p className="text-sm text-neon-cyan">
                Showing jobs for: <span className="font-medium">{selectedUser.email}</span>
              </p>
              <button
                onClick={() => setSelectedUser(null)}
                className={`text-xs ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Show all jobs
              </button>
            </div>
          )}

          <div className={`rounded-xl border overflow-hidden transition-colors ${
            isDark
              ? 'bg-white/[0.02] border-white/5'
              : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={`border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                    <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Job</th>
                    <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>User</th>
                    <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Status</th>
                    <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Match</th>
                    <th className={`text-left px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Date</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-white/5' : 'divide-black/5'}`}>
                  {userJobs
                    .filter(job =>
                      job.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      job.company?.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .map((job) => {
                      const jobUser = users.find(u => u.user_id === job.user_id)
                      return (
                        <motion.tr
                          key={job.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className={isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-gray-50'}
                        >
                          <td className="px-4 py-3">
                            <div>
                              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{job.title}</p>
                              <p className="text-xs text-gray-500">{job.company}</p>
                            </div>
                          </td>
                          <td className={`px-4 py-3 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {jobUser?.email || 'Unknown'}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-md text-xs font-medium capitalize ${
                              job.status === 'saved' ? 'bg-blue-500/10 text-blue-400' :
                              job.status === 'applied' ? 'bg-yellow-500/10 text-yellow-400' :
                              job.status === 'interview' ? 'bg-purple-500/10 text-purple-400' :
                              job.status === 'offer' ? 'bg-green-500/10 text-green-400' :
                              'bg-red-500/10 text-red-400'
                            }`}>
                              {job.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className={`w-16 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                                <div
                                  className="h-full bg-neon-cyan rounded-full"
                                  style={{ width: `${job.match_score || 0}%` }}
                                />
                              </div>
                              <span className="text-xs text-gray-400">{job.match_score || 0}%</span>
                            </div>
                          </td>
                          <td className={`px-4 py-3 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {job.created_at ? new Date(job.created_at).toLocaleDateString() : 'N/A'}
                          </td>
                        </motion.tr>
                      )
                    })}
                </tbody>
              </table>
            </div>
            {userJobs.length === 0 && (
              <div className="p-8 text-center text-gray-500 text-sm">
                No jobs found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// Stat Card Component
const StatCard = ({ title, value, icon, color, isDark }) => {
  const colors = {
    cyan: 'from-neon-cyan/10 to-neon-cyan/5 text-neon-cyan border-neon-cyan/20',
    purple: 'from-neon-purple/10 to-neon-purple/5 text-neon-purple border-neon-purple/20',
    orange: 'from-orange-500/10 to-orange-500/5 text-orange-400 border-orange-500/20',
    green: 'from-green-500/10 to-green-500/5 text-green-400 border-green-500/20',
  }

  const icons = {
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
    calendar: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="4" width="18" height="18" rx="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
    ),
  }

  return (
    <div className={`p-4 rounded-xl bg-gradient-to-br ${colors[color]} border backdrop-blur-sm`}>
      <div className="flex items-center justify-between mb-2">
        <span className="opacity-80">{icons[icon]}</span>
      </div>
      <p className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</p>
      <p className="text-xs text-gray-400 mt-1">{title}</p>
    </div>
  )
}

export default AdminDashboard
