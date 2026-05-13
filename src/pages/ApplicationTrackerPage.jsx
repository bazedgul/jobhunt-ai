/**
 * Application Tracker Page
 * Track job applications with timeline history
 */

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import {
  STAGES,
  getApplications,
  getJobTimeline,
  addHistoryEntry,
  getApplicationStats,
} from '../lib/applicationTrackerApi'

// Icons
const Icons = {
  search: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>,
  filter: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  timeline: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  close: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  building: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>,
  calendar: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  mail: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  x: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  chevronDown: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>,
  plus: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
}

// Stage Badge Component
const StageBadge = ({ stage, size = 'sm' }) => {
  const config = STAGES[stage] || STAGES.saved
  const colors = {
    gray: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    orange: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    pink: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
    green: 'bg-green-500/10 text-green-400 border-green-500/20',
    red: 'bg-red-500/10 text-red-400 border-red-500/20',
  }

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'

  return (
    <span className={`inline-flex items-center rounded-full border font-medium ${colors[config.color]} ${sizeClass}`}>
      {config.label}
    </span>
  )
}

// Timeline Event Component
const TimelineEvent = ({ event, isLast, isDark }) => {
  const config = STAGES[event.stage] || STAGES.saved
  const colors = {
    gray: 'bg-gray-500',
    blue: 'bg-blue-500',
    cyan: 'bg-cyan-500',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500',
    pink: 'bg-pink-500',
    green: 'bg-green-500',
    red: 'bg-red-500',
  }

  return (
    <div className="flex gap-3">
      {/* Timeline line and dot */}
      <div className="flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full ${colors[config.color]}`} />
        {!isLast && (
          <div className={`w-0.5 flex-1 min-h-[40px] ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 pb-4">
        <div className="flex items-center gap-2">
          <StageBadge stage={event.stage} />
          <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {new Date(event.created_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>

        {/* Source */}
        <div className={`flex items-center gap-1 mt-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {event.source === 'email' ? Icons.mail : Icons.check}
          <span className="capitalize">{event.source}</span>
        </div>

        {/* Email preview if available */}
        {event.email_sync && (
          <div className={`mt-2 p-2 rounded-lg text-xs ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
            <p className={`font-medium truncate ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              {event.email_sync.subject}
            </p>
            <p className={`truncate mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
              {event.email_sync.snippet}
            </p>
          </div>
        )}

        {/* Notes */}
        {event.notes && (
          <p className={`mt-1 text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            {event.notes}
          </p>
        )}
      </div>
    </div>
  )
}

// Application Card Component
const ApplicationCard = ({ app, onSelect, isDark }) => {
  const stageConfig = STAGES[app.latest_stage] || STAGES.saved

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onSelect(app)}
      className={`p-4 rounded-xl border cursor-pointer transition-all ${
        isDark
          ? 'bg-white/[0.02] border-white/10 hover:bg-white/[0.04] hover:border-white/20'
          : 'bg-white border-gray-200 hover:border-gray-300 shadow-sm'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {app.title}
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{Icons.building}</span>
            <span className={`text-sm truncate ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              {app.company || 'Unknown Company'}
            </span>
          </div>
        </div>
        <StageBadge stage={app.latest_stage} />
      </div>

      <div className={`flex items-center justify-between mt-3 pt-3 border-t text-xs ${
        isDark ? 'border-white/5 text-gray-500' : 'border-gray-100 text-gray-400'
      }`}>
        <div className="flex items-center gap-1">
          {Icons.calendar}
          <span>{new Date(app.last_update).toLocaleDateString()}</span>
        </div>
        <div className="flex items-center gap-1">
          {Icons.timeline}
          <span>{app.history_count || 1} updates</span>
        </div>
      </div>
    </motion.div>
  )
}

// Timeline Modal
const TimelineModal = ({ app, isOpen, onClose, isDark, userId }) => {
  const [timeline, setTimeline] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddStage, setShowAddStage] = useState(false)
  const [selectedStage, setSelectedStage] = useState('')

  useEffect(() => {
    if (isOpen && app) {
      loadTimeline()
    }
  }, [isOpen, app])

  const loadTimeline = async () => {
    setLoading(true)
    const { data } = await getJobTimeline(app.id)
    setTimeline(data || [])
    setLoading(false)
  }

  const handleAddStage = async () => {
    if (!selectedStage) return
    await addHistoryEntry(userId, app.id, selectedStage, { source: 'manual' })
    setShowAddStage(false)
    setSelectedStage('')
    loadTimeline()
  }

  if (!isOpen) return null

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div
          className={`w-full max-w-lg max-h-[80vh] rounded-2xl shadow-xl border overflow-hidden flex flex-col ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className={`p-5 border-b flex-shrink-0 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {app.title}
                </h2>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {app.company}
                </p>
              </div>
              <button
                onClick={onClose}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {Icons.close}
              </button>
            </div>
            <div className="mt-3">
              <StageBadge stage={app.latest_stage} size="md" />
            </div>
          </div>

          {/* Timeline */}
          <div className="flex-1 overflow-y-auto p-5">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex gap-3 animate-pulse">
                    <div className={`w-3 h-3 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
                    <div className="flex-1">
                      <div className={`h-4 w-24 rounded ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
                      <div className={`h-3 w-32 rounded mt-2 ${isDark ? 'bg-white/5' : 'bg-gray-100'}`} />
                    </div>
                  </div>
                ))}
              </div>
            ) : timeline.length > 0 ? (
              <div>
                {timeline.map((event, idx) => (
                  <TimelineEvent
                    key={event.id}
                    event={event}
                    isLast={idx === timeline.length - 1}
                    isDark={isDark}
                  />
                ))}
              </div>
            ) : (
              <div className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                <p>No timeline history yet</p>
                <p className="text-sm mt-1">Updates will appear here automatically from emails</p>
              </div>
            )}
          </div>

          {/* Add Stage */}
          <div className={`p-4 border-t flex-shrink-0 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            {showAddStage ? (
              <div className="flex gap-2">
                <select
                  value={selectedStage}
                  onChange={(e) => setSelectedStage(e.target.value)}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white'
                      : 'bg-gray-50 border-gray-200 text-gray-900'
                  } border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50`}
                >
                  <option value="">Select Stage</option>
                  {Object.entries(STAGES).map(([key, config]) => (
                    <option key={key} value={key}>{config.label}</option>
                  ))}
                </select>
                <button
                  onClick={handleAddStage}
                  disabled={!selectedStage}
                  className="px-4 py-2 bg-neon-cyan text-dark-900 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  Add
                </button>
                <button
                  onClick={() => setShowAddStage(false)}
                  className={`px-4 py-2 rounded-lg text-sm ${
                    isDark ? 'text-gray-400 hover:bg-white/5' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAddStage(true)}
                className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isDark
                    ? 'text-gray-400 hover:text-white hover:bg-white/5'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {Icons.plus}
                Add Stage Manually
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </>
  )
}

// Main Page Component
const ApplicationTrackerPage = () => {
  const { user } = useAuth()
  const { isDark } = useTheme()

  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStage, setFilterStage] = useState('all')
  const [selectedApp, setSelectedApp] = useState(null)

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    setLoading(true)
    const [appsResult, statsResult] = await Promise.all([
      getApplications(user.id),
      getApplicationStats(user.id),
    ])
    setApplications(appsResult.data || [])
    setStats(statsResult.data)
    setLoading(false)
  }

  // Filter applications
  const filteredApps = useMemo(() => {
    let result = applications

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(app =>
        app.title?.toLowerCase().includes(query) ||
        app.company?.toLowerCase().includes(query)
      )
    }

    if (filterStage !== 'all') {
      result = result.filter(app => app.latest_stage === filterStage)
    }

    return result
  }, [applications, searchQuery, filterStage])

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: stats?.total || 0, color: 'cyan' },
          { label: 'Applied', value: stats?.by_status?.applied || 0, color: 'blue' },
          { label: 'Interview', value: stats?.by_status?.interview || 0, color: 'purple' },
          { label: 'This Week', value: stats?.this_week || 0, color: 'green' },
        ].map(stat => (
          <div
            key={stat.label}
            className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
            }`}
          >
            <p className={`text-2xl font-bold ${
              stat.color === 'cyan' ? 'text-neon-cyan' :
              stat.color === 'blue' ? 'text-blue-500' :
              stat.color === 'purple' ? 'text-purple-500' : 'text-green-500'
            }`}>{stat.value}</p>
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {Icons.search}
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search applications..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
              isDark
                ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
            }`}
          />
        </div>

        <select
          value={filterStage}
          onChange={(e) => setFilterStage(e.target.value)}
          className={`px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
            isDark
              ? 'bg-white/5 border-white/10 text-white'
              : 'bg-white border-gray-200 text-gray-900'
          }`}
        >
          <option value="all">All Stages</option>
          {Object.entries(STAGES).map(([key, config]) => (
            <option key={key} value={key}>{config.label}</option>
          ))}
        </select>
      </div>

      {/* Applications List */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`p-4 rounded-xl animate-pulse ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
              <div className={`h-5 w-48 rounded ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
              <div className={`h-4 w-32 rounded mt-2 ${isDark ? 'bg-white/5' : 'bg-gray-100'}`} />
            </div>
          ))}
        </div>
      ) : filteredApps.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-3">
          {filteredApps.map(app => (
            <ApplicationCard
              key={app.id}
              app={app}
              onSelect={setSelectedApp}
              isDark={isDark}
            />
          ))}
        </div>
      ) : (
        <div className={`text-center py-16 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center ${
            isDark ? 'bg-white/5 text-gray-600' : 'bg-gray-100 text-gray-400'
          }`}>
            {Icons.timeline}
          </div>
          <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {applications.length === 0 ? 'No applications yet' : 'No matching applications'}
          </h3>
          <p className={`text-sm max-w-md mx-auto ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            {applications.length === 0
              ? 'Save jobs and apply to start tracking your applications'
              : 'Try different search terms or filters'}
          </p>
        </div>
      )}

      {/* Timeline Modal */}
      <AnimatePresence>
        {selectedApp && (
          <TimelineModal
            app={selectedApp}
            isOpen={true}
            onClose={() => setSelectedApp(null)}
            isDark={isDark}
            userId={user?.id}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

export default ApplicationTrackerPage
