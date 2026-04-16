/**
 * Follow-Up Modal
 * Create follow-up reminders for clients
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
  calendar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  bell: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
}

// Quick date options
const QUICK_OPTIONS = [
  { label: 'Tomorrow', days: 1 },
  { label: 'In 2 days', days: 2 },
  { label: 'In 3 days', days: 3 },
  { label: 'In 1 week', days: 7 },
  { label: 'In 2 weeks', days: 14 },
  { label: 'In 1 month', days: 30 },
]

// Reminder types
const REMINDER_TYPES = [
  { id: 'follow_up', label: 'Follow Up', color: 'blue' },
  { id: 'call', label: 'Call', color: 'green' },
  { id: 'meeting', label: 'Meeting', color: 'purple' },
  { id: 'email', label: 'Send Email', color: 'cyan' },
  { id: 'custom', label: 'Custom', color: 'orange' },
]

export default function FollowUpModal({ isOpen, onClose, client, onSave }) {
  const { isDark } = useTheme()

  const [title, setTitle] = useState('')
  const [reminderDate, setReminderDate] = useState('')
  const [reminderTime, setReminderTime] = useState('09:00')
  const [reminderType, setReminderType] = useState('follow_up')
  const [notes, setNotes] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Set default title when type changes
  const handleTypeChange = (type) => {
    setReminderType(type)
    if (!title || REMINDER_TYPES.some(t => title === `${t.label} with ${client?.company_name || 'client'}`)) {
      const typeLabel = REMINDER_TYPES.find(t => t.id === type)?.label || 'Follow Up'
      setTitle(`${typeLabel} with ${client?.company_name || 'client'}`)
    }
  }

  // Set date from quick option
  const handleQuickDate = (days) => {
    const date = new Date()
    date.setDate(date.getDate() + days)
    setReminderDate(date.toISOString().split('T')[0])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!reminderDate) {
      toast.error('Please select a date')
      return
    }

    if (!title) {
      toast.error('Please enter a title')
      return
    }

    setIsSaving(true)

    try {
      // Combine date and time
      const dateTime = new Date(`${reminderDate}T${reminderTime}:00`)

      await onSave({
        clientId: client.id,
        title,
        reminderDate: dateTime.toISOString(),
        type: reminderType,
        notes,
      })

      toast.success('Reminder created!')
      onClose()

      // Reset form
      setTitle('')
      setReminderDate('')
      setReminderTime('09:00')
      setReminderType('follow_up')
      setNotes('')
    } catch (err) {
      toast.error(err.message || 'Failed to create reminder')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen || !client) return null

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
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-yellow-500/20' : 'bg-yellow-100'}`}>
                    <span className="text-yellow-500">{Icons.bell}</span>
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Set Reminder
                    </h2>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {client.company_name}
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

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              {/* Quick Date Options */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Quick Select
                </label>
                <div className="flex flex-wrap gap-2">
                  {QUICK_OPTIONS.map(opt => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => handleQuickDate(opt.days)}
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

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Date *
                  </label>
                  <div className="relative">
                    <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      {Icons.calendar}
                    </span>
                    <input
                      type="date"
                      value={reminderDate}
                      onChange={(e) => setReminderDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className={`w-full pl-10 pr-3 py-2.5 rounded-xl border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white focus:border-neon-cyan'
                          : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'
                      }`}
                      required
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
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className={`w-full pl-10 pr-3 py-2.5 rounded-xl border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white focus:border-neon-cyan'
                          : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Reminder Type */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Type
                </label>
                <div className="flex flex-wrap gap-2">
                  {REMINDER_TYPES.map(type => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => handleTypeChange(type.id)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        reminderType === type.id
                          ? type.color === 'blue' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          : type.color === 'green' ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : type.color === 'purple' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                          : type.color === 'cyan' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                          : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                          : isDark
                            ? 'bg-white/5 text-gray-400 border border-transparent hover:bg-white/10'
                            : 'bg-gray-100 text-gray-500 border border-transparent hover:bg-gray-200'
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Follow up about website project"
                  className={`w-full px-4 py-2.5 rounded-xl border transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-neon-cyan'
                      : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500'
                  }`}
                  required
                />
              </div>

              {/* Notes */}
              <div>
                <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any notes..."
                  rows={3}
                  className={`w-full px-4 py-2.5 rounded-xl border transition-colors resize-none ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-neon-cyan'
                      : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500'
                  }`}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className={`flex-1 px-4 py-2.5 rounded-xl font-medium transition-colors ${
                    isDark
                      ? 'bg-white/10 text-gray-300 hover:bg-white/20'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 px-4 py-2.5 rounded-xl font-medium bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:opacity-90 disabled:opacity-50 transition-all"
                >
                  {isSaving ? 'Creating...' : 'Create Reminder'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
