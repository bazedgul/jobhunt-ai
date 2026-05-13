import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { Icons } from '../common/Icons'

function MobileHeader({ isMobileMenuOpen, setIsMobileMenuOpen }) {
  const { isDark, toggleTheme } = useTheme()
  const { signOut } = useAuth()

  return (
    <div className={`lg:hidden fixed top-0 left-0 right-0 z-50 backdrop-blur-xl border-b px-4 py-3 transition-colors ${
      isDark
        ? 'bg-dark-800/80 border-white/5'
        : 'bg-white/80 border-black/5'
    }`}>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">
          <span className={isDark ? 'text-white' : 'text-gray-900'}>JobHunt</span>
          <span className="text-neon-cyan">AI</span>
        </h1>
        <div className="flex items-center gap-2">
          {/* Mobile Theme Toggle */}
          <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg transition-colors ${
              isDark
                ? 'text-gray-400 hover:text-white hover:bg-white/10'
                : 'text-gray-500 hover:text-gray-900 hover:bg-black/10'
            }`}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? Icons.sun : Icons.moon}
          </button>
          <button
            onClick={signOut}
            className={`p-2 rounded-lg transition-colors ${
              isDark
                ? 'text-gray-400 hover:text-white hover:bg-white/10'
                : 'text-gray-500 hover:text-gray-900 hover:bg-black/10'
            }`}
            title="Sign Out"
          >
            {Icons.logout}
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`p-2 transition-colors ${
              isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {isMobileMenuOpen ? Icons.close : Icons.menu}
          </button>
        </div>
      </div>
    </div>
  )
}

export default MobileHeader
