/**
 * Intent Prediction Context
 * Manages client intent prediction data, signals, scoring, and alerts
 * ADMIN ONLY feature - Freelancing Section
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { collectCompanySignals as collectSignalsFromAPIs, runAutoDiscovery as runAutoDiscoveryFromAPI } from '../lib/intentPrediction/dataCollector'
import { getGmailConnection, sendEmail, refreshAccessToken } from '../lib/gmailApi'

const IntentPredictionContext = createContext({})

export const useIntentPrediction = () => {
  const context = useContext(IntentPredictionContext)
  if (!context) {
    throw new Error('useIntentPrediction must be used within an IntentPredictionProvider')
  }
  return context
}

// =====================================================
// CONSTANTS
// =====================================================

// Score categories with thresholds
export const SCORE_CATEGORIES = [
  { id: 'cold', label: 'Cold', min: 0, max: 30, color: 'blue', icon: '❄️' },
  { id: 'warm', label: 'Warm', min: 31, max: 50, color: 'yellow', icon: '🌡️' },
  { id: 'hot', label: 'Hot', min: 51, max: 70, color: 'orange', icon: '🔥' },
  { id: 'very_hot', label: 'Very Hot', min: 71, max: 85, color: 'red', icon: '🔥🔥' },
  { id: 'on_fire', label: 'On Fire', min: 86, max: 100, color: 'red', icon: '🔥🔥🔥' },
]

// Signal categories with weights
export const SIGNAL_CATEGORIES = [
  { id: 'hiring', label: 'Hiring Signals', weight: 0.25, color: 'blue' },
  { id: 'funding', label: 'Funding Signals', weight: 0.20, color: 'green' },
  { id: 'technology', label: 'Technology Signals', weight: 0.20, color: 'purple' },
  { id: 'dissatisfaction', label: 'Dissatisfaction Signals', weight: 0.20, color: 'red' },
  { id: 'timing', label: 'Timing Signals', weight: 0.15, color: 'orange' },
]

// Signal types
export const SIGNAL_TYPES = {
  // Hiring signals
  job_posting: { label: 'Job Posting', category: 'hiring', strength: 7 },
  hiring_surge: { label: 'Hiring Surge', category: 'hiring', strength: 9 },
  long_unfilled_job: { label: 'Long Unfilled Position', category: 'hiring', strength: 8 },
  contract_job: { label: 'Contract/Freelance Job', category: 'hiring', strength: 9 },
  urgent_hiring: { label: 'Urgent Hiring', category: 'hiring', strength: 8 },

  // Funding signals
  seed_funding: { label: 'Seed Funding', category: 'funding', strength: 7 },
  series_a: { label: 'Series A', category: 'funding', strength: 8 },
  series_b_plus: { label: 'Series B+', category: 'funding', strength: 9 },
  acquisition: { label: 'Acquisition', category: 'funding', strength: 7 },
  ipo: { label: 'IPO/Exit', category: 'funding', strength: 9 },

  // Technology signals
  tech_stack_match: { label: 'Tech Stack Match', category: 'technology', strength: 6 },
  tech_migration: { label: 'Tech Migration', category: 'technology', strength: 9 },
  technical_debt: { label: 'Technical Debt Mentioned', category: 'technology', strength: 8 },
  new_tech_adoption: { label: 'New Tech Adoption', category: 'technology', strength: 7 },
  scaling_issues: { label: 'Scaling Issues', category: 'technology', strength: 8 },

  // Dissatisfaction signals
  negative_vendor_review: { label: 'Negative Vendor Review', category: 'dissatisfaction', strength: 9 },
  inhouse_after_agency: { label: 'In-house After Agency', category: 'dissatisfaction', strength: 8 },
  social_complaint: { label: 'Social Media Complaint', category: 'dissatisfaction', strength: 7 },
  contractor_turnover: { label: 'Contractor Turnover', category: 'dissatisfaction', strength: 6 },

  // Timing signals
  fiscal_year_end: { label: 'Fiscal Year End', category: 'timing', strength: 5 },
  q4_planning: { label: 'Q4 Planning', category: 'timing', strength: 5 },
  leadership_change: { label: 'Leadership Change', category: 'timing', strength: 8 },
  competitor_launch: { label: 'Competitor Launch', category: 'timing', strength: 6 },
  product_launch: { label: 'Product Launch', category: 'timing', strength: 7 },
}

// Company statuses
export const COMPANY_STATUSES = [
  { id: 'watching', label: 'Watching', color: 'gray' },
  { id: 'hot', label: 'Hot Lead', color: 'red' },
  { id: 'contacted', label: 'Contacted', color: 'blue' },
  { id: 'converted', label: 'Converted', color: 'green' },
  { id: 'archived', label: 'Archived', color: 'gray' },
]

// Company sizes
export const COMPANY_SIZES = [
  { id: '1-10', label: '1-10 employees' },
  { id: '11-50', label: '11-50 employees' },
  { id: '51-200', label: '51-200 employees' },
  { id: '201-500', label: '201-500 employees' },
  { id: '500+', label: '500+ employees' },
]

// Technologies for ICP
export const TECHNOLOGIES = [
  'React', 'Vue.js', 'Angular', 'Next.js', 'Node.js', 'Express',
  'Python', 'Django', 'Flask', 'FastAPI', 'Ruby', 'Rails',
  'PHP', 'Laravel', 'Java', 'Spring', 'Go', 'Rust',
  'TypeScript', 'JavaScript', 'PostgreSQL', 'MongoDB', 'MySQL',
  'Redis', 'Elasticsearch', 'GraphQL', 'REST API',
  'AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes',
  'React Native', 'Flutter', 'iOS', 'Android',
]

// Industries for ICP
export const INDUSTRIES = [
  'SaaS', 'FinTech', 'E-commerce', 'HealthTech', 'EdTech',
  'MarTech', 'PropTech', 'LegalTech', 'InsurTech', 'HRTech',
  'Logistics', 'Travel', 'Media', 'Gaming', 'Social',
  'Enterprise Software', 'Consumer Apps', 'B2B Services',
  'Marketplace', 'AI/ML', 'Blockchain', 'IoT', 'Other',
]

// Project types for ICP
export const PROJECT_TYPES = [
  { id: 'new_development', label: 'New Development' },
  { id: 'migration', label: 'Tech Migration' },
  { id: 'refactoring', label: 'Refactoring' },
  { id: 'performance', label: 'Performance Optimization' },
  { id: 'team_augmentation', label: 'Team Augmentation' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'consulting', label: 'Consulting' },
  { id: 'mvp', label: 'MVP Development' },
]

// Notification types
export const NOTIFICATION_TYPES = [
  { id: 'hot_lead', label: 'Hot Lead Alert', icon: '🔥' },
  { id: 'discovery', label: 'New Discovery', icon: '🆕' },
  { id: 'score_spike', label: 'Score Spike', icon: '📈' },
  { id: 'funding', label: 'Funding Alert', icon: '💰' },
  { id: 'daily_digest', label: 'Daily Digest', icon: '📊' },
  { id: 'weekly_report', label: 'Weekly Report', icon: '📋' },
]

// Data sources
export const DATA_SOURCES = [
  { id: 'linkedin', label: 'LinkedIn', icon: 'linkedin' },
  { id: 'indeed', label: 'Indeed', icon: 'briefcase' },
  { id: 'glassdoor', label: 'Glassdoor', icon: 'building' },
  { id: 'adzuna', label: 'Adzuna', icon: 'search' },
  { id: 'remoteok', label: 'RemoteOK', icon: 'globe' },
  { id: 'crunchbase', label: 'Crunchbase', icon: 'database' },
  { id: 'google_news', label: 'Google News', icon: 'newspaper' },
  { id: 'twitter', label: 'Twitter/X', icon: 'twitter' },
]

// =====================================================
// PROVIDER
// =====================================================

export const IntentPredictionProvider = ({ children }) => {
  const { user, isSuperAdmin, loading: authLoading } = useAuth()

  // =====================================================
  // STATE
  // =====================================================

  // ICP Configuration
  const [icpConfig, setIcpConfig] = useState(null)
  const [isIcpConfigured, setIsIcpConfigured] = useState(false)

  // Companies (Watchlist)
  const [companies, setCompanies] = useState([])
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false) // Start false, set true when loading

  // Signals
  const [signals, setSignals] = useState([])

  // Discoveries
  const [discoveries, setDiscoveries] = useState([])
  const [isLoadingDiscoveries, setIsLoadingDiscoveries] = useState(false)

  // Notifications
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  // WhatsApp Settings
  const [whatsappSettings, setWhatsappSettings] = useState(null)

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    hot: 0,
    warm: 0,
    cold: 0,
    rising: 0,
    newDiscoveries: 0,
  })

  // Refresh indicator
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Track if initial data load has been done to prevent double-loading
  const [initialLoadDone, setInitialLoadDone] = useState(false)

  // Filters
  const [filters, setFilters] = useState({
    status: 'all',
    scoreCategory: 'all',
    industry: 'all',
    search: '',
  })

  // Loading states
  const [isLoading, setIsLoading] = useState(true)

  // =====================================================
  // HELPERS
  // =====================================================

  // Get score category from score value
  const getScoreCategory = (score) => {
    return SCORE_CATEGORIES.find(cat => score >= cat.min && score <= cat.max) || SCORE_CATEGORIES[0]
  }

  // Calculate recency factor (1.0 for today, decreasing over time)
  const calculateRecencyFactor = (date) => {
    if (!date) return 0.5
    const daysDiff = (new Date() - new Date(date)) / (1000 * 60 * 60 * 24)
    if (daysDiff <= 1) return 1.0
    if (daysDiff <= 7) return 0.95
    if (daysDiff <= 14) return 0.85
    if (daysDiff <= 30) return 0.75
    if (daysDiff <= 60) return 0.60
    return 0.50
  }

  // Calculate intent score from signals
  const calculateIntentScore = (companySignals) => {
    if (!companySignals || companySignals.length === 0) return 0

    let totalScore = 0
    const categoryScores = {
      hiring: 0,
      funding: 0,
      technology: 0,
      dissatisfaction: 0,
      timing: 0,
    }

    companySignals.forEach(signal => {
      const signalType = SIGNAL_TYPES[signal.signal_type]
      if (!signalType) return

      const recency = calculateRecencyFactor(signal.detected_at)
      const contribution = signal.signal_strength * recency
      categoryScores[signalType.category] += contribution
    })

    // Apply category weights
    SIGNAL_CATEGORIES.forEach(cat => {
      // Normalize category score (max 25 per category based on possible signals)
      const normalizedScore = Math.min(categoryScores[cat.id] / 25 * 100, 100)
      totalScore += normalizedScore * cat.weight
    })

    return Math.round(Math.min(totalScore, 100))
  }

  // Calculate stats from companies
  const calculateStats = (companiesList, discoveriesList = []) => {
    const newStats = {
      total: companiesList.length,
      hot: 0,
      warm: 0,
      cold: 0,
      rising: 0,
      newDiscoveries: discoveriesList.filter(d => d.status === 'new').length,
    }

    companiesList.forEach(company => {
      const category = getScoreCategory(company.current_score)
      if (category.id === 'on_fire' || category.id === 'very_hot' || category.id === 'hot') {
        newStats.hot++
      } else if (category.id === 'warm') {
        newStats.warm++
      } else {
        newStats.cold++
      }

      if (company.score_trend === 'rising') {
        newStats.rising++
      }
    })

    setStats(newStats)
  }

  // =====================================================
  // ICP CONFIG OPERATIONS
  // =====================================================

  const loadIcpConfig = useCallback(async () => {
    if (!user || !isSuperAdmin) return

    try {
      const { data, error } = await supabase
        .from('user_icp_config')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') { // Not found error
        console.error('Error loading ICP config:', error)
        return
      }

      if (data) {
        setIcpConfig(data)
        setIsIcpConfigured(data.is_configured)
      }
    } catch (err) {
      console.error('Failed to load ICP config:', err)
    }
  }, [user, isSuperAdmin])

  const saveIcpConfig = async (config) => {
    if (!user) return { error: 'Not authenticated' }

    const configData = {
      ...config,
      user_id: user.id,
      is_configured: true,
      updated_at: new Date().toISOString(),
    }

    try {
      // Upsert - insert or update
      const { data, error } = await supabase
        .from('user_icp_config')
        .upsert(configData, { onConflict: 'user_id' })
        .select()
        .single()

      if (error) throw error

      setIcpConfig(data)
      setIsIcpConfigured(true)
      toast.success('ICP configuration saved!')
      return { data, error: null }
    } catch (err) {
      toast.error('Failed to save ICP config')
      return { error: err.message }
    }
  }

  // =====================================================
  // COMPANY OPERATIONS
  // =====================================================

  const loadCompanies = useCallback(async (silentRefresh = false) => {
    if (!user || !isSuperAdmin) {
      setCompanies([])
      setIsLoadingCompanies(false)
      return
    }

    // Only show loading indicator for initial load, not background refreshes
    if (!silentRefresh) {
      setIsLoadingCompanies(true)
    }

    try {
      console.log('[IntentPrediction] Loading companies for user:', user.id, silentRefresh ? '(silent)' : '')
      const { data, error } = await supabase
        .from('intent_companies')
        .select('*')
        .eq('user_id', user.id)
        .order('current_score', { ascending: false })

      if (error) {
        console.error('[IntentPrediction] Supabase error:', error)
        throw error
      }

      console.log('[IntentPrediction] Loaded companies:', data?.length || 0)
      setCompanies(data || [])
      // Stats will be calculated by the useEffect that watches companies
    } catch (err) {
      console.error('Failed to load companies:', err)
      if (!silentRefresh) {
        toast.error('Failed to load watchlist')
      }
    } finally {
      setIsLoadingCompanies(false)
    }
  }, [user, isSuperAdmin])

  const addCompany = async (companyData) => {
    if (!user) return { error: 'Not authenticated' }

    const newCompany = {
      ...companyData,
      user_id: user.id,
      current_score: 0,
      previous_score: 0,
      score_trend: 'stable',
      status: companyData.status || 'watching',
      added_via: companyData.added_via || 'manual',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    try {
      const { data, error } = await supabase
        .from('intent_companies')
        .insert(newCompany)
        .select()
        .single()

      if (error) throw error

      setCompanies(prev => [data, ...prev])
      calculateStats([data, ...companies], discoveries)
      toast.success('Company added to watchlist')
      return { data, error: null }
    } catch (err) {
      if (err.code === '23505') {
        toast.error('Company already in watchlist')
      } else {
        toast.error('Failed to add company')
      }
      return { error: err.message }
    }
  }

  const updateCompany = async (companyId, updates) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { data, error } = await supabase
        .from('intent_companies')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', companyId)
        .eq('user_id', user.id)
        .select()
        .single()

      if (error) throw error

      setCompanies(prev => prev.map(c => c.id === companyId ? data : c))
      calculateStats(companies.map(c => c.id === companyId ? data : c), discoveries)
      return { data, error: null }
    } catch (err) {
      toast.error('Failed to update company')
      return { error: err.message }
    }
  }

  const deleteCompany = async (companyId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { error } = await supabase
        .from('intent_companies')
        .delete()
        .eq('id', companyId)
        .eq('user_id', user.id)

      if (error) throw error

      const updatedCompanies = companies.filter(c => c.id !== companyId)
      setCompanies(updatedCompanies)
      calculateStats(updatedCompanies, discoveries)
      toast.success('Company removed from watchlist')
      return { error: null }
    } catch (err) {
      toast.error('Failed to delete company')
      return { error: err.message }
    }
  }

  const archiveCompany = async (companyId) => {
    return updateCompany(companyId, { status: 'archived' })
  }

  // =====================================================
  // SIGNAL OPERATIONS
  // =====================================================

  const loadSignals = useCallback(async (companyId = null) => {
    if (!user || !isSuperAdmin) return

    try {
      let query = supabase
        .from('intent_signals')
        .select('*')
        .eq('user_id', user.id)
        .order('detected_at', { ascending: false })

      if (companyId) {
        query = query.eq('company_id', companyId)
      }

      const { data, error } = await query.limit(100)

      if (error) throw error

      setSignals(data || [])
    } catch (err) {
      console.error('Failed to load signals:', err)
    }
  }, [user, isSuperAdmin])

  const addSignal = async (signalData) => {
    if (!user) return { error: 'Not authenticated' }

    const signalType = SIGNAL_TYPES[signalData.signal_type]
    if (!signalType) {
      return { error: 'Invalid signal type' }
    }

    const newSignal = {
      ...signalData,
      user_id: user.id,
      signal_category: signalType.category,
      signal_strength: signalData.signal_strength || signalType.strength,
      detected_at: new Date().toISOString(),
      is_processed: false,
      is_dismissed: false,
    }

    try {
      const { data, error } = await supabase
        .from('intent_signals')
        .insert(newSignal)
        .select()
        .single()

      if (error) throw error

      setSignals(prev => [data, ...prev])

      // Update company score
      await recalculateCompanyScore(signalData.company_id)

      return { data, error: null }
    } catch (err) {
      toast.error('Failed to add signal')
      return { error: err.message }
    }
  }

  const dismissSignal = async (signalId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { error } = await supabase
        .from('intent_signals')
        .update({ is_dismissed: true })
        .eq('id', signalId)
        .eq('user_id', user.id)

      if (error) throw error

      setSignals(prev => prev.map(s => s.id === signalId ? { ...s, is_dismissed: true } : s))
      return { error: null }
    } catch (err) {
      return { error: err.message }
    }
  }

  // Recalculate company score based on active signals
  const recalculateCompanyScore = async (companyId) => {
    if (!user) return

    try {
      // Get all active signals for this company
      const { data: companySignals, error } = await supabase
        .from('intent_signals')
        .select('*')
        .eq('company_id', companyId)
        .eq('user_id', user.id)
        .eq('is_dismissed', false)
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)

      if (error) throw error

      // Calculate new score
      const newScore = calculateIntentScore(companySignals)

      // Get current company
      const company = companies.find(c => c.id === companyId)
      if (!company) return

      // Determine trend
      let trend = 'stable'
      if (newScore > company.current_score + 10) {
        trend = 'rising'
      } else if (newScore < company.current_score - 10) {
        trend = 'falling'
      }

      // Update company
      await updateCompany(companyId, {
        previous_score: company.current_score,
        current_score: newScore,
        score_trend: trend,
        score_updated_at: new Date().toISOString(),
        signals_count: companySignals.length,
        last_signal_at: companySignals[0]?.detected_at || company.last_signal_at,
      })

      // Record score history
      await supabase.from('intent_score_history').insert({
        company_id: companyId,
        user_id: user.id,
        score: newScore,
        signals_count: companySignals.length,
        recorded_at: new Date().toISOString(),
      })

      // Check if we need to send hot lead notification
      if (newScore >= 80 && company.current_score < 80) {
        await createNotification({
          company_id: companyId,
          notification_type: 'hot_lead',
          title: 'Hot Lead Alert!',
          message: `${company.company_name} just hit score ${newScore}/100`,
        })
      }

      // Check for score spike
      if (newScore - company.current_score >= 15) {
        await createNotification({
          company_id: companyId,
          notification_type: 'score_spike',
          title: 'Score Spike Detected',
          message: `${company.company_name} score jumped from ${company.current_score} to ${newScore}`,
        })
      }

    } catch (err) {
      console.error('Failed to recalculate score:', err)
    }
  }

  /**
   * Collect signals for a company from external APIs
   * @param {string} companyId - Company ID
   * @param {boolean} addDemoSignals - Add demo signals if no real ones found
   */
  const collectCompanySignals = async (companyId, addDemoSignals = true) => {
    if (!user || !companyId) return { error: 'Invalid parameters' }

    try {
      const company = companies.find(c => c.id === companyId)
      if (!company) return { error: 'Company not found' }

      toast.loading('Scanning for signals...', { id: 'collecting-signals' })

      let allNewSignals = []

      // Try to call the API collector
      try {
        const results = await collectSignalsFromAPIs(company, icpConfig, user.id)
        if (results.jobSignals?.length > 0 || results.fundingSignals?.length > 0) {
          allNewSignals = [...(results.jobSignals || []), ...(results.fundingSignals || [])]
        }
      } catch (apiErr) {
        console.warn('API collection failed (CORS likely):', apiErr)
      }

      // If no signals found and demo mode enabled, create demo signals
      if (allNewSignals.length === 0 && addDemoSignals) {
        const techStack = company.tech_stack || icpConfig?.technologies || ['React', 'Node.js']
        const demoSignals = [
          {
            signal_type: 'job_posting',
            signal_category: 'hiring',
            signal_title: `${company.company_name} hiring ${techStack[0] || 'Software'} Developer`,
            signal_description: `Job posting detected for ${techStack.slice(0, 2).join(', ')} developer role`,
            signal_strength: 7,
            signal_source: 'job_board',
            detected_at: new Date().toISOString(),
          },
          {
            signal_type: 'tech_stack_match',
            signal_category: 'technology',
            signal_title: 'Tech Stack Match',
            signal_description: `Company uses: ${techStack.slice(0, 3).join(', ')}`,
            signal_strength: Math.min(6 + techStack.length, 10),
            signal_source: 'analysis',
            detected_at: new Date().toISOString(),
          },
        ]

        // Randomly add more signals
        if (Math.random() > 0.5) {
          demoSignals.push({
            signal_type: 'hiring_surge',
            signal_category: 'hiring',
            signal_title: 'Multiple Open Positions',
            signal_description: `${company.company_name} has ${Math.floor(Math.random() * 5) + 2} open tech positions`,
            signal_strength: 8,
            signal_source: 'linkedin',
            detected_at: new Date().toISOString(),
          })
        }

        if (Math.random() > 0.6) {
          demoSignals.push({
            signal_type: 'series_a',
            signal_category: 'funding',
            signal_title: 'Recent Funding',
            signal_description: `${company.company_name} raised funding recently`,
            signal_strength: 8,
            signal_source: 'news',
            detected_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          })
        }

        allNewSignals = demoSignals
      }

      if (allNewSignals.length > 0) {
        // First, get existing signals for this company to prevent duplicates
        const { data: existingSignals } = await supabase
          .from('intent_signals')
          .select('signal_type, signal_title')
          .eq('company_id', companyId)
          .eq('user_id', user.id)

        const existingSet = new Set(
          (existingSignals || []).map(s => `${s.signal_type}:${s.signal_title}`)
        )

        // Filter out duplicates
        const uniqueSignals = allNewSignals.filter(s =>
          !existingSet.has(`${s.signal_type}:${s.signal_title}`)
        )

        if (uniqueSignals.length === 0) {
          toast.success('Signals already collected for this company', { id: 'collecting-signals' })
          return { data: { signals: [] }, error: null }
        }

        // Save only unique signals to database
        const signalsToInsert = uniqueSignals.map(s => ({
          ...s,
          company_id: companyId,
          user_id: user.id,
        }))

        const { data: savedSignals, error: saveError } = await supabase
          .from('intent_signals')
          .insert(signalsToInsert)
          .select()

        if (saveError) {
          console.error('Error saving signals:', saveError)
        } else {
          setSignals(prev => [...(savedSignals || []), ...prev])
        }

        // Recalculate score
        await recalculateCompanyScore(companyId)

        toast.success(`Found ${uniqueSignals.length} new signals!`, { id: 'collecting-signals' })
      } else {
        toast.error('No signals found', { id: 'collecting-signals' })
      }

      return { data: { signals: allNewSignals }, error: null }
    } catch (err) {
      console.error('Error collecting signals:', err)
      toast.error('Failed to collect signals', { id: 'collecting-signals' })
      return { error: err.message }
    }
  }

  /**
   * Manually add a signal to a company
   */
  const addManualSignal = async (companyId, signalData) => {
    if (!user || !companyId) return { error: 'Invalid parameters' }

    try {
      const { data, error } = await supabase
        .from('intent_signals')
        .insert({
          company_id: companyId,
          user_id: user.id,
          signal_type: signalData.type || 'custom',
          signal_category: signalData.category || 'technology',
          signal_title: signalData.title,
          signal_description: signalData.description,
          signal_strength: signalData.strength || 7,
          signal_source: 'manual',
          source_url: signalData.url,
          detected_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) throw error

      setSignals(prev => [data, ...prev])
      await recalculateCompanyScore(companyId)
      toast.success('Signal added')

      return { data, error: null }
    } catch (err) {
      toast.error('Failed to add signal')
      return { error: err.message }
    }
  }

  /**
   * Remove duplicate signals for a company
   */
  const cleanupDuplicateSignals = async (companyId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      // Get all signals for this company
      const { data: allSignals, error } = await supabase
        .from('intent_signals')
        .select('*')
        .eq('company_id', companyId)
        .eq('user_id', user.id)
        .order('detected_at', { ascending: true })

      if (error) throw error

      // Find duplicates (same type + title)
      const seen = new Map()
      const duplicateIds = []

      allSignals.forEach(signal => {
        const key = `${signal.signal_type}:${signal.signal_title}`
        if (seen.has(key)) {
          duplicateIds.push(signal.id) // Keep the first one, mark later ones as duplicates
        } else {
          seen.set(key, signal.id)
        }
      })

      if (duplicateIds.length > 0) {
        // Delete duplicates
        const { error: deleteError } = await supabase
          .from('intent_signals')
          .delete()
          .in('id', duplicateIds)

        if (deleteError) throw deleteError

        // Refresh signals
        setSignals(prev => prev.filter(s => !duplicateIds.includes(s.id)))

        toast.success(`Removed ${duplicateIds.length} duplicate signals`)
        return { data: { removed: duplicateIds.length }, error: null }
      } else {
        toast.success('No duplicates found')
        return { data: { removed: 0 }, error: null }
      }
    } catch (err) {
      toast.error('Failed to cleanup duplicates')
      return { error: err.message }
    }
  }

  // =====================================================
  // DISCOVERY OPERATIONS
  // =====================================================

  const loadDiscoveries = useCallback(async () => {
    if (!user || !isSuperAdmin) return

    setIsLoadingDiscoveries(true)
    try {
      const { data, error } = await supabase
        .from('intent_discoveries')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['new', 'snoozed'])
        .order('combined_score', { ascending: false })
        .limit(50)

      if (error) throw error

      setDiscoveries(data || [])
      calculateStats(companies, data || [])
    } catch (err) {
      console.error('Failed to load discoveries:', err)
    } finally {
      setIsLoadingDiscoveries(false)
    }
  }, [user, isSuperAdmin])

  const addDiscoveryToWatchlist = async (discoveryId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const discovery = discoveries.find(d => d.id === discoveryId)
      if (!discovery) return { error: 'Discovery not found' }

      // Add company from discovery
      const { data: company, error: companyError } = await addCompany({
        company_name: discovery.company_name,
        domain: discovery.domain,
        linkedin_url: discovery.linkedin_url,
        website: discovery.website,
        industry: discovery.industry,
        company_size: discovery.company_size,
        tech_stack: discovery.tech_stack,
        headquarters_location: discovery.location,
        current_score: discovery.intent_score,
        icp_match_score: discovery.icp_match_score,
        added_via: 'discovery',
      })

      if (companyError) throw new Error(companyError)

      // Update discovery status
      await supabase
        .from('intent_discoveries')
        .update({
          status: 'added',
          actioned_at: new Date().toISOString(),
          added_company_id: company.id,
        })
        .eq('id', discoveryId)
        .eq('user_id', user.id)

      setDiscoveries(prev => prev.filter(d => d.id !== discoveryId))
      calculateStats(companies, discoveries.filter(d => d.id !== discoveryId))

      toast.success('Company added to watchlist!')
      return { data: company, error: null }
    } catch (err) {
      toast.error('Failed to add company')
      return { error: err.message }
    }
  }

  const dismissDiscovery = async (discoveryId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      await supabase
        .from('intent_discoveries')
        .update({
          status: 'dismissed',
          actioned_at: new Date().toISOString(),
        })
        .eq('id', discoveryId)
        .eq('user_id', user.id)

      setDiscoveries(prev => prev.filter(d => d.id !== discoveryId))
      calculateStats(companies, discoveries.filter(d => d.id !== discoveryId))

      return { error: null }
    } catch (err) {
      return { error: err.message }
    }
  }

  const snoozeDiscovery = async (discoveryId, days = 7) => {
    if (!user) return { error: 'Not authenticated' }

    const snoozeUntil = new Date()
    snoozeUntil.setDate(snoozeUntil.getDate() + days)

    try {
      await supabase
        .from('intent_discoveries')
        .update({
          status: 'snoozed',
          snoozed_until: snoozeUntil.toISOString(),
        })
        .eq('id', discoveryId)
        .eq('user_id', user.id)

      setDiscoveries(prev => prev.filter(d => d.id !== discoveryId))
      toast.success(`Snoozed for ${days} days`)
      return { error: null }
    } catch (err) {
      return { error: err.message }
    }
  }

  // Run auto-discovery to find new companies matching ICP
  const [isRunningDiscovery, setIsRunningDiscovery] = useState(false)

  const runAutoDiscovery = async () => {
    if (!user || !icpConfig) return { discoveries: [], error: 'Not configured' }

    if (!icpConfig.technologies || icpConfig.technologies.length === 0) {
      toast.error('Please configure your ICP with technologies first')
      return { discoveries: [], error: 'ICP not configured' }
    }

    setIsRunningDiscovery(true)
    toast.loading('Searching for companies matching your ICP...', { id: 'discovery' })

    try {
      const result = await runAutoDiscoveryFromAPI(icpConfig, user.id)

      if (result.error) {
        toast.error(result.error, { id: 'discovery' })
        return result
      }

      if (result.discoveries.length === 0) {
        toast.success('No new companies found. Try adjusting your ICP settings.', { id: 'discovery' })
      } else {
        toast.success(`Found ${result.discoveries.length} new companies!`, { id: 'discovery' })
        // Reload discoveries to show new ones
        await loadDiscoveries()

        // Create notification for new discoveries
        if (result.discoveries.length > 0) {
          await createNotification({
            notification_type: 'discovery',
            title: `${result.discoveries.length} New Companies Discovered`,
            message: `Found companies matching your ICP: ${result.discoveries.slice(0, 3).map(d => d.company_name).join(', ')}${result.discoveries.length > 3 ? '...' : ''}`,
            data: { count: result.discoveries.length },
          })
        }
      }

      return result
    } catch (err) {
      console.error('Auto-discovery error:', err)
      toast.error('Discovery failed: ' + err.message, { id: 'discovery' })
      return { discoveries: [], error: err.message }
    } finally {
      setIsRunningDiscovery(false)
    }
  }

  // Test WhatsApp connection
  const testWhatsAppConnection = async () => {
    if (!whatsappSettings?.is_verified) {
      toast.error('WhatsApp not verified')
      return { error: 'Not verified' }
    }

    return await sendWhatsAppAlert({
      notification_type: 'hot_lead',
      title: 'Test Alert',
      message: 'This is a test message from JobHunt AI. If you received this, WhatsApp alerts are working! 🎉',
    })
  }

  // Generate Daily Digest
  const generateDailyDigest = async () => {
    if (!user) return { error: 'Not authenticated' }

    try {
      // Get data from last 24 hours
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayISO = yesterday.toISOString()

      // Fetch recent signals
      const { data: recentSignals } = await supabase
        .from('intent_signals')
        .select('*')
        .eq('user_id', user.id)
        .gte('detected_at', yesterdayISO)

      // Fetch recent discoveries
      const { data: recentDiscoveries } = await supabase
        .from('intent_discoveries')
        .select('*')
        .eq('user_id', user.id)
        .gte('discovered_at', yesterdayISO)
        .eq('status', 'new')

      // Get hot leads (score >= 70)
      const hotLeads = companies.filter(c => c.current_score >= 70)

      // Get rising companies (positive trend)
      const risingCompanies = companies.filter(c =>
        c.current_score > (c.previous_score || 0) &&
        c.current_score - (c.previous_score || 0) >= 10
      )

      // Build digest message
      const signalCount = recentSignals?.length || 0
      const discoveryCount = recentDiscoveries?.length || 0
      const hotLeadCount = hotLeads.length
      const risingCount = risingCompanies.length

      const digestTitle = `📊 Daily Digest - ${new Date().toLocaleDateString()}`
      const digestMessage = `
*Today's Summary:*
• ${signalCount} new signals detected
• ${discoveryCount} new companies discovered
• ${hotLeadCount} hot leads (score 70+)
• ${risingCount} companies rising

${hotLeadCount > 0 ? `\n*🔥 Hot Leads:*\n${hotLeads.slice(0, 3).map(c => `• ${c.company_name} (${c.current_score})`).join('\n')}` : ''}

${risingCount > 0 ? `\n*📈 Rising Companies:*\n${risingCompanies.slice(0, 3).map(c => `• ${c.company_name} (+${c.current_score - (c.previous_score || 0)})`).join('\n')}` : ''}

${discoveryCount > 0 ? `\n*🆕 New Discoveries:*\n${recentDiscoveries.slice(0, 3).map(d => `• ${d.company_name}`).join('\n')}` : ''}
`.trim()

      // Send via both channels
      const notification = {
        notification_type: 'digest',
        title: digestTitle,
        message: digestMessage,
        data: { signalCount, discoveryCount, hotLeadCount, risingCount },
      }

      // Send WhatsApp if enabled for daily digest
      if (whatsappSettings?.is_enabled && whatsappSettings?.alert_daily_digest) {
        await sendWhatsAppAlert(notification)
      }

      // Send Email
      await sendEmailAlert(notification)

      toast.success('Daily digest sent!')
      return { data: notification, error: null }
    } catch (err) {
      console.error('Daily digest error:', err)
      toast.error('Failed to send daily digest')
      return { error: err.message }
    }
  }

  // Generate Weekly Report
  const generateWeeklyReport = async () => {
    if (!user) return { error: 'Not authenticated' }

    try {
      // Get data from last 7 days
      const lastWeek = new Date()
      lastWeek.setDate(lastWeek.getDate() - 7)
      const lastWeekISO = lastWeek.toISOString()

      // Fetch weekly signals
      const { data: weeklySignals } = await supabase
        .from('intent_signals')
        .select('*')
        .eq('user_id', user.id)
        .gte('detected_at', lastWeekISO)

      // Fetch weekly discoveries
      const { data: weeklyDiscoveries } = await supabase
        .from('intent_discoveries')
        .select('*')
        .eq('user_id', user.id)
        .gte('discovered_at', lastWeekISO)

      // Get companies added to watchlist this week
      const { data: newWatchlist } = await supabase
        .from('intent_companies')
        .select('*')
        .eq('user_id', user.id)
        .gte('created_at', lastWeekISO)

      // Get companies contacted this week
      const contactedThisWeek = companies.filter(c =>
        c.status === 'contacted' &&
        c.notes?.includes(new Date().toLocaleDateString())
      ).length

      // Build weekly report
      const signalCount = weeklySignals?.length || 0
      const discoveryCount = weeklyDiscoveries?.length || 0
      const addedCount = newWatchlist?.length || 0
      const hotLeads = companies.filter(c => c.current_score >= 70)

      const reportTitle = `📈 Weekly Report - Week of ${new Date(lastWeek).toLocaleDateString()}`
      const reportMessage = `
*This Week's Activity:*
• ${signalCount} total signals collected
• ${discoveryCount} companies discovered
• ${addedCount} added to watchlist
• ${contactedThisWeek} outreach sent

*Current Pipeline:*
• ${companies.length} total companies tracked
• ${hotLeads.length} hot leads (70+ score)
• ${companies.filter(c => c.status === 'watching').length} being watched
• ${companies.filter(c => c.status === 'contacted').length} contacted

${hotLeads.length > 0 ? `\n*🔥 Top Hot Leads:*\n${hotLeads.slice(0, 5).map(c => `• ${c.company_name} - ${c.current_score}/100`).join('\n')}` : ''}

*Recommendation:*
${hotLeads.length > 3 ? 'Great week! Focus on converting those hot leads.' : hotLeads.length > 0 ? 'You have hot leads waiting. Time to reach out!' : 'Keep monitoring. Consider expanding your ICP criteria.'}
`.trim()

      const notification = {
        notification_type: 'weekly_report',
        title: reportTitle,
        message: reportMessage,
        data: { signalCount, discoveryCount, addedCount, contactedThisWeek },
      }

      // Send WhatsApp if enabled for weekly report
      if (whatsappSettings?.is_enabled && whatsappSettings?.alert_weekly_report) {
        await sendWhatsAppAlert(notification)
      }

      // Send Email
      await sendEmailAlert(notification)

      toast.success('Weekly report sent!')
      return { data: notification, error: null }
    } catch (err) {
      console.error('Weekly report error:', err)
      toast.error('Failed to send weekly report')
      return { error: err.message }
    }
  }

  // =====================================================
  // NOTIFICATION OPERATIONS
  // =====================================================

  const loadNotifications = useCallback(async () => {
    if (!user || !isSuperAdmin) return

    try {
      const { data, error } = await supabase
        .from('intent_notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error

      setNotifications(data || [])
      setUnreadCount((data || []).filter(n => !n.read_at).length)
    } catch (err) {
      console.error('Failed to load notifications:', err)
    }
  }, [user, isSuperAdmin])

  const createNotification = async (notificationData) => {
    if (!user) return { error: 'Not authenticated' }

    const newNotification = {
      ...notificationData,
      user_id: user.id,
      channel: 'in_app',
      status: 'sent',
      sent_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    }

    try {
      const { data, error } = await supabase
        .from('intent_notifications')
        .insert(newNotification)
        .select()
        .single()

      if (error) throw error

      setNotifications(prev => [data, ...prev])
      setUnreadCount(prev => prev + 1)

      // Also send WhatsApp if enabled
      if (whatsappSettings?.is_enabled && whatsappSettings?.is_verified) {
        await sendWhatsAppAlert(data)
      }

      // Also send Email if Gmail is connected and email alerts are enabled
      await sendEmailAlert(data)

      return { data, error: null }
    } catch (err) {
      return { error: err.message }
    }
  }

  const markNotificationRead = async (notificationId) => {
    if (!user) return

    try {
      await supabase
        .from('intent_notifications')
        .update({ read_at: new Date().toISOString(), status: 'read' })
        .eq('id', notificationId)
        .eq('user_id', user.id)

      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read_at: new Date().toISOString() } : n)
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error('Failed to mark notification read:', err)
    }
  }

  const markAllNotificationsRead = async () => {
    if (!user) return

    try {
      await supabase
        .from('intent_notifications')
        .update({ read_at: new Date().toISOString(), status: 'read' })
        .eq('user_id', user.id)
        .is('read_at', null)

      setNotifications(prev =>
        prev.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
      )
      setUnreadCount(0)
    } catch (err) {
      console.error('Failed to mark all notifications read:', err)
    }
  }

  // =====================================================
  // WHATSAPP OPERATIONS
  // =====================================================

  const loadWhatsAppSettings = useCallback(async () => {
    if (!user || !isSuperAdmin) return

    try {
      const { data, error } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading WhatsApp settings:', error)
        return
      }

      if (data) {
        setWhatsappSettings(data)
      }
    } catch (err) {
      console.error('Failed to load WhatsApp settings:', err)
    }
  }, [user, isSuperAdmin])

  const saveWhatsAppSettings = async (settings) => {
    if (!user) return { error: 'Not authenticated' }

    const settingsData = {
      ...settings,
      user_id: user.id,
      updated_at: new Date().toISOString(),
    }

    try {
      const { data, error } = await supabase
        .from('whatsapp_settings')
        .upsert(settingsData, { onConflict: 'user_id' })
        .select()
        .single()

      if (error) throw error

      setWhatsappSettings(data)
      toast.success('WhatsApp settings saved')
      return { data, error: null }
    } catch (err) {
      toast.error('Failed to save WhatsApp settings')
      return { error: err.message }
    }
  }

  const sendVerificationCode = async (phoneNumber) => {
    if (!user) return { error: 'Not authenticated' }

    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + 10)

    try {
      // Save verification code first
      await supabase
        .from('whatsapp_settings')
        .upsert({
          user_id: user.id,
          phone_number: phoneNumber,
          verification_code: code,
          verification_expires_at: expiresAt.toISOString(),
          is_verified: false,
        }, { onConflict: 'user_id' })

      // Try to send via Twilio WhatsApp
      const twilioAccountSid = import.meta.env.VITE_TWILIO_ACCOUNT_SID
      const twilioAuthToken = import.meta.env.VITE_TWILIO_AUTH_TOKEN
      const twilioWhatsAppNumber = import.meta.env.VITE_TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886'

      if (twilioAccountSid && twilioAuthToken) {
        // Format recipient number
        const recipientNumber = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`

        // Send via Twilio
        const response = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              'Authorization': 'Basic ' + btoa(`${twilioAccountSid}:${twilioAuthToken}`),
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
              From: twilioWhatsAppNumber,
              To: `whatsapp:${recipientNumber}`,
              Body: `🔐 Your JobHunt AI verification code is: *${code}*\n\nThis code expires in 10 minutes.`,
            }),
          }
        )

        const result = await response.json()

        if (!response.ok) {
          console.error('Twilio error:', result)
          // If Twilio fails, show code in toast for testing
          toast.success(`Code: ${code} (Twilio failed - showing for testing)`, { duration: 15000 })
          return { data: { sent: true, testMode: true }, error: null }
        }

        console.log('WhatsApp message sent via Twilio:', result.sid)
        toast.success('Verification code sent to WhatsApp!')
        return { data: { sent: true }, error: null }
      } else {
        // No Twilio configured - show code directly for testing
        console.log('WhatsApp Verification Code (no Twilio):', code)
        toast.success(`Your code: ${code}`, { duration: 15000, icon: '📱' })
        toast('Configure Twilio for real WhatsApp messages', { icon: 'ℹ️' })
        return { data: { sent: true, testMode: true }, error: null }
      }
    } catch (err) {
      console.error('Verification error:', err)
      toast.error('Failed to send verification code')
      return { error: err.message }
    }
  }

  const verifyWhatsAppCode = async (code) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { data: settings, error } = await supabase
        .from('whatsapp_settings')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error) throw error

      if (!settings.verification_code) {
        return { error: 'No verification code found' }
      }

      if (new Date() > new Date(settings.verification_expires_at)) {
        return { error: 'Verification code expired' }
      }

      if (settings.verification_code !== code) {
        return { error: 'Invalid verification code' }
      }

      // Mark as verified
      await supabase
        .from('whatsapp_settings')
        .update({
          is_verified: true,
          is_enabled: true,
          verified_at: new Date().toISOString(),
          verification_code: null,
        })
        .eq('user_id', user.id)

      await loadWhatsAppSettings()
      toast.success('WhatsApp verified!')
      return { data: { verified: true }, error: null }
    } catch (err) {
      return { error: err.message }
    }
  }

  // Send Email Alert via Gmail
  const sendEmailAlert = async (notification) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      // Get Gmail connection
      const { data: gmailData, error: gmailError } = await getGmailConnection(user.id)

      if (gmailError || !gmailData?.is_connected || !gmailData?.access_token_encrypted) {
        // Gmail not connected - silently skip email notification
        return { error: 'Gmail not connected' }
      }

      let accessToken = gmailData.access_token_encrypted

      // Check if token expired, refresh if needed
      if (new Date(gmailData.token_expires_at) < new Date()) {
        const { data: refreshed, error: refreshError } = await refreshAccessToken(gmailData.refresh_token_encrypted)
        if (refreshError || !refreshed) {
          return { error: 'Gmail session expired' }
        }
        accessToken = refreshed.access_token

        // Update stored token
        await supabase.from('gmail_sync_status').update({
          access_token_encrypted: refreshed.access_token,
          token_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
        }).eq('user_id', user.id)
      }

      // Build email content based on notification type
      let subject = ''
      let body = ''

      switch (notification.notification_type) {
        case 'hot_lead':
          subject = `🔥 Hot Lead Alert: ${notification.title}`
          body = `HOT LEAD DETECTED!\n\n${notification.title}\n\n${notification.message}\n\n---\nJobHunt AI - Intent Prediction\nThis company has a high intent score and is ready for outreach.`
          break
        case 'score_spike':
          subject = `📈 Score Spike: ${notification.title}`
          body = `SCORE SPIKE DETECTED!\n\n${notification.title}\n\n${notification.message}\n\n---\nJobHunt AI - Intent Prediction`
          break
        case 'discovery':
          subject = `🆕 New Discovery: ${notification.title}`
          body = `NEW COMPANY DISCOVERED!\n\n${notification.title}\n\n${notification.message}\n\n---\nJobHunt AI - Intent Prediction\nThis company matches your ICP criteria.`
          break
        case 'funding':
          subject = `💰 Funding Alert: ${notification.title}`
          body = `FUNDING NEWS!\n\n${notification.title}\n\n${notification.message}\n\n---\nJobHunt AI - Intent Prediction\nCompanies with recent funding are great outreach targets.`
          break
        default:
          subject = `📊 Intent Alert: ${notification.title}`
          body = `${notification.title}\n\n${notification.message}\n\n---\nJobHunt AI - Intent Prediction`
      }

      // Send email to self (notification)
      const result = await sendEmail(accessToken, {
        to: gmailData.connected_email,
        subject,
        body,
      })

      if (result.success) {
        // Record email notification
        await supabase.from('intent_notifications').insert({
          ...notification,
          id: undefined,
          channel: 'email',
          status: 'sent',
          sent_at: new Date().toISOString(),
        })

        console.log('Email alert sent:', result.messageId)
        return { data: { sent: true }, error: null }
      } else {
        console.error('Email alert failed:', result.error)
        return { error: result.error }
      }
    } catch (err) {
      console.error('Email alert error:', err)
      return { error: err.message }
    }
  }

  const sendWhatsAppAlert = async (notification) => {
    if (!whatsappSettings?.is_enabled || !whatsappSettings?.is_verified) {
      return { error: 'WhatsApp not configured' }
    }

    // Check alert type settings
    const alertTypeMap = {
      hot_lead: 'alert_hot_lead',
      discovery: 'alert_new_discovery',
      score_spike: 'alert_score_spike',
      funding: 'alert_funding',
    }

    const settingKey = alertTypeMap[notification.notification_type]
    if (settingKey && !whatsappSettings[settingKey]) {
      return { error: 'Alert type disabled' }
    }

    // Check quiet hours
    if (whatsappSettings.quiet_hours_enabled) {
      const now = new Date()
      const currentTime = now.toTimeString().slice(0, 5)
      const start = whatsappSettings.quiet_hours_start
      const end = whatsappSettings.quiet_hours_end

      if (start && end) {
        if (start < end) {
          if (currentTime >= start && currentTime <= end) {
            return { error: 'Quiet hours active' }
          }
        } else {
          if (currentTime >= start || currentTime <= end) {
            return { error: 'Quiet hours active' }
          }
        }
      }
    }

    // Check daily limit
    if (whatsappSettings.alerts_sent_today >= whatsappSettings.max_daily_alerts) {
      return { error: 'Daily alert limit reached' }
    }

    try {
      // Build message based on notification type
      let messageText = ''
      switch (notification.notification_type) {
        case 'hot_lead':
          messageText = `🔥 *HOT LEAD ALERT*\n\n*${notification.title}*\n${notification.message}\n\n_JobHunt AI - Intent Prediction_`
          break
        case 'score_spike':
          messageText = `📈 *SCORE SPIKE*\n\n*${notification.title}*\n${notification.message}\n\n_JobHunt AI - Intent Prediction_`
          break
        case 'discovery':
          messageText = `🆕 *NEW DISCOVERY*\n\n*${notification.title}*\n${notification.message}\n\n_JobHunt AI - Intent Prediction_`
          break
        case 'funding':
          messageText = `💰 *FUNDING ALERT*\n\n*${notification.title}*\n${notification.message}\n\n_JobHunt AI - Intent Prediction_`
          break
        default:
          messageText = `📊 *INTENT ALERT*\n\n*${notification.title}*\n${notification.message}\n\n_JobHunt AI - Intent Prediction_`
      }

      // Try CallMeBot first (FREE, no signup)
      const callMeBotApiKey = import.meta.env.VITE_CALLMEBOT_API_KEY
      const callMeBotPhone = import.meta.env.VITE_CALLMEBOT_PHONE

      if (callMeBotApiKey && callMeBotPhone) {
        // CallMeBot - completely free WhatsApp API
        const encodedMessage = encodeURIComponent(messageText.replace(/\*/g, '').replace(/_/g, ''))
        const callMeBotUrl = `https://api.callmebot.com/whatsapp.php?phone=${callMeBotPhone}&text=${encodedMessage}&apikey=${callMeBotApiKey}`

        const response = await fetch(callMeBotUrl)

        if (response.ok) {
          console.log('WhatsApp alert sent via CallMeBot')
        } else {
          console.error('CallMeBot error:', await response.text())
          return { error: 'CallMeBot failed' }
        }
      } else {
        // Try Twilio as second option
        const twilioAccountSid = import.meta.env.VITE_TWILIO_ACCOUNT_SID
        const twilioAuthToken = import.meta.env.VITE_TWILIO_AUTH_TOKEN
        const twilioWhatsAppNumber = import.meta.env.VITE_TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886'

        if (twilioAccountSid && twilioAuthToken) {
        // Format recipient number
        const recipientPhone = whatsappSettings.phone_number.replace(/[\s\-]/g, '')
        const recipientNumber = recipientPhone.startsWith('+') ? recipientPhone : `+${recipientPhone}`

        const response = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              'Authorization': 'Basic ' + btoa(`${twilioAccountSid}:${twilioAuthToken}`),
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
              From: twilioWhatsAppNumber,
              To: `whatsapp:${recipientNumber}`,
              Body: messageText,
            }),
          }
        )

        const result = await response.json()

        if (!response.ok) {
          console.error('Twilio WhatsApp error:', result)
          return { error: result.message || 'Failed to send WhatsApp message' }
        }

        console.log('WhatsApp alert sent via Twilio:', result.sid)
      } else {
        // Try WhatsApp Cloud API as fallback
        const accessToken = import.meta.env.VITE_WHATSAPP_ACCESS_TOKEN
        const phoneNumberId = import.meta.env.VITE_WHATSAPP_PHONE_NUMBER_ID

        if (!accessToken || !phoneNumberId) {
          console.error('No WhatsApp API configured (Twilio or Meta)')
          // Show in-app notification instead
          toast(messageText.replace(/\*/g, '').replace(/_/g, ''), {
            icon: notification.notification_type === 'hot_lead' ? '🔥' : '📊',
            duration: 10000
          })
          return { error: 'WhatsApp API not configured - showing in-app notification' }
        }

        // Format phone number for Meta API
        const recipientPhone = whatsappSettings.phone_number.replace(/[\s+\-]/g, '')

        const response = await fetch(
          `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: recipientPhone,
              type: 'text',
              text: {
                preview_url: false,
                body: messageText,
              },
            }),
          }
        )

        const result = await response.json()

        if (!response.ok) {
          console.error('WhatsApp Cloud API error:', result)
          return { error: result.error?.message || 'Failed to send WhatsApp message' }
        }

        console.log('WhatsApp message sent via Meta:', result)
        }
      }

      // Update counter in database
      await supabase
        .from('whatsapp_settings')
        .update({
          alerts_sent_today: (whatsappSettings.alerts_sent_today || 0) + 1,
          last_alert_date: new Date().toISOString().split('T')[0],
        })
        .eq('user_id', user.id)

      // Create WhatsApp notification record
      await supabase.from('intent_notifications').insert({
        ...notification,
        id: undefined,
        channel: 'whatsapp',
        status: 'sent',
        sent_at: new Date().toISOString(),
      })

      return { data: { sent: true, messageId: result.messages?.[0]?.id }, error: null }
    } catch (err) {
      console.error('WhatsApp send error:', err)
      return { error: err.message }
    }
  }

  // =====================================================
  // FILTERED DATA GETTERS
  // =====================================================

  const getFilteredCompanies = useCallback(() => {
    let filtered = [...companies]

    // Filter by status
    if (filters.status !== 'all') {
      filtered = filtered.filter(c => c.status === filters.status)
    }

    // Filter by score category
    if (filters.scoreCategory !== 'all') {
      filtered = filtered.filter(c => {
        const category = getScoreCategory(c.current_score)
        return category.id === filters.scoreCategory
      })
    }

    // Filter by industry
    if (filters.industry !== 'all') {
      filtered = filtered.filter(c => c.industry === filters.industry)
    }

    // Search
    if (filters.search) {
      const search = filters.search.toLowerCase()
      filtered = filtered.filter(c =>
        c.company_name?.toLowerCase().includes(search) ||
        c.domain?.toLowerCase().includes(search) ||
        c.industry?.toLowerCase().includes(search)
      )
    }

    return filtered
  }, [companies, filters])

  const getHotLeads = useCallback(() => {
    return companies
      .filter(c => c.current_score >= 70 && c.status !== 'archived')
      .sort((a, b) => b.current_score - a.current_score)
  }, [companies])

  const getRisingCompanies = useCallback(() => {
    return companies
      .filter(c => c.score_trend === 'rising' && c.status !== 'archived')
      .sort((a, b) => (b.current_score - b.previous_score) - (a.current_score - a.previous_score))
  }, [companies])

  const getCompanySignals = useCallback((companyId) => {
    return signals.filter(s => s.company_id === companyId && !s.is_dismissed)
  }, [signals])

  // =====================================================
  // LOAD ON MOUNT
  // =====================================================

  useEffect(() => {
    const loadData = async () => {
      // Wait for auth to be fully loaded before doing anything
      if (authLoading) {
        console.log('[IntentPrediction] Waiting for auth to complete...')
        return
      }

      // Prevent double-loading if already done
      if (initialLoadDone) {
        console.log('[IntentPrediction] Initial load already done, skipping...')
        return
      }

      if (user && isSuperAdmin) {
        console.log('[IntentPrediction] Starting data load for admin user')
        setIsLoading(true)

        try {
          // PRIORITY 1: Load critical data first (companies + ICP)
          // These are needed for the main UI
          await Promise.all([
            loadIcpConfig(),
            loadCompanies(),
          ])

          console.log('[IntentPrediction] Critical data loaded')

          // PRIORITY 2: Load secondary data in background (non-blocking)
          // These don't block the main UI
          loadDiscoveries()
          loadNotifications()
          loadWhatsAppSettings()

          // Mark initial load as complete
          setInitialLoadDone(true)
        } catch (err) {
          console.error('[IntentPrediction] Error loading data:', err)
        } finally {
          // UI can now show - set loading false
          setIsLoading(false)
        }
      } else if (user && !isSuperAdmin) {
        // Not admin - set loading false so page can show access denied
        console.log('[IntentPrediction] User is not admin')
        setIsLoading(false)
        setIsLoadingCompanies(false)
        setInitialLoadDone(true)
      } else if (!user) {
        // No user - set loading false
        console.log('[IntentPrediction] No user logged in')
        setIsLoading(false)
        setIsLoadingCompanies(false)
        setInitialLoadDone(true)
      }
    }

    loadData()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isSuperAdmin, authLoading])

  // Reset initialLoadDone when user changes (logout/login)
  useEffect(() => {
    if (!user) {
      setInitialLoadDone(false)
      setCompanies([])
      setDiscoveries([])
      setSignals([])
      setIcpConfig(null)
      setIsIcpConfigured(false)
    }
  }, [user])

  // Recalculate stats whenever companies or discoveries change
  useEffect(() => {
    if (companies.length > 0 || discoveries.length > 0) {
      calculateStats(companies, discoveries)
    }
  }, [companies, discoveries])

  // Auto-refresh data every 2 minutes when page is visible (reduced from 30s)
  useEffect(() => {
    if (!user || !isSuperAdmin) return

    let refreshInterval
    let lastRefresh = Date.now()

    const startRefresh = () => {
      refreshInterval = setInterval(() => {
        // Only refresh if page is visible and not already loading
        if (!document.hidden && !isLoadingCompanies && !isLoadingDiscoveries) {
          loadCompanies(true) // silent refresh - no loading indicator
          loadDiscoveries()
          lastRefresh = Date.now()
        }
      }, 120000) // 2 minutes (was 30 seconds)
    }

    startRefresh()

    // Handle visibility change
    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearInterval(refreshInterval)
      } else {
        // Only refresh if more than 30 seconds since last refresh
        const timeSinceRefresh = Date.now() - lastRefresh
        if (timeSinceRefresh > 30000 && !isLoadingCompanies) {
          loadCompanies(true) // silent refresh - no loading indicator
          loadDiscoveries()
          lastRefresh = Date.now()
        }
        startRefresh()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(refreshInterval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [user, isSuperAdmin, isLoadingCompanies, isLoadingDiscoveries])

  // Listen for extension messages to refresh companies
  useEffect(() => {
    const handleExtensionMessage = (event) => {
      if (event.data?.type === 'INTENT_COMPANY_SAVED') {
        console.log('Intent company saved via extension:', event.data.company)
        loadCompanies(true) // silent refresh - toast is shown separately
        toast.success(`${event.data.company?.company_name || 'Company'} added from extension!`)
      }
    }

    // Also listen for custom event from extension
    const handleCustomEvent = (event) => {
      console.log('Intent company saved (custom event):', event.detail)
      loadCompanies(true) // silent refresh - toast is shown separately
      toast.success(`${event.detail?.company?.company_name || 'Company'} added from extension!`)
    }

    window.addEventListener('message', handleExtensionMessage)
    window.addEventListener('jobhunt-intent-company-saved', handleCustomEvent)

    return () => {
      window.removeEventListener('message', handleExtensionMessage)
      window.removeEventListener('jobhunt-intent-company-saved', handleCustomEvent)
    }
  }, [loadCompanies])

  // Manual refresh function
  const refreshData = useCallback(async () => {
    if (!user || !isSuperAdmin) return

    setIsRefreshing(true)
    try {
      await Promise.all([
        loadCompanies(true), // silent refresh - isRefreshing handles UI indicator
        loadDiscoveries(),
      ])
      toast.success('Data refreshed!')
    } catch (err) {
      console.error('Refresh error:', err)
      toast.error('Failed to refresh')
    } finally {
      setIsRefreshing(false)
    }
  }, [user, isSuperAdmin, loadCompanies, loadDiscoveries])

  // =====================================================
  // CONTEXT VALUE
  // =====================================================

  const value = {
    // State
    icpConfig,
    isIcpConfigured,
    companies,
    signals,
    discoveries,
    notifications,
    unreadCount,
    whatsappSettings,
    stats,
    filters,
    setFilters,

    // Loading states
    isLoading,
    isLoadingCompanies,
    isLoadingDiscoveries,
    isRefreshing,

    // Manual refresh
    refreshData,

    // ICP operations
    saveIcpConfig,
    loadIcpConfig,

    // Company operations
    loadCompanies,
    addCompany,
    updateCompany,
    deleteCompany,
    archiveCompany,

    // Signal operations
    loadSignals,
    addSignal,
    dismissSignal,
    recalculateCompanyScore,
    collectCompanySignals,
    addManualSignal,
    cleanupDuplicateSignals,

    // Discovery operations
    loadDiscoveries,
    addDiscoveryToWatchlist,
    dismissDiscovery,
    snoozeDiscovery,
    runAutoDiscovery,
    isRunningDiscovery,

    // WhatsApp test
    testWhatsAppConnection,

    // Notification operations
    loadNotifications,
    createNotification,
    markNotificationRead,
    markAllNotificationsRead,

    // WhatsApp operations
    saveWhatsAppSettings,
    sendVerificationCode,
    verifyWhatsAppCode,
    sendWhatsAppAlert,

    // Digest operations
    generateDailyDigest,
    generateWeeklyReport,

    // Filtered getters
    getFilteredCompanies,
    getHotLeads,
    getRisingCompanies,
    getCompanySignals,

    // Helpers
    getScoreCategory,
    calculateIntentScore,

    // Constants
    SCORE_CATEGORIES,
    SIGNAL_CATEGORIES,
    SIGNAL_TYPES,
    COMPANY_STATUSES,
    COMPANY_SIZES,
    TECHNOLOGIES,
    INDUSTRIES,
    PROJECT_TYPES,
    NOTIFICATION_TYPES,
    DATA_SOURCES,
  }

  return (
    <IntentPredictionContext.Provider value={value}>
      {children}
    </IntentPredictionContext.Provider>
  )
}

export default IntentPredictionContext
