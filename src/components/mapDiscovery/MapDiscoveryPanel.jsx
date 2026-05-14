/**
 * Map Discovery Panel
 * Main UI for Map Business Discovery feature
 * Includes pagination and FreelancingContext integration
 */

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMapDiscovery } from '../../context/MapDiscoveryContext'
import { useFreelancing } from '../../context/FreelancingContext'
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
  HiOutlineTrendingUp,
  HiOutlineUserGroup,
  HiOutlineMail,
  HiOutlineCheckCircle,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
} from 'react-icons/hi'
import toast from 'react-hot-toast'

const ITEMS_PER_PAGE = 12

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
    regeneratePitchWithFeedback,
    approvePitch,
    rejectPitch,
    skipBusiness,
    loadData,
    BUSINESS_CATEGORIES,
    DISCOVERY_STATUS,
  } = useMapDiscovery()

  // Freelancing Context for Pipeline integration
  const { addClient } = useFreelancing()

  // Local state
  const [searchLocation, setSearchLocation] = useState(settings.locationString || '')
  const [searchCategory, setSearchCategory] = useState(settings.categories?.[0] || 'restaurant')
  const [searchRadius, setSearchRadius] = useState(settings.radiusKm || 10)
  const [showSettings, setShowSettings] = useState(false)
  const [selectedBusiness, setSelectedBusiness] = useState(null)
  const [searchResults, setSearchResults] = useState([])
  const [filterScore, setFilterScore] = useState(0)
  const [activeTab, setActiveTab] = useState('discover') // discover, results

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)

  // Update settings when search params change
  useEffect(() => {
    if (searchLocation !== settings.locationString) {
      updateSettings({ locationString: searchLocation })
    }
  }, [searchLocation])

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [filterScore, activeTab])

  // Handle quick search
  const handleQuickSearch = async () => {
    if (!searchLocation) {
      return
    }

    const result = await quickSearch(searchLocation, searchCategory, {
      radiusKm: searchRadius,
      limit: 50,
      saveResults: true,
    })

    if (result.success) {
      setSearchResults(result.businesses)
      setActiveTab('results')
      setCurrentPage(1)
    }
  }

  // Handle full auto discovery
  const handleStartAutoDiscovery = async () => {
    await startAutoDiscovery({
      locationString: searchLocation,
      categories: [searchCategory],
      radiusKm: searchRadius,
    })
  }

  // Filter businesses by score
  const filteredBusinesses = useMemo(() => {
    return discoveredBusinesses
      .filter(b => b.opportunity_score >= filterScore)
      .sort((a, b) => (b.opportunity_score || 0) - (a.opportunity_score || 0))
  }, [discoveredBusinesses, filterScore])

  // Get current list based on active tab
  const currentList = activeTab === 'discover' ? filteredBusinesses : searchResults

  // Pagination calculations
  const totalPages = Math.ceil(currentList.length / ITEMS_PER_PAGE)
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return currentList.slice(start, start + ITEMS_PER_PAGE)
  }, [currentList, currentPage])

  // Pagination handlers
  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const isRunning = [DISCOVERY_STATUS.SEARCHING, DISCOVERY_STATUS.ANALYZING, DISCOVERY_STATUS.GENERATING].includes(status)
  const isPaused = status === DISCOVERY_STATUS.PAUSED

  // =====================================================
  // SEND TO FREELANCING PIPELINE
  // =====================================================
  const handleSendToPipeline = async (business, pitch) => {
    if (!pitch?.subject || !pitch?.body) {
      toast.error('No pitch to send')
      return { success: false, error: 'No pitch' }
    }

    try {
      // Get what's missing info
      const whatsMissing = business.whats_missing || business.ai_analysis?.whats_missing || []
      const missingList = whatsMissing.map(item => `- ${item.item || item}`).join('\n')

      // Create client data for FreelancingContext (only standard columns)
      const clientData = {
        company_name: business.business_name,
        industry: business.category || 'Other',
        location: `${business.city || ''}, ${business.country || ''}`.trim() || business.address,
        website: business.website || '',
        phone: business.phone || '',
        email: business.email || '',
        source: 'map_discovery', // Important: identifies as Map Discovery lead
        status: 'contacted', // Start in contacted stage since pitch is ready
        estimated_value: business.suggested_budget?.total_max || business.ai_analysis?.suggested_budget?.total_max || 0,
        notes: `[Map Discovery Lead - Score: ${business.opportunity_score || 0}/100]

📧 PITCH:
Subject: ${pitch.subject}

${pitch.body}

❌ What's Missing:
${missingList || 'N/A'}

📍 Source: ${business.source || 'geoapify'}
⭐ Rating: ${business.rating || 'N/A'} (${business.review_count || 0} reviews)`,
        tags: ['map_discovery', business.category?.toLowerCase()].filter(Boolean),
      }

      // Add to Freelancing Pipeline
      const result = await addClient(clientData)

      if (result.error) {
        console.error('Add client error:', result.error)
        toast.error('Failed to add client')
        return { success: false, error: result.error }
      }

      toast.success(`Added "${business.business_name}" to Pipeline!`)
      return { success: true, client: result.data }
    } catch (error) {
      console.error('Send to pipeline error:', error)
      toast.error('Failed to add to pipeline')
      return { success: false, error: error.message }
    }
  }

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
            <StatCard icon={HiOutlineCollection} label="Discovered" value={stats.totalDiscovered} isDark={isDark} />
            <StatCard icon={HiOutlineTrendingUp} label="Qualified" value={stats.totalQualified} color="text-green-500" isDark={isDark} />
            <StatCard icon={HiOutlineMail} label="Pitched" value={stats.totalPitched} color="text-purple-500" isDark={isDark} />
            <StatCard icon={HiOutlineUserGroup} label="Contacted" value={stats.totalContacted} color="text-blue-500" isDark={isDark} />
            <StatCard icon={HiOutlineCheckCircle} label="Replied" value={stats.totalReplied} color="text-cyan-500" isDark={isDark} />
            <StatCard icon={HiOutlineChartBar} label="Converted" value={stats.totalConverted} color="text-yellow-500" isDark={isDark} />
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

          {/* Progress - Background Running Indicator */}
          {isRunning && (
            <div className={`mt-4 p-3 rounded-lg ${isDark ? 'bg-purple-500/10 border border-purple-500/30' : 'bg-purple-50 border border-purple-200'}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                  <span className={`text-sm font-medium ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>
                    Running in Background
                  </span>
                  <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    - {progress.message}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {isPaused ? (
                    <button onClick={resumeDiscovery} className="p-1.5 rounded-lg bg-green-500/20 text-green-500 hover:bg-green-500/30">
                      <HiOutlinePlay className="w-4 h-4" />
                    </button>
                  ) : (
                    <button onClick={pauseDiscovery} className="p-1.5 rounded-lg bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30">
                      <HiOutlinePause className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={stopDiscovery} className="p-1.5 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500/30">
                    <HiOutlineStop className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress.progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                💡 You can continue working. You'll be notified when discovery is complete.
              </p>
            </div>
          )}
        </div>

        {/* Tabs & Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setActiveTab('discover'); setCurrentPage(1); }}
              className={`px-4 py-2 rounded-lg font-medium ${
                activeTab === 'discover'
                  ? isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'
                  : isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All Discovered ({filteredBusinesses.length})
            </button>
            <button
              onClick={() => { setActiveTab('results'); setCurrentPage(1); }}
              className={`px-4 py-2 rounded-lg font-medium ${
                activeTab === 'results'
                  ? isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'
                  : isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Search Results ({searchResults.length})
            </button>
          </div>

          {/* Filter */}
          <div className="sm:ml-auto flex items-center gap-2">
            <HiOutlineFilter className={isDark ? 'text-gray-400' : 'text-gray-500'} />
            <select
              value={filterScore}
              onChange={(e) => setFilterScore(parseInt(e.target.value))}
              className={`px-3 py-1.5 rounded-lg border text-sm ${
                isDark
                  ? 'bg-gray-800 border-gray-700 text-gray-300'
                  : 'bg-white border-gray-300 text-gray-700'
              }`}
            >
              <option value={0}>All Scores</option>
              <option value={50}>Score 50+</option>
              <option value={70}>Score 70+</option>
              <option value={80}>Score 80+</option>
              <option value={90}>Score 90+</option>
            </select>
          </div>
        </div>

        {/* Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {paginatedList.map((business, idx) => (
              <BusinessCard
                key={business.id || business.source_place_id || idx}
                business={business}
                onAnalyze={analyzeOneBusiness}
                onGeneratePitch={generateOnePitch}
                onViewDetails={setSelectedBusiness}
                onSkip={skipBusiness}
                onAddToPipeline={(b) => {
                  // Quick add without pitch
                  handleSendToPipeline(b, b.pitch || { subject: 'Follow-up', body: 'Quick add from Map Discovery' })
                }}
                isDark={isDark}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
              className={`p-2 rounded-lg ${
                isDark
                  ? 'bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800/50'
                  : 'bg-white hover:bg-gray-100 disabled:bg-gray-100'
              } disabled:opacity-50 disabled:cursor-not-allowed border ${isDark ? 'border-gray-700' : 'border-gray-300'}`}
            >
              <HiOutlineChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1">
              {/* Page numbers */}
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
                    onClick={() => goToPage(pageNum)}
                    className={`w-10 h-10 rounded-lg font-medium ${
                      currentPage === pageNum
                        ? isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'
                        : isDark
                          ? 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                          : 'bg-white hover:bg-gray-100 text-gray-700'
                    } border ${isDark ? 'border-gray-700' : 'border-gray-300'}`}
                  >
                    {pageNum}
                  </button>
                )
              })}
            </div>

            <button
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className={`p-2 rounded-lg ${
                isDark
                  ? 'bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800/50'
                  : 'bg-white hover:bg-gray-100 disabled:bg-gray-100'
              } disabled:opacity-50 disabled:cursor-not-allowed border ${isDark ? 'border-gray-700' : 'border-gray-300'}`}
            >
              <HiOutlineChevronRight className="w-5 h-5" />
            </button>

            <span className={`ml-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Page {currentPage} of {totalPages} ({currentList.length} total)
            </span>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && currentList.length === 0 && (
          <div className={`text-center py-16 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            <HiOutlineSearch className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">No businesses found</h3>
            <p className="text-sm">
              {activeTab === 'discover'
                ? 'Enter a location and click Search or Auto-Discover to find businesses'
                : 'No search results yet. Try searching for a location.'}
            </p>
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
            onRegeneratePitch={regeneratePitchWithFeedback}
            onApprovePitch={approvePitch}
            onRejectPitch={rejectPitch}
            onSendToPipeline={handleSendToPipeline}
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
