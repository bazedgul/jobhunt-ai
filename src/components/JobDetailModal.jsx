import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  notes: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  ),
  tag: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
      <line x1="7" y1="7" x2="7.01" y2="7"/>
    </svg>
  ),
  clock: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  calendar: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  bell: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  link: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  x: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

// Predefined tag colors
const TAG_COLORS = [
  { name: 'Priority', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  { name: 'Remote', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  { name: 'Referral', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
  { name: 'Dream Job', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  { name: 'Easy Apply', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  { name: 'Follow Up', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
]

const JobDetailModal = ({ isOpen, job, onClose, onUpdate }) => {
  const { isDark } = useTheme()
  const [notes, setNotes] = useState('')
  const [tags, setTags] = useState([])
  const [newTag, setNewTag] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [deadline, setDeadline] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (job) {
      setNotes(job.notes || '')
      setTags(job.tags || [])
      setFollowUpDate(job.follow_up_date || '')
      setDeadline(job.deadline || '')
    }
  }, [job])

  if (!isOpen || !job) return null

  const handleSave = async () => {
    setIsSaving(true)
    await onUpdate(job.id, {
      notes,
      tags,
      follow_up_date: followUpDate,
      deadline
    })
    setIsSaving(false)
    onClose()
  }

  const addTag = (tagName) => {
    if (tagName && !tags.includes(tagName)) {
      setTags([...tags, tagName])
    }
    setNewTag('')
  }

  const removeTag = (tagName) => {
    setTags(tags.filter(t => t !== tagName))
  }

  const getDaysSince = (date) => {
    if (!date) return null
    const days = Math.floor((new Date() - new Date(date)) / (1000 * 60 * 60 * 24))
    return days
  }

  const daysSinceApplied = job.applied_date ? getDaysSince(job.applied_date) : null
  const daysSinceSaved = getDaysSince(job.created_at)

  const getFollowUpStatus = () => {
    if (!followUpDate) return null
    const days = getDaysSince(followUpDate)
    if (days > 0) return { text: `${days} days overdue`, color: 'text-red-400' }
    if (days === 0) return { text: 'Today!', color: 'text-yellow-400' }
    return { text: `In ${Math.abs(days)} days`, color: 'text-green-400' }
  }

  const getDeadlineStatus = () => {
    if (!deadline) return null
    const days = getDaysSince(deadline)
    if (days > 0) return { text: `Expired ${days} days ago`, color: 'text-red-400', urgent: false }
    if (days === 0) return { text: 'Due Today!', color: 'text-red-400', urgent: true }
    if (days >= -3) return { text: `${Math.abs(days)} days left`, color: 'text-orange-400', urgent: true }
    if (days >= -7) return { text: `${Math.abs(days)} days left`, color: 'text-yellow-400', urgent: false }
    return { text: `${Math.abs(days)} days left`, color: 'text-green-400', urgent: false }
  }

  const followUpStatus = getFollowUpStatus()
  const deadlineStatus = getDeadlineStatus()

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col rounded-xl border shadow-2xl pointer-events-auto ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`flex items-start justify-between p-5 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <div className="flex-1 min-w-0 pr-4">
                  <h2 className={`text-lg font-semibold truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {job.title}
                  </h2>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {job.company} • {job.location}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors shrink-0 ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/10 text-gray-500'
                  }`}
                >
                  {Icons.close}
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Quick Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className="flex items-center gap-2 text-neon-cyan mb-1">
                      {Icons.calendar}
                      <span className="text-xs">Saved</span>
                    </div>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {daysSinceSaved} days ago
                    </p>
                  </div>

                  {job.status === 'applied' && daysSinceApplied !== null && (
                    <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                      <div className="flex items-center gap-2 text-neon-purple mb-1">
                        {Icons.clock}
                        <span className="text-xs">Applied</span>
                      </div>
                      <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {daysSinceApplied} days ago
                        {daysSinceApplied >= 7 && (
                          <span className="ml-2 text-xs text-orange-400">Follow up!</span>
                        )}
                      </p>
                    </div>
                  )}

                  {job.salary_min && (
                    <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                      <div className="flex items-center gap-2 text-neon-green mb-1">
                        <span className="text-xs">Salary</span>
                      </div>
                      <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        ${(job.salary_min/1000).toFixed(0)}k - ${(job.salary_max/1000).toFixed(0)}k
                      </p>
                    </div>
                  )}

                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className="flex items-center gap-2 text-gray-400 mb-1">
                      <span className="text-xs">Source</span>
                    </div>
                    <p className={`text-sm font-medium capitalize ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {job.source}
                    </p>
                  </div>
                </div>

                {/* Tags Section */}
                <div>
                  <label className={`flex items-center gap-2 text-sm font-medium mb-3 ${
                    isDark ? 'text-white' : 'text-gray-900'
                  }`}>
                    {Icons.tag} Tags
                  </label>

                  {/* Current Tags */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {tags.map((tag) => {
                      const tagColor = TAG_COLORS.find(t => t.name === tag)?.color ||
                        'bg-gray-500/20 text-gray-400 border-gray-500/30'
                      return (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs border ${tagColor}`}
                        >
                          {tag}
                          <button onClick={() => removeTag(tag)} className="hover:opacity-70">
                            {Icons.x}
                          </button>
                        </span>
                      )
                    })}
                    {tags.length === 0 && (
                      <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        No tags yet
                      </span>
                    )}
                  </div>

                  {/* Quick Add Tags */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {TAG_COLORS.filter(t => !tags.includes(t.name)).map((tag) => (
                      <button
                        key={tag.name}
                        onClick={() => addTag(tag.name)}
                        className={`px-2 py-1 rounded-md text-xs border transition-colors ${
                          isDark
                            ? 'border-white/10 text-gray-400 hover:border-white/20'
                            : 'border-black/10 text-gray-500 hover:border-black/20'
                        }`}
                      >
                        + {tag.name}
                      </button>
                    ))}
                  </div>

                  {/* Custom Tag Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && addTag(newTag)}
                      placeholder="Add custom tag..."
                      className={`flex-1 px-3 py-2 rounded-lg text-sm border focus:outline-none focus:border-neon-cyan/50 ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                          : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                      }`}
                    />
                    <button
                      onClick={() => addTag(newTag)}
                      disabled={!newTag}
                      className="px-3 py-2 bg-neon-cyan/10 text-neon-cyan rounded-lg text-sm hover:bg-neon-cyan/20 disabled:opacity-50"
                    >
                      {Icons.plus}
                    </button>
                  </div>
                </div>

                {/* Application Deadline */}
                <div>
                  <label className={`flex items-center gap-2 text-sm font-medium mb-3 ${
                    isDark ? 'text-white' : 'text-gray-900'
                  }`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    Application Deadline
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className={`flex-1 px-3 py-2 rounded-lg text-sm border focus:outline-none focus:border-neon-cyan/50 ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white'
                          : 'bg-gray-50 border-gray-200 text-gray-900'
                      }`}
                    />
                    {deadlineStatus && (
                      <span className={`text-sm font-medium flex items-center gap-1 ${deadlineStatus.color}`}>
                        {deadlineStatus.urgent && (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                          </svg>
                        )}
                        {deadlineStatus.text}
                      </span>
                    )}
                  </div>
                  {deadline && (
                    <button
                      onClick={() => setDeadline('')}
                      className={`mt-2 text-xs ${isDark ? 'text-gray-500 hover:text-gray-400' : 'text-gray-400 hover:text-gray-500'}`}
                    >
                      Clear deadline
                    </button>
                  )}
                </div>

                {/* Follow-up Reminder */}
                <div>
                  <label className={`flex items-center gap-2 text-sm font-medium mb-3 ${
                    isDark ? 'text-white' : 'text-gray-900'
                  }`}>
                    {Icons.bell} Follow-up Reminder
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className={`flex-1 px-3 py-2 rounded-lg text-sm border focus:outline-none focus:border-neon-cyan/50 ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white'
                          : 'bg-gray-50 border-gray-200 text-gray-900'
                      }`}
                    />
                    {followUpStatus && (
                      <span className={`text-sm font-medium ${followUpStatus.color}`}>
                        {followUpStatus.text}
                      </span>
                    )}
                  </div>
                </div>

                {/* Notes Section */}
                <div>
                  <label className={`flex items-center gap-2 text-sm font-medium mb-3 ${
                    isDark ? 'text-white' : 'text-gray-900'
                  }`}>
                    {Icons.notes} Notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add your notes about this job... (recruiter contact, interview notes, etc.)"
                    rows={4}
                    className={`w-full px-3 py-2 rounded-lg text-sm border focus:outline-none focus:border-neon-cyan/50 resize-none ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                </div>

                {/* Job Link */}
                <div>
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-neon-cyan hover:underline text-sm"
                  >
                    {Icons.link}
                    Open Job Posting
                  </a>
                </div>
              </div>

              {/* Footer */}
              <div className={`flex items-center justify-end gap-3 p-5 border-t shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <button
                  onClick={onClose}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isDark
                      ? 'bg-white/5 text-white hover:bg-white/10'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-4 py-2 bg-neon-cyan text-black rounded-lg text-sm font-medium hover:bg-neon-cyan/90 disabled:opacity-50 flex items-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      {Icons.check}
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export default JobDetailModal
