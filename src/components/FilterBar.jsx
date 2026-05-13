import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

// Quick filter presets
const QUICK_FILTERS = [
  { id: 'remote', label: 'Remote Only', icon: '🏠', filter: { jobType: 'remote' } },
  { id: 'highSalary', label: 'High Salary', icon: '💰', filter: { sort: 'salary' } },
  { id: 'highMatch', label: 'Best Match', icon: '🎯', filter: { sort: 'match' } },
  { id: 'recent', label: 'This Week', icon: '📅', filter: { sort: 'newest' }, custom: 'thisWeek' },
  { id: 'priority', label: 'Priority', icon: '⭐', custom: 'priority' },
  { id: 'followUp', label: 'Follow Up', icon: '🔔', custom: 'followUp' },
]

const FilterBar = ({ filters, setFilters, onAddJob, jobs = [], onQuickFilter }) => {
  const { isDark } = useTheme()
  const [activeQuickFilter, setActiveQuickFilter] = useState(null)
  const [showMoreFilters, setShowMoreFilters] = useState(false)

  const inputClass = isDark
    ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-white/20'
    : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-gray-300'

  const selectClass = isDark
    ? 'filter-select bg-[#1a1a1d] border-white/10 text-white focus:border-white/20'
    : 'filter-select bg-white border-gray-200 text-gray-900 focus:border-gray-300'

  const handleQuickFilter = (quickFilter) => {
    if (activeQuickFilter === quickFilter.id) {
      // Deactivate - reset to defaults
      setActiveQuickFilter(null)
      setFilters({
        search: '',
        jobType: 'all',
        experience: 'all',
        source: 'all',
        sort: 'newest',
      })
      onQuickFilter?.(null)
    } else {
      // Activate quick filter
      setActiveQuickFilter(quickFilter.id)
      if (quickFilter.filter) {
        setFilters({ ...filters, ...quickFilter.filter })
      }
      onQuickFilter?.(quickFilter.custom || quickFilter.id)
    }
  }

  const clearAllFilters = () => {
    setActiveQuickFilter(null)
    setFilters({
      search: '',
      jobType: 'all',
      experience: 'all',
      source: 'all',
      sort: 'newest',
    })
    onQuickFilter?.(null)
  }

  const hasActiveFilters = filters.search || filters.jobType !== 'all' ||
    filters.experience !== 'all' || filters.source !== 'all' || activeQuickFilter

  return (
    <div className="space-y-3 mb-4">
      {/* Quick Filters Row - Scrollable on mobile */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide" style={{ WebkitOverflowScrolling: 'touch' }}>
        <span className={`text-xs font-medium flex-shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          Quick:
        </span>
        {QUICK_FILTERS.map((qf) => (
          <motion.button
            key={qf.id}
            onClick={() => handleQuickFilter(qf)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeQuickFilter === qf.id
                ? isDark
                  ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/30'
                  : 'bg-cyan-100 text-cyan-700 border border-cyan-200'
                : isDark
                  ? 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white'
                  : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200 hover:text-gray-900'
            }`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <span>{qf.icon}</span>
            <span>{qf.label}</span>
          </motion.button>
        ))}

        {hasActiveFilters && (
          <motion.button
            onClick={clearAllFilters}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 whitespace-nowrap ${
              isDark
                ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                : 'bg-red-50 text-red-600 hover:bg-red-100'
            }`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
            Clear
          </motion.button>
        )}
      </div>

      {/* Main Filter Row */}
      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 sm:gap-3">
        {/* Search */}
        <div className="flex-1 min-w-[180px]">
          <div className="relative">
            <svg className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Search jobs..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className={`w-full pl-9 pr-3 py-2 border rounded-lg text-sm focus:outline-none transition-colors ${inputClass}`}
            />
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap gap-2">
          {/* Job Type Filter */}
          <select
            value={filters.jobType}
            onChange={(e) => setFilters({ ...filters, jobType: e.target.value })}
            className={`px-3 py-2 border rounded-lg text-sm focus:outline-none cursor-pointer transition-colors ${selectClass}`}
          >
            <option value="all">All Types</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>

          {/* More Filters Toggle (mobile) */}
          <button
            onClick={() => setShowMoreFilters(!showMoreFilters)}
            className={`sm:hidden px-3 py-2 border rounded-lg text-sm flex items-center gap-1 ${
              isDark
                ? 'bg-white/5 border-white/10 text-gray-400'
                : 'bg-white border-gray-200 text-gray-600'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="4" y1="21" x2="4" y2="14"/>
              <line x1="4" y1="10" x2="4" y2="3"/>
              <line x1="12" y1="21" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12" y2="3"/>
              <line x1="20" y1="21" x2="20" y2="16"/>
              <line x1="20" y1="12" x2="20" y2="3"/>
            </svg>
            More
          </button>

          {/* Experience Filter */}
          <select
            value={filters.experience}
            onChange={(e) => setFilters({ ...filters, experience: e.target.value })}
            className={`px-3 py-2 border rounded-lg text-sm focus:outline-none cursor-pointer ${showMoreFilters ? 'block' : 'hidden'} sm:block transition-colors ${selectClass}`}
          >
            <option value="all">All Levels</option>
            <option value="entry">Entry</option>
            <option value="mid">Mid</option>
            <option value="senior">Senior</option>
          </select>

          {/* Source Filter */}
          <select
            value={filters.source}
            onChange={(e) => setFilters({ ...filters, source: e.target.value })}
            className={`px-3 py-2 border rounded-lg text-sm focus:outline-none cursor-pointer ${showMoreFilters ? 'block' : 'hidden'} md:block transition-colors ${selectClass}`}
          >
            <option value="all">All Sources</option>
            <option value="linkedin">LinkedIn</option>
            <option value="indeed">Indeed</option>
            <option value="glassdoor">Glassdoor</option>
            <option value="manual">Manual</option>
          </select>

          {/* Sort */}
          <select
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            className={`px-3 py-2 border rounded-lg text-sm focus:outline-none cursor-pointer transition-colors ${selectClass}`}
          >
            <option value="newest">Newest</option>
            <option value="match">Best Match</option>
            <option value="salary">Salary</option>
          </select>

          {/* Add Job Button */}
          <motion.button
            onClick={onAddJob}
            className={`px-4 py-2 border rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
              isDark
                ? 'bg-neon-cyan/10 hover:bg-neon-cyan/20 border-neon-cyan/30 text-neon-cyan'
                : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-200 text-cyan-700'
            }`}
            whileTap={{ scale: 0.98 }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span className="hidden sm:inline">Add Job</span>
          </motion.button>
        </div>
      </div>
    </div>
  )
}

export default FilterBar
