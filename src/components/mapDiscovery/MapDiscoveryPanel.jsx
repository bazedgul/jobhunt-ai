/**
 * Map Discovery Panel
 * Main UI for Map Business Discovery feature
 * Includes pitched history sidebar with view/edit/resend
 */

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMapDiscovery } from '../../context/MapDiscoveryContext'
import { useFreelancing } from '../../context/FreelancingContext'
import { useTheme } from '../../context/ThemeContext'
import { useGmail } from '../../context/GmailContext'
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
  HiOutlineMail,
  HiOutlineCheckCircle,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineEye,
  HiOutlinePencil,
  HiOutlineClipboardCopy,
  HiOutlineClock,
  HiOutlineX,
  HiOutlineExternalLink,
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

  // Gmail Context for sending emails
  const { isConnected: isGmailConnected, connectedEmail, sendOutreachEmail } = useGmail()

  // Local state
  const [searchLocation, setSearchLocation] = useState(settings.locationString || '')
  const [searchCategory, setSearchCategory] = useState(settings.categories?.[0] || 'restaurant')
  const [searchRadius, setSearchRadius] = useState(settings.radiusKm || 10)
  const [showSettings, setShowSettings] = useState(false)
  const [selectedBusiness, setSelectedBusiness] = useState(null)
  const [searchResults, setSearchResults] = useState([])
  const [filterScore, setFilterScore] = useState(0)
  const [activeTab, setActiveTab] = useState('discover')

  // Pitched History Sidebar
  const [showPitchedHistory, setShowPitchedHistory] = useState(false)
  const [pitchedHistory, setPitchedHistory] = useState(() => {
    const stored = localStorage.getItem('map_discovery_pitched_history')
    return stored ? JSON.parse(stored) : []
  })
  const [selectedPitchItem, setSelectedPitchItem] = useState(null)
  const [editingPitch, setEditingPitch] = useState(null)

  // Filter: Contact type filters
  const [filterHasEmail, setFilterHasEmail] = useState(true)
  const [filterHasPhone, setFilterHasPhone] = useState(false)
  const [filterHasWhatsApp, setFilterHasWhatsApp] = useState(false) // WhatsApp filter
  const [filterCategory, setFilterCategory] = useState('all') // Category filter

  // WhatsApp Checker API status
  const [whatsAppApiStatus, setWhatsAppApiStatus] = useState({ connected: false, checking: false })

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
  }, [filterScore, filterCategory, filterHasEmail, filterHasPhone, filterHasWhatsApp, activeTab])

  // Check WhatsApp API status on mount
  useEffect(() => {
    const checkWhatsAppApiStatus = async () => {
      try {
        const response = await fetch('http://localhost:3456/health')
        if (response.ok) {
          const data = await response.json()
          setWhatsAppApiStatus({
            connected: data.whatsappConnected,
            checksToday: data.checksToday,
            remainingChecks: data.remainingChecks
          })
        }
      } catch (e) {
        setWhatsAppApiStatus({ connected: false, error: 'API not running' })
      }
    }
    checkWhatsAppApiStatus()
    // Re-check every 30 seconds
    const interval = setInterval(checkWhatsAppApiStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  // Check WhatsApp for a single business
  const checkWhatsAppNumber = async (business) => {
    if (!business.phone) {
      toast.error('No phone number available')
      return
    }

    try {
      const response = await fetch('http://localhost:3456/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: business.phone })
      })

      const data = await response.json()

      if (response.status === 429) {
        // Rate limited
        toast.error(data.message || 'Please wait before next check')
        return
      }

      if (response.status === 503) {
        toast.error('WhatsApp not connected. Start the checker API first.')
        return
      }

      if (!response.ok) {
        toast.error(data.error || 'Check failed')
        return
      }

      // Update business with WhatsApp status
      const updateBusinessWhatsApp = (list) =>
        list.map(b =>
          (b.id === business.id || b.source_place_id === business.source_place_id)
            ? { ...b, whatsapp_checked: true, has_whatsapp: data.exists, whatsapp_jid: data.jid }
            : b
        )

      // Update both discoveredBusinesses and searchResults
      setSearchResults(prev => updateBusinessWhatsApp(prev))

      if (data.exists) {
        toast.success(`${business.business_name} has WhatsApp! ✓`)
      } else {
        toast(`${business.business_name} - No WhatsApp`, { icon: '❌' })
      }

      // Show remaining checks
      if (data.remainingChecks !== undefined) {
        console.log(`WhatsApp checks remaining today: ${data.remainingChecks}`)
      }

    } catch (error) {
      console.error('WhatsApp check error:', error)
      toast.error('Failed to check WhatsApp. Is the API running?')
    }
  }

  // Handle quick search
  const handleQuickSearch = async () => {
    if (!searchLocation) return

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

  // Filter businesses by score, category, and contact availability
  const filteredBusinesses = useMemo(() => {
    return discoveredBusinesses
      .filter(b => b.opportunity_score >= filterScore)
      .filter(b => {
        // Category filter
        if (filterCategory !== 'all' && b.category?.toLowerCase() !== filterCategory.toLowerCase()) {
          return false
        }
        return true
      })
      .filter(b => {
        // If all contact filters off, show all
        if (!filterHasEmail && !filterHasPhone && !filterHasWhatsApp) return true
        // If email filter on, must have email
        if (filterHasEmail && !b.email) return false
        // If phone filter on, must have phone
        if (filterHasPhone && !b.phone) return false
        // If WhatsApp filter on, must have WhatsApp verified
        if (filterHasWhatsApp && !b.has_whatsapp) return false
        return true
      })
      .sort((a, b) => (b.opportunity_score || 0) - (a.opportunity_score || 0))
  }, [discoveredBusinesses, filterScore, filterCategory, filterHasEmail, filterHasPhone, filterHasWhatsApp])

  // Get current list based on active tab
  const currentList = activeTab === 'discover' ? filteredBusinesses : searchResults

  // Pagination calculations
  const totalPages = Math.ceil(currentList.length / ITEMS_PER_PAGE)
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return currentList.slice(start, start + ITEMS_PER_PAGE)
  }, [currentList, currentPage])

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const isRunning = [DISCOVERY_STATUS.SEARCHING, DISCOVERY_STATUS.ANALYZING, DISCOVERY_STATUS.GENERATING].includes(status)
  const isPaused = status === DISCOVERY_STATUS.PAUSED

  // Save pitch to history
  const savePitchToHistory = (business, pitch, targetEmail, emailSent = false, whatsappSent = false) => {
    const historyItem = {
      id: `pitch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      business_name: business.business_name,
      business_id: business.id || business.source_place_id,
      category: business.category,
      website: business.website,
      phone: business.phone,
      target_email: targetEmail || business.email || 'No email found',
      pitch_subject: pitch.subject,
      pitch_body: pitch.body,
      sent_at: new Date().toISOString(),
      email_sent: emailSent, // Actually sent via Gmail
      whatsapp_sent: whatsappSent, // Actually sent via WhatsApp
      status: (emailSent || whatsappSent) ? 'sent' : 'pending',
      opportunity_score: business.opportunity_score,
      sent_from: emailSent ? connectedEmail : null,
    }

    const updatedHistory = [historyItem, ...pitchedHistory]
    setPitchedHistory(updatedHistory)
    localStorage.setItem('map_discovery_pitched_history', JSON.stringify(updatedHistory))

    return historyItem
  }

  // =====================================================
  // SEND TO FREELANCING PIPELINE + GMAIL + WHATSAPP
  // =====================================================
  const handleSendToPipeline = async (business, pitch, options = {}) => {
    const { sendEmail = true, sendWhatsApp = true } = options

    if (!pitch?.subject || !pitch?.body) {
      toast.error('No pitch to send')
      return { success: false, error: 'No pitch' }
    }

    const whatsMissing = business.whats_missing || business.ai_analysis?.whats_missing || []
    const missingList = whatsMissing.map(item => `- ${item.item || item}`).join('\n')

    const fullPitchText = `📧 PITCH EMAIL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Subject: ${pitch.subject}

${pitch.body}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`

    let emailSent = false
    let whatsappSent = false
    let targetEmail = business.email
    let targetPhone = business.phone

    // 1. Try to send email via Gmail if connected and business has email
    if (sendEmail && isGmailConnected && targetEmail) {
      toast.loading('Sending email via Gmail...', { id: 'send-email' })

      const emailResult = await sendOutreachEmail({
        to: targetEmail,
        subject: pitch.subject,
        body: pitch.body,
      }, {
        source: 'map_discovery',
        businessName: business.business_name,
      })

      if (emailResult.success) {
        emailSent = true
        toast.success(`Email sent to ${targetEmail}!`, { id: 'send-email', duration: 4000 })
      } else {
        toast.error(`Email failed: ${emailResult.error}`, { id: 'send-email' })
      }
    } else if (sendEmail && !isGmailConnected && targetEmail) {
      toast.error('Gmail not connected! Go to Settings > Gmail', { duration: 3000 })
    }

    // 2. Open WhatsApp with pre-filled message if business has phone
    if (sendWhatsApp && targetPhone) {
      // Clean phone number (remove spaces, dashes, etc.)
      let cleanPhone = targetPhone.replace(/[\s\-\(\)]/g, '')
      // Remove leading 0 and add country code if not present
      if (cleanPhone.startsWith('0')) {
        cleanPhone = '92' + cleanPhone.substring(1) // Pakistan default
      }
      if (!cleanPhone.startsWith('+') && !cleanPhone.startsWith('92')) {
        cleanPhone = '92' + cleanPhone
      }
      cleanPhone = cleanPhone.replace('+', '')

      // Format WhatsApp message
      const whatsAppMessage = `Hi,

${pitch.body}

Looking forward to hearing from you!`

      // Create wa.me link
      const waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsAppMessage)}`

      // Open in new tab
      window.open(waLink, '_blank')
      whatsappSent = true
      toast.success('WhatsApp opened - Click Send!', { duration: 4000 })
    }

    try {
      // Build status based on what was sent
      const sentChannels = []
      if (emailSent) sentChannels.push('email')
      if (whatsappSent) sentChannels.push('whatsapp')

      const clientData = {
        company_name: business.business_name,
        industry: business.category || 'Other',
        location: `${business.city || ''}, ${business.country || ''}`.trim() || business.address,
        website: business.website || '',
        phone: business.phone || '',
        email: business.email || '',
        source: 'map_discovery',
        status: sentChannels.length > 0 ? 'contacted' : 'lead',
        estimated_value: business.suggested_budget?.total_max || business.ai_analysis?.suggested_budget?.total_max || 0,
        notes: `[Map Discovery - Score: ${business.opportunity_score || 0}/100]
${emailSent ? `✅ Email sent via Gmail on ${new Date().toLocaleString()}` : targetEmail ? '⏳ Email not sent' : '❌ No email'}
${whatsappSent ? `✅ WhatsApp sent on ${new Date().toLocaleString()}` : targetPhone ? '⏳ WhatsApp not sent' : '❌ No phone'}

${fullPitchText}

❌ What's Missing:
${missingList || 'N/A'}

📍 Rating: ${business.rating || 'N/A'} (${business.review_count || 0} reviews)`,
        tags: ['map_discovery', business.category?.toLowerCase(), ...sentChannels.map(c => `${c}_sent`)].filter(Boolean),
      }

      const result = await addClient(clientData)

      if (result.error) {
        try {
          await navigator.clipboard.writeText(fullPitchText)
          toast.error('Pipeline error - Pitch copied to clipboard!', { duration: 5000 })
        } catch (e) {
          console.log('=== PITCH (copy this) ===\n', fullPitchText)
        }
        return { success: false, error: result.error }
      }

      // Save to pitched history
      savePitchToHistory(business, pitch, targetEmail, emailSent, whatsappSent)

      // Mark business as sent to pipeline
      business.sent_to_pipeline = true
      business.status = 'in_pipeline'
      business.email_sent = emailSent
      business.whatsapp_sent = whatsappSent
      business.pipeline_id = result.data?.id

      setSearchResults(prev => prev.map(b =>
        b.id === business.id || b.source_place_id === business.source_place_id
          ? { ...b, sent_to_pipeline: true, status: 'in_pipeline', email_sent: emailSent, whatsapp_sent: whatsappSent, pipeline_id: result.data?.id }
          : b
      ))

      // Success message
      const successParts = []
      if (emailSent) successParts.push('Email')
      if (whatsappSent) successParts.push('WhatsApp')
      const successMsg = successParts.length > 0 ? ` (${successParts.join(' + ')} sent!)` : ''

      toast.success(`Added "${business.business_name}" to Pipeline!${successMsg}`)
      return { success: true, client: result.data, emailSent, whatsappSent }
    } catch (error) {
      console.error('Send to pipeline error:', error)
      try {
        await navigator.clipboard.writeText(fullPitchText)
        toast.error('Error - Pitch copied to clipboard!', { duration: 5000 })
      } catch (e) {
        console.log('=== PITCH (copy this) ===\n', fullPitchText)
      }
      return { success: false, error: error.message }
    }
  }

  // Copy pitch to clipboard
  const handleCopyPitch = async (item) => {
    const pitchText = `Subject: ${item.pitch_subject}\n\n${item.pitch_body}`
    try {
      await navigator.clipboard.writeText(pitchText)
      toast.success('Pitch copied to clipboard!')
    } catch (e) {
      toast.error('Failed to copy')
    }
  }

  // Resend pitch (copy and mark)
  const handleResendPitch = async (item) => {
    await handleCopyPitch(item)
    toast.success('Pitch copied - Ready to resend!')
  }

  // Format date
  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Calculate simple stats
  const simpleStats = useMemo(() => ({
    found: discoveredBusinesses.length,
    pitched: pitchedHistory.length,
    inPipeline: discoveredBusinesses.filter(b => b.sent_to_pipeline || b.status === 'in_pipeline').length,
  }), [discoveredBusinesses, pitchedHistory])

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
              {/* Pitched History Button */}
              <button
                onClick={() => setShowPitchedHistory(true)}
                className={`px-3 py-2 rounded-lg flex items-center gap-2 ${
                  isDark ? 'bg-purple-600 hover:bg-purple-700' : 'bg-purple-500 hover:bg-purple-600'
                } text-white`}
              >
                <HiOutlineMail className="w-5 h-5" />
                <span className="font-medium">{pitchedHistory.length}</span>
              </button>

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

          {/* Simplified Stats */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            <StatCard
              icon={HiOutlineCollection}
              label="Found"
              value={simpleStats.found}
              isDark={isDark}
            />
            <StatCard
              icon={HiOutlineMail}
              label="Pitched"
              value={simpleStats.pitched}
              color="text-purple-500"
              isDark={isDark}
              onClick={() => setShowPitchedHistory(true)}
              clickable
            />
            <StatCard
              icon={HiOutlineCheckCircle}
              label="In Pipeline"
              value={simpleStats.inPipeline}
              color="text-green-500"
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

          {/* Progress */}
          {isRunning && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {progress.message}
                </span>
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
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress.progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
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

          {/* Filters */}
          <div className="sm:ml-auto flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={`px-2 py-1 rounded-lg border text-xs ${
                isDark
                  ? 'bg-gray-800 border-gray-700 text-gray-300'
                  : 'bg-white border-gray-300 text-gray-700'
              }`}
            >
              <option value="all">All Categories</option>
              {BUSINESS_CATEGORIES.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>

            {/* Email Filter */}
            <label className={`flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded-lg text-xs ${
              filterHasEmail
                ? isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'
                : isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'
            }`}>
              <input
                type="checkbox"
                checked={filterHasEmail}
                onChange={(e) => setFilterHasEmail(e.target.checked)}
                className="w-3 h-3 rounded"
              />
              <HiOutlineMail className="w-3.5 h-3.5" />
              Email
            </label>

            {/* Phone Filter */}
            <label className={`flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded-lg text-xs ${
              filterHasPhone
                ? isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'
                : isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'
            }`}>
              <input
                type="checkbox"
                checked={filterHasPhone}
                onChange={(e) => setFilterHasPhone(e.target.checked)}
                className="w-3 h-3 rounded"
              />
              <span>📞</span>
              Phone
            </label>

            {/* WhatsApp Filter */}
            <label className={`flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded-lg text-xs ${
              filterHasWhatsApp
                ? isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'
                : isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'
            }`}>
              <input
                type="checkbox"
                checked={filterHasWhatsApp}
                onChange={(e) => setFilterHasWhatsApp(e.target.checked)}
                className="w-3 h-3 rounded"
              />
              <span>📱</span>
              WhatsApp
            </label>

            {/* WhatsApp API Status */}
            <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs ${
              whatsAppApiStatus.connected
                ? isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'
                : isDark ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-500'
            }`} title={whatsAppApiStatus.connected ? `${whatsAppApiStatus.remainingChecks || 0} checks left today` : 'Start WhatsApp Checker API'}>
              <span>📱</span>
              {whatsAppApiStatus.connected ? `✓ ${whatsAppApiStatus.remainingChecks || 0}` : '✗ Off'}
            </div>

            {/* Score Filter */}
            <HiOutlineFilter className={isDark ? 'text-gray-400' : 'text-gray-500'} />
            <select
              value={filterScore}
              onChange={(e) => setFilterScore(parseInt(e.target.value))}
              className={`px-2 py-1 rounded-lg border text-xs ${
                isDark
                  ? 'bg-gray-800 border-gray-700 text-gray-300'
                  : 'bg-white border-gray-300 text-gray-700'
              }`}
            >
              <option value={0}>All Scores</option>
              <option value={50}>Score 50+</option>
              <option value={70}>Score 70+</option>
              <option value={80}>Score 80+</option>
            </select>

            {/* Gmail Status */}
            <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs ${
              isGmailConnected
                ? isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'
                : isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'
            }`}>
              <HiOutlineMail className="w-3 h-3" />
              {isGmailConnected ? '✓' : '✗'}
            </div>

            {/* WhatsApp - Always available via wa.me */}
            <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs ${
              isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'
            }`}>
              <span className="text-xs">📱</span>
              WA
            </div>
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
                  handleSendToPipeline(b, b.pitch || { subject: 'Follow-up', body: 'Quick add from Map Discovery' }, { sendEmail: true, sendWhatsApp: true })
                }}
                onCheckWhatsApp={whatsAppApiStatus.connected ? checkWhatsAppNumber : null}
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
              Page {currentPage} of {totalPages}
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

      {/* =====================================================
          PITCHED HISTORY SIDEBAR
          ===================================================== */}
      <AnimatePresence>
        {showPitchedHistory && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPitchedHistory(false)}
              className="fixed inset-0 bg-black/50 z-40"
            />

            {/* Sidebar */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className={`fixed right-0 top-0 h-full w-full max-w-md z-50 ${
                isDark ? 'bg-gray-900' : 'bg-white'
              } shadow-xl flex flex-col`}
            >
              {/* Sidebar Header */}
              <div className={`p-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Pitched History
                    </h2>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {pitchedHistory.length} pitches sent
                    </p>
                  </div>
                  <button
                    onClick={() => setShowPitchedHistory(false)}
                    className={`p-2 rounded-lg ${
                      isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
                    }`}
                  >
                    <HiOutlineX className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Pitched List */}
              <div className="flex-1 overflow-y-auto">
                {pitchedHistory.length === 0 ? (
                  <div className={`text-center py-16 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    <HiOutlineMail className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No pitches sent yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200 dark:divide-gray-800">
                    {pitchedHistory.map((item) => (
                      <div
                        key={item.id}
                        className={`p-4 ${
                          selectedPitchItem?.id === item.id
                            ? isDark ? 'bg-gray-800' : 'bg-blue-50'
                            : isDark ? 'hover:bg-gray-800/50' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1 min-w-0">
                            <h4 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {item.business_name}
                            </h4>
                            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                              {item.category}
                            </p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-600'
                          }`}>
                            Score: {item.opportunity_score}
                          </span>
                        </div>

                        {/* Email status */}
                        <div className={`flex items-center gap-2 text-xs mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          <HiOutlineMail className="w-3.5 h-3.5" />
                          <span className="truncate">{item.target_email}</span>
                          {item.email_sent ? (
                            <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                              isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'
                            }`}>
                              ✓ Sent
                            </span>
                          ) : item.target_email && item.target_email !== 'No email found' ? (
                            <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                              isDark ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-100 text-yellow-600'
                            }`}>
                              Pending
                            </span>
                          ) : null}
                        </div>

                        {/* WhatsApp status */}
                        {item.phone && (
                          <div className={`flex items-center gap-2 text-xs mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            <span className="text-xs">📱</span>
                            <span>{item.phone}</span>
                            {item.whatsapp_sent ? (
                              <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                                isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'
                              }`}>
                                ✓ WhatsApp
                              </span>
                            ) : (
                              <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                                isDark ? 'bg-gray-500/20 text-gray-400' : 'bg-gray-100 text-gray-500'
                              }`}>
                                Not sent
                              </span>
                            )}
                          </div>
                        )}

                        {/* Time sent */}
                        <div className={`flex items-center gap-2 text-xs mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          <HiOutlineClock className="w-3.5 h-3.5" />
                          <span>{formatDate(item.sent_at)}</span>
                          {item.sent_from && (
                            <span className="text-[10px] opacity-60">from {item.sent_from}</span>
                          )}
                        </div>

                        {/* Subject preview */}
                        <p className={`text-sm truncate mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          <span className="font-medium">Subject:</span> {item.pitch_subject}
                        </p>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedPitchItem(selectedPitchItem?.id === item.id ? null : item)}
                            className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg ${
                              isDark
                                ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                            }`}
                          >
                            <HiOutlineEye className="w-3.5 h-3.5" />
                            View
                          </button>
                          <button
                            onClick={() => handleCopyPitch(item)}
                            className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg ${
                              isDark
                                ? 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-400'
                                : 'bg-blue-100 hover:bg-blue-200 text-blue-600'
                            }`}
                          >
                            <HiOutlineClipboardCopy className="w-3.5 h-3.5" />
                            Copy
                          </button>
                          <button
                            onClick={() => handleResendPitch(item)}
                            className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg ${
                              isDark
                                ? 'bg-green-500/20 hover:bg-green-500/30 text-green-400'
                                : 'bg-green-100 hover:bg-green-200 text-green-600'
                            }`}
                          >
                            <HiOutlineMail className="w-3.5 h-3.5" />
                            Resend
                          </button>
                          {item.website && (
                            <a
                              href={item.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg ${
                                isDark
                                  ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                                  : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                              }`}
                            >
                              <HiOutlineExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>

                        {/* Expanded View */}
                        <AnimatePresence>
                          {selectedPitchItem?.id === item.id && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="mt-3 overflow-hidden"
                            >
                              <div className={`p-3 rounded-lg ${
                                isDark ? 'bg-gray-800' : 'bg-gray-100'
                              }`}>
                                <p className={`text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                  Full Pitch:
                                </p>
                                <p className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                  {item.pitch_subject}
                                </p>
                                <p className={`text-sm whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                  {item.pitch_body}
                                </p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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
function StatCard({ icon: Icon, label, value, color = '', isDark, onClick, clickable }) {
  return (
    <div
      onClick={onClick}
      className={`p-3 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-100'} ${
        clickable ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''
      }`}
    >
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
