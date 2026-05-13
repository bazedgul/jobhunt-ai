import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import GoogleCalendarSync from './GoogleCalendarSync'
import { useSubscription } from '../hooks/useSubscription.jsx'
import UpgradeModal from './UpgradeModal'

function InterviewCalendarPage({ jobs, onUpdateJob, onViewJob }) {
  const { isDark } = useTheme()
  const { canUseFeature, shouldShowUpgrade } = useSubscription()
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showAddModal, setShowAddModal] = useState(false)
  const [showGoogleSync, setShowGoogleSync] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [eventFilter, setEventFilter] = useState('all') // 'all', 'interview', 'deadline', 'followup'
  const [newInterview, setNewInterview] = useState({
    jobId: '',
    date: '',
    time: '',
    type: 'video',
    notes: '',
    reminder: true
  })

  // Get all events from jobs
  const allEvents = useMemo(() => {
    const events = []

    jobs.forEach(job => {
      // Interview events
      if (job.interview_date) {
        events.push({
          ...job,
          eventType: 'interview',
          eventDate: job.interview_date,
          eventTitle: `Interview: ${job.company}`,
          eventIcon: '📹',
          eventColor: 'bg-blue-500'
        })
      }

      // Deadline events
      if (job.deadline && job.status !== 'rejected' && job.status !== 'offer') {
        events.push({
          ...job,
          eventType: 'deadline',
          eventDate: job.deadline,
          eventTitle: `Deadline: ${job.company}`,
          eventIcon: '⏰',
          eventColor: 'bg-red-500'
        })
      }

      // Follow-up events
      if (job.follow_up_date) {
        events.push({
          ...job,
          eventType: 'followup',
          eventDate: job.follow_up_date,
          eventTitle: `Follow-up: ${job.company}`,
          eventIcon: '📧',
          eventColor: 'bg-green-500'
        })
      }
    })

    return events.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))
  }, [jobs])

  // Filter events based on selection
  const filteredEvents = useMemo(() => {
    if (eventFilter === 'all') return allEvents
    return allEvents.filter(e => e.eventType === eventFilter)
  }, [allEvents, eventFilter])

  // Calendar helpers
  const currentMonth = selectedDate.getMonth()
  const currentYear = selectedDate.getFullYear()

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay()

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const prevMonth = () => {
    setSelectedDate(new Date(currentYear, currentMonth - 1, 1))
  }

  const nextMonth = () => {
    setSelectedDate(new Date(currentYear, currentMonth + 1, 1))
  }

  const goToToday = () => {
    setSelectedDate(new Date())
  }

  // Get events for a specific date
  const getEventsForDate = (day) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return filteredEvents.filter(event => {
      const eventDateStr = new Date(event.eventDate).toISOString().split('T')[0]
      return eventDateStr === dateStr
    })
  }

  // Check if date is today
  const isToday = (day) => {
    const today = new Date()
    return day === today.getDate() &&
           currentMonth === today.getMonth() &&
           currentYear === today.getFullYear()
  }

  // Check if date is in the past
  const isPast = (day) => {
    const date = new Date(currentYear, currentMonth, day)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return date < today
  }

  // Upcoming events (next 7 days)
  const upcomingEvents = useMemo(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const weekFromNow = new Date(now)
    weekFromNow.setDate(weekFromNow.getDate() + 7)

    return filteredEvents.filter(e => {
      const eventDate = new Date(e.eventDate)
      return eventDate >= now && eventDate <= weekFromNow
    }).slice(0, 8)
  }, [filteredEvents])

  // Today's events
  const todayEvents = useMemo(() => {
    const today = new Date().toISOString().split('T')[0]
    return filteredEvents.filter(e => {
      const eventDate = new Date(e.eventDate).toISOString().split('T')[0]
      return eventDate === today
    })
  }, [filteredEvents])

  // Add interview to job
  const handleAddInterview = async () => {
    if (!newInterview.jobId || !newInterview.date) return

    const job = jobs.find(j => j.id === newInterview.jobId)
    if (!job) return

    const interviewDateTime = newInterview.time
      ? `${newInterview.date}T${newInterview.time}:00`
      : `${newInterview.date}T09:00:00`

    const updates = {
      status: 'interview',
      interview_date: interviewDateTime,
      interview_type: newInterview.type,
      interview_notes: newInterview.notes
    }

    if (onUpdateJob) {
      await onUpdateJob(newInterview.jobId, updates)
    }

    setShowAddModal(false)
    setNewInterview({
      jobId: '',
      date: '',
      time: '',
      type: 'video',
      notes: '',
      reminder: true
    })
  }

  const eventTypeConfig = {
    interview: { color: 'bg-blue-500', lightColor: 'bg-blue-500/20', textColor: 'text-blue-400', icon: '📹', label: 'Interviews' },
    deadline: { color: 'bg-red-500', lightColor: 'bg-red-500/20', textColor: 'text-red-400', icon: '⏰', label: 'Deadlines' },
    followup: { color: 'bg-green-500', lightColor: 'bg-green-500/20', textColor: 'text-green-400', icon: '📧', label: 'Follow-ups' }
  }

  const interviewTypeIcons = {
    video: '📹',
    phone: '📞',
    onsite: '🏢',
    technical: '💻'
  }

  // Stats
  const stats = useMemo(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)

    return {
      totalInterviews: allEvents.filter(e => e.eventType === 'interview').length,
      upcomingInterviews: allEvents.filter(e => e.eventType === 'interview' && new Date(e.eventDate) >= now).length,
      urgentDeadlines: allEvents.filter(e => {
        if (e.eventType !== 'deadline') return false
        const days = Math.ceil((new Date(e.eventDate) - now) / (1000 * 60 * 60 * 24))
        return days >= 0 && days <= 3
      }).length,
      pendingFollowups: allEvents.filter(e => e.eventType === 'followup' && new Date(e.eventDate) <= now).length
    }
  }, [allEvents])

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Unified Calendar
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Track interviews, deadlines, and follow-ups in one place
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Event Filter */}
          <div className={`flex items-center rounded-lg border overflow-hidden ${
            isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-black/10'
          }`}>
            {[
              { key: 'all', label: 'All' },
              { key: 'interview', label: '📹' },
              { key: 'deadline', label: '⏰' },
              { key: 'followup', label: '📧' }
            ].map(filter => (
              <button
                key={filter.key}
                onClick={() => setEventFilter(filter.key)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  eventFilter === filter.key
                    ? isDark
                      ? 'bg-neon-cyan/20 text-neon-cyan'
                      : 'bg-cyan-100 text-cyan-700'
                    : isDark
                      ? 'text-gray-400 hover:text-white'
                      : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              if (shouldShowUpgrade('calendarSync')) {
                setShowUpgradeModal(true)
              } else {
                setShowGoogleSync(true)
              }
            }}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
              isDark
                ? 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/10'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-black/10'
            }`}
            title="Sync to Google Calendar"
          >
            <svg width="16" height="16" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span className="hidden sm:inline">Sync</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            disabled={jobs.length === 0}
            className="px-4 py-2 bg-neon-cyan text-black rounded-lg text-sm font-medium hover:bg-neon-cyan/80 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add Event
          </button>
        </div>
      </div>

      {/* Today's Events Alert */}
      {todayEvents.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-xl border ${
            isDark ? 'bg-neon-cyan/5 border-neon-cyan/20' : 'bg-cyan-50 border-cyan-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">📅</span>
            <div className="flex-1">
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Today's Events ({todayEvents.length})
              </h3>
              <div className="flex flex-wrap gap-2 mt-2">
                {todayEvents.map((event, idx) => (
                  <span
                    key={idx}
                    onClick={() => onViewJob?.(event)}
                    className={`px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                      eventTypeConfig[event.eventType].lightColor
                    } ${eventTypeConfig[event.eventType].textColor}`}
                  >
                    {eventTypeConfig[event.eventType].icon} {event.company}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'}`}>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-blue-400">📹</span>
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Interviews</span>
          </div>
          <div className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {stats.upcomingInterviews}
            <span className={`text-xs font-normal ml-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>upcoming</span>
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'}`}>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-red-400">⏰</span>
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Urgent Deadlines</span>
          </div>
          <div className={`text-xl font-bold ${stats.urgentDeadlines > 0 ? 'text-red-400' : isDark ? 'text-white' : 'text-gray-900'}`}>
            {stats.urgentDeadlines}
            <span className={`text-xs font-normal ml-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>within 3 days</span>
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'}`}>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-green-400">📧</span>
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Follow-ups</span>
          </div>
          <div className={`text-xl font-bold ${stats.pendingFollowups > 0 ? 'text-orange-400' : isDark ? 'text-white' : 'text-gray-900'}`}>
            {stats.pendingFollowups}
            <span className={`text-xs font-normal ml-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>pending</span>
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'}`}>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-neon-purple">📊</span>
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Total Events</span>
          </div>
          <div className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {filteredEvents.length}
            <span className={`text-xs font-normal ml-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>tracked</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className={`lg:col-span-2 rounded-xl border overflow-hidden ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          {/* Calendar Header */}
          <div className={`p-4 border-b flex items-center justify-between ${isDark ? 'border-white/5' : 'border-black/5'}`}>
            <div className="flex items-center gap-4">
              <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {monthNames[currentMonth]} {currentYear}
              </h2>
              <button
                onClick={goToToday}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Today
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={prevMonth}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6"/>
                </svg>
              </button>
              <button
                onClick={nextMonth}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="p-4">
            {/* Day Headers */}
            <div className="grid grid-cols-7 mb-2">
              {dayNames.map(day => (
                <div key={day} className={`text-center text-xs font-medium py-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  {day}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1">
              {/* Empty cells for days before month starts */}
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}

              {/* Days of month */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const dayEvents = getEventsForDate(day)
                const hasEvents = dayEvents.length > 0

                return (
                  <motion.div
                    key={day}
                    whileHover={{ scale: 1.05 }}
                    onClick={() => hasEvents && setSelectedEvent(dayEvents[0])}
                    className={`aspect-square p-1 rounded-lg transition-colors relative ${
                      isToday(day)
                        ? 'bg-neon-cyan/10 border border-neon-cyan/30'
                        : hasEvents
                          ? isDark
                            ? 'bg-white/5 hover:bg-white/10 cursor-pointer'
                            : 'bg-gray-50 hover:bg-gray-100 cursor-pointer'
                          : isPast(day)
                            ? isDark ? 'opacity-50' : 'opacity-40'
                            : ''
                    }`}
                  >
                    <div className={`text-xs text-center font-medium ${
                      isToday(day)
                        ? 'text-neon-cyan'
                        : hasEvents
                          ? isDark ? 'text-white' : 'text-gray-900'
                          : isDark ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {day}
                    </div>
                    {hasEvents && (
                      <div className="flex justify-center gap-0.5 mt-1 flex-wrap">
                        {dayEvents.slice(0, 3).map((event, idx) => (
                          <div
                            key={idx}
                            className={`w-1.5 h-1.5 rounded-full ${eventTypeConfig[event.eventType].color}`}
                            title={event.eventTitle}
                          />
                        ))}
                        {dayEvents.length > 3 && (
                          <span className="text-[8px] text-gray-500">+{dayEvents.length - 3}</span>
                        )}
                      </div>
                    )}
                  </motion.div>
                )
              })}
            </div>
          </div>

          {/* Legend */}
          <div className={`px-4 pb-4 flex flex-wrap gap-4 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {Object.entries(eventTypeConfig).map(([type, config]) => (
              <div key={type} className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${config.color}`} />
                <span>{config.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Events Sidebar */}
        <div className="space-y-4">
          {/* Upcoming Events */}
          <div className={`rounded-xl border overflow-hidden ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Next 7 Days
              </h3>
            </div>
            <div className="p-2 max-h-96 overflow-y-auto">
              {upcomingEvents.length === 0 ? (
                <div className={`p-4 text-center text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  No upcoming events this week
                </div>
              ) : (
                <div className="space-y-1">
                  {upcomingEvents.map((event, idx) => (
                    <motion.div
                      key={`${event.id}-${event.eventType}-${idx}`}
                      whileHover={{ scale: 1.01 }}
                      onClick={() => onViewJob?.(event)}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          eventTypeConfig[event.eventType].lightColor
                        }`}>
                          <span className="text-sm">
                            {eventTypeConfig[event.eventType].icon}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {event.company}
                          </p>
                          <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {event.title}
                          </p>
                          <p className={`text-xs mt-1 ${eventTypeConfig[event.eventType].textColor}`}>
                            {new Date(event.eventDate).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric'
                            })}
                            {event.eventType === 'interview' && (
                              <span className="ml-1">
                                {new Date(event.eventDate).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            )}
                          </p>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded capitalize ${
                          eventTypeConfig[event.eventType].lightColor
                        } ${eventTypeConfig[event.eventType].textColor}`}>
                          {event.eventType}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Add Buttons */}
          <div className={`rounded-xl p-4 border ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Quick Actions
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => setShowAddModal(true)}
                disabled={jobs.length === 0}
                className={`w-full p-3 rounded-lg text-left flex items-center gap-3 transition-colors ${
                  isDark ? 'bg-blue-500/10 hover:bg-blue-500/20' : 'bg-blue-50 hover:bg-blue-100'
                } disabled:opacity-50`}
              >
                <span className="text-lg">📹</span>
                <span className={`text-sm ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>Schedule Interview</span>
              </button>
              <button
                onClick={() => {
                  // Find a job without deadline
                  const jobWithoutDeadline = jobs.find(j => !j.deadline && j.status !== 'rejected' && j.status !== 'offer')
                  if (jobWithoutDeadline && onViewJob) {
                    onViewJob(jobWithoutDeadline)
                  }
                }}
                className={`w-full p-3 rounded-lg text-left flex items-center gap-3 transition-colors ${
                  isDark ? 'bg-red-500/10 hover:bg-red-500/20' : 'bg-red-50 hover:bg-red-100'
                }`}
              >
                <span className="text-lg">⏰</span>
                <span className={`text-sm ${isDark ? 'text-red-400' : 'text-red-600'}`}>Set Deadline</span>
              </button>
              <button
                onClick={() => {
                  // Find a job that needs follow-up
                  const jobForFollowup = jobs.find(j => j.status === 'applied' && !j.follow_up_date)
                  if (jobForFollowup && onViewJob) {
                    onViewJob(jobForFollowup)
                  }
                }}
                className={`w-full p-3 rounded-lg text-left flex items-center gap-3 transition-colors ${
                  isDark ? 'bg-green-500/10 hover:bg-green-500/20' : 'bg-green-50 hover:bg-green-100'
                }`}
              >
                <span className="text-lg">📧</span>
                <span className={`text-sm ${isDark ? 'text-green-400' : 'text-green-600'}`}>Schedule Follow-up</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add Interview Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-xl overflow-hidden border ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              <div className={`p-4 border-b flex items-center justify-between ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Schedule Interview
                </h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className={`p-1 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Select Job
                  </label>
                  <select
                    value={newInterview.jobId}
                    onChange={(e) => setNewInterview(prev => ({ ...prev, jobId: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white'
                        : 'bg-gray-50 border-black/10 text-gray-900'
                    }`}
                  >
                    <option value="">Select a job...</option>
                    {jobs.map(job => (
                      <option key={job.id} value={job.id}>
                        {job.title} at {job.company}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Date
                    </label>
                    <input
                      type="date"
                      value={newInterview.date}
                      onChange={(e) => setNewInterview(prev => ({ ...prev, date: e.target.value }))}
                      className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white'
                          : 'bg-gray-50 border-black/10 text-gray-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Time
                    </label>
                    <input
                      type="time"
                      value={newInterview.time}
                      onChange={(e) => setNewInterview(prev => ({ ...prev, time: e.target.value }))}
                      className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white'
                          : 'bg-gray-50 border-black/10 text-gray-900'
                      }`}
                    />
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Interview Type
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {['video', 'phone', 'onsite', 'technical'].map(type => (
                      <button
                        key={type}
                        onClick={() => setNewInterview(prev => ({ ...prev, type }))}
                        className={`p-2 rounded-lg text-center transition-colors border ${
                          newInterview.type === type
                            ? isDark
                              ? 'bg-neon-cyan/10 border-neon-cyan text-neon-cyan'
                              : 'bg-cyan-50 border-cyan-400 text-cyan-600'
                            : isDark
                              ? 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                              : 'bg-gray-50 border-black/10 text-gray-500 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-lg block">{interviewTypeIcons[type]}</span>
                        <span className="text-[10px] capitalize">{type}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Notes (Optional)
                  </label>
                  <textarea
                    value={newInterview.notes}
                    onChange={(e) => setNewInterview(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Meeting link, interviewer name, topics to prepare..."
                    rows={2}
                    className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors resize-none ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                        : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                    }`}
                  />
                </div>
              </div>
              <div className={`p-4 border-t flex justify-end gap-2 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <button
                  onClick={() => setShowAddModal(false)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isDark
                      ? 'text-gray-400 hover:bg-white/10'
                      : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddInterview}
                  disabled={!newInterview.jobId || !newInterview.date}
                  className="px-4 py-2 bg-neon-cyan text-black rounded-lg text-sm font-medium hover:bg-neon-cyan/80 transition-colors disabled:opacity-50"
                >
                  Schedule
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Event Detail Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedEvent(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-xl overflow-hidden border ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      eventTypeConfig[selectedEvent.eventType].lightColor
                    }`}>
                      <span className="text-2xl">
                        {eventTypeConfig[selectedEvent.eventType].icon}
                      </span>
                    </div>
                    <div>
                      <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {selectedEvent.company}
                      </h3>
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {selectedEvent.title}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedEvent(null)}
                    className={`p-1 rounded-lg transition-colors ${
                      isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                    }`}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </div>
              </div>
              <div className="p-4 space-y-4">
                <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={eventTypeConfig[selectedEvent.eventType].textColor}>
                      {eventTypeConfig[selectedEvent.eventType].icon}
                    </span>
                    <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {selectedEvent.eventType === 'interview' ? 'Interview Date' :
                       selectedEvent.eventType === 'deadline' ? 'Application Deadline' : 'Follow-up Date'}
                    </span>
                  </div>
                  <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {new Date(selectedEvent.eventDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      ...(selectedEvent.eventType === 'interview' ? { hour: '2-digit', minute: '2-digit' } : {})
                    })}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Event Type</span>
                    <p className={`text-sm font-medium capitalize ${eventTypeConfig[selectedEvent.eventType].textColor}`}>
                      {selectedEvent.eventType}
                    </p>
                  </div>
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Job Status</span>
                    <p className={`text-sm font-medium capitalize ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {selectedEvent.status}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    onViewJob?.(selectedEvent)
                    setSelectedEvent(null)
                  }}
                  className="w-full flex items-center justify-center gap-2 p-3 rounded-lg bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20 transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                  <span className="text-sm font-medium">View Job Details</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Google Calendar Sync Modal */}
      <GoogleCalendarSync
        jobs={jobs}
        isOpen={showGoogleSync}
        onClose={() => setShowGoogleSync(false)}
      />

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        feature="calendarSync"
      />
    </div>
  )
}

export default InterviewCalendarPage
