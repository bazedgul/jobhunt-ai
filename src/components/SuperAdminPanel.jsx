import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { supabase } from '../lib/supabase'

const Icons = {
  users: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  activity: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
    </svg>
  ),
  refresh: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  crown: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>
    </svg>
  ),
  zap: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

function SuperAdminPanel() {
  const { isDark } = useTheme()
  const [activeTab, setActiveTab] = useState('overview')
  const [users, setUsers] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [showUserModal, setShowUserModal] = useState(false)

  // Stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    freeUsers: 0,
    proUsers: 0,
    masterUsers: 0,
    trialUsers: 0,
    revenue: 0,
  })

  // Load data
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      // Load users from auth.users (requires admin access)
      const { data: usersData, error: usersError } = await supabase
        .from('user_subscriptions')
        .select('*')
        .order('created_at', { ascending: false })

      if (usersData) {
        setSubscriptions(usersData)

        // Calculate stats
        const free = usersData.filter(u => u.plan === 'free').length
        const pro = usersData.filter(u => u.plan === 'pro').length
        const master = usersData.filter(u => u.plan === 'master').length
        const trial = usersData.filter(u => u.status === 'trial').length

        setStats({
          totalUsers: usersData.length,
          freeUsers: free,
          proUsers: pro,
          masterUsers: master,
          trialUsers: trial,
          revenue: (pro * 9) + (master * 19), // Simplified monthly revenue
        })
      }

      // Load activity logs
      const { data: logsData } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)

      if (logsData) {
        setLogs(logsData)
      }

    } catch (error) {
      console.error('Error loading admin data:', error)
    }
    setLoading(false)
  }

  // Update user subscription
  const updateSubscription = async (userId, plan, status = 'active') => {
    try {
      // Find user email from existing subscriptions
      const userSub = subscriptions.find(s => s.user_id === userId)
      const email = userSub?.email || selectedUser?.email

      if (!email) {
        alert('Error: User email not found')
        return
      }

      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          plan,
          status,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)

      if (error) throw error

      // Log activity
      await supabase.from('activity_logs').insert({
        user_id: userId,
        user_email: email,
        action: 'subscription_updated',
        details: { plan, status, updated_by: 'admin' }
      })

      // Reload data
      loadData()
      setShowUserModal(false)
    } catch (error) {
      console.error('Error updating subscription:', error)
      alert('Error updating subscription')
    }
  }

  // Filter subscriptions
  const filteredSubscriptions = subscriptions.filter(sub =>
    sub.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sub.user_id?.includes(searchQuery)
  )

  // Format date
  const formatDate = (date) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Get plan badge
  const getPlanBadge = (plan) => {
    switch (plan) {
      case 'master':
        return <span className="px-2 py-1 rounded-full text-xs bg-purple-500/20 text-purple-400 flex items-center gap-1">{Icons.crown} Master</span>
      case 'pro':
        return <span className="px-2 py-1 rounded-full text-xs bg-cyan-500/20 text-cyan-400 flex items-center gap-1">{Icons.zap} Pro</span>
      default:
        return <span className="px-2 py-1 rounded-full text-xs bg-gray-500/20 text-gray-400">Free</span>
    }
  }

  // Get status badge
  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <span className="px-2 py-1 rounded-full text-xs bg-green-500/20 text-green-400">Active</span>
      case 'trial':
        return <span className="px-2 py-1 rounded-full text-xs bg-yellow-500/20 text-yellow-400">Trial</span>
      case 'expired':
        return <span className="px-2 py-1 rounded-full text-xs bg-red-500/20 text-red-400">Expired</span>
      case 'cancelled':
        return <span className="px-2 py-1 rounded-full text-xs bg-gray-500/20 text-gray-400">Cancelled</span>
      default:
        return <span className="px-2 py-1 rounded-full text-xs bg-gray-500/20 text-gray-400">{status}</span>
    }
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Icons.activity },
    { id: 'users', label: 'Users', icon: Icons.users },
    { id: 'logs', label: 'Activity Logs', icon: Icons.activity },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Super Admin Panel
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Manage users, subscriptions, and monitor activity
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className={`p-2 rounded-lg transition-colors ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
          }`}
        >
          <span className={loading ? 'animate-spin inline-block' : ''}>{Icons.refresh}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className={`flex gap-2 p-1 rounded-xl ${isDark ? 'bg-white/5' : 'bg-black/5'}`}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? isDark
                  ? 'bg-white/10 text-white'
                  : 'bg-white text-gray-900 shadow'
                : isDark
                  ? 'text-gray-400 hover:text-white'
                  : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">{Icons.users}</div>
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Total Users</span>
              </div>
              <div className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {stats.totalUsers}
              </div>
            </div>

            <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">{Icons.zap}</div>
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Pro Users</span>
              </div>
              <div className={`text-3xl font-bold text-cyan-400`}>
                {stats.proUsers}
              </div>
            </div>

            <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">{Icons.crown}</div>
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Master Users</span>
              </div>
              <div className={`text-3xl font-bold text-purple-400`}>
                {stats.masterUsers}
              </div>
            </div>

            <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-green-500/20 text-green-400">{Icons.dollar}</div>
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Monthly Revenue</span>
              </div>
              <div className={`text-3xl font-bold text-green-400`}>
                ${stats.revenue}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
            <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                onClick={() => setActiveTab('users')}
                className="p-3 rounded-lg bg-cyan-500/10 text-cyan-400 text-sm font-medium hover:bg-cyan-500/20 transition-colors"
              >
                Manage Users
              </button>
              <button
                onClick={() => setActiveTab('logs')}
                className="p-3 rounded-lg bg-purple-500/10 text-purple-400 text-sm font-medium hover:bg-purple-500/20 transition-colors"
              >
                View Logs
              </button>
              <a
                href="https://app.lemonsqueezy.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-lg bg-yellow-500/10 text-yellow-400 text-sm font-medium hover:bg-yellow-500/20 transition-colors text-center"
              >
                LemonSqueezy Dashboard
              </a>
              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-lg bg-green-500/10 text-green-400 text-sm font-medium hover:bg-green-500/20 transition-colors text-center"
              >
                Supabase Dashboard
              </a>
            </div>
          </div>

          {/* Recent Activity */}
          <div className={`p-5 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
            <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Recent Activity
            </h3>
            <div className="space-y-3">
              {logs.slice(0, 5).map(log => (
                <div
                  key={log.id}
                  className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      log.action === 'subscription_updated' ? 'bg-green-400' :
                      log.action === 'signup' ? 'bg-blue-400' :
                      log.action === 'login' ? 'bg-cyan-400' : 'bg-gray-400'
                    }`} />
                    <div>
                      <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {log.user_email || 'Unknown'} - {log.action.replace('_', ' ')}
                      </p>
                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {formatDate(log.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {logs.length === 0 && (
                <p className={`text-sm text-center py-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  No activity logs yet
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Search */}
          <div className={`flex items-center gap-3 p-3 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
            {Icons.search}
            <input
              type="text"
              placeholder="Search by email or user ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`flex-1 bg-transparent outline-none text-sm ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}`}
            />
          </div>

          {/* Users Table */}
          <div className={`rounded-xl border overflow-x-auto ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className={isDark ? 'bg-white/5' : 'bg-gray-50'}>
                  <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    User
                  </th>
                  <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Plan
                  </th>
                  <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Status
                  </th>
                  <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Created
                  </th>
                  <th className={`px-4 py-3 text-right text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredSubscriptions.map(sub => (
                  <tr key={sub.id} className={`${isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'} transition-colors`}>
                    <td className="px-4 py-4">
                      <div>
                        <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {sub.email || 'No email'}
                        </p>
                        <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          {sub.user_id?.slice(0, 8)}...
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {getPlanBadge(sub.plan)}
                    </td>
                    <td className="px-4 py-4">
                      {getStatusBadge(sub.status)}
                    </td>
                    <td className="px-4 py-4">
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {formatDate(sub.created_at)}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedUser(sub)
                          setShowUserModal(true)
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 transition-colors"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredSubscriptions.length === 0 && (
              <div className="p-8 text-center">
                <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {searchQuery ? 'No users found matching your search' : 'No users yet'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-black/10'}`}>
          <div className="divide-y divide-white/5">
            {logs.map(log => (
              <div
                key={log.id}
                className={`p-4 ${isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'} transition-colors`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      log.action === 'subscription_updated' ? 'bg-green-400' :
                      log.action === 'signup' ? 'bg-blue-400' :
                      log.action === 'login' ? 'bg-cyan-400' :
                      log.action === 'feature_used' ? 'bg-purple-400' : 'bg-gray-400'
                    }`} />
                    <div>
                      <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <span className="font-medium">{log.user_email || 'Unknown'}</span>
                        {' - '}
                        <span className="capitalize">{log.action.replace(/_/g, ' ')}</span>
                      </p>
                      {log.details && (
                        <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          {JSON.stringify(log.details)}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    {formatDate(log.created_at)}
                  </span>
                </div>
              </div>
            ))}

            {logs.length === 0 && (
              <div className="p-8 text-center">
                <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  No activity logs yet
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* User Management Modal */}
      <AnimatePresence>
        {showUserModal && selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowUserModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative w-full max-w-md rounded-2xl border p-6 ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Manage User
              </h3>

              <div className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {selectedUser.email}
                </p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Current: {selectedUser.plan} ({selectedUser.status})
                </p>
              </div>

              <div className="space-y-3 mb-6">
                <p className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Change Plan:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => updateSubscription(selectedUser.user_id, 'free', 'active')}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                      selectedUser.plan === 'free'
                        ? 'border-gray-500 bg-gray-500/20 text-gray-300'
                        : isDark
                          ? 'border-white/10 hover:border-gray-500 hover:bg-gray-500/10'
                          : 'border-black/10 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    Free
                  </button>
                  <button
                    onClick={() => updateSubscription(selectedUser.user_id, 'pro', 'active')}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                      selectedUser.plan === 'pro'
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-400'
                        : isDark
                          ? 'border-white/10 hover:border-cyan-500 hover:bg-cyan-500/10'
                          : 'border-black/10 hover:border-cyan-300 hover:bg-cyan-50'
                    }`}
                  >
                    Pro
                  </button>
                  <button
                    onClick={() => updateSubscription(selectedUser.user_id, 'master', 'active')}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                      selectedUser.plan === 'master'
                        ? 'border-purple-500 bg-purple-500/20 text-purple-400'
                        : isDark
                          ? 'border-white/10 hover:border-purple-500 hover:bg-purple-500/10'
                          : 'border-black/10 hover:border-purple-300 hover:bg-purple-50'
                    }`}
                  >
                    Master
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowUserModal(false)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default SuperAdminPanel
