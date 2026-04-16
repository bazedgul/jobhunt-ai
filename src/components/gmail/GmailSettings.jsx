/**
 * Gmail Settings Component
 * Connect/disconnect Gmail and view sync status
 */

import { useState } from 'react'
import { FiMail, FiCheck, FiRefreshCw, FiLink, FiX, FiUsers, FiBriefcase, FiInbox, FiClock, FiShield } from 'react-icons/fi'
import { useGmail } from '../../context/GmailContext'
import { useTheme } from '../../context/ThemeContext'

const GmailSettings = () => {
  const { isDark } = useTheme()
  const {
    isConnected,
    connectedEmail,
    connectionLoading,
    connectGmail,
    disconnectGmail,
    isSyncing,
    lastSyncAt,
    syncStats,
    syncEmails,
  } = useGmail()

  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false)

  // Format last sync time
  const formatLastSync = (dateStr) => {
    if (!dateStr) return 'Never'
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} min ago`
    if (diffHours < 24) return `${diffHours} hours ago`
    return `${diffDays} days ago`
  }

  if (connectionLoading) {
    return (
      <div className={`rounded-2xl p-6 border animate-pulse ${
        isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'
      }`}>
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
          <div>
            <div className={`h-5 w-40 rounded mb-2 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
            <div className={`h-4 w-56 rounded ${isDark ? 'bg-gray-700/50' : 'bg-gray-200/50'}`} />
          </div>
        </div>
        <div className={`h-12 w-40 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
      </div>
    )
  }

  return (
    <div className={`rounded-2xl p-6 border ${
      isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'
    }`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            isConnected
              ? 'bg-green-500/20 text-green-500'
              : isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-200 text-gray-500'
          }`}>
            <FiMail className="w-6 h-6" />
          </div>
          <div>
            <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Gmail Integration</h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {isConnected
                ? 'Connected and tracking job emails'
                : 'Connect to automatically track applications'}
            </p>
          </div>
        </div>

        {isConnected && (
          <span className="flex items-center gap-1 px-2 py-1 bg-green-500/20 text-green-500 rounded-lg text-sm">
            <FiCheck className="w-4 h-4" />
            Connected
          </span>
        )}
      </div>

      {!isConnected ? (
        // Not Connected State
        <div>
          {/* Features List */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {[
              { icon: FiBriefcase, text: 'Auto-detect job applications' },
              { icon: FiUsers, text: 'Extract recruiter contacts' },
              { icon: FiClock, text: 'Track interview invites' },
              { icon: FiInbox, text: 'Monitor email responses' },
            ].map((feature, i) => (
              <div key={i} className={`flex items-center gap-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                <feature.icon className="w-4 h-4 text-blue-500" />
                {feature.text}
              </div>
            ))}
          </div>

          {/* Privacy Note */}
          <div className={`p-3 rounded-lg mb-6 ${
            isDark ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-blue-50 border border-blue-100'
          }`}>
            <div className="flex items-start gap-2">
              <FiShield className="w-4 h-4 text-blue-500 mt-0.5" />
              <div className="text-sm">
                <p className="text-blue-500 font-medium">Your privacy is protected</p>
                <p className={`mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  We only read job-related emails and never access personal conversations.
                  You can disconnect anytime.
                </p>
              </div>
            </div>
          </div>

          {/* Connect Button */}
          <button
            onClick={connectGmail}
            className="flex items-center justify-center gap-2 w-full py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-medium rounded-xl transition-all"
          >
            <FiLink className="w-5 h-5" />
            Connect Gmail
          </button>
        </div>
      ) : (
        // Connected State
        <div>
          {/* Connected Email */}
          <div className={`p-4 rounded-xl mb-4 ${
            isDark ? 'bg-white/5' : 'bg-white border border-gray-200'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Connected Account</p>
                <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{connectedEmail}</p>
              </div>
              <div className="text-right">
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Last Synced</p>
                <p className={isDark ? 'text-white' : 'text-gray-900'}>{formatLastSync(lastSyncAt)}</p>
              </div>
            </div>
          </div>

          {/* Sync Stats */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className={`p-3 rounded-xl text-center ${
              isDark ? 'bg-white/5' : 'bg-white border border-gray-200'
            }`}>
              <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{syncStats.totalEmails}</p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Emails Synced</p>
            </div>
            <div className={`p-3 rounded-xl text-center ${
              isDark ? 'bg-white/5' : 'bg-white border border-gray-200'
            }`}>
              <p className="text-2xl font-bold text-purple-500">{syncStats.jobsDetected}</p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Jobs Detected</p>
            </div>
            <div className={`p-3 rounded-xl text-center ${
              isDark ? 'bg-white/5' : 'bg-white border border-gray-200'
            }`}>
              <p className="text-2xl font-bold text-blue-500">{syncStats.contactsExtracted}</p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Contacts Found</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={syncEmails}
              disabled={isSyncing}
              className={`flex-1 flex items-center justify-center gap-2 py-3 font-medium rounded-xl transition-colors ${
                isSyncing
                  ? 'bg-blue-500/50 text-white cursor-wait'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              <FiRefreshCw className={`w-5 h-5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing in background...' : 'Sync Now'}
            </button>

            {!showDisconnectConfirm ? (
              <button
                onClick={() => setShowDisconnectConfirm(true)}
                className={`px-4 py-3 rounded-xl transition-colors ${
                  isDark
                    ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10'
                    : 'text-gray-500 hover:text-red-500 hover:bg-red-50'
                }`}
              >
                <FiX className="w-5 h-5" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    disconnectGmail()
                    setShowDisconnectConfirm(false)
                  }}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setShowDisconnectConfirm(false)}
                  className={`px-4 py-2 text-sm ${
                    isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default GmailSettings
