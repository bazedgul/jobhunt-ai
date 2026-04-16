/**
 * Automation Panel
 * Shows automation overview: scheduled emails, follow-ups, sequences
 */

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import {
  getPendingFollowUps,
  getScheduledEmails,
  completeFollowUp,
  deleteFollowUp,
  cancelScheduledEmail,
  processReplyDetection,
} from '../../lib/automationService'
import FollowUpReminders from './FollowUpReminders'

const Icons = {
  bell: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  clock: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  mail: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  refresh: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  zap: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  inbox: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/>
      <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
    </svg>
  ),
  x: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  panelClose: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
      <line x1="15" y1="3" x2="15" y2="21"/>
      <polyline points="10 8 6 12 10 16"/>
    </svg>
  ),
  externalLink: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
}

function ScheduledEmailCard({ email, onCancel, onClientClick, isDark }) {
  const [isCancelling, setIsCancelling] = useState(false)

  const handleCancel = async () => {
    setIsCancelling(true)
    await onCancel(email.id)
    setIsCancelling(false)
  }

  const scheduledTime = new Date(email.scheduled_for)
  const isToday = scheduledTime.toDateString() === new Date().toDateString()

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`p-3 rounded-xl border transition-all ${
        isDark
          ? 'bg-white/5 border-white/10 hover:bg-white/10'
          : 'bg-white border-gray-200 hover:bg-gray-50'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${isDark ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
          <span className="text-blue-500">{Icons.mail}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              isToday
                ? 'bg-yellow-500/20 text-yellow-400'
                : isDark
                  ? 'bg-white/10 text-gray-400'
                  : 'bg-gray-100 text-gray-500'
            }`}>
              {isToday ? 'Today' : scheduledTime.toLocaleDateString()}
              {' '}
              {scheduledTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            {email.sequence_id && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400">
                Sequence
              </span>
            )}
          </div>
          <h4 className={`font-medium text-sm mb-1 truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {email.subject}
          </h4>
          {email.client && (
            <button
              onClick={() => onClientClick?.(email.client)}
              className={`text-xs transition-colors ${
                isDark ? 'text-gray-400 hover:text-neon-cyan' : 'text-gray-500 hover:text-blue-600'
              }`}
            >
              To: {email.client.company_name}
            </button>
          )}
        </div>
        <button
          onClick={handleCancel}
          disabled={isCancelling}
          className={`p-2 rounded-lg transition-colors ${
            isDark
              ? 'hover:bg-red-500/20 text-gray-400 hover:text-red-400'
              : 'hover:bg-red-100 text-gray-400 hover:text-red-600'
          }`}
          title="Cancel"
        >
          {isCancelling ? (
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          ) : (
            Icons.x
          )}
        </button>
      </div>
    </motion.div>
  )
}

export default function AutomationPanel({ onClientClick, onClose, className = '' }) {
  const { isDark } = useTheme()
  const { user, gmailToken } = useAuth()

  const [followUps, setFollowUps] = useState([])
  const [scheduledEmails, setScheduledEmails] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCheckingReplies, setIsCheckingReplies] = useState(false)
  const [activeTab, setActiveTab] = useState('reminders')
  const [repliesFound, setRepliesFound] = useState(0)

  // Load data
  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [followUpsResult, emailsResult] = await Promise.all([
        getPendingFollowUps(user?.id),
        getScheduledEmails(user?.id, 'pending'),
      ])

      setFollowUps(followUpsResult.data || [])
      setScheduledEmails(emailsResult.data || [])
    } catch (err) {
      console.error('Load automation data error:', err)
    } finally {
      setIsLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user, loadData])

  // Check for Gmail replies
  const checkReplies = async () => {
    if (!gmailToken) {
      toast.error('Connect Gmail to check for replies')
      return
    }

    setIsCheckingReplies(true)
    try {
      const result = await processReplyDetection(gmailToken, user?.id)

      if (result.detected > 0) {
        toast.success(`Found ${result.detected} new replies!`)
        setRepliesFound(result.detected)
        // Reload to reflect any status changes
        loadData()
      } else {
        toast('No new replies found')
      }
    } catch (err) {
      toast.error('Failed to check replies')
    } finally {
      setIsCheckingReplies(false)
    }
  }

  // Handle follow-up actions
  const handleCompleteFollowUp = async (id) => {
    const { error } = await completeFollowUp(id)
    if (!error) {
      setFollowUps(prev => prev.filter(f => f.id !== id))
      toast.success('Marked complete!')
    } else {
      toast.error('Failed to complete')
    }
  }

  const handleDeleteFollowUp = async (id) => {
    const { error } = await deleteFollowUp(id)
    if (!error) {
      setFollowUps(prev => prev.filter(f => f.id !== id))
    } else {
      toast.error('Failed to delete')
    }
  }

  // Handle scheduled email actions
  const handleCancelEmail = async (id) => {
    const { error } = await cancelScheduledEmail(id)
    if (!error) {
      setScheduledEmails(prev => prev.filter(e => e.id !== id))
      toast.success('Email cancelled')
    } else {
      toast.error('Failed to cancel')
    }
  }

  const overdueCount = followUps.filter(f => new Date(f.reminder_date) < new Date()).length
  const todayEmailsCount = scheduledEmails.filter(e =>
    new Date(e.scheduled_for).toDateString() === new Date().toDateString()
  ).length

  return (
    <div className={`${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg ${isDark ? 'bg-gradient-to-br from-purple-500/20 to-pink-500/20' : 'bg-purple-100'}`}>
            <span className="text-purple-500">{Icons.zap}</span>
          </div>
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Automation
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={checkReplies}
            disabled={isCheckingReplies}
            className={`p-2 rounded-lg transition-all ${
              isDark
                ? 'hover:bg-white/10 text-gray-400 hover:text-neon-cyan'
                : 'hover:bg-gray-100 text-gray-500 hover:text-blue-600'
            }`}
            title="Check for replies"
          >
            {isCheckingReplies ? (
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            ) : (
              Icons.inbox
            )}
          </button>
          <button
            onClick={loadData}
            className={`p-2 rounded-lg transition-colors ${
              isDark
                ? 'hover:bg-white/10 text-gray-400'
                : 'hover:bg-gray-100 text-gray-500'
            }`}
            title="Refresh"
          >
            {Icons.refresh}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                isDark
                  ? 'hover:bg-red-500/20 text-gray-400 hover:text-red-400'
                  : 'hover:bg-red-100 text-gray-500 hover:text-red-600'
              }`}
              title="Close panel"
            >
              {Icons.panelClose}
            </button>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className={`p-3 rounded-xl text-center ${
          overdueCount > 0
            ? isDark ? 'bg-red-500/10' : 'bg-red-50'
            : isDark ? 'bg-white/5' : 'bg-gray-50'
        }`}>
          <p className={`text-2xl font-bold ${
            overdueCount > 0
              ? 'text-red-400'
              : isDark ? 'text-white' : 'text-gray-900'
          }`}>
            {overdueCount}
          </p>
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Overdue</p>
        </div>
        <div className={`p-3 rounded-xl text-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
          <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {followUps.length}
          </p>
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Reminders</p>
        </div>
        <div className={`p-3 rounded-xl text-center ${
          todayEmailsCount > 0
            ? isDark ? 'bg-blue-500/10' : 'bg-blue-50'
            : isDark ? 'bg-white/5' : 'bg-gray-50'
        }`}>
          <p className={`text-2xl font-bold ${
            todayEmailsCount > 0
              ? 'text-blue-400'
              : isDark ? 'text-white' : 'text-gray-900'
          }`}>
            {scheduledEmails.length}
          </p>
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Scheduled</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setActiveTab('reminders')}
          className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
            activeTab === 'reminders'
              ? isDark
                ? 'bg-yellow-500/20 text-yellow-400'
                : 'bg-yellow-100 text-yellow-700'
              : isDark
                ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
        >
          <span className="flex items-center justify-center gap-2">
            {Icons.bell}
            Reminders
            {followUps.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded text-xs ${
                activeTab === 'reminders'
                  ? 'bg-yellow-500/30'
                  : isDark ? 'bg-white/10' : 'bg-gray-200'
              }`}>
                {followUps.length}
              </span>
            )}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('scheduled')}
          className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
            activeTab === 'scheduled'
              ? isDark
                ? 'bg-blue-500/20 text-blue-400'
                : 'bg-blue-100 text-blue-700'
              : isDark
                ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
        >
          <span className="flex items-center justify-center gap-2">
            {Icons.clock}
            Scheduled
            {scheduledEmails.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded text-xs ${
                activeTab === 'scheduled'
                  ? 'bg-blue-500/30'
                  : isDark ? 'bg-white/10' : 'bg-gray-200'
              }`}>
                {scheduledEmails.length}
              </span>
            )}
          </span>
        </button>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'reminders' ? (
          <motion.div
            key="reminders"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
          >
            <FollowUpReminders
              followUps={followUps}
              onComplete={handleCompleteFollowUp}
              onDelete={handleDeleteFollowUp}
              onClientClick={onClientClick}
              isLoading={isLoading}
              showHeader={false}
              maxItems={5}
            />
          </motion.div>
        ) : (
          <motion.div
            key="scheduled"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
          >
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div
                    key={i}
                    className={`h-20 rounded-xl animate-pulse ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}
                  />
                ))}
              </div>
            ) : scheduledEmails.length === 0 ? (
              <div className={`p-6 rounded-xl border text-center ${
                isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className={`inline-flex p-3 rounded-full mb-3 ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}>
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>{Icons.clock}</span>
                </div>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  No scheduled emails
                </p>
                <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Schedule emails to be sent automatically
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                  {scheduledEmails.slice(0, 5).map(email => (
                    <ScheduledEmailCard
                      key={email.id}
                      email={email}
                      onCancel={handleCancelEmail}
                      onClientClick={onClientClick}
                      isDark={isDark}
                    />
                  ))}
                </AnimatePresence>
                {scheduledEmails.length > 5 && (
                  <p className={`text-center text-sm mt-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    +{scheduledEmails.length - 5} more scheduled
                  </p>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reply Detection Banner */}
      {repliesFound > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mt-4 p-3 rounded-xl border ${
            isDark
              ? 'bg-green-500/10 border-green-500/30'
              : 'bg-green-50 border-green-200'
          }`}
        >
          <p className={`text-sm font-medium ${isDark ? 'text-green-400' : 'text-green-700'}`}>
            {repliesFound} new {repliesFound === 1 ? 'reply' : 'replies'} detected!
          </p>
          <p className={`text-xs ${isDark ? 'text-green-400/70' : 'text-green-600'}`}>
            Client status updated to "Replied"
          </p>
        </motion.div>
      )}
    </div>
  )
}
