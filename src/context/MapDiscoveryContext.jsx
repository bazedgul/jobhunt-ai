/**
 * Map Discovery Context
 * State management for Map Business Discovery feature
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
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
import { queueEmail } from '../lib/intentPrediction/outreachQueue'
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
      const businessesResult = await getDiscoveredBusinesses(user.id, { limit: 1000 })
      if (businessesResult.success) {
        // Fetch outreach statuses for all businesses
        const businessEmails = businessesResult.businesses
          .filter(b => b.email)
          .map(b => b.email)

        let outreachStatusMap = {}

        if (businessEmails.length > 0) {
          // Get outreach records for these emails
          const { data: outreachRecords } = await supabase
            .from('intent_outreach')
            .select('contact_email, status, sent_at, scheduled_at')
            .eq('user_id', user.id)
            .in('contact_email', businessEmails)
            .order('scheduled_at', { ascending: false })

          // Create a map of email -> latest outreach status
          if (outreachRecords) {
            outreachRecords.forEach(record => {
              // Only keep the latest status for each email
              if (!outreachStatusMap[record.contact_email]) {
                outreachStatusMap[record.contact_email] = {
                  outreachStatus: record.status,
                  sentAt: record.sent_at,
                  scheduledAt: record.scheduled_at,
                }
              }
            })
          }
        }

        // Merge outreach status into businesses
        const businessesWithOutreach = businessesResult.businesses.map(b => ({
          ...b,
          outreachStatus: outreachStatusMap[b.email]?.outreachStatus || null,
          outreachSentAt: outreachStatusMap[b.email]?.sentAt || null,
          outreachScheduledAt: outreachStatusMap[b.email]?.scheduledAt || null,
        }))

        setDiscoveredBusinesses(businessesWithOutreach)
        calculateStats(businessesWithOutreach)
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
        requireEmail: options.requireEmail || false,
        requirePhone: options.requirePhone || false,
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
  // FULL AUTO DISCOVERY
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
    toast.loading('Starting auto-discovery...', { id: 'discovery' })

    const result = await runAutoDiscovery(user.id, mergedSettings, {
      onProgress: (progressData) => {
        setProgress(progressData)
        setStatus(progressData.phase === 'completed' ? DISCOVERY_STATUS.COMPLETED : progressData.phase)
      },
      onBusinessAnalyzed: (data) => {
        // Update local state
        setDiscoveredBusinesses(prev => {
          const exists = prev.find(b => b.source_place_id === data.business.source_place_id)
          if (exists) return prev
          return [...prev, { ...data.business, ...data.analysis, status: BUSINESS_STATUS.ANALYZED }]
        })
      },
      onPitchGenerated: (data) => {
        toast.success(`Pitch generated for ${data.business.business_name}`)
      },
      onError: (error) => {
        toast.error(`Error: ${error.error}`, { id: 'discovery' })
      },
      onComplete: (results) => {
        toast.success(
          `Discovery complete! Found ${results.businessesFound}, Qualified ${results.businessesQualified}, Pitches ${results.pitchesGenerated}`,
          { id: 'discovery', duration: 5000 }
        )
        loadData() // Refresh data
      },
    })

    if (result.success) {
      setDiscoveryControl(result.control)
      setCurrentRun(result.results)
    }

    return result
  }, [user, settings, loadData])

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
          b.id === business.id
            ? { ...b, ...result.analysis, status: BUSINESS_STATUS.ANALYZED }
            : b
        )
      )
      toast.success('Analysis complete')
    } else {
      toast.error('Analysis failed')
    }

    return result
  }, [])

  const generateOnePitch = useCallback(async (business) => {
    const result = await generatePitch(business, business.ai_analysis || {})

    if (result.success) {
      setDiscoveredBusinesses(prev =>
        prev.map(b =>
          b.id === business.id
            ? { ...b, pitch: result.pitch, status: BUSINESS_STATUS.PITCHED }
            : b
        )
      )
      toast.success('Pitch generated')
    } else {
      toast.error('Failed to generate pitch')
    }

    return result
  }, [])

  // Send pitch email (queue it)
  const sendPitch = useCallback(async (business, pitch) => {
    if (!user) {
      toast.error('Please login first')
      return { success: false, error: 'Not authenticated' }
    }

    // Need email to send
    const email = business.email || business.contact_email
    if (!email) {
      toast.error('No email found for this business')
      return { success: false, error: 'No email address' }
    }

    try {
      const result = await queueEmail({
        userId: user.id,
        subject: pitch.subject,
        body: pitch.body,
        emailType: 'initial',
        contactEmail: email,
        contactName: business.owner_name || business.business_name,
        signalsUsed: ['map_discovery'],
        mapDiscoveryBusinessId: business.id,
      })

      if (result.success) {
        // Update business status
        setDiscoveredBusinesses(prev =>
          prev.map(b =>
            b.id === business.id
              ? { ...b, status: BUSINESS_STATUS.QUEUED }
              : b
          )
        )

        // Also update in database
        await supabase
          .from('map_discovered_businesses')
          .update({ status: BUSINESS_STATUS.QUEUED })
          .eq('id', business.id)

        toast.success('Pitch email queued successfully!')
      } else {
        toast.error('Failed to queue email: ' + result.error)
      }

      return result
    } catch (error) {
      console.error('Error queueing pitch email:', error)
      toast.error('Failed to queue pitch email')
      return { success: false, error: error.message }
    }
  }, [user])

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
    sendPitch,
    updateBusinessStatus,
    skipBusiness,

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
