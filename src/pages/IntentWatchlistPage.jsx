/**
 * Intent Watchlist Page
 * Full watchlist management for intent prediction
 */

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useGmail } from '../context/GmailContext'
import {
  useIntentPrediction,
  SCORE_CATEGORIES,
  COMPANY_STATUSES,
  INDUSTRIES,
} from '../context/IntentPredictionContext'
import {
  AddCompanyModal,
  CompanyCard,
  CompanyDetailModal,
} from '../components/intentPrediction'
import { getCompanyContacts, findContactsForCompany } from '../lib/intentPrediction/contactFinder'
import { generateOutreachEmail, getUserProfile } from '../lib/intentPrediction/emailGenerator'
import { queueEmail } from '../lib/intentPrediction/outreachQueue'
import { supabase } from '../lib/supabase'

const Icons = {
  arrowLeft: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
    </svg>
  ),
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  filter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  plus: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  download: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  grid: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  ),
  list: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  checkSquare: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  ),
  send: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  robot: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="11" width="18" height="10" rx="2"/>
      <circle cx="12" cy="5" r="2"/><path d="M12 7v4"/>
      <line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  chevronLeft: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  chevronRight: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  chevronsLeft: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>
    </svg>
  ),
  chevronsRight: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>
    </svg>
  ),
}

function IntentWatchlistPage({ setActiveTab }) {
  const { isDark } = useTheme()
  const { user, isSuperAdmin } = useAuth()
  const { isConnected: isGmailConnected } = useGmail()

  const {
    companies,
    filters,
    setFilters,
    getFilteredCompanies,
    isLoadingCompanies,
    isRefreshing,
    refreshData,
  } = useIntentPrediction()

  const [showAddCompany, setShowAddCompany] = useState(false)
  const [selectedCompany, setSelectedCompany] = useState(null)
  const [viewMode, setViewMode] = useState('grid') // grid or list
  const [showFilters, setShowFilters] = useState(false)

  // Bulk selection state
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedCompanies, setSelectedCompanies] = useState(new Set())
  const [isBulkProcessing, setIsBulkProcessing] = useState(false)
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, status: '' })

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(12)

  // Redirect non-admin users
  useEffect(() => {
    if (!isSuperAdmin && setActiveTab) {
      setActiveTab('dashboard')
    }
  }, [isSuperAdmin, setActiveTab])

  const filteredCompanies = getFilteredCompanies()

  // Pagination calculations
  const totalPages = Math.ceil(filteredCompanies.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedCompanies = filteredCompanies.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [filters.search, filters.status, filters.scoreCategory, filters.industry])

  // Ensure current page is valid
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages)
    }
  }, [totalPages, currentPage])

  // Toggle company selection
  const handleCompanySelect = (companyId, isSelected) => {
    setSelectedCompanies(prev => {
      const newSet = new Set(prev)
      if (isSelected) {
        newSet.add(companyId)
      } else {
        newSet.delete(companyId)
      }
      return newSet
    })
  }

  // Select all visible companies
  const handleSelectAll = () => {
    if (selectedCompanies.size === filteredCompanies.length) {
      setSelectedCompanies(new Set())
    } else {
      setSelectedCompanies(new Set(filteredCompanies.map(c => c.id)))
    }
  }

  // Toggle selection mode
  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode)
    if (selectionMode) {
      setSelectedCompanies(new Set())
    }
  }

  // Bulk queue outreach for selected companies
  const handleBulkQueueOutreach = async () => {
    if (selectedCompanies.size === 0 || !user) return

    setIsBulkProcessing(true)
    const selectedList = filteredCompanies.filter(c => selectedCompanies.has(c.id))
    setBulkProgress({ current: 0, total: selectedList.length, status: 'Loading user profile...' })

    // Get user profile once for all emails
    const userProfile = await getUserProfile(user.id)

    let successCount = 0
    let errorCount = 0

    for (let i = 0; i < selectedList.length; i++) {
      const company = selectedList[i]
      setBulkProgress({
        current: i + 1,
        total: selectedList.length,
        status: `Processing ${company.company_name}...`
      })

      try {
        // Step 1: Get or find contacts
        let contacts = await getCompanyContacts(company.id)

        if (contacts.length === 0) {
          setBulkProgress(prev => ({ ...prev, status: `Finding contacts for ${company.company_name}...` }))
          const findResult = await findContactsForCompany(company, user.id)
          if (findResult.success && findResult.contacts?.length > 0) {
            contacts = findResult.contacts
          }
        }

        if (contacts.length === 0) {
          console.warn(`No contacts found for ${company.company_name}`)
          errorCount++
          continue
        }

        // Step 2: Use primary contact or first available
        const contact = contacts.find(c => c.is_primary) || contacts[0]

        // Step 3: Get company signals
        let signals = []
        const { data: signalsData } = await supabase
          .from('intent_signals')
          .select('*')
          .eq('company_id', company.id)
          .order('detected_at', { ascending: false })
          .limit(5)

        if (signalsData) {
          signals = signalsData
        }

        // Step 4: Generate AI email
        setBulkProgress(prev => ({ ...prev, status: `Generating email for ${company.company_name}...` }))
        const emailResult = await generateOutreachEmail({
          company,
          contact,
          userProfile,
          signals,
        })

        if (!emailResult.success) {
          console.error(`Failed to generate email for ${company.company_name}:`, emailResult.error)
          errorCount++
          continue
        }

        // Step 5: Queue the email
        const queueResult = await queueEmail({
          companyId: company.id,
          contactId: contact.id,
          userId: user.id,
          subject: emailResult.email.subject,
          body: emailResult.email.body,
          emailType: 'initial',
          signalsUsed: emailResult.signalsUsed || [],
        })

        if (queueResult.success) {
          successCount++
        } else {
          errorCount++
        }

      } catch (error) {
        console.error(`Error processing ${company.company_name}:`, error)
        errorCount++
      }

      // Small delay between processing (rate limit protection)
      await new Promise(resolve => setTimeout(resolve, 1000))
    }

    setBulkProgress({
      current: selectedList.length,
      total: selectedList.length,
      status: `Done! ${successCount} queued, ${errorCount} failed`
    })

    // Reset after short delay
    setTimeout(() => {
      setIsBulkProcessing(false)
      setSelectionMode(false)
      setSelectedCompanies(new Set())
      setBulkProgress({ current: 0, total: 0, status: '' })
    }, 2000)
  }

  const handleExportCSV = () => {
    if (filteredCompanies.length === 0) return

    const headers = [
      'Company Name', 'Domain', 'Industry', 'Size', 'Location',
      'Score', 'Status', 'Tech Stack', 'Website', 'LinkedIn'
    ]

    const rows = filteredCompanies.map(c => [
      c.company_name,
      c.domain,
      c.industry,
      c.company_size,
      c.headquarters_location,
      c.current_score,
      c.status,
      (c.tech_stack || []).join('; '),
      c.website,
      c.linkedin_url,
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => `"${cell || ''}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `intent_watchlist_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const clearFilters = () => {
    setFilters({
      status: 'all',
      scoreCategory: 'all',
      industry: 'all',
      search: '',
    })
  }

  const hasActiveFilters = filters.status !== 'all' || filters.scoreCategory !== 'all' ||
    filters.industry !== 'all' || filters.search

  return (
    <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('intentPrediction')}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              {Icons.arrowLeft}
            </button>
            <div>
              <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Watchlist
              </h1>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {selectionMode && selectedCompanies.size > 0
                  ? `${selectedCompanies.size} selected of ${filteredCompanies.length} companies`
                  : `${filteredCompanies.length} of ${companies.length} companies`
                }
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Selection Mode Toggle */}
            <button
              onClick={toggleSelectionMode}
              className={`
                flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors
                ${selectionMode
                  ? 'bg-indigo-500 text-white'
                  : isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                }
              `}
              title={selectionMode ? 'Exit selection mode' : 'Select multiple companies'}
            >
              {Icons.checkSquare}
              {selectionMode ? 'Cancel' : 'Select'}
            </button>

            {/* Bulk Queue Button - Only shows when companies selected */}
            {selectionMode && selectedCompanies.size > 0 && (
              <button
                onClick={handleBulkQueueOutreach}
                disabled={isBulkProcessing || !isGmailConnected}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors
                  ${isBulkProcessing
                    ? 'bg-yellow-500 text-white cursor-wait'
                    : 'bg-green-500 text-white hover:bg-green-600'
                  }
                  disabled:opacity-50
                `}
                title={!isGmailConnected ? 'Connect Gmail first' : `Queue ${selectedCompanies.size} companies for outreach`}
              >
                {Icons.robot}
                {isBulkProcessing
                  ? `Processing ${bulkProgress.current}/${bulkProgress.total}`
                  : `Queue ${selectedCompanies.size} for Outreach`
                }
              </button>
            )}

            <button
              onClick={refreshData}
              disabled={isRefreshing}
              className={`
                p-2 rounded-lg transition-colors
                ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}
                ${isRefreshing ? 'opacity-50' : ''}
              `}
              title="Refresh data"
            >
              <span className={isRefreshing ? 'animate-spin inline-block' : ''}>
                {Icons.refresh}
              </span>
            </button>
            <button
              onClick={handleExportCSV}
              disabled={filteredCompanies.length === 0}
              className={`
                flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors
                ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}
                disabled:opacity-50
              `}
            >
              {Icons.download}
              Export
            </button>
            <button
              onClick={() => setShowAddCompany(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium bg-indigo-500 text-white hover:bg-indigo-600 transition-colors"
            >
              {Icons.plus}
              Add Company
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className={`
          p-4 rounded-xl mb-6
          ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
        `}>
          <div className="flex flex-wrap items-center gap-4">
            {/* Search */}
            <div className="flex-1 min-w-[200px] max-w-sm relative">
              <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>
                {Icons.search}
              </span>
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                placeholder="Search companies..."
                className={`
                  w-full pl-10 pr-4 py-2 rounded-lg border transition-colors
                  ${isDark
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                  }
                  focus:outline-none focus:ring-2 focus:ring-indigo-500
                `}
              />
            </div>

            {/* Score Category Filter */}
            <select
              value={filters.scoreCategory}
              onChange={(e) => setFilters(prev => ({ ...prev, scoreCategory: e.target.value }))}
              className={`
                px-3 py-2 rounded-lg border transition-colors
                ${isDark
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
                }
                focus:outline-none focus:ring-2 focus:ring-indigo-500
              `}
            >
              <option value="all">All Scores</option>
              <option value="on_fire">On Fire (86+)</option>
              <option value="very_hot">Very Hot (71-85)</option>
              <option value="hot">Hot (51-70)</option>
              <option value="warm">Warm (31-50)</option>
              <option value="cold">Cold (0-30)</option>
            </select>

            {/* Status Filter */}
            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className={`
                px-3 py-2 rounded-lg border transition-colors
                ${isDark
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
                }
                focus:outline-none focus:ring-2 focus:ring-indigo-500
              `}
            >
              <option value="all">All Status</option>
              {COMPANY_STATUSES.map(status => (
                <option key={status.id} value={status.id}>{status.label}</option>
              ))}
            </select>

            {/* Industry Filter */}
            <select
              value={filters.industry}
              onChange={(e) => setFilters(prev => ({ ...prev, industry: e.target.value }))}
              className={`
                px-3 py-2 rounded-lg border transition-colors
                ${isDark
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
                }
                focus:outline-none focus:ring-2 focus:ring-indigo-500
              `}
            >
              <option value="all">All Industries</option>
              {INDUSTRIES.map(ind => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className={`
                  flex items-center gap-1 px-3 py-2 rounded-lg text-sm transition-colors
                  ${isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-500 hover:bg-gray-100'}
                `}
              >
                {Icons.x}
                Clear
              </button>
            )}

            {/* Select All - Only in selection mode */}
            {selectionMode && filteredCompanies.length > 0 && (
              <button
                onClick={handleSelectAll}
                className={`
                  flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                  ${selectedCompanies.size === filteredCompanies.length
                    ? 'bg-indigo-500 text-white'
                    : isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }
                `}
              >
                {Icons.check}
                {selectedCompanies.size === filteredCompanies.length ? 'Deselect All' : `Select All (${filteredCompanies.length})`}
              </button>
            )}

            {/* View Toggle */}
            <div className="flex items-center gap-1 ml-auto">
              <button
                onClick={() => setViewMode('grid')}
                className={`
                  p-2 rounded-lg transition-colors
                  ${viewMode === 'grid'
                    ? isDark ? 'bg-gray-700 text-white' : 'bg-gray-200 text-gray-900'
                    : isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-500 hover:bg-gray-100'
                  }
                `}
              >
                {Icons.grid}
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`
                  p-2 rounded-lg transition-colors
                  ${viewMode === 'list'
                    ? isDark ? 'bg-gray-700 text-white' : 'bg-gray-200 text-gray-900'
                    : isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-500 hover:bg-gray-100'
                  }
                `}
              >
                {Icons.list}
              </button>
            </div>
          </div>
        </div>

        {/* Companies Grid/List */}
        {isLoadingCompanies ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className={`animate-pulse h-40 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}
              />
            ))}
          </div>
        ) : filteredCompanies.length > 0 ? (
          <>
            <div className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                : 'space-y-3'
            }>
              {paginatedCompanies.map((company, index) => (
                <motion.div
                  key={company.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                >
                  <CompanyCard
                    company={company}
                    compact={viewMode === 'list'}
                    onClick={() => setSelectedCompany(company)}
                    selectable={selectionMode}
                    selected={selectedCompanies.has(company.id)}
                    onSelect={handleCompanySelect}
                  />
                </motion.div>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className={`
                mt-6 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4
                ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
              `}>
                {/* Items per page selector */}
                <div className="flex items-center gap-2">
                  <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Show:
                  </span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value))
                      setCurrentPage(1)
                    }}
                    className={`
                      px-2 py-1 rounded-lg border text-sm transition-colors
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-indigo-500
                    `}
                  >
                    <option value={6}>6</option>
                    <option value={12}>12</option>
                    <option value={24}>24</option>
                    <option value={48}>48</option>
                  </select>
                  <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    of {filteredCompanies.length} companies
                  </span>
                </div>

                {/* Page navigation */}
                <div className="flex items-center gap-1">
                  {/* First page */}
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className={`
                      p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                      ${isDark
                        ? 'hover:bg-gray-700 text-gray-400 disabled:hover:bg-transparent'
                        : 'hover:bg-gray-100 text-gray-500 disabled:hover:bg-transparent'
                      }
                    `}
                    title="First page"
                  >
                    {Icons.chevronsLeft}
                  </button>

                  {/* Previous page */}
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className={`
                      p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                      ${isDark
                        ? 'hover:bg-gray-700 text-gray-400 disabled:hover:bg-transparent'
                        : 'hover:bg-gray-100 text-gray-500 disabled:hover:bg-transparent'
                      }
                    `}
                    title="Previous page"
                  >
                    {Icons.chevronLeft}
                  </button>

                  {/* Page numbers */}
                  <div className="flex items-center gap-1 mx-2">
                    {(() => {
                      const pages = []
                      const maxVisible = 5
                      let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
                      let end = Math.min(totalPages, start + maxVisible - 1)

                      if (end - start + 1 < maxVisible) {
                        start = Math.max(1, end - maxVisible + 1)
                      }

                      if (start > 1) {
                        pages.push(
                          <button
                            key={1}
                            onClick={() => setCurrentPage(1)}
                            className={`
                              w-8 h-8 rounded-lg text-sm font-medium transition-colors
                              ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}
                            `}
                          >
                            1
                          </button>
                        )
                        if (start > 2) {
                          pages.push(
                            <span key="start-ellipsis" className={`px-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                              ...
                            </span>
                          )
                        }
                      }

                      for (let i = start; i <= end; i++) {
                        pages.push(
                          <button
                            key={i}
                            onClick={() => setCurrentPage(i)}
                            className={`
                              w-8 h-8 rounded-lg text-sm font-medium transition-colors
                              ${currentPage === i
                                ? 'bg-indigo-500 text-white'
                                : isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                              }
                            `}
                          >
                            {i}
                          </button>
                        )
                      }

                      if (end < totalPages) {
                        if (end < totalPages - 1) {
                          pages.push(
                            <span key="end-ellipsis" className={`px-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                              ...
                            </span>
                          )
                        }
                        pages.push(
                          <button
                            key={totalPages}
                            onClick={() => setCurrentPage(totalPages)}
                            className={`
                              w-8 h-8 rounded-lg text-sm font-medium transition-colors
                              ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}
                            `}
                          >
                            {totalPages}
                          </button>
                        )
                      }

                      return pages
                    })()}
                  </div>

                  {/* Next page */}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className={`
                      p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                      ${isDark
                        ? 'hover:bg-gray-700 text-gray-400 disabled:hover:bg-transparent'
                        : 'hover:bg-gray-100 text-gray-500 disabled:hover:bg-transparent'
                      }
                    `}
                    title="Next page"
                  >
                    {Icons.chevronRight}
                  </button>

                  {/* Last page */}
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className={`
                      p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                      ${isDark
                        ? 'hover:bg-gray-700 text-gray-400 disabled:hover:bg-transparent'
                        : 'hover:bg-gray-100 text-gray-500 disabled:hover:bg-transparent'
                      }
                    `}
                    title="Last page"
                  >
                    {Icons.chevronsRight}
                  </button>
                </div>

                {/* Page info */}
                <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Page {currentPage} of {totalPages}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className={`
            text-center py-16 rounded-xl
            ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}
          `}>
            <span className="text-4xl">🔍</span>
            <h3 className={`mt-4 font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {hasActiveFilters ? 'No companies match your filters' : 'No companies in watchlist'}
            </h3>
            <p className={`mt-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {hasActiveFilters
                ? 'Try adjusting your filters or search query'
                : 'Add companies to start tracking intent signals'
              }
            </p>
            <button
              onClick={hasActiveFilters ? clearFilters : () => setShowAddCompany(true)}
              className="mt-4 px-4 py-2 rounded-lg font-medium bg-indigo-500 text-white hover:bg-indigo-600 transition-colors"
            >
              {hasActiveFilters ? 'Clear Filters' : 'Add Company'}
            </button>
          </div>
        )}
      </div>

      {/* Bulk Processing Overlay */}
      {isBulkProcessing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className={`
            p-6 rounded-2xl max-w-md w-full mx-4 shadow-2xl
            ${isDark ? 'bg-gray-800' : 'bg-white'}
          `}>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-500">
                {Icons.robot}
              </div>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Bulk AI Outreach
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Processing companies...
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                  Progress
                </span>
                <span className={isDark ? 'text-white' : 'text-gray-900'}>
                  {bulkProgress.current} / {bulkProgress.total}
                </span>
              </div>
              <div className={`w-full h-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                <div
                  className="h-full bg-indigo-500 rounded-full transition-all duration-300"
                  style={{ width: `${bulkProgress.total > 0 ? (bulkProgress.current / bulkProgress.total) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Status */}
            <p className={`text-sm text-center ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              {bulkProgress.status}
            </p>

            {/* Go to AI Outreach button when done */}
            {bulkProgress.current === bulkProgress.total && bulkProgress.total > 0 && (
              <button
                onClick={() => {
                  setIsBulkProcessing(false)
                  setSelectionMode(false)
                  setSelectedCompanies(new Set())
                  setActiveTab('aiOutreach')
                }}
                className="mt-4 w-full px-4 py-2 rounded-lg font-medium bg-indigo-500 text-white hover:bg-indigo-600 transition-colors"
              >
                View in AI Outreach
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <AddCompanyModal isOpen={showAddCompany} onClose={() => setShowAddCompany(false)} />
      <CompanyDetailModal
        isOpen={!!selectedCompany}
        onClose={() => setSelectedCompany(null)}
        company={selectedCompany}
      />
    </div>
  )
}

export default IntentWatchlistPage
