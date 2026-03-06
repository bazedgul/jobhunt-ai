import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

function InterviewCalendarPage({ jobs, onUpdateJob }) {
  const { isDark } = useTheme()
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedInterview, setSelectedInterview] = useState(null)
  const [newInterview, setNewInterview] = useState({
    jobId: '',
    date: '',
    time: '',
    type: 'video',
    notes: '',
    reminder: true
  })

  // Get interviews from jobs
  const interviews = useMemo(() => {
    return jobs
      .filter(j => j.status === 'interview' || j.interview_date)
      .map(j => ({
        ...j,
        interviewDate: j.interview_date || j.applied_date || j.created_at
      }))
      .sort((a, b) => new Date(a.interviewDate) - new Date(b.interviewDate))
  }, [jobs])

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

  // Get interviews for a specific date
  const getInterviewsForDate = (day) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return interviews.filter(interview => {
      const intDate = new Date(interview.interviewDate).toISOString().split('T')[0]
      return intDate === dateStr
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

  // Upcoming interviews
  const upcomingInterviews = useMemo(() => {
    const now = new Date()
    return interviews.filter(i => new Date(i.interviewDate) >= now).slice(0, 5)
  }, [interviews])

  // Past interviews
  const pastInterviews = useMemo(() => {
    const now = new Date()
    return interviews.filter(i => new Date(i.interviewDate) < now).slice(0, 5)
  }, [interviews])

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

  const interviewTypeColors = {
    video: 'bg-blue-500',
    phone: 'bg-green-500',
    onsite: 'bg-purple-500',
    technical: 'bg-orange-500'
  }

  const interviewTypeIcons = {
    video: '📹',
    phone: '📞',
    onsite: '🏢',
    technical: '💻'
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Interview Calendar
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Track and manage your upcoming interviews
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          disabled={jobs.length === 0}
          className="px-4 py-2 bg-neon-cyan text-black rounded-lg text-sm font-medium hover:bg-neon-cyan/80 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Interview
        </button>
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
                const dayInterviews = getInterviewsForDate(day)
                const hasInterview = dayInterviews.length > 0

                return (
                  <motion.div
                    key={day}
                    whileHover={{ scale: 1.05 }}
                    onClick={() => hasInterview && setSelectedInterview(dayInterviews[0])}
                    className={`aspect-square p-1 rounded-lg transition-colors relative ${
                      isToday(day)
                        ? 'bg-neon-cyan/10 border border-neon-cyan/30'
                        : hasInterview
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
                        : hasInterview
                          ? isDark ? 'text-white' : 'text-gray-900'
                          : isDark ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {day}
                    </div>
                    {hasInterview && (
                      <div className="flex justify-center gap-0.5 mt-1 flex-wrap">
                        {dayInterviews.slice(0, 3).map((interview, idx) => (
                          <div
                            key={idx}
                            className={`w-1.5 h-1.5 rounded-full ${
                              interviewTypeColors[interview.interview_type] || 'bg-neon-purple'
                            }`}
                          />
                        ))}
                        {dayInterviews.length > 3 && (
                          <span className="text-[8px] text-gray-500">+{dayInterviews.length - 3}</span>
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
            {Object.entries(interviewTypeColors).map(([type, color]) => (
              <div key={type} className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${color}`} />
                <span className="capitalize">{type}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming & Past Interviews */}
        <div className="space-y-4">
          {/* Upcoming */}
          <div className={`rounded-xl border overflow-hidden ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Upcoming Interviews
              </h3>
            </div>
            <div className="p-2">
              {upcomingInterviews.length === 0 ? (
                <div className={`p-4 text-center text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  No upcoming interviews
                </div>
              ) : (
                <div className="space-y-1">
                  {upcomingInterviews.map(interview => (
                    <motion.div
                      key={interview.id}
                      whileHover={{ scale: 1.01 }}
                      onClick={() => setSelectedInterview(interview)}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-lg">
                          {interviewTypeIcons[interview.interview_type] || '📅'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {interview.company}
                          </p>
                          <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {interview.title}
                          </p>
                          <p className={`text-xs mt-1 ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}>
                            {new Date(interview.interviewDate).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Past */}
          <div className={`rounded-xl border overflow-hidden ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Past Interviews
              </h3>
            </div>
            <div className="p-2">
              {pastInterviews.length === 0 ? (
                <div className={`p-4 text-center text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  No past interviews
                </div>
              ) : (
                <div className="space-y-1">
                  {pastInterviews.map(interview => (
                    <div
                      key={interview.id}
                      className={`p-3 rounded-lg ${isDark ? 'opacity-60' : 'opacity-70'}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-lg opacity-50">
                          {interviewTypeIcons[interview.interview_type] || '📅'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm truncate ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {interview.company}
                          </p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            {new Date(interview.interviewDate).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          interview.status === 'offer'
                            ? 'bg-neon-green/10 text-neon-green'
                            : interview.status === 'rejected'
                              ? 'bg-red-500/10 text-red-400'
                              : isDark ? 'bg-white/5 text-gray-500' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {interview.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className={`rounded-xl p-4 border ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Interview Stats
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="text-xl font-bold text-neon-cyan">{upcomingInterviews.length}</div>
                <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Upcoming</div>
              </div>
              <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="text-xl font-bold text-neon-purple">{interviews.length}</div>
                <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Total</div>
              </div>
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

      {/* Interview Detail Modal */}
      <AnimatePresence>
        {selectedInterview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedInterview(null)}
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
                    <span className="text-3xl">
                      {interviewTypeIcons[selectedInterview.interview_type] || '📅'}
                    </span>
                    <div>
                      <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {selectedInterview.company}
                      </h3>
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {selectedInterview.title}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedInterview(null)}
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
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-neon-cyan">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                      <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                    <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Date & Time</span>
                  </div>
                  <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {new Date(selectedInterview.interviewDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Type</span>
                    <p className={`text-sm font-medium capitalize ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {selectedInterview.interview_type || 'Video Call'}
                    </p>
                  </div>
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Status</span>
                    <p className={`text-sm font-medium capitalize ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {selectedInterview.status}
                    </p>
                  </div>
                </div>

                {selectedInterview.interview_notes && (
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Notes</span>
                    <p className={`text-sm mt-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {selectedInterview.interview_notes}
                    </p>
                  </div>
                )}

                {selectedInterview.url && (
                  <a
                    href={selectedInterview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 rounded-lg bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20 transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                    </svg>
                    <span className="text-sm font-medium">View Job Posting</span>
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default InterviewCalendarPage
