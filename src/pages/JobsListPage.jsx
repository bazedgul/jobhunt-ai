import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import FilterBar from '../components/FilterBar'
import JobCard from '../components/JobCard'
import EmptyState from '../components/common/EmptyState'

function JobsListPage({
  jobs,
  filteredJobs,
  paginatedJobs,
  applicationFitScores,
  totalPages,
  currentPage,
  setCurrentPage,
  filters,
  setFilters,
  setQuickFilter,
  selectedForComparison,
  onAddJob,
  onStatusChange,
  onDeleteJob,
  onViewJob,
  onAIAnalysis,
  onCoverLetter,
  onResumeMatcher,
  onCompanyResearch,
  onShareJob,
  hasOrganizations,
  onToggleComparison,
  onOpenComparison,
  onClearComparison,
}) {
  const { isDark } = useTheme()

  return (
    <div>
      <FilterBar
        filters={filters}
        setFilters={setFilters}
        onAddJob={onAddJob}
        jobs={jobs}
        onQuickFilter={setQuickFilter}
      />

      {/* Comparison Bar */}
      {selectedForComparison.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mb-4 p-3 rounded-xl border flex items-center justify-between ${
            isDark ? 'bg-neon-purple/10 border-neon-purple/20' : 'bg-purple-50 border-purple-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-neon-purple text-lg">⚖️</span>
            <span className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {selectedForComparison.length} job{selectedForComparison.length !== 1 ? 's' : ''} selected for comparison
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClearComparison}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
                isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Clear
            </button>
            <button
              onClick={onOpenComparison}
              disabled={selectedForComparison.length < 2}
              className="px-4 py-1.5 bg-neon-purple text-white rounded-lg text-xs font-medium hover:bg-neon-purple/80 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Compare Jobs
            </button>
          </div>
        </motion.div>
      )}

      <AnimatePresence mode="popLayout">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {paginatedJobs.length > 0 ? (
            paginatedJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                applicationFit={applicationFitScores?.[job.id]}
                onStatusChange={onStatusChange}
                onDelete={onDeleteJob}
                onView={onViewJob}
                onAIAnalysis={onAIAnalysis}
                onCoverLetter={onCoverLetter}
                onResumeMatcher={onResumeMatcher}
                onCompanyResearch={onCompanyResearch}
                onShareJob={onShareJob}
                hasOrganizations={hasOrganizations}
                onToggleComparison={onToggleComparison}
                isSelectedForComparison={selectedForComparison.some(j => j.id === job.id)}
              />
            ))
          ) : (
            <EmptyState onAddJob={onAddJob} />
          )}
        </div>
      </AnimatePresence>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className={`p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              isDark
                ? 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-900'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>

          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (currentPage <= 3) {
                pageNum = i + 1
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = currentPage - 2 + i
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === pageNum
                      ? 'bg-neon-cyan text-black'
                      : isDark
                        ? 'text-gray-400 hover:bg-white/10 hover:text-white'
                        : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  {pageNum}
                </button>
              )
            })}
          </div>

          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className={`p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              isDark
                ? 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-900'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>

          <span className={`ml-2 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {filteredJobs.length} jobs
          </span>
        </div>
      )}
    </div>
  )
}

export default JobsListPage
