/**
 * Schedule Email Modal
 * Schedule emails to be sent later
 */

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import toast from 'react-hot-toast'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  clock: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  send: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  calendar: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
}

// Quick schedule options
const SCHEDULE_OPTIONS = [
  { label: 'In 1 hour', hours: 1 },
  { label: 'In 2 hours', hours: 2 },
  { label: 'Tomorrow 9AM', time: '09:00', addDays: 1 },
  { label: 'Tomorrow 2PM', time: '14:00', addDays: 1 },
  { label: 'Monday 9AM', weekday: 1, time: '09:00' },
]

export default function ScheduleEmailModal({
  isOpen,
  onClose,
  client,
  emailSubject,
  emailContent,
  onSchedule,
  onSendNow,
}) {
  const { isDark } = useTheme()

  const [scheduleDate, setScheduleDate] = useState('')
  const [scheduleTime, setScheduleTime] = useState('09:00')
  const [isScheduling, setIsScheduling] = useState(false)
  const [isSending, setIsSending] = useState(false)

  // Apply quick schedule option
  const handleQuickSchedule = (option) => {
    const now = new Date()

    if (option.hours) {
      now.setHours(now.getHours() + option.hours)
      setScheduleDate(now.toISOString().split('T')[0])
      setScheduleTime(now.toTimeString().slice(0, 5))
    } else if (option.addDays !== undefined) {
      now.setDate(now.getDate() + option.addDays)
      setScheduleDate(now.toISOString().split('T')[0])
      setScheduleTime(option.time || '09:00')
    } else if (option.weekday !== undefined) {
      // Find next occurrence of weekday
      const currentDay = now.getDay()
      const daysUntil = (option.weekday - currentDay + 7) % 7 || 7
      now.setDate(now.getDate() + daysUntil)
      setScheduleDate(now.toISOString().split('T')[0])
      setScheduleTime(option.time || '09:00')
    }
  }

  const handleSchedule = async () => {
    if (!scheduleDate) {
      toast.error('Please select a date')
      return
    }

    const scheduledFor = new Date(`${scheduleDate}T${scheduleTime}:00`)

    if (scheduledFor <= new Date()) {
      toast.error('Schedule time must be in the future')
      return
    }

    setIsScheduling(true)

    try {
      await onSchedule({
        clientId: client.id,
        subject: emailSubject,
        content: emailContent,
        scheduledFor: scheduledFor.toISOString(),
      })

      toast.success('Email scheduled!')
      onClose()
    } catch (err) {
      toast.error(err.message || 'Failed to schedule email')
    } finally {
      setIsScheduling(false)
    }
  }

  const handleSendNow = async () => {
    setIsSending(true)
    try {
      await onSendNow()
      onClose()
    } catch (err) {
      // Error handled in parent
    } finally {
      setIsSending(false)
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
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
            className={`w-full max-w-md rounded-2xl border ${
              isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200'
            }`}
          >
            {/* Header */}
            <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                    <span className="text-blue-500">{Icons.clock}</span>
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Schedule Email
                    </h2>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      To: {client?.company_name}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  {Icons.x}
                </button>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {/* Email Preview */}
              <div className={`p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <p className={`text-sm font-medium mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {emailSubject}
                </p>
                <p className={`text-xs line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {emailContent?.slice(0, 150)}...
                </p>
              </div>

              {/* Quick Options */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Quick Schedule
                </label>
                <div className="flex flex-wrap gap-2">
                  {SCHEDULE_OPTIONS.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleQuickSchedule(opt)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        isDark
                          ? 'bg-white/5 hover:bg-white/10 text-gray-300'
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Date/Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Date
                  </label>
                  <div className="relative">
                    <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      {Icons.calendar}
                    </span>
                    <input
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className={`w-full pl-10 pr-3 py-2.5 rounded-xl border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white focus:border-neon-cyan'
                          : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'
                      }`}
                    />
                  </div>
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Time
                  </label>
                  <div className="relative">
                    <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      {Icons.clock}
                    </span>
                    <input
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className={`w-full pl-10 pr-3 py-2.5 rounded-xl border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white focus:border-neon-cyan'
                          : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Scheduled Preview */}
              {scheduleDate && (
                <div className={`p-3 rounded-xl border ${
                  isDark ? 'bg-blue-500/10 border-blue-500/30' : 'bg-blue-50 border-blue-200'
                }`}>
                  <p className={`text-sm ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                    Will be sent on {new Date(`${scheduleDate}T${scheduleTime}`).toLocaleString()}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSendNow}
                  disabled={isSending}
                  className={`flex-1 px-4 py-2.5 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors ${
                    isDark
                      ? 'bg-white/10 text-gray-300 hover:bg-white/20'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {isSending ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      Sending...
                    </>
                  ) : (
                    <>
                      {Icons.send}
                      Send Now
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleSchedule}
                  disabled={isScheduling || !scheduleDate}
                  className="flex-1 px-4 py-2.5 rounded-xl font-medium flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:opacity-90 disabled:opacity-50 transition-all"
                >
                  {isScheduling ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      Scheduling...
                    </>
                  ) : (
                    <>
                      {Icons.clock}
                      Schedule
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
