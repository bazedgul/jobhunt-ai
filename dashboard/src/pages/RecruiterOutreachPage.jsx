/**
 * Recruiter Outreach Page
 * Main page for managing recruiter contacts and outreach campaigns
 */

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useOutreach, SENIORITY_LEVELS } from '../context/OutreachContext'
import { useGmail } from '../context/GmailContext'
import RecruiterCard from '../components/outreach/RecruiterCard'
import OutreachModal from '../components/outreach/OutreachModal'
import LeadScoreBadge from '../components/outreach/LeadScoreBadge'

// Icons
const Icons = {
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
  ),
  users: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  fire: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
    </svg>
  ),
  send: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/>
      <polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  reply: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 17H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4"/>
      <path d="M9 17l3 3 3-3"/>
    </svg>
  ),
  calendar: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  filter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  linkedin: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  user: (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  star: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  starFilled: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  sort: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 5h10M11 9h7M11 13h4M3 17l3 3 3-3M6 18V4"/>
    </svg>
  ),
}

const ITEMS_PER_PAGE = 12

const RecruiterOutreachPage = () => {
  const { isDark } = useTheme()
  const {
    recruiters,
    stats,
    isLoading,
    filters,
    setFilters,
    getFilteredRecruiters,
    loadRecruiters,
    toggleFavorite,
  } = useOutreach()
  const { isConnected: isGmailConnected } = useGmail()

  // Local state
  const [selectedRecruiter, setSelectedRecruiter] = useState(null)
  const [showOutreachModal, setShowOutreachModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)

  // Filter recruiters
  const filteredRecruiters = useMemo(() => getFilteredRecruiters(), [getFilteredRecruiters])

  // Pagination
  const totalPages = Math.ceil(filteredRecruiters.length / ITEMS_PER_PAGE)
  const paginatedRecruiters = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredRecruiters.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredRecruiters, currentPage])

  // Handlers
  const handleStartOutreach = (recruiter) => {
    setSelectedRecruiter(recruiter)
    setShowOutreachModal(true)
  }

  const handleViewDetails = (recruiter) => {
    // For now, just open outreach modal
    // Later could open a detail modal
    handleStartOutreach(recruiter)
  }

  const handleRefresh = () => {
    loadRecruiters()
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          {
            label: 'Total Recruiters',
            value: stats.totalRecruiters,
            icon: Icons.users,
            color: 'cyan',
          },
          {
            label: 'Hot Leads',
            value: stats.hotLeads,
            icon: Icons.fire,
            color: 'orange',
          },
          {
            label: 'Emails Sent',
            value: stats.emailsSent,
            icon: Icons.send,
            color: 'blue',
          },
          {
            label: 'Response Rate',
            value: `${stats.responseRate}%`,
            icon: Icons.reply,
            color: 'green',
          },
          {
            label: 'Interviews',
            value: stats.interviewsScheduled,
            icon: Icons.calendar,
            color: 'purple',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`p-4 rounded-xl border transition-all ${
              isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className={`${
                stat.color === 'cyan' ? 'text-neon-cyan' :
                stat.color === 'orange' ? 'text-orange-500' :
                stat.color === 'blue' ? 'text-blue-500' :
                stat.color === 'green' ? 'text-green-500' : 'text-purple-500'
              }`}>
                {stat.icon}
              </span>
            </div>
            <p className={`text-2xl font-bold ${
              stat.color === 'cyan' ? 'text-neon-cyan' :
              stat.color === 'orange' ? 'text-orange-500' :
              stat.color === 'blue' ? 'text-blue-500' :
              stat.color === 'green' ? 'text-green-500' : 'text-purple-500'
            }`}>
              {stat.value}
            </p>
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Gmail Connection Banner */}
      {!isGmailConnected && (
        <div className={`p-4 rounded-xl border flex items-center justify-between ${
          isDark ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-yellow-50 border-yellow-200'
        }`}>
          <div className="flex items-center gap-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-yellow-500">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span className={`text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-700'}`}>
              Connect Gmail to send outreach emails directly from JobHunt
            </span>
          </div>
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); /* navigate to settings */ }}
            className={`text-sm font-medium ${isDark ? 'text-yellow-400' : 'text-yellow-700'} hover:underline`}
          >
            Connect Gmail
          </a>
        </div>
      )}

      {/* LinkedIn Extension Banner */}
      <div className={`p-4 rounded-xl border flex items-center gap-4 ${
        isDark ? 'bg-blue-500/10 border-blue-500/20' : 'bg-blue-50 border-blue-200'
      }`}>
        <span className="text-blue-500">{Icons.linkedin}</span>
        <div className="flex-1">
          <p className={`text-sm font-medium ${isDark ? 'text-blue-400' : 'text-blue-700'}`}>
            Save recruiters from LinkedIn
          </p>
          <p className={`text-xs ${isDark ? 'text-blue-400/70' : 'text-blue-600'}`}>
            Visit any LinkedIn profile and click "Save to JobHunt" to add them here
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {Icons.search}
          </span>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search recruiters..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
              isDark
                ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
            }`}
          />
        </div>

        {/* Favorites Toggle */}
        <button
          onClick={() => setFilters({ ...filters, showFavoritesOnly: !filters.showFavoritesOnly })}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
            filters.showFavoritesOnly
              ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-500'
              : isDark
                ? 'bg-white/5 border-white/10 text-gray-400 hover:text-yellow-400 hover:border-yellow-500/30'
                : 'bg-white border-gray-200 text-gray-500 hover:text-yellow-500 hover:border-yellow-500/30'
          }`}
          title={filters.showFavoritesOnly ? 'Show all' : 'Show favorites only'}
        >
          {filters.showFavoritesOnly ? Icons.starFilled : Icons.star}
          <span className="hidden sm:inline">Favorites</span>
        </button>

        {/* Sort Dropdown */}
        <select
          value={filters.sortBy}
          onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
          className={`px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
            isDark
              ? 'bg-white/5 border-white/10 text-white'
              : 'bg-white border-gray-200 text-gray-900'
          }`}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name">Name A-Z</option>
          <option value="score">Lead Score</option>
          <option value="company">Company</option>
        </select>

        {/* Seniority Filter */}
        <select
          value={filters.seniority}
          onChange={(e) => setFilters({ ...filters, seniority: e.target.value })}
          className={`px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
            isDark
              ? 'bg-white/5 border-white/10 text-white'
              : 'bg-white border-gray-200 text-gray-900'
          }`}
        >
          <option value="all">All Levels</option>
          {SENIORITY_LEVELS.map(level => (
            <option key={level.id} value={level.id}>{level.label}</option>
          ))}
        </select>

        {/* Quick Filters */}
        <div className={`flex items-center gap-1 p-1 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
          {[
            { key: 'all', label: 'All' },
            { key: 'hot', label: 'Hot Leads' },
            { key: 'recent', label: 'Recent' },
          ].map(filter => (
            <button
              key={filter.key}
              onClick={() => {
                if (filter.key === 'hot') {
                  setFilters({ ...filters, scoreRange: [70, 100] })
                } else if (filter.key === 'all') {
                  setFilters({ ...filters, scoreRange: [0, 100] })
                }
              }}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                (filter.key === 'hot' && filters.scoreRange[0] >= 70) ||
                (filter.key === 'all' && filters.scoreRange[0] === 0)
                  ? isDark
                    ? 'bg-neon-cyan/10 text-neon-cyan'
                    : 'bg-white text-cyan-600 shadow-sm'
                  : isDark
                    ? 'text-gray-400 hover:text-white'
                    : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Refresh Button */}
        <button
          onClick={handleRefresh}
          className={`p-2.5 rounded-xl border transition-colors ${
            isDark
              ? 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
              : 'bg-white border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
          title="Refresh"
        >
          {Icons.refresh}
        </button>
      </div>

      {/* Recruiter Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className={`p-4 rounded-xl animate-pulse ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
                <div className="flex-1">
                  <div className={`h-4 w-32 rounded ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
                  <div className={`h-3 w-24 rounded mt-2 ${isDark ? 'bg-white/5' : 'bg-gray-100'}`} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredRecruiters.length > 0 ? (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {paginatedRecruiters.map(recruiter => (
              <RecruiterCard
                key={recruiter.id}
                recruiter={recruiter}
                onStartOutreach={handleStartOutreach}
                onViewDetails={handleViewDetails}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${
                  isDark
                    ? 'text-gray-400 hover:bg-white/5 disabled:hover:bg-transparent'
                    : 'text-gray-500 hover:bg-gray-100 disabled:hover:bg-transparent'
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6"/>
                </svg>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let page
                  if (totalPages <= 5) {
                    page = i + 1
                  } else if (currentPage <= 3) {
                    page = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    page = totalPages - 4 + i
                  } else {
                    page = currentPage - 2 + i
                  }
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === page
                          ? 'bg-neon-cyan text-dark-900'
                          : isDark
                            ? 'text-gray-400 hover:bg-white/5'
                            : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {page}
                    </button>
                  )
                })}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${
                  isDark
                    ? 'text-gray-400 hover:bg-white/5 disabled:hover:bg-transparent'
                    : 'text-gray-500 hover:bg-gray-100 disabled:hover:bg-transparent'
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </button>

              <span className={`text-xs ml-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                {filteredRecruiters.length} recruiters
              </span>
            </div>
          )}
        </>
      ) : (
        <div className={`text-center py-16 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center ${
            isDark ? 'bg-white/5 text-gray-600' : 'bg-gray-100 text-gray-400'
          }`}>
            {Icons.user}
          </div>
          <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {recruiters.length === 0 ? 'No recruiters saved yet' : 'No matching recruiters'}
          </h3>
          <p className={`text-sm mb-6 max-w-md mx-auto ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            {recruiters.length === 0
              ? 'Save recruiters from LinkedIn using our browser extension, or add them manually from the Contacts page.'
              : 'Try adjusting your filters or search query'}
          </p>
          {recruiters.length === 0 && (
            <div className="flex items-center justify-center gap-3">
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                {Icons.linkedin}
                Open LinkedIn
              </a>
            </div>
          )}
        </div>
      )}

      {/* Outreach Modal */}
      <OutreachModal
        isOpen={showOutreachModal}
        onClose={() => {
          setShowOutreachModal(false)
          setSelectedRecruiter(null)
        }}
        recruiter={selectedRecruiter}
      />
    </div>
  )
}

export default RecruiterOutreachPage
