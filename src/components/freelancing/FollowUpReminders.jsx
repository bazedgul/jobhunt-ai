/**
 * Follow-Up Reminders Component
 * Shows pending follow-ups with beautiful UI
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import toast from 'react-hot-toast'

const Icons = {
  bell: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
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
  clock: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  phone: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  mail: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  calendar: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  users: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  alertCircle: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
      <line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
}

const TYPE_CONFIG = {
  follow_up: { icon: Icons.bell, color: 'blue', label: 'Follow Up' },
  call: { icon: Icons.phone, color: 'green', label: 'Call' },
  meeting: { icon: Icons.users, color: 'purple', label: 'Meeting' },
  email: { icon: Icons.mail, color: 'cyan', label: 'Email' },
  custom: { icon: Icons.calendar, color: 'orange', label: 'Custom' },
}

// Helper to format relative time
const getRelativeTime = (date) => {
  const now = new Date()
  const target = new Date(date)
  const diffMs = target - now
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffMinutes = Math.floor(diffMs / (1000 * 60))

  if (diffMs < 0) {
    // Overdue
    if (diffDays < -1) return { text: `${Math.abs(diffDays)} days overdue`, isOverdue: true }
    if (diffDays === -1) return { text: 'Yesterday', isOverdue: true }
    if (diffHours < -1) return { text: `${Math.abs(diffHours)} hours overdue`, isOverdue: true }
    return { text: 'Overdue', isOverdue: true }
  }

  if (diffDays === 0) {
    if (diffHours === 0) {
      if (diffMinutes <= 0) return { text: 'Now', isToday: true }
      return { text: `In ${diffMinutes}m`, isToday: true }
    }
    return { text: `In ${diffHours}h`, isToday: true }
  }

  if (diffDays === 1) return { text: 'Tomorrow', isUpcoming: true }
  if (diffDays <= 7) return { text: `In ${diffDays} days`, isUpcoming: true }

  return { text: target.toLocaleDateString(), isUpcoming: true }
}

function FollowUpCard({ followUp, onComplete, onDelete, onClientClick }) {
  const { isDark } = useTheme()
  const [isCompleting, setIsCompleting] = useState(false)

  const typeConfig = TYPE_CONFIG[followUp.reminder_type] || TYPE_CONFIG.custom
  const relativeTime = getRelativeTime(followUp.reminder_date)

  const handleComplete = async () => {
    setIsCompleting(true)
    await onComplete(followUp.id)
    setIsCompleting(false)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`p-3 rounded-xl border transition-all ${
        relativeTime.isOverdue
          ? isDark
            ? 'bg-red-500/10 border-red-500/30'
            : 'bg-red-50 border-red-200'
          : relativeTime.isToday
            ? isDark
              ? 'bg-yellow-500/10 border-yellow-500/30'
              : 'bg-yellow-50 border-yellow-200'
            : isDark
              ? 'bg-white/5 border-white/10 hover:bg-white/10'
              : 'bg-white border-gray-200 hover:bg-gray-50'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Type Icon */}
        <div className={`p-2 rounded-lg ${
          typeConfig.color === 'blue' ? 'bg-blue-500/20 text-blue-400'
          : typeConfig.color === 'green' ? 'bg-green-500/20 text-green-400'
          : typeConfig.color === 'purple' ? 'bg-purple-500/20 text-purple-400'
          : typeConfig.color === 'cyan' ? 'bg-cyan-500/20 text-cyan-400'
          : 'bg-orange-500/20 text-orange-400'
        }`}>
          {typeConfig.icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              relativeTime.isOverdue
                ? 'bg-red-500/20 text-red-400'
                : relativeTime.isToday
                  ? 'bg-yellow-500/20 text-yellow-400'
                  : isDark
                    ? 'bg-white/10 text-gray-400'
                    : 'bg-gray-100 text-gray-500'
            }`}>
              {relativeTime.isOverdue && Icons.alertCircle}
              {relativeTime.text}
            </span>
          </div>

          <h4 className={`font-medium text-sm mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {followUp.title}
          </h4>

          {followUp.client && (
            <button
              onClick={() => onClientClick?.(followUp.client)}
              className={`flex items-center gap-1 text-xs transition-colors ${
                isDark ? 'text-gray-400 hover:text-neon-cyan' : 'text-gray-500 hover:text-blue-600'
              }`}
            >
              {followUp.client.company_name}
              {Icons.chevronRight}
            </button>
          )}

          {followUp.notes && (
            <p className={`text-xs mt-1.5 line-clamp-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              {followUp.notes}
            </p>
          )}

          {/* Time */}
          <div className={`flex items-center gap-1 mt-2 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {Icons.clock}
            {new Date(followUp.reminder_date).toLocaleString()}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleComplete}
            disabled={isCompleting}
            className={`p-2 rounded-lg transition-colors ${
              isDark
                ? 'hover:bg-green-500/20 text-gray-400 hover:text-green-400'
                : 'hover:bg-green-100 text-gray-400 hover:text-green-600'
            }`}
            title="Mark complete"
          >
            {isCompleting ? (
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            ) : (
              Icons.check
            )}
          </button>
          <button
            onClick={() => onDelete(followUp.id)}
            className={`p-2 rounded-lg transition-colors ${
              isDark
                ? 'hover:bg-red-500/20 text-gray-400 hover:text-red-400'
                : 'hover:bg-red-100 text-gray-400 hover:text-red-600'
            }`}
            title="Delete"
          >
            {Icons.x}
          </button>
        </div>
      </div>
    </motion.div>
  )
}

export default function FollowUpReminders({
  followUps = [],
  onComplete,
  onDelete,
  onClientClick,
  isLoading = false,
  showHeader = true,
  maxItems = 10,
  className = '',
}) {
  const { isDark } = useTheme()

  // Separate overdue, today, and upcoming
  const now = new Date()
  const endOfToday = new Date(now)
  endOfToday.setHours(23, 59, 59, 999)

  const overdue = followUps.filter(f => new Date(f.reminder_date) < now)
  const today = followUps.filter(f => {
    const date = new Date(f.reminder_date)
    return date >= now && date <= endOfToday
  })
  const upcoming = followUps.filter(f => new Date(f.reminder_date) > endOfToday)

  const displayedFollowUps = followUps.slice(0, maxItems)
  const hasMore = followUps.length > maxItems

  if (isLoading) {
    return (
      <div className={`${className}`}>
        {showHeader && (
          <div className="flex items-center justify-between mb-4">
            <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Follow-Ups
            </h3>
          </div>
        )}
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div
              key={i}
              className={`h-24 rounded-xl animate-pulse ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}
            />
          ))}
        </div>
      </div>
    )
  }

  if (followUps.length === 0) {
    return (
      <div className={`${className}`}>
        {showHeader && (
          <div className="flex items-center justify-between mb-4">
            <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Follow-Ups
            </h3>
          </div>
        )}
        <div className={`p-6 rounded-xl border text-center ${
          isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className={`inline-flex p-3 rounded-full mb-3 ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}>
            <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>{Icons.bell}</span>
          </div>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            No pending follow-ups
          </p>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Create reminders to stay on top of your leads
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={`${className}`}>
      {showHeader && (
        <div className="flex items-center justify-between mb-4">
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Follow-Ups
          </h3>
          <div className="flex items-center gap-2">
            {overdue.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
                {overdue.length} overdue
              </span>
            )}
            {today.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-400">
                {today.length} today
              </span>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {displayedFollowUps.map(followUp => (
            <FollowUpCard
              key={followUp.id}
              followUp={followUp}
              onComplete={onComplete}
              onDelete={onDelete}
              onClientClick={onClientClick}
            />
          ))}
        </AnimatePresence>
      </div>

      {hasMore && (
        <p className={`text-center text-sm mt-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          +{followUps.length - maxItems} more reminders
        </p>
      )}
    </div>
  )
}
