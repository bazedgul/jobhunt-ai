import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

const JobComparisonModal = ({ isOpen, jobs, onClose }) => {
  const { isDark } = useTheme()

  if (!isOpen || jobs.length < 2) return null

  const getMatchColor = (score) => {
    if (score >= 80) return 'text-neon-green'
    if (score >= 60) return 'text-neon-cyan'
    if (score >= 40) return 'text-neon-orange'
    return 'text-gray-400'
  }

  const getMatchBg = (score) => {
    if (score >= 80) return 'bg-neon-green'
    if (score >= 60) return 'bg-neon-cyan'
    if (score >= 40) return 'bg-neon-orange'
    return 'bg-gray-400'
  }

  // Find best values for highlighting
  const bestMatchIndex = jobs.reduce((best, job, i) =>
    (job.match_score || 0) > (jobs[best]?.match_score || 0) ? i : best, 0)

  const bestSalaryIndex = jobs.reduce((best, job, i) => {
    const currentMax = job.salary_max || job.salary_min || 0
    const bestMax = jobs[best]?.salary_max || jobs[best]?.salary_min || 0
    return currentMax > bestMax ? i : best
  }, 0)

  const formatSalary = (job) => {
    if (!job.salary_min && !job.salary_max) return '-'
    const min = job.salary_min ? `$${(job.salary_min/1000).toFixed(0)}k` : ''
    const max = job.salary_max ? `$${(job.salary_max/1000).toFixed(0)}k` : ''
    if (min && max) return `${min} - ${max}`
    return min || max
  }

  // Comparison attributes
  const attributes = [
    { label: 'Company', getValue: (j) => j.company },
    { label: 'Location', getValue: (j) => j.location || '-' },
    { label: 'Job Type', getValue: (j) => j.job_type ? j.job_type.charAt(0).toUpperCase() + j.job_type.slice(1) : '-' },
    { label: 'Experience', getValue: (j) => j.experience_level ? j.experience_level.charAt(0).toUpperCase() + j.experience_level.slice(1) : '-' },
    { label: 'Salary', getValue: formatSalary, highlight: bestSalaryIndex },
    { label: 'Match Score', getValue: (j) => j.match_score ? `${j.match_score}%` : '-', highlight: bestMatchIndex },
    { label: 'Status', getValue: (j) => j.status ? j.status.charAt(0).toUpperCase() + j.status.slice(1) : '-' },
    { label: 'Source', getValue: (j) => j.source ? j.source.charAt(0).toUpperCase() + j.source.slice(1) : '-' },
    { label: 'Tags', getValue: (j) => j.tags?.length > 0 ? j.tags.slice(0, 2).join(', ') : '-' },
    { label: 'Has Notes', getValue: (j) => j.notes ? '✓' : '✗', type: 'boolean' },
    { label: 'Follow-up', getValue: (j) => j.follow_up_date ? '✓' : '✗', type: 'boolean' },
  ]

  // Get grid columns class based on job count
  const getGridCols = () => {
    switch(jobs.length) {
      case 2: return 'grid-cols-2'
      case 3: return 'grid-cols-3'
      case 4: return 'grid-cols-4'
      default: return 'grid-cols-2'
    }
  }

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
              className={`w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col rounded-xl border shadow-2xl pointer-events-auto ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between p-5 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-neon-purple/10' : 'bg-purple-50'}`}>
                    <span className="text-neon-purple text-xl">⚖️</span>
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Job Comparison
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Comparing {jobs.length} jobs side by side
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/10 text-gray-500'
                  }`}
                >
                  {Icons.close}
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-auto p-5">
                {/* Job Cards - Equal Width Grid */}
                <div className={`grid ${getGridCols()} gap-3 mb-6`}>
                  {jobs.map((job, i) => (
                    <motion.div
                      key={job.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className={`p-4 rounded-xl border ${
                        i === bestMatchIndex
                          ? isDark
                            ? 'bg-neon-green/5 border-neon-green/30'
                            : 'bg-green-50 border-green-300'
                          : isDark
                            ? 'bg-white/5 border-white/10'
                            : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      {i === bestMatchIndex && (
                        <div className={`text-[10px] font-medium mb-2 flex items-center gap-1 ${
                          isDark ? 'text-neon-green' : 'text-green-600'
                        }`}>
                          <span>🏆</span> BEST MATCH
                        </div>
                      )}
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-medium mb-3 ${
                        isDark ? 'bg-white/10 text-gray-300' : 'bg-gray-200 text-gray-600'
                      }`}>
                        {job.company?.charAt(0) || '?'}
                      </div>
                      <h3 className={`text-sm font-semibold mb-1 line-clamp-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {job.title}
                      </h3>
                      <p className={`text-xs mb-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        {job.company}
                      </p>
                      {job.match_score && (
                        <div className="flex items-center gap-2">
                          <div className={`h-2 flex-1 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                            <div
                              className={`h-full rounded-full ${getMatchBg(job.match_score)}`}
                              style={{ width: `${job.match_score}%` }}
                            />
                          </div>
                          <span className={`text-sm font-bold ${getMatchColor(job.match_score)}`}>
                            {job.match_score}%
                          </span>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>

                {/* Comparison Table */}
                <div className={`rounded-xl border overflow-hidden ${
                  isDark ? 'border-white/10' : 'border-black/10'
                }`}>
                  <table className="w-full">
                    <thead>
                      <tr className={isDark ? 'bg-white/5' : 'bg-gray-100'}>
                        <th className={`text-left text-xs font-medium py-3 px-4 w-28 ${
                          isDark ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                          Attribute
                        </th>
                        {jobs.map((job, i) => (
                          <th key={job.id} className={`text-left text-xs font-medium py-3 px-4 ${
                            isDark ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            Job {i + 1}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {attributes.map((attr, rowIndex) => (
                        <tr key={attr.label} className={`border-t ${
                          isDark ? 'border-white/5' : 'border-black/5'
                        }`}>
                          <td className={`py-3 px-4 text-xs font-medium ${
                            isDark ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            {attr.label}
                          </td>
                          {jobs.map((job, i) => {
                            const value = attr.getValue(job)
                            const isHighlighted = attr.highlight !== undefined && attr.highlight === i && value !== '-'
                            const isBoolean = attr.type === 'boolean'

                            return (
                              <td key={job.id} className={`py-3 px-4 text-sm ${
                                isHighlighted
                                  ? 'text-neon-green font-medium'
                                  : isBoolean
                                    ? value === '✓'
                                      ? 'text-neon-green'
                                      : isDark ? 'text-gray-500' : 'text-gray-400'
                                    : isDark ? 'text-white' : 'text-gray-900'
                              }`}>
                                {value}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Footer */}
              <div className={`p-4 border-t flex items-center justify-between ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Green highlights indicate best values
                </p>
                <button
                  onClick={onClose}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isDark
                      ? 'bg-white/5 hover:bg-white/10 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                  }`}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export default JobComparisonModal
