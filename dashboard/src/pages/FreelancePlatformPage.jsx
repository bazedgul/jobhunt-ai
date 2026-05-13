/**
 * Freelance Platform Agent Page
 * Main dashboard for automated job discovery and proposal management
 * ADMIN ONLY - Freelancing Section
 *
 * Features:
 * - Sub-sidebar navigation (Dashboard, Analytics, Jobs)
 * - Pagination for jobs list
 * - HTML tag stripping from descriptions
 */

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import {
  useFreelancePlatform,
  JOB_SCORE_CATEGORIES,
  JOB_STATUSES,
} from '../context/FreelancePlatformContext'
import ProposalGeneratorModal from '../components/freelancePlatform/ProposalGeneratorModal'
import PlatformConnectModal from '../components/freelancePlatform/PlatformConnectModal'
import AutoSubmitPanel from '../components/freelancePlatform/AutoSubmitPanel'
import AutomationPanel from '../components/freelancePlatform/AutomationPanel'
import AnalyticsCharts from '../components/freelancePlatform/AnalyticsCharts'
import SmartJobMatcher from '../components/freelancePlatform/SmartJobMatcher'

// =====================================================
// UTILITY: Strip HTML Tags from text
// =====================================================
function stripHtmlTags(text) {
  if (!text) return ''
  return text
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/&nbsp;/g, ' ') // Replace &nbsp; with space
    .replace(/&amp;/g, '&')  // Replace &amp; with &
    .replace(/&lt;/g, '<')   // Replace &lt; with <
    .replace(/&gt;/g, '>')   // Replace &gt; with >
    .replace(/&quot;/g, '"') // Replace &quot; with "
    .replace(/&#39;/g, "'")  // Replace &#39; with '
    .replace(/\s+/g, ' ')    // Collapse multiple spaces
    .trim()
}

// =====================================================
// ICONS
// =====================================================
const Icons = {
  robot: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
      <path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>
    </svg>
  ),
  briefcase: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  target: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  send: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  messageSquare: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  trophy: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
      <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
    </svg>
  ),
  dollarSign: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  trendingUp: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  play: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  link: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
    </svg>
  ),
  externalLink: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  filter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  user: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  star: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  zap: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  dashboard: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
  ),
  chart: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  list: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  ),
  chevronLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  chevronsLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>
    </svg>
  ),
  chevronsRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>
    </svg>
  ),
}

// =====================================================
// PAGINATION COMPONENT
// =====================================================
function Pagination({ currentPage, totalPages, onPageChange, totalItems, itemsPerPage, onItemsPerPageChange, isDark }) {
  const pages = []
  const maxVisiblePages = 5

  // Calculate visible page range
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2))
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)

  if (endPage - startPage < maxVisiblePages - 1) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1)
  }

  for (let i = startPage; i <= endPage; i++) {
    pages.push(i)
  }

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border ${
      isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
    }`}>
      {/* Items per page selector */}
      <div className="flex items-center gap-2">
        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Show:</span>
        <select
          value={itemsPerPage}
          onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
          className={`px-2 py-1 rounded border text-sm ${
            isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
          }`}
        >
          <option value={9}>9</option>
          <option value={15}>15</option>
          <option value={30}>30</option>
          <option value={50}>50</option>
        </select>
        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          of {totalItems} jobs
        </span>
      </div>

      {/* Page navigation */}
      <div className="flex items-center gap-1">
        {/* First page */}
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          className={`p-2 rounded-lg transition-colors ${
            currentPage === 1
              ? 'opacity-50 cursor-not-allowed'
              : isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
          } ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
        >
          {Icons.chevronsLeft}
        </button>

        {/* Previous page */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`p-2 rounded-lg transition-colors ${
            currentPage === 1
              ? 'opacity-50 cursor-not-allowed'
              : isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
          } ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
        >
          {Icons.chevronLeft}
        </button>

        {/* Page numbers */}
        {startPage > 1 && (
          <>
            <button
              onClick={() => onPageChange(1)}
              className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
              }`}
            >
              1
            </button>
            {startPage > 2 && <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>...</span>}
          </>
        )}

        {pages.map(page => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
              page === currentPage
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white'
                : isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
            }`}
          >
            {page}
          </button>
        ))}

        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>...</span>}
            <button
              onClick={() => onPageChange(totalPages)}
              className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
              }`}
            >
              {totalPages}
            </button>
          </>
        )}

        {/* Next page */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`p-2 rounded-lg transition-colors ${
            currentPage === totalPages
              ? 'opacity-50 cursor-not-allowed'
              : isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
          } ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
        >
          {Icons.chevronRight}
        </button>

        {/* Last page */}
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          className={`p-2 rounded-lg transition-colors ${
            currentPage === totalPages
              ? 'opacity-50 cursor-not-allowed'
              : isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
          } ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
        >
          {Icons.chevronsRight}
        </button>
      </div>
    </div>
  )
}

// =====================================================
// SUB-SIDEBAR COMPONENT
// =====================================================
function SubSidebar({ activeSection, onSectionChange, stats, isDark }) {
  const sections = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: Icons.dashboard,
      description: 'Overview & quick actions',
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: Icons.chart,
      description: 'Performance metrics',
    },
    {
      id: 'jobs',
      label: 'All Jobs',
      icon: Icons.list,
      badge: stats?.totalJobs || 0,
      description: 'Browse all jobs',
    },
  ]

  return (
    <div className={`w-64 min-h-screen border-r ${
      isDark ? 'bg-gray-900 border-gray-800' : 'bg-gray-50 border-gray-200'
    }`}>
      {/* Header */}
      <div className={`p-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
        <div className="flex items-center gap-2">
          {Icons.robot}
          <div>
            <h2 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Platform Agent
            </h2>
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Freelance Automation
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-3 space-y-1">
        {sections.map(section => (
          <button
            key={section.id}
            onClick={() => onSectionChange(section.id)}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${
              activeSection === section.id
                ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/20 border border-cyan-500/30'
                : isDark
                  ? 'hover:bg-gray-800'
                  : 'hover:bg-gray-100'
            }`}
          >
            <span className={activeSection === section.id ? 'text-cyan-500' : isDark ? 'text-gray-400' : 'text-gray-500'}>
              {section.icon}
            </span>
            <div className="flex-1 text-left">
              <div className="flex items-center justify-between">
                <span className={`font-medium ${
                  activeSection === section.id
                    ? isDark ? 'text-white' : 'text-gray-900'
                    : isDark ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  {section.label}
                </span>
                {section.badge !== undefined && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    activeSection === section.id
                      ? 'bg-cyan-500/30 text-cyan-400'
                      : isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-200 text-gray-500'
                  }`}>
                    {section.badge}
                  </span>
                )}
              </div>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                {section.description}
              </p>
            </div>
          </button>
        ))}
      </nav>

      {/* Quick Stats */}
      <div className={`mx-3 mt-4 p-3 rounded-xl border ${
        isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <h4 className={`text-xs font-semibold uppercase tracking-wider mb-2 ${
          isDark ? 'text-gray-500' : 'text-gray-400'
        }`}>
          Quick Stats
        </h4>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Jobs Found</span>
            <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {stats?.jobsFound || 0}
            </span>
          </div>
          <div className="flex justify-between">
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Qualified</span>
            <span className="text-sm font-medium text-green-500">{stats?.jobsQualified || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Proposals</span>
            <span className="text-sm font-medium text-purple-500">{stats?.proposalsSent || 0}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// =====================================================
// STAT CARD COMPONENT
// =====================================================
function StatCard({ label, value, icon, color, trend, isDark }) {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    cyan: 'from-cyan-500 to-cyan-600',
    emerald: 'from-emerald-500 to-emerald-600',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative overflow-hidden rounded-xl p-4 ${
        isDark ? 'bg-gray-800/50' : 'bg-white'
      } border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</p>
          <p className={`text-2xl font-bold mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {typeof value === 'number' && value >= 1000
              ? `${(value / 1000).toFixed(1)}k`
              : value}
          </p>
          {trend !== undefined && (
            <p className={`text-xs mt-1 ${trend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last week
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-br ${colorClasses[color]} text-white`}>
          {icon}
        </div>
      </div>
    </motion.div>
  )
}

// =====================================================
// PLATFORM CARD COMPONENT
// =====================================================
function PlatformCard({ platform, isConnected, onConnect, onDisconnect, isDark }) {
  return (
    <div
      className={`p-4 rounded-xl border ${
        isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
      } ${isConnected ? 'ring-2 ring-green-500/50' : ''}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: platform.color || '#6b7280' }}
          >
            {platform.display_name?.[0] || 'P'}
          </div>
          <div>
            <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {platform.display_name}
            </h4>
            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {platform.api_available ? 'API' : platform.rss_available ? 'RSS' : 'Scraper'}
            </p>
          </div>
        </div>
        <button
          onClick={() => isConnected ? onDisconnect(platform.id) : onConnect(platform.id)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            isConnected
              ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
              : 'bg-green-500/10 text-green-500 hover:bg-green-500/20'
          }`}
        >
          {isConnected ? 'Disconnect' : 'Connect'}
        </button>
      </div>
    </div>
  )
}

// =====================================================
// JOB CARD COMPONENT
// =====================================================
function JobCard({ job, onClick, isDark }) {
  const getScoreColor = (score) => {
    if (score >= 86) return 'text-emerald-500 bg-emerald-500/10'
    if (score >= 71) return 'text-green-500 bg-green-500/10'
    if (score >= 51) return 'text-blue-500 bg-blue-500/10'
    if (score >= 31) return 'text-yellow-500 bg-yellow-500/10'
    return 'text-red-500 bg-red-500/10'
  }

  const getStatusBadge = (status) => {
    const statusObj = JOB_STATUSES.find(s => s.id === status)
    return statusObj || { label: status, color: 'gray', icon: '📋' }
  }

  const statusBadge = getStatusBadge(job.status)
  const postedAgo = job.posted_at
    ? Math.floor((Date.now() - new Date(job.posted_at)) / (1000 * 60 * 60))
    : null

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      onClick={onClick}
      className={`p-4 rounded-xl border cursor-pointer transition-all ${
        isDark
          ? 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
          : 'bg-white border-gray-200 hover:border-gray-300'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h4 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {job.title}
          </h4>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="px-2 py-0.5 rounded text-xs font-medium"
              style={{ backgroundColor: job.platform?.color + '20', color: job.platform?.color }}
            >
              {job.platform?.display_name || 'Unknown'}
            </span>
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {job.client_country}
            </span>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-lg font-bold text-lg ${getScoreColor(job.composite_score || 0)}`}>
          {job.composite_score || 0}
        </div>
      </div>

      {/* Skills */}
      {job.skills_required?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3">
          {job.skills_required.slice(0, 5).map((skill, i) => (
            <span
              key={i}
              className={`px-2 py-0.5 rounded text-xs ${
                isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {skill}
            </span>
          ))}
          {job.skills_required.length > 5 && (
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              +{job.skills_required.length - 5} more
            </span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-700/50">
        <div className="flex items-center gap-4">
          {/* Budget */}
          <span className={`flex items-center gap-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {Icons.dollarSign}
            {job.budget_type === 'hourly'
              ? `$${job.budget_min || 0}-${job.budget_max || 0}/hr`
              : `$${job.budget_min || 0}-${job.budget_max || 0}`
            }
          </span>
          {/* Client Rating */}
          {job.client_rating && (
            <span className={`flex items-center gap-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              <span className="text-yellow-500">{Icons.star}</span>
              {job.client_rating}
            </span>
          )}
          {/* Posted time */}
          {postedAgo !== null && (
            <span className={`flex items-center gap-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {Icons.clock}
              {postedAgo < 24 ? `${postedAgo}h ago` : `${Math.floor(postedAgo / 24)}d ago`}
            </span>
          )}
        </div>
        {/* Status */}
        <span className={`px-2 py-0.5 rounded text-xs font-medium bg-${statusBadge.color}-500/10 text-${statusBadge.color}-500`}>
          {statusBadge.icon} {statusBadge.label}
        </span>
      </div>
    </motion.div>
  )
}

// =====================================================
// PLATFORM COLORS
// =====================================================
const PLATFORM_COLORS = {
  upwork: '#14a800',
  freelancer: '#0e76a8',
  remoteok: '#ff6347',
  fiverr: '#1dbf73',
  weworkremotely: '#3b82f6',
  toptal: '#204ecf',
  linkedin: '#0077b5',
  guru: '#4285f4',
  peopleperhour: '#00bcd4',
  '99designs': '#ff5722',
  contra: '#000000',
  arcdev: '#7c3aed',
  flexjobs: '#00a650',
  remoteco: '#4a90d9',
  workingnomads: '#ff9800',
  simplyhired: '#5c2d91',
}

function getPlatformColor(source) {
  if (!source) return '#6b7280'
  const normalized = source.toLowerCase().replace(/[^a-z0-9]/g, '')
  return PLATFORM_COLORS[normalized] || '#6b7280'
}

// =====================================================
// EXTENSION JOB CARD COMPONENT
// =====================================================
function ExtensionJobCard({ job, onClick, isDark }) {
  const savedAgo = job.savedAt
    ? Math.floor((Date.now() - new Date(job.savedAt)) / (1000 * 60 * 60))
    : null

  const platformColor = getPlatformColor(job.source)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      onClick={onClick}
      className={`p-4 rounded-xl border cursor-pointer transition-all ${
        isDark
          ? 'bg-gray-800/50 border-gray-700 hover:border-blue-500/50'
          : 'bg-white border-gray-200 hover:border-blue-300'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {job.title}
          </h4>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="px-2 py-0.5 rounded text-xs font-medium"
              style={{ backgroundColor: platformColor + '20', color: platformColor }}
            >
              {job.source || 'Unknown'}
            </span>
            {job.company && (
              <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {job.company}
              </span>
            )}
          </div>
        </div>
        <div className="px-3 py-1 rounded-lg font-medium text-sm bg-blue-500/10 text-blue-500">
          📥 Saved
        </div>
      </div>

      {/* Description preview - HTML tags stripped */}
      {job.description && (
        <p className={`mt-2 text-sm line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          {stripHtmlTags(job.description).substring(0, 150)}...
        </p>
      )}

      {/* Skills */}
      {job.skills?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3">
          {job.skills.slice(0, 5).map((skill, i) => (
            <span
              key={i}
              className={`px-2 py-0.5 rounded text-xs ${
                isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {skill}
            </span>
          ))}
          {job.skills.length > 5 && (
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              +{job.skills.length - 5} more
            </span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-700/50">
        <div className="flex items-center gap-4">
          {/* Budget */}
          {job.budget && (
            <span className={`flex items-center gap-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {Icons.dollarSign}
              {typeof job.budget === 'object'
                ? `$${job.budget.min || 0}-${job.budget.max || 0}`
                : job.budget
              }
            </span>
          )}
          {/* Saved time */}
          {savedAgo !== null && (
            <span className={`flex items-center gap-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {Icons.clock}
              Saved {savedAgo < 24 ? `${savedAgo}h ago` : `${Math.floor(savedAgo / 24)}d ago`}
            </span>
          )}
        </div>
        {/* Link */}
        {job.url && (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded ${
              isDark ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            }`}
          >
            {Icons.externalLink} Open
          </a>
        )}
      </div>
    </motion.div>
  )
}

// =====================================================
// ANALYTICS INLINE VIEW - Using AnalyticsCharts Component
// =====================================================
function AnalyticsInlineView({ isDark }) {
  return (
    <div className="space-y-6">
      {/* Analytics Header */}
      <div className={`p-4 rounded-xl border ${isDark ? 'bg-gradient-to-r from-cyan-900/20 to-blue-900/20 border-cyan-500/30' : 'bg-gradient-to-r from-cyan-50 to-blue-50 border-cyan-200'}`}>
        <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          {Icons.trendingUp}
          Performance Analytics
        </h2>
        <p className={`mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Track your freelance performance, conversion rates, and platform stats
        </p>
      </div>

      {/* Full Analytics Charts */}
      <AnalyticsCharts />
    </div>
  )
}

// =====================================================
// MAIN PAGE COMPONENT
// =====================================================
function FreelancePlatformPage({ setActiveTab }) {
  const { isDark } = useTheme()
  const { isSuperAdmin } = useAuth()

  const {
    platforms,
    connectedPlatforms,
    connectPlatform,
    disconnectPlatform,
    profile,
    jobs,
    extensionJobs,
    getFilteredJobs,
    jobFilters,
    setJobFilters,
    proposals,
    stats,
    isLoading,
    isScraping,
    runScraper,
    refreshData,
    importExtensionJobs,
    syncExtensionJobsToDatabase,
  } = useFreelancePlatform()

  // Local state
  const [showProfileSetup, setShowProfileSetup] = useState(false)
  const [showPlatformConnect, setShowPlatformConnect] = useState(false)
  const [selectedJob, setSelectedJob] = useState(null)
  const [showProposalGenerator, setShowProposalGenerator] = useState(false)
  const [showAutoSubmit, setShowAutoSubmit] = useState(false)
  const [activeView, setActiveView] = useState('extension') // extension, jobs, proposals
  const [isSyncing, setIsSyncing] = useState(false)
  const [showSmartMatcher, setShowSmartMatcher] = useState(false)
  const [showAutomation, setShowAutomation] = useState(false)

  // Sub-sidebar state
  const [activeSection, setActiveSection] = useState('dashboard') // dashboard, analytics, jobs

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(15)
  const [extensionCurrentPage, setExtensionCurrentPage] = useState(1)
  const [extensionItemsPerPage, setExtensionItemsPerPage] = useState(15)

  // Sync extension jobs to database
  const handleSyncExtensionJobs = async () => {
    setIsSyncing(true)
    await syncExtensionJobsToDatabase()
    setIsSyncing(false)
  }

  // Redirect non-admin
  useEffect(() => {
    if (!isSuperAdmin && setActiveTab) {
      setActiveTab('dashboard')
    }
  }, [isSuperAdmin, setActiveTab])

  // Check if profile is set up
  useEffect(() => {
    if (!isLoading && !profile?.skills?.length) {
      setShowProfileSetup(true)
    }
  }, [isLoading, profile])

  const filteredJobs = getFilteredJobs()

  // UNIFIED STATS - combine extension + database jobs
  const allJobsCount = (extensionJobs?.length || 0) + filteredJobs.length
  const allQualifiedCount = [
    ...(extensionJobs || []).filter(j => (j.match_score || j.composite_score || 0) >= 70),
    ...filteredJobs.filter(j => (j.composite_score || 0) >= 70)
  ].length

  const qualifiedJobs = filteredJobs.filter(j => (j.composite_score || 0) >= 70)
  const pendingProposals = proposals.filter(p => ['pending_review', 'queued'].includes(p.status))

  // Unified stats object (used everywhere)
  const unifiedStats = {
    jobsFound: allJobsCount,
    jobsQualified: allQualifiedCount,
    proposalsSent: proposals.filter(p => p.status === 'submitted').length,
    responses: proposals.filter(p => ['responded', 'interviewing', 'won', 'lost'].includes(p.status)).length,
    interviews: proposals.filter(p => p.status === 'interviewing').length,
    won: proposals.filter(p => p.status === 'won').length,
    revenue: proposals.filter(p => p.status === 'won').reduce((sum, p) => sum + (p.contract_value || 0), 0),
    responseRate: proposals.filter(p => p.status === 'submitted').length > 0
      ? Math.round((proposals.filter(p => ['responded', 'interviewing', 'won', 'lost'].includes(p.status)).length / proposals.filter(p => p.status === 'submitted').length) * 100)
      : 0,
  }

  // Pagination calculations for database jobs
  const totalDbPages = Math.ceil(filteredJobs.length / itemsPerPage)
  const paginatedDbJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    return filteredJobs.slice(startIndex, startIndex + itemsPerPage)
  }, [filteredJobs, currentPage, itemsPerPage])

  // Pagination calculations for extension jobs
  const totalExtensionPages = Math.ceil((extensionJobs?.length || 0) / extensionItemsPerPage)
  const paginatedExtensionJobs = useMemo(() => {
    if (!extensionJobs) return []
    const startIndex = (extensionCurrentPage - 1) * extensionItemsPerPage
    return extensionJobs.slice(startIndex, startIndex + extensionItemsPerPage)
  }, [extensionJobs, extensionCurrentPage, extensionItemsPerPage])

  // Combined jobs for dashboard preview (6 most recent)
  const dashboardPreviewJobs = useMemo(() => {
    const allJobs = [
      ...(extensionJobs || []).map(j => ({ ...j, _source: 'extension' })),
      ...filteredJobs.map(j => ({ ...j, _source: 'database' })),
    ]
    // Sort by date (most recent first)
    allJobs.sort((a, b) => {
      const dateA = new Date(a.savedAt || a.posted_at || a.created_at || 0)
      const dateB = new Date(b.savedAt || b.posted_at || b.created_at || 0)
      return dateB - dateA
    })
    return allJobs.slice(0, 6)
  }, [extensionJobs, filteredJobs])

  // Stats for sub-sidebar (using unified stats)
  const sidebarStats = {
    totalJobs: unifiedStats.jobsFound,
    jobsFound: unifiedStats.jobsFound,
    jobsQualified: unifiedStats.jobsQualified,
    proposalsSent: unifiedStats.proposalsSent,
  }

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [jobFilters])

  useEffect(() => {
    setExtensionCurrentPage(1)
  }, [extensionJobs?.length])

  // Track if initial load is complete
  const [initialLoadComplete, setInitialLoadComplete] = useState(false)

  useEffect(() => {
    if (!isLoading && !initialLoadComplete) {
      setInitialLoadComplete(true)
    }
  }, [isLoading, initialLoadComplete])

  // Only show skeleton on FIRST load, not on tab switches or refreshes
  if (isLoading && !initialLoadComplete) {
    return (
      <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
            <div className="grid grid-cols-6 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-xl" />
              ))}
            </div>
            <div className="h-96 bg-gray-200 dark:bg-gray-700 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen flex ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Sub-Sidebar */}
      <SubSidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        stats={sidebarStats}
        isDark={isDark}
      />

      {/* Main Content Area */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className={`text-2xl font-bold flex items-center gap-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {activeSection === 'dashboard' && <>{Icons.dashboard} Dashboard</>}
                {activeSection === 'analytics' && <>{Icons.chart} Analytics</>}
                {activeSection === 'jobs' && <>{Icons.list} All Jobs</>}
              </h1>
              <p className={`mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {activeSection === 'dashboard' && 'Overview of your freelance automation'}
                {activeSection === 'analytics' && 'Track your freelance performance metrics'}
                {activeSection === 'jobs' && `${sidebarStats.totalJobs} jobs from extension & database`}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={refreshData}
                disabled={isLoading}
                title="Refresh Data"
                className={`p-2.5 rounded-lg transition-colors ${
                  isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'
                }`}
              >
                <span className={isLoading ? 'animate-spin' : ''}>{Icons.refresh}</span>
              </button>
              <button
                onClick={() => setShowAutomation(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white shadow-lg shadow-orange-500/25"
              >
                {Icons.zap}
                <span className="hidden sm:inline">Automation</span>
              </button>
              <button
                onClick={() => runScraper()}
                disabled={isScraping}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-colors ${
                  isScraping
                    ? 'bg-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg shadow-green-500/25'
                } text-white`}
              >
                {isScraping ? (
                  <><span className="animate-spin">{Icons.refresh}</span><span className="hidden sm:inline">Scraping...</span></>
                ) : (
                  <>{Icons.play}<span className="hidden sm:inline">Scrape</span></>
                )}
              </button>
              <button
                onClick={() => setShowSmartMatcher(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-lg shadow-purple-500/25"
              >
                {Icons.target}
                <span className="hidden sm:inline">AI Match</span>
              </button>
              <button
                onClick={() => setShowPlatformConnect(true)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium ${
                  isDark ? 'bg-gray-800 hover:bg-gray-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                }`}
              >
                {Icons.link}
                <span className="hidden sm:inline">Platforms</span>
                <span className={`px-1.5 py-0.5 rounded text-xs ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                  {connectedPlatforms.length}
                </span>
              </button>
              <button
                onClick={() => setShowProfileSetup(true)}
                title="Settings"
                className={`p-2.5 rounded-lg ${isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}
              >
                {Icons.settings}
              </button>
            </div>
          </div>

        {/* =====================================================
            SECTION: DASHBOARD
        ===================================================== */}
        {activeSection === 'dashboard' && (
          <>
            {/* Stats Grid - Using Unified Stats */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <StatCard
                label="Jobs Found"
                value={unifiedStats.jobsFound}
                icon={Icons.briefcase}
                color="blue"
                isDark={isDark}
              />
              <StatCard
                label="Qualified"
                value={unifiedStats.jobsQualified}
                icon={Icons.target}
                color="green"
                isDark={isDark}
              />
              <StatCard
                label="Proposals Sent"
                value={unifiedStats.proposalsSent}
                icon={Icons.send}
                color="purple"
                isDark={isDark}
              />
              <StatCard
                label="Responses"
                value={`${unifiedStats.responseRate}%`}
                icon={Icons.messageSquare}
                color="cyan"
                isDark={isDark}
              />
              <StatCard
                label="Won"
                value={unifiedStats.won}
                icon={Icons.trophy}
                color="emerald"
                isDark={isDark}
              />
              <StatCard
                label="Revenue"
                value={`$${unifiedStats.revenue.toLocaleString()}`}
                icon={Icons.dollarSign}
                color="orange"
                isDark={isDark}
              />
            </div>

            {/* Quick Actions */}
            {(qualifiedJobs.length > 0 || pendingProposals.length > 0) && (
              <div className={`p-4 rounded-xl border ${
                isDark ? 'bg-gradient-to-r from-green-900/20 to-emerald-900/20 border-green-500/30'
                  : 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200'
              }`}>
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-4 flex-wrap">
                    {qualifiedJobs.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">🎯</span>
                        <div>
                          <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {qualifiedJobs.length} Hot Opportunities
                          </p>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Score 70+ jobs ready for proposals
                          </p>
                        </div>
                      </div>
                    )}
                    {pendingProposals.length > 0 && (
                      <div className="flex items-center gap-2 sm:ml-6 sm:pl-6 sm:border-l border-green-500/30">
                        <span className="text-2xl">📨</span>
                        <div>
                          <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {pendingProposals.length} Proposals Pending
                          </p>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Ready to review & submit
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        if (qualifiedJobs.length > 0) {
                          setSelectedJob(qualifiedJobs[0])
                          setShowProposalGenerator(true)
                        }
                      }}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium bg-green-500 hover:bg-green-600 text-white transition-colors"
                    >
                      {Icons.zap}
                      Generate Proposals
                    </button>
                    <button
                      onClick={() => setShowAutoSubmit(true)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium bg-purple-500 hover:bg-purple-600 text-white transition-colors"
                    >
                      {Icons.send}
                      Submit Center
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Jobs Preview (6 jobs max) */}
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Recent Jobs
                </h3>
                <button
                  onClick={() => setActiveSection('jobs')}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-600 hover:to-blue-700 transition-colors"
                >
                  View All ({sidebarStats.totalJobs})
                  {Icons.chevronRight}
                </button>
              </div>

              {dashboardPreviewJobs.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-4xl mb-3">📥</p>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    No jobs yet
                  </p>
                  <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Save jobs from the extension or run the scraper
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {dashboardPreviewJobs.map((job, index) => (
                    <motion.div
                      key={job.id || index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => {
                        if (job._source === 'extension') {
                          setSelectedJob({
                            ...job,
                            title: job.title,
                            description: job.description || '',
                            url: job.url,
                            platform: { display_name: job.source, color: getPlatformColor(job.source) },
                            skills_required: job.skills || [],
                            budget_min: job.budget?.min,
                            budget_max: job.budget?.max,
                            budget_type: job.budget?.type || 'fixed',
                          })
                        } else {
                          setSelectedJob(job)
                        }
                        setShowProposalGenerator(true)
                      }}
                      className={`p-3 rounded-xl border cursor-pointer transition-all hover:scale-[1.02] ${
                        isDark
                          ? 'bg-gray-900/50 border-gray-700 hover:border-cyan-500/50'
                          : 'bg-gray-50 border-gray-200 hover:border-cyan-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className={`font-medium text-sm line-clamp-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {job.title}
                        </h4>
                        {job.composite_score && (
                          <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                            job.composite_score >= 70 ? 'bg-green-500/20 text-green-500' : 'bg-blue-500/20 text-blue-500'
                          }`}>
                            {job.composite_score}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-medium"
                          style={{
                            backgroundColor: getPlatformColor(job.source || job.platform?.name) + '20',
                            color: getPlatformColor(job.source || job.platform?.name)
                          }}
                        >
                          {job.source || job.platform?.display_name || 'Unknown'}
                        </span>
                        <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          {job._source === 'extension' ? '📥' : '📋'}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar Cards Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Connected Platforms */}
              <div className={`p-4 rounded-xl border ${
                isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
              }`}>
                <h3 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Connected Platforms
                </h3>
                {connectedPlatforms.length === 0 ? (
                  <div className="text-center py-4">
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      No platforms connected
                    </p>
                    <button
                      onClick={() => setShowPlatformConnect(true)}
                      className="mt-2 px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium"
                    >
                      Connect Platforms
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {connectedPlatforms.slice(0, 4).map(cp => (
                      <div
                        key={cp.id}
                        className={`flex items-center gap-2 p-2 rounded-lg ${
                          isDark ? 'bg-gray-700/50' : 'bg-gray-50'
                        }`}
                      >
                        <div
                          className="w-6 h-6 rounded flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: cp.platform?.color || '#6b7280' }}
                        >
                          {cp.platform?.display_name?.[0]}
                        </div>
                        <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {cp.platform?.display_name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Proposals */}
              <div className={`p-4 rounded-xl border ${
                isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
              }`}>
                <h3 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Recent Proposals
                </h3>
                {proposals.length === 0 ? (
                  <p className={`text-sm text-center py-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    No proposals yet
                  </p>
                ) : (
                  <div className="space-y-2">
                    {proposals.slice(0, 3).map(proposal => (
                      <div
                        key={proposal.id}
                        className={`p-2 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}
                      >
                        <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {proposal.job?.title || 'Unknown Job'}
                        </p>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          proposal.status === 'won' ? 'bg-green-500/20 text-green-500' :
                          proposal.status === 'submitted' ? 'bg-blue-500/20 text-blue-500' :
                          'bg-gray-500/20 text-gray-500'
                        }`}>
                          {proposal.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Profile Summary */}
              <div className={`p-4 rounded-xl border ${
                isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
              }`}>
                <h3 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Your Profile
                </h3>
                {profile ? (
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Skills</span>
                      <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {profile.skills?.length || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Rate</span>
                      <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        ${profile.hourly_rate_preferred || 50}/hr
                      </span>
                    </div>
                    <button
                      onClick={() => setShowProfileSetup(true)}
                      className={`w-full mt-2 py-1.5 rounded-lg text-sm font-medium ${
                        isDark ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                      }`}
                    >
                      Edit Profile
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowProfileSetup(true)}
                    className="w-full py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium"
                  >
                    Setup Profile
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {/* =====================================================
            SECTION: ANALYTICS
        ===================================================== */}
        {activeSection === 'analytics' && (
          <AnalyticsInlineView isDark={isDark} />
        )}

        {/* =====================================================
            SECTION: ALL JOBS (with Pagination)
        ===================================================== */}
        {activeSection === 'jobs' && (
          <div className="space-y-4">
            {/* View Tabs */}
            <div className={`p-2 rounded-xl border ${
              isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
            }`}>
              <div className="flex items-center gap-2">
                {[
                  { id: 'extension', label: '📥 Extension Jobs', count: extensionJobs?.length || 0 },
                  { id: 'jobs', label: '📋 Database Jobs', count: filteredJobs.length },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveView(tab.id)}
                    className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-colors ${
                      activeView === tab.id
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white'
                        : isDark
                          ? 'hover:bg-gray-700 text-gray-400'
                          : 'hover:bg-gray-100 text-gray-500'
                    }`}
                  >
                    {tab.label}
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                      activeView === tab.id
                        ? 'bg-white/20'
                        : isDark ? 'bg-gray-700' : 'bg-gray-200'
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Extension Jobs View */}
            {activeView === 'extension' && (
              <div className="space-y-4">
                {/* Sync Button */}
                {extensionJobs?.length > 0 && (
                  <div className={`p-4 rounded-xl border ${
                    isDark ? 'bg-blue-900/20 border-blue-500/30' : 'bg-blue-50 border-blue-200'
                  }`}>
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {extensionJobs.length} jobs saved from extension
                        </p>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          Sync to database for AI scoring & proposal generation
                        </p>
                      </div>
                      <button
                        onClick={handleSyncExtensionJobs}
                        disabled={isSyncing}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                          isSyncing
                            ? 'bg-gray-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700'
                        } text-white`}
                      >
                        {isSyncing ? (
                          <><span className="animate-spin">{Icons.refresh}</span> Syncing...</>
                        ) : (
                          <>{Icons.refresh} Sync to Database</>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Extension Jobs List with Pagination */}
                {(!extensionJobs || extensionJobs.length === 0) ? (
                  <div className={`text-center py-12 rounded-xl border ${
                    isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
                  }`}>
                    <p className="text-4xl mb-3">📥</p>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      No extension jobs found
                    </p>
                    <p className={`text-sm mt-1 max-w-md mx-auto ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Save jobs from Upwork, Freelancer, RemoteOK using the browser extension.
                    </p>
                    <button
                      onClick={importExtensionJobs}
                      className="mt-4 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium"
                    >
                      {Icons.refresh} Check for Jobs
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {paginatedExtensionJobs.map((job, index) => (
                        <ExtensionJobCard
                          key={job.id || index}
                          job={job}
                          onClick={() => {
                            setSelectedJob({
                              ...job,
                              title: job.title,
                              description: job.description || '',
                              url: job.url,
                              platform: { display_name: job.source, color: getPlatformColor(job.source) },
                              skills_required: job.skills || [],
                              budget_min: job.budget?.min,
                              budget_max: job.budget?.max,
                              budget_type: job.budget?.type || 'fixed',
                            })
                            setShowProposalGenerator(true)
                          }}
                          isDark={isDark}
                        />
                      ))}
                    </div>

                    {/* Pagination for Extension Jobs */}
                    {totalExtensionPages > 1 && (
                      <Pagination
                        currentPage={extensionCurrentPage}
                        totalPages={totalExtensionPages}
                        onPageChange={setExtensionCurrentPage}
                        totalItems={extensionJobs.length}
                        itemsPerPage={extensionItemsPerPage}
                        onItemsPerPageChange={(val) => {
                          setExtensionItemsPerPage(val)
                          setExtensionCurrentPage(1)
                        }}
                        isDark={isDark}
                      />
                    )}
                  </>
                )}
              </div>
            )}

            {/* Database Jobs View */}
            {activeView === 'jobs' && (
              <div className="space-y-4">
                {/* Filters */}
                <div className={`p-4 rounded-xl border ${
                  isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
                }`}>
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                      {Icons.filter}
                      <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Filters:</span>
                    </div>
                    <select
                      value={jobFilters.platform}
                      onChange={(e) => setJobFilters(prev => ({ ...prev, platform: e.target.value }))}
                      className={`px-3 py-1.5 rounded-lg border ${
                        isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                      }`}
                    >
                      <option value="all">All Platforms</option>
                      {connectedPlatforms.map(cp => (
                        <option key={cp.platform_id} value={cp.platform_id}>
                          {cp.platform?.display_name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={jobFilters.status}
                      onChange={(e) => setJobFilters(prev => ({ ...prev, status: e.target.value }))}
                      className={`px-3 py-1.5 rounded-lg border ${
                        isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                      }`}
                    >
                      <option value="all">All Status</option>
                      {JOB_STATUSES.map(s => (
                        <option key={s.id} value={s.id}>{s.icon} {s.label}</option>
                      ))}
                    </select>
                    <select
                      value={jobFilters.scoreMin}
                      onChange={(e) => setJobFilters(prev => ({ ...prev, scoreMin: parseInt(e.target.value) }))}
                      className={`px-3 py-1.5 rounded-lg border ${
                        isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                      }`}
                    >
                      <option value="0">All Scores</option>
                      <option value="50">50+ Score</option>
                      <option value="70">70+ Score</option>
                      <option value="85">85+ Score</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Search jobs..."
                      value={jobFilters.search}
                      onChange={(e) => setJobFilters(prev => ({ ...prev, search: e.target.value }))}
                      className={`px-3 py-1.5 rounded-lg border flex-1 min-w-[200px] ${
                        isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                          : 'bg-white border-gray-300 placeholder-gray-500'
                      }`}
                    />
                  </div>
                </div>

                {/* Jobs List with Pagination */}
                {filteredJobs.length === 0 ? (
                  <div className={`text-center py-12 rounded-xl border ${
                    isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
                  }`}>
                    <p className="text-4xl mb-3">🔍</p>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      No jobs in database
                    </p>
                    <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Sync extension jobs or run the scraper to add jobs
                    </p>
                    <div className="flex items-center justify-center gap-3 mt-4">
                      <button
                        onClick={() => setActiveView('extension')}
                        className="px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium"
                      >
                        📥 View Extension Jobs
                      </button>
                      <button
                        onClick={() => runScraper()}
                        disabled={isScraping}
                        className="px-4 py-2 rounded-lg bg-green-500 hover:bg-green-600 text-white font-medium"
                      >
                        {Icons.play} Run Scraper
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {paginatedDbJobs.map(job => (
                        <JobCard
                          key={job.id}
                          job={job}
                          onClick={() => {
                            setSelectedJob(job)
                            setShowProposalGenerator(true)
                          }}
                          isDark={isDark}
                        />
                      ))}
                    </div>

                    {/* Pagination for Database Jobs */}
                    {totalDbPages > 1 && (
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalDbPages}
                        onPageChange={setCurrentPage}
                        totalItems={filteredJobs.length}
                        itemsPerPage={itemsPerPage}
                        onItemsPerPageChange={(val) => {
                          setItemsPerPage(val)
                          setCurrentPage(1)
                        }}
                        isDark={isDark}
                      />
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Platform Connect Modal */}
        <PlatformConnectModal
          isOpen={showPlatformConnect}
          onClose={() => setShowPlatformConnect(false)}
        />

        {/* Proposal Generator Modal */}
        <ProposalGeneratorModal
          isOpen={showProposalGenerator}
          onClose={() => {
            setShowProposalGenerator(false)
            setSelectedJob(null)
          }}
          job={selectedJob}
        />

        {/* Auto-Submit Panel */}
        <AutoSubmitPanel
          isOpen={showAutoSubmit}
          onClose={() => setShowAutoSubmit(false)}
          onEditProposal={(proposal) => {
            // Find the job for this proposal and open editor
            const job = jobs.find(j => j.id === proposal.job_id)
            if (job) {
              setSelectedJob(job)
              setShowProposalGenerator(true)
            }
            setShowAutoSubmit(false)
          }}
        />

        {/* Smart Job Matcher */}
        <SmartJobMatcher
          isOpen={showSmartMatcher}
          onClose={() => setShowSmartMatcher(false)}
          onGenerateProposal={(job) => {
            setSelectedJob(job)
            setShowProposalGenerator(true)
            setShowSmartMatcher(false)
          }}
        />

        {/* Automation Panel */}
        <AutomationPanel
          isOpen={showAutomation}
          onClose={() => setShowAutomation(false)}
        />
        </div>
      </div>
    </div>
  )
}

export default FreelancePlatformPage
