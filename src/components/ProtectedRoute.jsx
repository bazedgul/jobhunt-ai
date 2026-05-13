import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { user, isSuperAdmin, loading } = useAuth()
  const { isDark } = useTheme()

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors ${
        isDark ? 'bg-dark-900' : 'bg-light-100'
      }`}>
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  // Not authenticated - return null (parent handles showing login)
  if (!user) {
    return null
  }

  // Requires admin but user is not admin
  if (requireAdmin && !isSuperAdmin) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 transition-colors ${
        isDark ? 'bg-dark-900' : 'bg-light-100'
      }`}>
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Access Denied
          </h2>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            You don't have permission to access this page. This area is restricted to administrators only.
          </p>
        </div>
      </div>
    )
  }

  return children
}

export default ProtectedRoute
