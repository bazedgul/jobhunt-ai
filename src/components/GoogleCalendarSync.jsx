import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import {
  isGoogleCalendarConfigured,
  initGoogleCalendar,
  isGoogleSignedIn,
  signInGoogle,
  signOutGoogle,
  syncJobsToGoogleCalendar,
  syncSingleEvent,
} from '../lib/googleCalendar'

const Icons = {
  google: (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  ),
  calendar: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  sync: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M23 4v6h-6"/>
      <path d="M1 20v-6h6"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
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
  link: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
    </svg>
  ),
}

function GoogleCalendarSync({ jobs, isOpen, onClose }) {
  const { isDark } = useTheme()
  const [isConfigured, setIsConfigured] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [isSignedIn, setIsSignedIn] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncOptions, setSyncOptions] = useState({
    syncInterviews: true,
    syncDeadlines: true,
    syncFollowups: true,
  })
  const [syncResult, setSyncResult] = useState(null)
  const [error, setError] = useState(null)

  // Initialize Google Calendar on mount
  useEffect(() => {
    const init = async () => {
      setIsLoading(true)
      const configured = isGoogleCalendarConfigured()
      setIsConfigured(configured)

      if (configured) {
        const result = await initGoogleCalendar()
        setIsInitialized(result)
        setIsSignedIn(isGoogleSignedIn())
      }
      setIsLoading(false)
    }

    if (isOpen) {
      init()
    }
  }, [isOpen])

  const handleSignIn = async () => {
    setIsLoading(true)
    setError(null)
    try {
      await signInGoogle()
      setIsSignedIn(true)
    } catch (err) {
      console.error('Sign in error:', err)
      setError('Failed to sign in to Google. Please try again.')
    }
    setIsLoading(false)
  }

  const handleSignOut = () => {
    signOutGoogle()
    setIsSignedIn(false)
    setSyncResult(null)
  }

  const handleSync = async () => {
    setIsSyncing(true)
    setError(null)
    setSyncResult(null)

    try {
      // Filter jobs that have events to sync
      const jobsToSync = jobs.filter(job => {
        if (syncOptions.syncInterviews && job.interview_date) return true
        if (syncOptions.syncDeadlines && job.deadline) return true
        if (syncOptions.syncFollowups && job.follow_up_date) return true
        return false
      })

      if (jobsToSync.length === 0) {
        setError('No events to sync. Make sure your jobs have interviews, deadlines, or follow-ups set.')
        setIsSyncing(false)
        return
      }

      const result = await syncJobsToGoogleCalendar(jobsToSync, syncOptions)
      setSyncResult(result)
    } catch (err) {
      console.error('Sync error:', err)
      setError('Failed to sync events. Please try again.')
    }

    setIsSyncing(false)
  }

  // Count events to sync
  const eventCounts = {
    interviews: jobs.filter(j => j.interview_date).length,
    deadlines: jobs.filter(j => j.deadline && j.status !== 'rejected' && j.status !== 'offer').length,
    followups: jobs.filter(j => j.follow_up_date).length,
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-lg rounded-xl overflow-hidden border ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
          }`}
        >
          {/* Header */}
          <div className={`p-4 border-b flex items-center justify-between ${isDark ? 'border-white/5' : 'border-black/5'}`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isDark ? 'bg-white/5' : 'bg-gray-100'
              }`}>
                {Icons.google}
              </div>
              <div>
                <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Google Calendar Sync
                </h3>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Sync your job events to Google Calendar
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-1 rounded-lg transition-colors ${
                isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
              }`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4">
            {/* Not Configured Warning */}
            {!isConfigured && (
              <div className={`p-4 rounded-lg ${isDark ? 'bg-orange-500/10' : 'bg-orange-50'}`}>
                <div className="flex items-start gap-3">
                  <span className="text-orange-400 text-xl">⚠️</span>
                  <div>
                    <h4 className={`text-sm font-medium ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
                      Configuration Required
                    </h4>
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Google Calendar integration requires setup. Add these to your .env file:
                    </p>
                    <code className={`block mt-2 text-xs p-2 rounded ${isDark ? 'bg-black/30' : 'bg-gray-100'}`}>
                      VITE_GOOGLE_CLIENT_ID=your_client_id<br/>
                      VITE_GOOGLE_API_KEY=your_api_key
                    </code>
                    <a
                      href="https://console.cloud.google.com/apis/credentials"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-2 text-xs text-neon-cyan hover:underline"
                    >
                      {Icons.link}
                      Get credentials from Google Cloud Console
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Loading State */}
            {isLoading && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin w-8 h-8 border-2 border-neon-cyan border-t-transparent rounded-full"/>
              </div>
            )}

            {/* Sign In Button */}
            {isConfigured && isInitialized && !isSignedIn && !isLoading && (
              <div className="text-center py-4">
                <button
                  onClick={handleSignIn}
                  className={`inline-flex items-center gap-3 px-6 py-3 rounded-xl font-medium transition-all ${
                    isDark
                      ? 'bg-white text-gray-900 hover:bg-gray-100'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {Icons.google}
                  Sign in with Google
                </button>
                <p className={`text-xs mt-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Connect your Google account to sync events
                </p>
              </div>
            )}

            {/* Signed In - Sync Options */}
            {isSignedIn && !isLoading && (
              <>
                {/* Connected Status */}
                <div className={`p-3 rounded-lg flex items-center justify-between ${
                  isDark ? 'bg-green-500/10' : 'bg-green-50'
                }`}>
                  <div className="flex items-center gap-2">
                    <span className="text-green-400">{Icons.check}</span>
                    <span className={`text-sm ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                      Connected to Google Calendar
                    </span>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className={`text-xs px-2 py-1 rounded transition-colors ${
                      isDark
                        ? 'text-gray-400 hover:text-white hover:bg-white/10'
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    Disconnect
                  </button>
                </div>

                {/* Sync Options */}
                <div className="space-y-2">
                  <h4 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    What to sync:
                  </h4>
                  {[
                    { key: 'syncInterviews', label: 'Interviews', icon: '📹', count: eventCounts.interviews, color: 'blue' },
                    { key: 'syncDeadlines', label: 'Deadlines', icon: '⏰', count: eventCounts.deadlines, color: 'red' },
                    { key: 'syncFollowups', label: 'Follow-ups', icon: '📧', count: eventCounts.followups, color: 'green' },
                  ].map(option => (
                    <label
                      key={option.key}
                      className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                        isDark
                          ? 'bg-white/5 hover:bg-white/10'
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={syncOptions[option.key]}
                          onChange={(e) => setSyncOptions(prev => ({ ...prev, [option.key]: e.target.checked }))}
                          className="w-4 h-4 rounded border-gray-300 text-neon-cyan focus:ring-neon-cyan"
                        />
                        <span className="text-lg">{option.icon}</span>
                        <span className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {option.label}
                        </span>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-200 text-gray-500'
                      }`}>
                        {option.count} events
                      </span>
                    </label>
                  ))}
                </div>

                {/* Error Message */}
                {error && (
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-red-500/10' : 'bg-red-50'}`}>
                    <p className={`text-sm ${isDark ? 'text-red-400' : 'text-red-600'}`}>{error}</p>
                  </div>
                )}

                {/* Sync Result */}
                {syncResult && (
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Sync Complete
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className={`flex items-center gap-2 ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                        {Icons.check}
                        <span>{syncResult.synced.length} events synced</span>
                      </div>
                      {syncResult.failed.length > 0 && (
                        <div className={`flex items-center gap-2 ${isDark ? 'text-red-400' : 'text-red-600'}`}>
                          {Icons.x}
                          <span>{syncResult.failed.length} failed</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Sync Button */}
                <button
                  onClick={handleSync}
                  disabled={isSyncing || (!syncOptions.syncInterviews && !syncOptions.syncDeadlines && !syncOptions.syncFollowups)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-neon-cyan text-black rounded-lg font-medium hover:bg-neon-cyan/80 transition-colors disabled:opacity-50"
                >
                  {isSyncing ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-black border-t-transparent rounded-full"/>
                      Syncing...
                    </>
                  ) : (
                    <>
                      {Icons.sync}
                      Sync to Google Calendar
                    </>
                  )}
                </button>

                <p className={`text-xs text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Events will be added to your primary Google Calendar
                </p>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default GoogleCalendarSync
