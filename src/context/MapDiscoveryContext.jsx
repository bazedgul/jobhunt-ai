/**
 * Map Discovery Context
 * State management for Map Business Discovery feature
 * Complete workflow: Search → Analyze → Pitch → Review → Pipeline
 * Integrates with FreelancingContext for pipeline management
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
// Note: FreelancingContext integration happens via prop drilling from MapDiscoveryPage
// to avoid circular dependency
import {
  runAutoDiscovery,
  getDiscoveryHistory,
  getDiscoveredBusinesses,
  analyzeBusiness,
  generatePitch,
  saveDiscoveredBusiness,
  DISCOVERY_STATUS,
  BUSINESS_STATUS,
  DEFAULT_SETTINGS,
} from '../lib/mapDiscovery/autoDiscoveryEngine'
import {
  searchBusinesses,
  geocodeLocation,
  getApiStatus,
  BUSINESS_CATEGORIES,
} from '../lib/mapDiscovery/placesApi'

const MapDiscoveryContext = createContext({})

export const useMapDiscovery = () => {
  const context = useContext(MapDiscoveryContext)
  if (!context) {
    throw new Error('useMapDiscovery must be used within a MapDiscoveryProvider')
  }
  return context
}

export const MapDiscoveryProvider = ({ children }) => {
  const { user, isSuperAdmin } = useAuth()

  // =====================================================
  // STATE
  // =====================================================

  // Settings
  const [settings, setSettings] = useState(() => {
    const stored = localStorage.getItem('map_discovery_settings')
    return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS
  })

  // Discovery state
  const [status, setStatus] = useState(DISCOVERY_STATUS.IDLE)
  const [progress, setProgress] = useState({ phase: 'idle', progress: 0, message: '' })
  const [currentRun, setCurrentRun] = useState(null)
  const [discoveryControl, setDiscoveryControl] = useState(null)

  // Data
  const [discoveredBusinesses, setDiscoveredBusinesses] = useState([])
  const [discoveryHistory, setDiscoveryHistory] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  // Pipeline History (pitches sent to pipeline)
  const [pipelineHistory, setPipelineHistory] = useState(() => {
    const stored = localStorage.getItem('map_discovery_pipeline_history')
    return stored ? JSON.parse(stored) : []
  })

  // Stats
  const [stats, setStats] = useState({
    totalDiscovered: 0,
    totalQualified: 0,
    totalPitched: 0,
    totalContacted: 0,
    totalReplied: 0,
    totalConverted: 0,
  })

  // =====================================================
  // LOAD DATA
  // =====================================================

  const loadData = useCallback(async () => {
    if (!user || !isSuperAdmin) {
      setDiscoveredBusinesses([])
      setDiscoveryHistory([])
      setIsLoading(false)
      return
    }

    setIsLoading(true)

    try {
      // Load discovered businesses
      const businessesResult = await getDiscoveredBusinesses(user.id, { limit: 200 })
      if (businessesResult.success) {
        setDiscoveredBusinesses(businessesResult.businesses)
        calculateStats(businessesResult.businesses)
      }

      // Load discovery history
      const historyResult = await getDiscoveryHistory(user.id)
      if (historyResult.success) {
        setDiscoveryHistory(historyResult.runs)
      }
    } catch (error) {
      console.error('Error loading map discovery data:', error)
      toast.error('Failed to load discovery data')
    } finally {
      setIsLoading(false)
    }
  }, [user, isSuperAdmin])

  useEffect(() => {
    loadData()
  }, [loadData])

  // =====================================================
  // STATS CALCULATION
  // =====================================================

  const calculateStats = (businesses) => {
    const stats = {
      totalDiscovered: businesses.length,
      totalQualified: businesses.filter(b => b.opportunity_score >= 70).length,
      totalPitched: businesses.filter(b => [BUSINESS_STATUS.PITCHED, BUSINESS_STATUS.QUEUED, BUSINESS_STATUS.CONTACTED, BUSINESS_STATUS.REPLIED, BUSINESS_STATUS.CONVERTED].includes(b.status)).length,
      totalContacted: businesses.filter(b => [BUSINESS_STATUS.CONTACTED, BUSINESS_STATUS.REPLIED, BUSINESS_STATUS.CONVERTED].includes(b.status)).length,
      totalReplied: businesses.filter(b => [BUSINESS_STATUS.REPLIED, BUSINESS_STATUS.CONVERTED].includes(b.status)).length,
      totalConverted: businesses.filter(b => b.status === BUSINESS_STATUS.CONVERTED).length,
    }
    setStats(stats)
  }

  // =====================================================
  // SETTINGS MANAGEMENT
  // =====================================================

  const updateSettings = useCallback((newSettings) => {
    const merged = { ...settings, ...newSettings }
    setSettings(merged)
    localStorage.setItem('map_discovery_settings', JSON.stringify(merged))

    // Save to database if logged in
    if (user) {
      saveSettingsToDb(user.id, merged)
    }
  }, [settings, user])

  const saveSettingsToDb = async (userId, settingsData) => {
    try {
      await supabase
        .from('map_discovery_settings')
        .upsert({
          user_id: userId,
          ...settingsData,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id',
        })
    } catch (error) {
      console.error('Error saving settings to DB:', error)
    }
  }

  // =====================================================
  // QUICK SEARCH (Manual)
  // =====================================================

  const quickSearch = useCallback(async (locationString, category, options = {}) => {
    if (!locationString || !category) {
      toast.error('Please enter location and category')
      return { success: false, error: 'Missing parameters' }
    }

    setStatus(DISCOVERY_STATUS.SEARCHING)
    setProgress({ phase: 'searching', progress: 0, message: 'Searching...' })

    try {
      const result = await searchBusinesses(locationString, category, {
        radiusKm: options.radiusKm || settings.radiusKm,
        limit: options.limit || 50,
        providers: settings.providers || ['geoapify', 'overpass'],
      })

      if (result.success) {
        setProgress({ phase: 'completed', progress: 100, message: `Found ${result.businesses.length} businesses` })
        toast.success(`Found ${result.businesses.length} businesses`)

        // Optionally save to discoveries
        if (options.saveResults && user) {
          for (const business of result.businesses) {
            await saveDiscoveredBusiness(user.id, null, business)
          }
          await loadData()
        }
      } else {
        toast.error(result.error || 'Search failed')
      }

      setStatus(DISCOVERY_STATUS.IDLE)
      return result
    } catch (error) {
      console.error('Quick search error:', error)
      toast.error('Search failed: ' + error.message)
      setStatus(DISCOVERY_STATUS.IDLE)
      return { success: false, error: error.message }
    }
  }, [settings, user, loadData])

  // =====================================================
  // FULL AUTO DISCOVERY (Runs in Background)
  // =====================================================

  const startAutoDiscovery = useCallback(async (customSettings = {}) => {
    if (!user) {
      toast.error('Please login first')
      return { success: false, error: 'Not authenticated' }
    }

    if (!settings.locationString && !customSettings.locationString) {
      toast.error('Please set a location first')
      return { success: false, error: 'No location set' }
    }

    const mergedSettings = { ...settings, ...customSettings }

    setStatus(DISCOVERY_STATUS.SEARCHING)

    // Show initial toast - user can continue working
    toast.success('🔍 Auto-Discovery started! Running in background...', {
      id: 'discovery-start',
      duration: 3000,
    })

    // Run discovery asynchronously (non-blocking)
    runAutoDiscovery(user.id, mergedSettings, {
      onProgress: (progressData) => {
        setProgress(progressData)
        setStatus(progressData.phase === 'completed' ? DISCOVERY_STATUS.COMPLETED : progressData.phase)
      },
      onBusinessFound: (data) => {
        // Silent update - no toast for each business
      },
      onBusinessAnalyzed: (data) => {
        // Update local state silently
        setDiscoveredBusinesses(prev => {
          const exists = prev.find(b => b.source_place_id === data.business.source_place_id)
          if (exists) return prev
          return [...prev, { ...data.business, ...data.analysis, status: BUSINESS_STATUS.ANALYZED }]
        })
      },
      onPitchGenerated: (data) => {
        // Silent - will notify at the end
      },
      onError: (error) => {
        toast.error(`Discovery Error: ${error.error}`)
        setStatus(DISCOVERY_STATUS.IDLE)
      },
      onComplete: (results) => {
        // Final notification with summary
        setStatus(DISCOVERY_STATUS.COMPLETED)

        // Browser notification if supported
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('🎯 Discovery Complete!', {
            body: `Found ${results.businessesFound} businesses, ${results.businessesQualified} qualified, ${results.pitchesGenerated} pitches ready`,
            icon: '/favicon.ico',
          })
        }

        // Toast notification
        toast.success(
          `🎉 Discovery Complete!\n📍 Found: ${results.businessesFound}\n✅ Qualified: ${results.businessesQualified}\n📧 Pitches: ${results.pitchesGenerated}`,
          { duration: 8000 }
        )

        loadData() // Refresh data
      },
    }).then(result => {
      if (result.success) {
        setDiscoveryControl(result.control)
        setCurrentRun(result.results)
      }
    })

    // Return immediately so user can continue working
    return { success: true, message: 'Discovery started in background' }
  }, [user, settings, loadData])

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  // =====================================================
  // DISCOVERY CONTROLS
  // =====================================================

  const pauseDiscovery = useCallback(() => {
    if (discoveryControl?.pause) {
      discoveryControl.pause()
      setStatus(DISCOVERY_STATUS.PAUSED)
      toast.info('Discovery paused')
    }
  }, [discoveryControl])

  const resumeDiscovery = useCallback(() => {
    if (discoveryControl?.resume) {
      discoveryControl.resume()
      setStatus(DISCOVERY_STATUS.ANALYZING)
      toast.info('Discovery resumed')
    }
  }, [discoveryControl])

  const stopDiscovery = useCallback(() => {
    if (discoveryControl?.stop) {
      discoveryControl.stop()
      setStatus(DISCOVERY_STATUS.IDLE)
      toast.info('Discovery stopped')
    }
  }, [discoveryControl])

  // =====================================================
  // INDIVIDUAL BUSINESS ACTIONS
  // =====================================================

  const analyzeOneBusiness = useCallback(async (business) => {
    const result = await analyzeBusiness(business)

    if (result.success) {
      // Update in state
      setDiscoveredBusinesses(prev =>
        prev.map(b =>
          b.id === business.id || b.source_place_id === business.source_place_id
            ? { ...b, ...result.analysis, ai_analysis: result.analysis, status: BUSINESS_STATUS.ANALYZED }
            : b
        )
      )
    }

    return result
  }, [])

  const generateOnePitch = useCallback(async (business) => {
    const result = await generatePitch(business, business.ai_analysis || {})

    if (result.success) {
      setDiscoveredBusinesses(prev =>
        prev.map(b =>
          b.id === business.id || b.source_place_id === business.source_place_id
            ? { ...b, pitch: result.pitch, status: BUSINESS_STATUS.PITCHED }
            : b
        )
      )
    }

    return result
  }, [])

  // =====================================================
  // PITCH WORKFLOW - New Functions
  // =====================================================

  /**
   * Regenerate pitch with user feedback
   */
  const regeneratePitchWithFeedback = useCallback(async (business, feedback) => {
    if (!feedback?.trim()) {
      return { success: false, error: 'Feedback required' }
    }

    // Generate new pitch with feedback context
    const result = await generatePitch(business, {
      ...(business.ai_analysis || {}),
      user_feedback: feedback,
      regenerate: true,
    })

    if (result.success) {
      setDiscoveredBusinesses(prev =>
        prev.map(b =>
          b.id === business.id || b.source_place_id === business.source_place_id
            ? { ...b, pitch: result.pitch, pitch_feedback: feedback }
            : b
        )
      )
    }

    return result
  }, [])

  /**
   * Approve pitch (marks as ready to send)
   */
  const approvePitch = useCallback(async (business, pitch) => {
    setDiscoveredBusinesses(prev =>
      prev.map(b =>
        b.id === business.id || b.source_place_id === business.source_place_id
          ? { ...b, pitch_approved: true, pitch_approved_at: new Date().toISOString() }
          : b
      )
    )
    return { success: true }
  }, [])

  /**
   * Reject pitch (clears pitch, allows regeneration)
   */
  const rejectPitch = useCallback(async (business) => {
    setDiscoveredBusinesses(prev =>
      prev.map(b =>
        b.id === business.id || b.source_place_id === business.source_place_id
          ? { ...b, pitch: null, pitch_approved: false, pitch_rejected: true }
          : b
      )
    )
    return { success: true }
  }, [])

  /**
   * Send approved pitch to Pipeline
   * This adds to FreelancingContext pipeline and outreach queue
   */
  const sendToPipeline = useCallback(async (business, pitch) => {
    if (!pitch?.subject || !pitch?.body) {
      return { success: false, error: 'No pitch to send' }
    }

    try {
      // Create pipeline entry
      const pipelineEntry = {
        id: `pipeline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        business_id: business.id || business.source_place_id,
        business_name: business.business_name,
        category: business.category,
        location: business.city || business.address,
        opportunity_score: business.opportunity_score,
        suggested_budget: business.suggested_budget,
        pitch: {
          subject: pitch.subject,
          body: pitch.body,
        },
        contact_email: business.email || null,
        contact_phone: business.phone || null,
        website: business.website,
        status: 'queued', // queued → sent → opened → replied → converted
        created_at: new Date().toISOString(),
        scheduled_for: getNextSendTime(settings),
      }

      // Save to localStorage pipeline history
      const updatedHistory = [...pipelineHistory, pipelineEntry]
      setPipelineHistory(updatedHistory)
      localStorage.setItem('map_discovery_pipeline_history', JSON.stringify(updatedHistory))

      // Update business status
      setDiscoveredBusinesses(prev =>
        prev.map(b =>
          b.id === business.id || b.source_place_id === business.source_place_id
            ? { ...b, status: BUSINESS_STATUS.QUEUED, pipeline_entry_id: pipelineEntry.id }
            : b
        )
      )

      // Try to save to database
      try {
        await supabase.from('map_discovery_email_queue').insert({
          user_id: user?.id,
          business_id: business.id,
          to_email: business.email || 'pending@discovery.local',
          to_name: business.business_name,
          subject: pitch.subject,
          body: pitch.body,
          email_type: 'cold_outreach',
          scheduled_for: pipelineEntry.scheduled_for,
          status: 'pending',
        })

        // Update discovered business status in DB
        if (business.id) {
          await supabase
            .from('map_discovered_businesses')
            .update({
              status: BUSINESS_STATUS.QUEUED,
              pitch_subject: pitch.subject,
              pitch_body: pitch.body,
              pitch_generated_at: new Date().toISOString(),
            })
            .eq('id', business.id)
        }
      } catch (dbError) {
        console.log('DB save failed, using localStorage:', dbError)
      }

      return { success: true, pipelineEntry }
    } catch (error) {
      console.error('Send to pipeline error:', error)
      return { success: false, error: error.message }
    }
  }, [user, settings, pipelineHistory])

  /**
   * Get next available send time based on settings
   */
  const getNextSendTime = (settings) => {
    const now = new Date()
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    const currentDay = days[now.getDay()]

    // Check if current day is a send day
    if (settings.sendDays?.includes(currentDay)) {
      // Check if within send window
      const currentHour = now.getHours()
      const startHour = parseInt(settings.sendWindowStart?.split(':')[0] || 9)
      const endHour = parseInt(settings.sendWindowEnd?.split(':')[0] || 17)

      if (currentHour >= startHour && currentHour < endHour) {
        // Send in next 15-60 minutes (random delay)
        const delay = Math.floor(Math.random() * 45 + 15) * 60 * 1000
        return new Date(now.getTime() + delay).toISOString()
      }
    }

    // Schedule for next available slot
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(parseInt(settings.sendWindowStart?.split(':')[0] || 9), 0, 0, 0)
    return tomorrow.toISOString()
  }

  // =====================================================
  // STATUS UPDATES
  // =====================================================

  const updateBusinessStatus = useCallback(async (businessId, newStatus) => {
    try {
      // Update in database
      await supabase
        .from('map_discovered_businesses')
        .update({ status: newStatus })
        .eq('id', businessId)

      // Update local state
      setDiscoveredBusinesses(prev =>
        prev.map(b => b.id === businessId ? { ...b, status: newStatus } : b)
      )

      return { success: true }
    } catch (error) {
      // Update in localStorage
      const storageKey = `map_discoveries_${user?.id}`
      const existing = JSON.parse(localStorage.getItem(storageKey) || '[]')
      const updated = existing.map(b => b.id === businessId ? { ...b, status: newStatus } : b)
      localStorage.setItem(storageKey, JSON.stringify(updated))

      setDiscoveredBusinesses(prev =>
        prev.map(b => b.id === businessId ? { ...b, status: newStatus } : b)
      )

      return { success: true }
    }
  }, [user])

  const skipBusiness = useCallback(async (businessId, reason = '') => {
    return updateBusinessStatus(businessId, BUSINESS_STATUS.SKIPPED)
  }, [updateBusinessStatus])

  // =====================================================
  // CONTEXT VALUE
  // =====================================================

  const value = {
    // State
    status,
    progress,
    isLoading,
    settings,
    currentRun,
    discoveredBusinesses,
    discoveryHistory,
    pipelineHistory,
    stats,

    // Settings
    updateSettings,

    // Search & Discovery
    quickSearch,
    startAutoDiscovery,
    pauseDiscovery,
    resumeDiscovery,
    stopDiscovery,

    // Individual actions
    analyzeOneBusiness,
    generateOnePitch,
    updateBusinessStatus,
    skipBusiness,

    // Pitch Workflow (New)
    regeneratePitchWithFeedback,
    approvePitch,
    rejectPitch,
    sendToPipeline,

    // Data refresh
    loadData,

    // Utils
    geocodeLocation,
    getApiStatus,

    // Constants
    BUSINESS_CATEGORIES,
    DISCOVERY_STATUS,
    BUSINESS_STATUS,
  }

  return (
    <MapDiscoveryContext.Provider value={value}>
      {children}
    </MapDiscoveryContext.Provider>
  )
}

export default MapDiscoveryContext
