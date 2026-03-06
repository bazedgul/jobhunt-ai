import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { supabase } from '../lib/supabase'

// Icons
const Icons = {
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/>
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  user: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  shield: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  close: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

const UserManagement = () => {
  const { isDark } = useTheme()
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Fetch users
  const fetchUsers = async () => {
    setIsLoading(true)
    setError('')
    try {
      const { data, error: fetchError } = await supabase
        .from('user_roles')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) {
        console.error('Fetch users error:', fetchError)
        setError(`Failed to load users: ${fetchError.message}`)
        setUsers([])
      } else {
        console.log('Fetched users:', data)
        setUsers(data || [])
      }
    } catch (err) {
      console.error('Error fetching users:', err)
      setError('Failed to load users')
    }
    setIsLoading(false)
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  // Change user role
  const handleRoleChange = async (userId, newRole) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .update({ role: newRole })
        .eq('user_id', userId)

      if (error) throw error

      setUsers(users.map(u =>
        u.user_id === userId ? { ...u, role: newRole } : u
      ))
      setSuccess('Role updated successfully')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError('Failed to update role')
      setTimeout(() => setError(''), 3000)
    }
  }

  // Delete user
  const handleDeleteUser = async (userId, email) => {
    if (email === 'bazedmmii@gmail.com') {
      setError('Cannot delete super admin')
      setTimeout(() => setError(''), 3000)
      return
    }

    if (!window.confirm(`Delete user ${email}? This cannot be undone.`)) return

    try {
      // Delete from user_roles
      await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)

      // Note: Deleting from auth.users requires admin API or Supabase dashboard
      setUsers(users.filter(u => u.user_id !== userId))
      setSuccess('User removed successfully')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError('Failed to delete user')
      setTimeout(() => setError(''), 3000)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            User Management
          </h2>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Create and manage user accounts
          </p>
        </div>
        <motion.button
          onClick={() => setShowCreateModal(true)}
          whileTap={{ scale: 0.98 }}
          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
            isDark
              ? 'bg-white text-dark-900'
              : 'bg-gray-900 text-white'
          }`}
        >
          {Icons.plus}
          Create User
        </motion.button>
      </div>

      {/* Messages */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm"
          >
            {error}
          </motion.div>
        )}
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm"
          >
            {success}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Users List */}
      <div className={`rounded-xl border ${isDark ? 'border-white/5' : 'border-black/5'}`}>
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center">
            <div className={`w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center ${
              isDark ? 'bg-white/5' : 'bg-black/5'
            }`}>
              {Icons.user}
            </div>
            <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>No users yet</p>
            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Create a user account to get started
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {users.map((user) => (
              <div
                key={user.id}
                className={`p-4 flex items-center justify-between ${
                  isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-black/[0.02]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-medium ${
                    isDark
                      ? 'bg-white/5 text-gray-400'
                      : 'bg-gray-100 text-gray-500'
                  }`}>
                    {user.email?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {user.email}
                    </p>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      Created {new Date(user.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Role Badge/Selector */}
                  <select
                    value={user.role}
                    onChange={(e) => handleRoleChange(user.user_id, e.target.value)}
                    disabled={user.email === 'bazedmmii@gmail.com'}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border focus:outline-none ${
                      user.role === 'super_admin'
                        ? 'bg-neon-purple/10 border-neon-purple/20 text-neon-purple'
                        : isDark
                          ? 'bg-white/5 border-white/10 text-gray-300'
                          : 'bg-gray-100 border-gray-200 text-gray-600'
                    } ${user.email === 'bazedmmii@gmail.com' ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                  >
                    <option value="user">User</option>
                    <option value="super_admin">Super Admin</option>
                  </select>

                  {/* Delete Button */}
                  {user.email !== 'bazedmmii@gmail.com' && (
                    <motion.button
                      onClick={() => handleDeleteUser(user.user_id, user.email)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                      title="Delete user"
                    >
                      {Icons.trash}
                    </motion.button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create User Modal */}
      <CreateUserModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          fetchUsers()
          setSuccess('User created successfully')
          setTimeout(() => setSuccess(''), 3000)
        }}
      />
    </div>
  )
}

// Create User Modal
const CreateUserModal = ({ isOpen, onClose, onSuccess }) => {
  const { isDark } = useTheme()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('user')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    if (!email || !password || !fullName) {
      setError('All fields are required')
      setIsLoading(false)
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      setIsLoading(false)
      return
    }

    try {
      // Create user via Supabase Auth
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName }
        }
      })

      if (signUpError) throw signUpError

      if (data.user) {
        // Add to user_roles
        await supabase.from('user_roles').insert({
          user_id: data.user.id,
          email: email,
          role: role
        })

        onSuccess()
        onClose()
        setEmail('')
        setPassword('')
        setFullName('')
        setRole('user')
      }
    } catch (err) {
      setError(err.message || 'Failed to create user')
    }

    setIsLoading(false)
  }

  const inputClass = isDark
    ? 'w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white text-sm placeholder-gray-500 focus:border-white/20 focus:outline-none'
    : 'w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 text-sm placeholder-gray-400 focus:border-gray-300 focus:outline-none'

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className={`fixed inset-0 backdrop-blur-sm z-[100] ${
          isDark ? 'bg-dark-900/80' : 'bg-black/20'
        }`}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-[101] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div className={`rounded-xl border transition-colors ${
            isDark
              ? 'bg-dark-800 border-white/10'
              : 'bg-white border-gray-200 shadow-xl'
          }`}>
            {/* Header */}
            <div className={`flex items-center justify-between p-4 border-b ${
              isDark ? 'border-white/5' : 'border-gray-100'
            }`}>
              <div>
                <h2 className={`text-base font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Create New User
                </h2>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  Add a new user account
                </p>
              </div>
              <button
                onClick={onClose}
                className={`p-1.5 rounded-lg transition-colors ${
                  isDark
                    ? 'hover:bg-white/5 text-gray-400 hover:text-white'
                    : 'hover:bg-gray-100 text-gray-400 hover:text-gray-600'
                }`}
              >
                {Icons.close}
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="John Doe"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1.5">Email *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1.5">Password *</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1.5">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={inputClass}
                >
                  <option value="user">User</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className={`flex-1 py-2.5 border rounded-lg transition-colors text-sm ${
                    isDark
                      ? 'border-white/10 text-gray-400 hover:bg-white/5'
                      : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileTap={{ scale: 0.98 }}
                  className={`flex-1 py-2.5 rounded-lg font-medium disabled:opacity-50 text-sm flex items-center justify-center gap-2 ${
                    isDark
                      ? 'bg-white text-dark-900'
                      : 'bg-gray-900 text-white'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create User'
                  )}
                </motion.button>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </>
  )
}

export default UserManagement
