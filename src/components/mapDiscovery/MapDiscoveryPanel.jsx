/**
 * Map Discovery Panel
 * Main UI for Map Business Discovery feature
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMapDiscovery } from '../../context/MapDiscoveryContext'
import { useTheme } from '../../context/ThemeContext'
import BusinessCard from './BusinessCard'
import BusinessDetailModal from './BusinessDetailModal'
import DiscoverySettings from './DiscoverySettings'
import {
  HiOutlineSearch,
  HiOutlineLocationMarker,
  HiOutlineLightningBolt,
  HiOutlineCog,
  HiOutlineRefresh,
  HiOutlinePause,
  HiOutlinePlay,
  HiOutlineStop,
  HiOutlineChartBar,
  HiOutlineCollection,
  HiOutlineFilter,
  HiOutlineDownload,
  HiOutlineTrendingUp,
  HiOutlineUserGroup,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineCheckCircle,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineChevronDoubleLeft,
  HiOutlineChevronDoubleRight,
  HiOutlineX,
} from 'react-icons/hi'

export default function MapDiscoveryPanel() {
  const { isDark } = useTheme()
  const {
    status,
    progress,
    isLoading,
    settings,
    updateSettings,
    discoveredBusinesses,
    stats,
    quickSearch,
    startAutoDiscovery,
    pauseDiscovery,
    resumeDiscovery,
    stopDiscovery,
    analyzeOneBusiness,
    generateOnePitch,
    sendPitch,
    skipBusiness,
    loadData,
    BUSINESS_CATEGORIES,
    DISCOVERY_STATUS,
  } = useMapDiscovery()

  // Local state
  const [searchLocation, setSearchLocation] = useState(settings.locationString || '')
  const [searchCategory, setSearchCategory] = useState(settings.categories?.[0] || 'restaurant')
  const [searchRadius, setSearchRadius] = useState(settings.radiusKm || 10)
  const [requireEmail, setRequireEmail] = useState(false)
  const [requirePhone, setRequirePhone] = useState(false)
  const [searchLeadsLimit, setSearchLeadsLimit] = useState(50) // Leads to fetch: 10, 20, 30, 50 or more
  const [showSettings, setShowSettings] = useState(false)
  const [selectedBusiness, setSelectedBusiness] = useState(null)
  const [searchResults, setSearchResults] = useState([])
  const [activeTab, setActiveTab] = useState('discover') // discover, results, history

  // Filter states
  const [filterSearch, setFilterSearch] = useState('') // Search by name, email, address
  const [filterLeadsLimit, setFilterLeadsLimit] = useState(0) // 0 = all, 10, 15, 20, 25
  const [filterScore, setFilterScore] = useState(0)
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterOutreachStatus, setFilterOutreachStatus] = useState('all') // all, none, queued, sent, replied
  const [filterHasWebsite, setFilterHasWebsite] = useState('all') // all, yes, no
  const [filterHasEmail, setFilterHasEmail] = useState('all') // all, yes, no
  const [filterHasPhone, setFilterHasPhone] = useState('all') // all, yes, no
  const [filterRating, setFilterRating] = useState(0)
  const [showFilters, setShowFilters] = useState(false)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(12)

  // Status options for filter
  const STATUS_OPTIONS = [
    { value: 'all', label: 'All Status' },
    { value: 'discovered', label: 'Discovered' },
    { value: 'analyzed', label: 'Analyzed' },
    { value: 'qualified', label: 'Qualified' },
    { value: 'pitched', label: 'Pitched' },
    { value: 'contacted', label: 'Contacted' },
    { value: 'replied', label: 'Replied' },
    { value: 'converted', label: 'Converted' },
    { value: 'skipped', label: 'Skipped' },
  ]

  // Outreach status options for filter
  const OUTREACH_STATUS_OPTIONS = [
    { value: 'all', label: 'All Outreach' },
    { value: 'none', label: 'Not Contacted' },
    { value: 'queued', label: 'In Queue' },
    { value: 'sent', label: 'Email Sent' },
    { value: 'opened', label: 'Opened' },
    { value: 'replied', label: 'Replied' },
    { value: 'failed', label: 'Failed' },
  ]

  // Leads limit options for filter
  const LEADS_LIMIT_OPTIONS = [
    { value: 0, label: 'All Leads' },
    { value: 10, label: '10 Leads' },
    { value: 15, label: '15 Leads' },
    { value: 20, label: '20 Leads' },
    { value: 25, label: '25 Leads' },
    { value: 50, label: '50 Leads' },
  ]

  // Update settings when search params change
  useEffect(() => {
    if (searchLocation !== settings.locationString) {
      updateSettings({ locationString: searchLocation })
    }
  }, [searchLocation])

  // Handle quick search
  const handleQuickSearch = async () => {
    if (!searchLocation) {
      return
    }

    const result = await quickSearch(searchLocation, searchCategory, {
      radiusKm: searchRadius,
      limit: searchLeadsLimit,
      saveResults: true,
      requireEmail,
      requirePhone,
    })

    if (result.success) {
      setSearchResults(result.businesses)
      setActiveTab('results')
    }
  }

  // Handle full auto discovery
  const handleStartAutoDiscovery = async () => {
    await startAutoDiscovery({
      locationString: searchLocation,
      categories: [searchCategory],
      radiusKm: searchRadius,
      requireEmail,
      requirePhone,
      limit: searchLeadsLimit,
    })
  }

  // Filter businesses by all criteria
  const filteredBusinessesAll = discoveredBusinesses
    .filter(b => {
      // Search filter - search in name, email, address, city
      if (filterSearch.trim()) {
        const searchLower = filterSearch.toLowerCase().trim()
        const searchableFields = [
          b.business_name,
          b.email,
          b.address,
          b.city,
          b.phone,
        ].filter(Boolean).map(f => f.toLowerCase())

        const matches = searchableFields.some(field => field.includes(searchLower))
        if (!matches) return false
      }

      // Score filter
      if (filterScore > 0 && (b.opportunity_score || 0) < filterScore) return false

      // Category filter
      if (filterCategory !== 'all' && b.category !== filterCategory) return false

      // Status filter
      if (filterStatus !== 'all' && b.status !== filterStatus) return false

      // Outreach status filter
      if (filterOutreachStatus !== 'all') {
        if (filterOutreachStatus === 'none' && b.outreachStatus) return false
        if (filterOutreachStatus !== 'none' && b.outreachStatus !== filterOutreachStatus) return false
      }

      // Has website filter
      if (filterHasWebsite === 'yes' && !b.website) return false
      if (filterHasWebsite === 'no' && b.website) return false

      // Has email filter
      if (filterHasEmail === 'yes' && !b.email) return false
      if (filterHasEmail === 'no' && b.email) return false

      // Has phone/WhatsApp filter
      if (filterHasPhone === 'yes' && !b.phone) return false
      if (filterHasPhone === 'no' && b.phone) return false

      // Rating filter
      if (filterRating > 0 && (b.average_rating || 0) < filterRating) return false

      return true
    })
    .sort((a, b) => (b.opportunity_score || 0) - (a.opportunity_score || 0))

  // Apply leads limit filter (0 = all leads)
  const filteredBusinesses = filterLeadsLimit > 0
    ? filteredBusinessesAll.slice(0, filterLeadsLimit)
    : filteredBusinessesAll

  // Count active filters
  const activeFiltersCount = [
    filterSearch.trim() !== '',
    filterLeadsLimit > 0,
    filterScore > 0,
    filterCategory !== 'all',
    filterStatus !== 'all',
    filterOutreachStatus !== 'all',
    filterHasWebsite !== 'all',
    filterHasEmail !== 'all',
    filterHasPhone !== 'all',
    filterRating > 0,
  ].filter(Boolean).length

  // Clear all filters
  const clearFilters = () => {
    setFilterSearch('')
    setFilterLeadsLimit(0)
    setFilterScore(0)
    setFilterCategory('all')
    setFilterStatus('all')
    setFilterOutreachStatus('all')
    setFilterHasWebsite('all')
    setFilterHasEmail('all')
    setFilterHasPhone('all')
    setFilterRating(0)
  }

  // Get current display list based on active tab
  const currentList = activeTab === 'discover' ? filteredBusinesses : searchResults

  // Pagination calculations
  const totalPages = Math.ceil(currentList.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedBusinesses = currentList.slice(startIndex, endIndex)

  // Reset to page 1 when filters/tab change
  useEffect(() => {
    setCurrentPage(1)
  }, [filterSearch, filterLeadsLimit, filterScore, filterCategory, filterStatus, filterOutreachStatus, filterHasWebsite, filterHasEmail, filterHasPhone, filterRating, activeTab, searchResults.length, discoveredBusinesses.length])

  // Ensure current page is valid
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages)
    }
  }, [totalPages, currentPage])

  const isRunning = [DISCOVERY_STATUS.SEARCHING, DISCOVERY_STATUS.ANALYZING, DISCOVERY_STATUS.GENERATING].includes(status)
  const isPaused = status === DISCOVERY_STATUS.PAUSED

  return (
    <div className={`min-h-full ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`sticky top-0 z-10 ${isDark ? 'bg-gray-900/95' : 'bg-white/95'} backdrop-blur-sm border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Map Business Discovery
              </h1>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Find local businesses and generate personalized pitches
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSettings(true)}
                className={`p-2 rounded-lg ${
                  isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'
                }`}
              >
                <HiOutlineCog className="w-5 h-5" />
              </button>
              <button
                onClick={loadData}
                className={`p-2 rounded-lg ${
                  isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'
                }`}
              >
                <HiOutlineRefresh className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-4">
            <StatCard
              icon={HiOutlineCollection}
              label="Discovered"
              value={stats.totalDiscovered}
              isDark={isDark}
            />
            <StatCard
              icon={HiOutlineTrendingUp}
              label="Qualified"
              value={stats.totalQualified}
              color="text-green-500"
              isDark={isDark}
            />
            <StatCard
              icon={HiOutlineMail}
              label="Pitched"
              value={stats.totalPitched}
              color="text-purple-500"
              isDark={isDark}
            />
            <StatCard
              icon={HiOutlineUserGroup}
              label="Contacted"
              value={stats.totalContacted}
              color="text-blue-500"
              isDark={isDark}
            />
            <StatCard
              icon={HiOutlineCheckCircle}
              label="Replied"
              value={stats.totalReplied}
              color="text-cyan-500"
              isDark={isDark}
            />
            <StatCard
              icon={HiOutlineChartBar}
              label="Converted"
              value={stats.totalConverted}
              color="text-yellow-500"
              isDark={isDark}
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Search Section */}
        <div className={`rounded-xl p-4 mb-6 ${isDark ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
          <div className="flex flex-col md:flex-row gap-4">
            {/* Location Input */}
            <div className="flex-1">
              <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Location
              </label>
              <div className="relative">
                <HiOutlineLocationMarker className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                <input
                  type="text"
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  placeholder="Enter city or area (e.g., Lahore, Pakistan)"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-lg border ${
                    isDark
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                />
              </div>
            </div>

            {/* Category Select */}
            <div className="w-full md:w-48">
              <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Category
              </label>
              <select
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className={`w-full px-3 py-2.5 rounded-lg border ${
                  isDark
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                } focus:outline-none focus:ring-2 focus:ring-blue-500`}
              >
                {BUSINESS_CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Radius */}
            <div className="w-full md:w-32">
              <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Radius (km)
              </label>
              <input
                type="number"
                value={searchRadius}
                onChange={(e) => setSearchRadius(parseInt(e.target.value) || 10)}
                min="1"
                max="50"
                className={`w-full px-3 py-2.5 rounded-lg border ${
                  isDark
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                } focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
            </div>

            {/* Search Buttons */}
            <div className="flex gap-2 items-end">
              <button
                onClick={handleQuickSearch}
                disabled={!searchLocation || isRunning}
                className={`px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 ${
                  isDark
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <HiOutlineSearch className="w-5 h-5" />
                Search
              </button>

              <button
                onClick={handleStartAutoDiscovery}
                disabled={!searchLocation || isRunning}
                className={`px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 ${
                  isDark
                    ? 'bg-purple-600 hover:bg-purple-700 text-white'
                    : 'bg-purple-500 hover:bg-purple-600 text-white'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <HiOutlineLightningBolt className="w-5 h-5" />
                Auto-Discover
              </button>
            </div>
          </div>

          {/* Contact Filters - Only fetch businesses with email/phone */}
          <div className="flex flex-wrap items-center gap-4 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            <span className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Only fetch businesses with:
            </span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={requireEmail}
                onChange={(e) => setRequireEmail(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                <HiOutlineMail className="inline w-4 h-4 mr-1" />
                Email
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={requirePhone}
                onChange={(e) => setRequirePhone(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                <HiOutlinePhone className="inline w-4 h-4 mr-1" />
                Phone/WhatsApp
              </span>
            </label>

            {/* Leads Limit Dropdown */}
            <div className="flex items-center gap-2">
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Fetch:
              </span>
              <select
                value={searchLeadsLimit}
                onChange={(e) => setSearchLeadsLimit(parseInt(e.target.value))}
                className={`
                  px-2 py-1 rounded-lg border text-sm
                  ${isDark
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                  }
                  focus:outline-none focus:ring-2 focus:ring-blue-500
                `}
              >
                <option value={10}>10 Leads</option>
                <option value={20}>20 Leads</option>
                <option value={30}>30 Leads</option>
                <option value={50}>50 Leads</option>
                <option value={100}>100 Leads</option>
              </select>
              <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                (shows available if fewer)
              </span>
            </div>

            {(requireEmail || requirePhone) && (
              <span className={`text-xs px-2 py-1 rounded-full ${isDark ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-100 text-yellow-700'}`}>
                Results will be filtered
              </span>
            )}
          </div>

          {/* Progress */}
          {isRunning && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {progress.message}
                </span>
                <div className="flex items-center gap-2">
                  {isPaused ? (
                    <button
                      onClick={resumeDiscovery}
                      className="p-1.5 rounded-lg bg-green-500/20 text-green-500 hover:bg-green-500/30"
                    >
                      <HiOutlinePlay className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={pauseDiscovery}
                      className="p-1.5 rounded-lg bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30"
                    >
                      <HiOutlinePause className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={stopDiscovery}
                    className="p-1.5 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500/30"
                  >
                    <HiOutlineStop className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress.progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-4 mb-4">
          <button
            onClick={() => setActiveTab('discover')}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === 'discover'
                ? isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'
                : isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            All Discovered ({discoveredBusinesses.length})
          </button>
          <button
            onClick={() => setActiveTab('results')}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === 'results'
                ? isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'
                : isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Search Results ({searchResults.length})
          </button>

          {/* Filter Toggle */}
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`
                flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors
                ${showFilters
                  ? 'bg-blue-500 border-blue-500 text-white'
                  : isDark
                    ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }
              `}
            >
              <HiOutlineFilter className="w-4 h-4" />
              Filters
              {activeFiltersCount > 0 && (
                <span className={`
                  px-1.5 py-0.5 text-xs rounded-full
                  ${showFilters ? 'bg-white/20' : 'bg-blue-500 text-white'}
                `}>
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {activeFiltersCount > 0 && (
              <button
                onClick={clearFilters}
                className={`
                  px-2 py-1.5 rounded-lg text-xs font-medium
                  ${isDark ? 'text-red-400 hover:bg-red-500/10' : 'text-red-500 hover:bg-red-50'}
                `}
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={`
                mb-4 p-4 rounded-xl overflow-hidden
                ${isDark ? 'bg-gray-800' : 'bg-white'} shadow-sm
              `}
            >
              {/* Search Input - Full Width */}
              <div className="mb-4">
                <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Search Businesses
                </label>
                <div className="relative">
                  <HiOutlineSearch className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                  <input
                    type="text"
                    value={filterSearch}
                    onChange={(e) => setFilterSearch(e.target.value)}
                    placeholder="Search by name, email, address, city, phone..."
                    className={`
                      w-full pl-9 pr-4 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  />
                  {filterSearch && (
                    <button
                      onClick={() => setFilterSearch('')}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      <HiOutlineX className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-9 gap-4">
                {/* Category Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Category
                  </label>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    <option value="all">All Categories</option>
                    {BUSINESS_CATEGORIES.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.icon} {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Status
                  </label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    {STATUS_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Outreach Status Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Outreach
                  </label>
                  <select
                    value={filterOutreachStatus}
                    onChange={(e) => setFilterOutreachStatus(e.target.value)}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    {OUTREACH_STATUS_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Leads Limit Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Leads Limit
                  </label>
                  <select
                    value={filterLeadsLimit}
                    onChange={(e) => setFilterLeadsLimit(parseInt(e.target.value))}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    {LEADS_LIMIT_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Score Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Min Score
                  </label>
                  <select
                    value={filterScore}
                    onChange={(e) => setFilterScore(parseInt(e.target.value))}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    <option value={0}>Any Score</option>
                    <option value={50}>50+ Score</option>
                    <option value={60}>60+ Score</option>
                    <option value={70}>70+ Score</option>
                    <option value={80}>80+ Score</option>
                    <option value={90}>90+ Score</option>
                  </select>
                </div>

                {/* Rating Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Min Rating
                  </label>
                  <select
                    value={filterRating}
                    onChange={(e) => setFilterRating(parseFloat(e.target.value))}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    <option value={0}>Any Rating</option>
                    <option value={3}>3+ Stars</option>
                    <option value={3.5}>3.5+ Stars</option>
                    <option value={4}>4+ Stars</option>
                    <option value={4.5}>4.5+ Stars</option>
                  </select>
                </div>

                {/* Has Website Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Website
                  </label>
                  <select
                    value={filterHasWebsite}
                    onChange={(e) => setFilterHasWebsite(e.target.value)}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    <option value="all">All</option>
                    <option value="yes">Has Website</option>
                    <option value="no">No Website</option>
                  </select>
                </div>

                {/* Has Email Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Email
                  </label>
                  <select
                    value={filterHasEmail}
                    onChange={(e) => setFilterHasEmail(e.target.value)}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    <option value="all">All</option>
                    <option value="yes">Has Email</option>
                    <option value="no">No Email</option>
                  </select>
                </div>

                {/* Has Phone/WhatsApp Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Phone/WhatsApp
                  </label>
                  <select
                    value={filterHasPhone}
                    onChange={(e) => setFilterHasPhone(e.target.value)}
                    className={`
                      w-full px-3 py-2 rounded-lg border text-sm
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                    `}
                  >
                    <option value="all">All</option>
                    <option value="yes">Has Phone</option>
                    <option value="no">No Phone</option>
                  </select>
                </div>
              </div>

              {/* Filter Summary */}
              <div className={`mt-3 pt-3 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Showing <span className="font-medium text-blue-500">{filteredBusinesses.length}</span> of {filteredBusinessesAll.length} filtered ({discoveredBusinesses.length} total)
                  {filterLeadsLimit > 0 && filteredBusinessesAll.length > filterLeadsLimit && (
                    <span className="ml-2 text-yellow-500">(Limited to {filterLeadsLimit} leads)</span>
                  )}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {paginatedBusinesses.map((business, idx) => (
              <BusinessCard
                key={business.id || business.source_place_id || idx}
                business={business}
                onAnalyze={analyzeOneBusiness}
                onGeneratePitch={generateOnePitch}
                onViewDetails={setSelectedBusiness}
                onSkip={skipBusiness}
                onAddToPipeline={(b) => {
                  // TODO: Add to FreelancingContext pipeline
                  console.log('Add to pipeline:', b)
                }}
                isDark={isDark}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className={`
            mt-6 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4
            ${isDark ? 'bg-gray-800' : 'bg-white'} shadow-sm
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
                  px-2 py-1 rounded-lg border text-sm
                  ${isDark
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                  }
                  focus:outline-none focus:ring-2 focus:ring-blue-500
                `}
              >
                <option value={6}>6</option>
                <option value={12}>12</option>
                <option value={24}>24</option>
                <option value={48}>48</option>
              </select>
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                of {currentList.length} businesses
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
                <HiOutlineChevronDoubleLeft className="w-5 h-5" />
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
                <HiOutlineChevronLeft className="w-5 h-5" />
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
                            ? 'bg-blue-500 text-white'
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
                <HiOutlineChevronRight className="w-5 h-5" />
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
                <HiOutlineChevronDoubleRight className="w-5 h-5" />
              </button>
            </div>

            {/* Page info */}
            <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Page {currentPage} of {totalPages}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredBusinesses.length === 0 && activeTab === 'discover' && (
          <div className={`text-center py-16 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            <HiOutlineSearch className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">No businesses discovered yet</h3>
            <p className="text-sm">Enter a location and click Search or Auto-Discover to find businesses</p>
          </div>
        )}
      </div>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <DiscoverySettings
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
            isDark={isDark}
          />
        )}
      </AnimatePresence>

      {/* Business Detail Modal */}
      <AnimatePresence>
        {selectedBusiness && (
          <BusinessDetailModal
            business={selectedBusiness}
            onClose={() => setSelectedBusiness(null)}
            onAnalyze={analyzeOneBusiness}
            onGeneratePitch={generateOnePitch}
            onSendPitch={sendPitch}
            isDark={isDark}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// Stat Card Component
function StatCard({ icon: Icon, label, value, color = '', isDark }) {
  return (
    <div className={`p-3 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
      <div className="flex items-center gap-2">
        <Icon className={`w-5 h-5 ${color || (isDark ? 'text-gray-400' : 'text-gray-500')}`} />
        <div>
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</p>
          <p className={`text-lg font-bold ${color || (isDark ? 'text-white' : 'text-gray-900')}`}>{value}</p>
        </div>
      </div>
    </div>
  )
}
