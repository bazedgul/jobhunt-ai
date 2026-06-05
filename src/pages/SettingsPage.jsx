import { useState } from 'react'
import { useTheme } from '../context/ThemeContext'
import SettingsSection from '../components/common/SettingsSection'
import TwoFactorSetup from '../components/TwoFactorSetup'
import ProfileSettings from '../components/ProfileSettings'
import GmailSettings from '../components/gmail/GmailSettings'
import { authApi } from '../lib/supabase'

function SettingsPage({
  user,
  isSuperAdmin,
  onClearData,
  onSync,
  onExportCSV,
  onSignOut,
  jobsCount,
  onEmailTemplates,
  onBlacklist,
  onWeeklyReport,
  blacklistCount
}) {
  const { isDark, toggleTheme, scheduleSettings, updateSchedule } = useTheme()
  const [show2FAModal, setShow2FAModal] = useState(false)
  const [activeSection, setActiveSection] = useState('profile') // 'profile' or 'app'

  // Extension password state
  const [extensionPassword, setExtensionPassword] = useState('')
  const [extensionPasswordConfirm, setExtensionPasswordConfirm] = useState('')
  const [showExtensionPassword, setShowExtensionPassword] = useState(false)
  const [savingExtensionPassword, setSavingExtensionPassword] = useState(false)
  const [extensionPasswordError, setExtensionPasswordError] = useState('')
  const [extensionPasswordSuccess, setExtensionPasswordSuccess] = useState(false)

  // Set extension password handler
  const handleSetExtensionPassword = async () => {
    setExtensionPasswordError('')
    setExtensionPasswordSuccess(false)

    if (!extensionPassword) {
      setExtensionPasswordError('Password is required')
      return
    }

    if (extensionPassword.length < 6) {
      setExtensionPasswordError('Password must be at least 6 characters')
      return
    }

    if (extensionPassword !== extensionPasswordConfirm) {
      setExtensionPasswordError('Passwords do not match')
      return
    }

    setSavingExtensionPassword(true)

    try {
      const { error } = await authApi.updatePassword(extensionPassword)

      if (error) {
        // Handle MFA/2FA required error
        if (error.message?.includes('AAL2') || error.message?.includes('MFA')) {
          setExtensionPasswordError('2FA is enabled. Please disable 2FA temporarily in Security settings, set your extension password, then re-enable 2FA.')
        } else {
          setExtensionPasswordError(error.message || 'Failed to set password')
        }
      } else {
        setExtensionPasswordSuccess(true)
        setExtensionPassword('')
        setExtensionPasswordConfirm('')
        setTimeout(() => setExtensionPasswordSuccess(false), 5000)
      }
    } catch (err) {
      const errMsg = err?.message || ''
      if (errMsg.includes('AAL2') || errMsg.includes('MFA')) {
        setExtensionPasswordError('2FA is enabled. Please disable 2FA temporarily in Security settings, set your extension password, then re-enable 2FA.')
      } else {
        setExtensionPasswordError('Failed to set password. Please try again.')
      }
    } finally {
      setSavingExtensionPassword(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Section Tabs */}
      <div className={`flex gap-2 p-1 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
        <button
          onClick={() => setActiveSection('profile')}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
            activeSection === 'profile'
              ? isDark
                ? 'bg-neon-cyan/10 text-neon-cyan'
                : 'bg-white text-cyan-600 shadow-sm'
              : isDark
                ? 'text-gray-400 hover:text-white'
                : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          Profile & Preferences
        </button>
        <button
          onClick={() => setActiveSection('app')}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
            activeSection === 'app'
              ? isDark
                ? 'bg-neon-cyan/10 text-neon-cyan'
                : 'bg-white text-cyan-600 shadow-sm'
              : isDark
                ? 'text-gray-400 hover:text-white'
                : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          App Settings
        </button>
      </div>

      {/* Profile Settings Tab */}
      {activeSection === 'profile' && <ProfileSettings />}

      {/* App Settings Tab */}
      {activeSection === 'app' && (
        <div className="space-y-4">
          {/* 2FA Modal */}
          <TwoFactorSetup isOpen={show2FAModal} onClose={() => setShow2FAModal(false)} />

          {/* Account Info */}
          <SettingsSection title="Account" icon="👤">
            <div className="space-y-3 pt-3">
              <div className="flex items-center gap-4">
                <div className={`w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-semibold ${
                  isDark ? 'bg-neon-cyan/10 text-neon-cyan' : 'bg-cyan-50 text-cyan-600'
                }`}>
                  {user?.email?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="flex-1">
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {user?.user_metadata?.full_name || 'User'}
                  </p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {user?.email}
                  </p>
                  {isSuperAdmin && (
                    <span className="inline-block mt-1 px-2 py-0.5 bg-neon-purple/10 text-neon-purple text-xs rounded-md font-medium">
                      Super Admin
                    </span>
                  )}
                </div>
              </div>
            </div>
          </SettingsSection>

          {/* Security Section */}
          <SettingsSection title="Security" icon="🔒">
            <div className="pt-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Two-Factor Authentication
                  </p>
                  <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                    Add extra security with Google Authenticator
                  </p>
                </div>
                <button
                  onClick={() => setShow2FAModal(true)}
                  className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                    isDark
                      ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                      : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
                  }`}
                >
                  Setup
                </button>
              </div>
              <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Protect your account by requiring a verification code in addition to your password when signing in.
                </p>
              </div>
            </div>
          </SettingsSection>

          {/* Chrome Extension Login */}
          <SettingsSection title="Chrome Extension Login" icon="🧩">
            <div className="pt-3 space-y-4">
              {/* Info Box */}
              <div className={`p-3 rounded-lg ${isDark ? 'bg-neon-cyan/10 border border-neon-cyan/20' : 'bg-cyan-50 border border-cyan-200'}`}>
                <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  <strong>Google OAuth Users:</strong> If you signed up with Google, set a password here to login to the Chrome extension.
                  Use your email (<strong>{user?.email}</strong>) and this password.
                </p>
              </div>

              {/* Success Message */}
              {extensionPasswordSuccess && (
                <div className={`p-3 rounded-lg flex items-center gap-2 ${isDark ? 'bg-green-500/10 border border-green-500/20' : 'bg-green-50 border border-green-200'}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-500">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                  <p className={`text-sm ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                    Password set successfully! You can now login to the extension.
                  </p>
                </div>
              )}

              {/* Password Input */}
              <div>
                <label className={`block text-sm mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  New Extension Password
                </label>
                <div className="relative">
                  <input
                    type={showExtensionPassword ? 'text' : 'password'}
                    value={extensionPassword}
                    onChange={(e) => {
                      setExtensionPassword(e.target.value)
                      setExtensionPasswordError('')
                    }}
                    placeholder="Enter password (min 6 characters)"
                    className={`w-full px-3 py-2 pr-10 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                      extensionPasswordError ? 'border-red-500' : ''
                    } ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowExtensionPassword(!showExtensionPassword)}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded ${
                      isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-200 text-gray-500'
                    }`}
                  >
                    {showExtensionPassword ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className={`block text-sm mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Confirm Password
                </label>
                <input
                  type={showExtensionPassword ? 'text' : 'password'}
                  value={extensionPasswordConfirm}
                  onChange={(e) => {
                    setExtensionPasswordConfirm(e.target.value)
                    setExtensionPasswordError('')
                  }}
                  placeholder="Confirm password"
                  className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                    extensionPasswordError ? 'border-red-500' : ''
                  } ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                      : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                  }`}
                />
              </div>

              {/* Error Message */}
              {extensionPasswordError && (
                <p className="text-red-500 text-sm flex items-center gap-1">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  {extensionPasswordError}
                </p>
              )}

              {/* Submit Button */}
              <button
                onClick={handleSetExtensionPassword}
                disabled={savingExtensionPassword || !extensionPassword}
                className="w-full py-2.5 bg-neon-cyan text-dark-900 rounded-lg font-medium disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingExtensionPassword ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-spin">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                )}
                {savingExtensionPassword ? 'Setting Password...' : 'Set Extension Password'}
              </button>

              {/* Help Text */}
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                This password is only for the Chrome extension login. If you signed up with email/password, you can use your existing password.
              </p>
            </div>
          </SettingsSection>

          {/* Gmail Integration Section */}
          <SettingsSection title="Gmail Integration" icon="📧">
            <div className="pt-3">
              <GmailSettings />
            </div>
          </SettingsSection>

          {/* Appearance Section */}
          <SettingsSection title="Appearance" icon="🎨">
            <div className="pt-3 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Dark Mode</p>
                  <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Toggle dark/light theme</p>
                </div>
                <button
                  onClick={toggleTheme}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    isDark ? 'bg-neon-cyan' : 'bg-gray-300'
                  }`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                    isDark ? 'translate-x-7' : 'translate-x-1'
                  }`} />
                </button>
              </div>

              {/* Auto Theme Schedule */}
              <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Auto Schedule</p>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Switch theme based on time</p>
                  </div>
                  <button
                    onClick={() => updateSchedule({ enabled: !scheduleSettings.enabled })}
                    className={`relative w-10 h-5 rounded-full transition-colors ${
                      scheduleSettings.enabled ? 'bg-neon-cyan' : isDark ? 'bg-white/20' : 'bg-gray-300'
                    }`}
                  >
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                      scheduleSettings.enabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`} />
                  </button>
                </div>
                {scheduleSettings.enabled && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Light Mode From</label>
                      <input
                        type="time"
                        value={scheduleSettings.lightStart}
                        onChange={(e) => updateSchedule({ lightStart: e.target.value })}
                        className={`w-full mt-1 px-2 py-1.5 rounded text-sm ${
                          isDark ? 'bg-white/5 text-white border-white/10' : 'bg-white text-gray-900 border-gray-200'
                        } border`}
                      />
                    </div>
                    <div>
                      <label className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Dark Mode From</label>
                      <input
                        type="time"
                        value={scheduleSettings.darkStart}
                        onChange={(e) => updateSchedule({ darkStart: e.target.value })}
                        className={`w-full mt-1 px-2 py-1.5 rounded text-sm ${
                          isDark ? 'bg-white/5 text-white border-white/10' : 'bg-white text-gray-900 border-gray-200'
                        } border`}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </SettingsSection>

          {/* Tools Section */}
          <SettingsSection title="Tools & Resources" icon="🛠️">
            <div className="grid grid-cols-2 gap-2 pt-3">
              <button
                onClick={onEmailTemplates}
                className={`p-3 rounded-lg text-left transition-colors ${
                  isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <span className="text-lg mb-1 block">📧</span>
                <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Email Templates</span>
                <span className={`text-[10px] block ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Professional templates</span>
              </button>
              <button
                onClick={onWeeklyReport}
                className={`p-3 rounded-lg text-left transition-colors ${
                  isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <span className="text-lg mb-1 block">📊</span>
                <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Weekly Report</span>
                <span className={`text-[10px] block ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Download progress</span>
              </button>
              <button
                onClick={onBlacklist}
                className={`p-3 rounded-lg text-left transition-colors ${
                  isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <span className="text-lg mb-1 block">🚫</span>
                <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Blacklist {blacklistCount > 0 && <span className="text-red-400">({blacklistCount})</span>}
                </span>
                <span className={`text-[10px] block ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Block companies</span>
              </button>
              <button
                onClick={onExportCSV}
                disabled={jobsCount === 0}
                className={`p-3 rounded-lg text-left transition-colors disabled:opacity-50 ${
                  isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <span className="text-lg mb-1 block">📥</span>
                <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Export CSV</span>
                <span className={`text-[10px] block ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{jobsCount} jobs</span>
              </button>
            </div>
          </SettingsSection>

          {/* Data & Sync Section */}
          <SettingsSection title="Data & Sync" icon="🔄">
            <div className="space-y-2 pt-3">
              <button
                onClick={onSync}
                className="w-full py-2.5 bg-neon-cyan/10 text-neon-cyan rounded-lg hover:bg-neon-cyan/20 transition-colors text-sm font-medium flex items-center justify-center gap-2"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                </svg>
                Sync from Extension
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('ai_search_results')
                  localStorage.removeItem('ai_search_history')
                  localStorage.removeItem('ai_saved_jobs')
                  alert('AI Job Finder cache cleared!')
                }}
                className={`w-full py-2.5 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 ${
                  isDark ? 'bg-purple-500/10 text-purple-400 hover:bg-purple-500/20' : 'bg-purple-50 text-purple-600 hover:bg-purple-100'
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
                </svg>
                Clear AI Finder Cache
              </button>
              <button
                onClick={onClearData}
                className={`w-full py-2.5 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 ${
                  isDark ? 'bg-white/5 text-gray-400 hover:bg-red-500/10 hover:text-red-400' : 'bg-gray-100 text-gray-500 hover:bg-red-50 hover:text-red-500'
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
                Clear Local Data
              </button>
            </div>
          </SettingsSection>

          {/* Sign Out Section */}
          <SettingsSection title="Sign Out" icon="🚪" defaultOpen={false}>
            <div className="pt-3">
              <button
                onClick={onSignOut}
                className="w-full py-2.5 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors text-sm font-medium flex items-center justify-center gap-2"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Sign Out
              </button>
            </div>
          </SettingsSection>

          {/* Version Info */}
          <div className={`text-center py-4 text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
            JobHunt AI v1.2.0
          </div>
        </div>
      )}
    </div>
  )
}

export default SettingsPage
// Trigger redeploy Fri, Jun  5, 2026  3:29:42 PM
