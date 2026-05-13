import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const Icons = {
  clock: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  warning: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
}

function UpcomingDeadlines({ jobs, onViewJob }) {
  const { isDark } = useTheme()

  const deadlines = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    return jobs
      .filter(job => job.deadline && job.status !== 'rejected' && job.status !== 'offer')
      .map(job => {
        const deadlineDate = new Date(job.deadline)
        deadlineDate.setHours(0, 0, 0, 0)
        const diffDays = Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24))
        return { ...job, daysLeft: diffDays }
      })
      .filter(job => job.daysLeft >= -7) // Include expired up to 7 days ago
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 5)
  }, [jobs])

  const getStatusStyle = (daysLeft) => {
    if (daysLeft < 0) return { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' }
    if (daysLeft === 0) return { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' }
    if (daysLeft <= 3) return { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/20' }
    if (daysLeft <= 7) return { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/20' }
    return { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/20' }
  }

  const getStatusText = (daysLeft) => {
    if (daysLeft < 0) return `${Math.abs(daysLeft)}d ago`
    if (daysLeft === 0) return 'Today!'
    return `${daysLeft}d left`
  }

  if (deadlines.length === 0) {
    return (
      <div className={`rounded-xl p-4 border ${
        isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'
      }`}>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-neon-orange">{Icons.clock}</span>
          <h3 className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Upcoming Deadlines
          </h3>
        </div>
        <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          No deadlines set. Add deadlines to jobs to track them here.
        </p>
      </div>
    )
  }

  return (
    <div className={`rounded-xl p-4 border ${
      isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'
    }`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-neon-orange">{Icons.clock}</span>
          <h3 className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Upcoming Deadlines
          </h3>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
        }`}>
          {deadlines.length}
        </span>
      </div>

      <div className="space-y-2">
        {deadlines.map((job, index) => {
          const style = getStatusStyle(job.daysLeft)
          return (
            <motion.div
              key={job.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => onViewJob?.(job)}
              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium flex-shrink-0 ${
                  isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
                }`}>
                  {job.company?.charAt(0) || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {job.title}
                  </p>
                  <p className={`text-[10px] truncate ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    {job.company}
                  </p>
                </div>
              </div>
              <div className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium ${style.bg} ${style.text} ${style.border} border`}>
                {job.daysLeft <= 0 && Icons.warning}
                {getStatusText(job.daysLeft)}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export default UpcomingDeadlines
