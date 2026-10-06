/**
 * Auto Discovery Engine
 * Orchestrates the full automation flow:
 * Search → Analyze → Score → Pitch → Queue → Send
 *
 * Reuses existing services:
 * - businessAnalyzerAI.js for analysis
 * - emailGenerator.js for pitch generation
 * - outreachQueue.js for sending
 * - FreelancingContext for pipeline
 */

import { searchBusinesses, BUSINESS_CATEGORIES } from './placesApi'
import { analyzeClientBusiness, generateOutreachEmail, getSenderProfile } from '../businessAnalyzerAI'
import { supabase } from '../supabase'

// Default settings
export const DEFAULT_SETTINGS = {
  // Location
  locationString: '',
  radiusKm: 10,

  // Categories
  categories: ['restaurant'],

  // Filters
  minOpportunityScore: 70,
  minRating: 3.5,
  minReviews: 10,
  mustBeMissing: [], // ['website', 'ordering', 'booking']
  requireEmail: false,  // Only discover businesses with email
  requirePhone: false,  // Only discover businesses with phone/WhatsApp

  // Budget
  minBudget: 200,
  maxBudget: 2000,
  autoBudget: true,

  // Outreach
  dailyLimit: 20,
  hourlyLimit: 5,
  sendWindowStart: '09:00',
  sendWindowEnd: '17:00',
  sendDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],

  // Follow-up
  followupDay1: 3,
  followupDay2: 7,
  followupDay3: 14,

  // AI
  autoGeneratePitch: true,
  autoRespond: true,
  autoSendCalendar: true,
  requireApproval: false,

  // Providers
  providers: ['geoapify', 'overpass'],
}

/**
 * Discovery Run Status
 */
export const DISCOVERY_STATUS = {
  IDLE: 'idle',
  SEARCHING: 'searching',
  ANALYZING: 'analyzing',
  SCORING: 'scoring',
  GENERATING: 'generating',
  QUEUEING: 'queueing',
  COMPLETED: 'completed',
  PAUSED: 'paused',
  FAILED: 'failed',
}

/**
 * Business Status
 */
export const BUSINESS_STATUS = {
  DISCOVERED: 'discovered',
  ANALYZED: 'analyzed',
  QUALIFIED: 'qualified',
  PITCHED: 'pitched',
  QUEUED: 'queued',
  CONTACTED: 'contacted',
  REPLIED: 'replied',
  CONVERTED: 'converted',
  SKIPPED: 'skipped',
}

/**
 * Calculate opportunity score for a business
 */
export function calculateOpportunityScore(business, analysis) {
  let score = 0

  // ==========================================
  // CRITICAL MISSING (High Impact)
  // ==========================================

  // No website = massive opportunity
  if (!business.website) {
    score += 30
  } else if (analysis?.website_score <= 3) {
    score += 20
  } else if (analysis?.website_score <= 5) {
    score += 10
  }

  // Category-specific missing features
  const category = business.category?.toLowerCase()

  if (['restaurant', 'cafe', 'fast_food'].includes(category)) {
    if (!analysis?.has_online_ordering) score += 25
    if (!analysis?.has_menu_online) score += 10
    if (!analysis?.has_reservation) score += 10
  }

  if (['dentist', 'doctor', 'clinic', 'salon', 'spa'].includes(category)) {
    if (!analysis?.has_appointment_booking) score += 25
    if (!analysis?.has_service_list) score += 10
  }

  if (['gym', 'fitness'].includes(category)) {
    if (!analysis?.has_membership_signup) score += 20
    if (!analysis?.has_class_booking) score += 15
  }

  // ==========================================
  // DIGITAL PRESENCE GAPS (Medium Impact)
  // ==========================================

  // Google My Business
  if (!analysis?.has_gmb || analysis?.gmb_incomplete) score += 10

  // Social Media
  if (!analysis?.has_social_media) score += 10
  else if (analysis?.social_media_inactive) score += 5

  // Mobile-friendliness
  if (business.website && !analysis?.mobile_friendly) score += 15

  // ==========================================
  // POSITIVE INDICATORS
  // ==========================================

  // Good rating = more likely to invest
  if (business.rating >= 4.0) score += 5

  // Has reviews = established business
  if (business.review_count >= 20) score += 5

  // ==========================================
  // NEGATIVE FACTORS (Reduce Score)
  // ==========================================

  // Already has good website
  if (analysis?.website_score >= 8) score -= 20

  // Very low rating = might be closing
  if (business.rating && business.rating < 2.5) score -= 15

  // Clamp to 0-100
  return Math.max(0, Math.min(100, score))
}

/**
 * Calculate suggested budget based on gaps
 */
export function calculateSuggestedBudget(business, analysis, location) {
  const budget = {
    services: [],
    total_min: 0,
    total_max: 0,
    currency: 'USD',
  }

  // Location-based rate multiplier
  const multiplier = getLocationMultiplier(location?.country || business.country)

  // Website
  if (!business.website) {
    budget.services.push({
      name: 'Website Development',
      min: Math.round(400 * multiplier),
      max: Math.round(1200 * multiplier),
      priority: 'high',
    })
  } else if (analysis?.website_score <= 5) {
    budget.services.push({
      name: 'Website Redesign',
      min: Math.round(300 * multiplier),
      max: Math.round(800 * multiplier),
      priority: 'high',
    })
  }

  // Online Ordering (restaurants)
  if (['restaurant', 'cafe', 'fast_food'].includes(business.category?.toLowerCase())) {
    if (!analysis?.has_online_ordering) {
      budget.services.push({
        name: 'Online Ordering System',
        min: Math.round(200 * multiplier),
        max: Math.round(500 * multiplier),
        priority: 'high',
      })
    }
  }

  // Appointment Booking (clinics, salons)
  if (['dentist', 'doctor', 'clinic', 'salon', 'spa'].includes(business.category?.toLowerCase())) {
    if (!analysis?.has_appointment_booking) {
      budget.services.push({
        name: 'Online Booking System',
        min: Math.round(150 * multiplier),
        max: Math.round(400 * multiplier),
        priority: 'high',
      })
    }
  }

  // Google My Business
  if (!analysis?.has_gmb || analysis?.gmb_incomplete) {
    budget.services.push({
      name: 'Google My Business Optimization',
      min: Math.round(100 * multiplier),
      max: Math.round(250 * multiplier),
      priority: 'medium',
    })
  }

  // Social Media
  if (!analysis?.has_social_media) {
    budget.services.push({
      name: 'Social Media Setup',
      min: Math.round(150 * multiplier),
      max: Math.round(400 * multiplier),
      priority: 'medium',
    })
  }

  // SEO
  if (analysis?.seo_score && analysis.seo_score < 50) {
    budget.services.push({
      name: 'SEO Optimization',
      min: Math.round(200 * multiplier),
      max: Math.round(600 * multiplier),
      priority: 'medium',
    })
  }

  // Calculate totals
  budget.total_min = budget.services.reduce((sum, s) => sum + s.min, 0)
  budget.total_max = budget.services.reduce((sum, s) => sum + s.max, 0)

  return budget
}

/**
 * Get location-based price multiplier
 */
function getLocationMultiplier(country) {
  if (!country) return 0.7

  const countryLower = country.toLowerCase()

  const multipliers = {
    // South Asia
    'pakistan': 0.35,
    'india': 0.35,
    'bangladesh': 0.30,

    // Southeast Asia
    'philippines': 0.40,
    'vietnam': 0.40,
    'indonesia': 0.40,

    // Eastern Europe
    'poland': 0.60,
    'ukraine': 0.50,
    'romania': 0.55,

    // Middle East
    'uae': 0.90,
    'united arab emirates': 0.90,
    'saudi arabia': 0.85,
    'qatar': 0.90,

    // Western Europe
    'germany': 1.00,
    'france': 1.00,
    'uk': 1.10,
    'united kingdom': 1.10,
    'netherlands': 1.05,

    // North America
    'usa': 1.30,
    'united states': 1.30,
    'canada': 1.20,

    // Australia
    'australia': 1.25,
  }

  return multipliers[countryLower] || 0.70
}

/**
 * Analyze a single business
 */
export async function analyzeBusiness(business) {
  // Build client object for businessAnalyzerAI
  const client = {
    company_name: business.business_name,
    industry: business.category,
    location: `${business.city || ''}, ${business.country || ''}`,
    website: business.website,
    phone: business.phone,
    notes: `Found via Map Discovery. Rating: ${business.rating || 'N/A'}`,
  }

  // Call existing AI analyzer
  const analysisResult = await analyzeClientBusiness(client)

  if (!analysisResult.success) {
    return {
      success: false,
      error: analysisResult.error,
      analysis: null,
    }
  }

  const analysis = analysisResult.data

  // Calculate opportunity score
  const opportunityScore = calculateOpportunityScore(business, analysis)

  // Calculate suggested budget
  const suggestedBudget = calculateSuggestedBudget(business, analysis, { country: business.country })

  return {
    success: true,
    analysis: {
      ...analysis,
      opportunity_score: opportunityScore,
      suggested_budget: suggestedBudget,
    },
  }
}

/**
 * Generate pitch email for a business
 */
export async function generatePitch(business, analysis) {
  // Build client object
  const client = {
    company_name: business.business_name,
    owner_name: business.contact_name || 'Business Owner',
    industry: business.category,
    location: `${business.city || ''}, ${business.country || ''}`,
    website: business.website,
    phone: business.phone,
  }

  try {
    // Call existing email generator
    const emailResult = await generateOutreachEmail(client, analysis, 'cold_outreach', false)

    if (!emailResult.success) {
      // Check if it's an API key issue
      const errorMsg = emailResult.error?.toLowerCase() || ''
      if (errorMsg.includes('no ai providers') || errorMsg.includes('no api key') || errorMsg.includes('401') || errorMsg.includes('invalid')) {
        return {
          success: false,
          error: 'AI API key not configured. Please add VITE_GROQ_API_KEY in Vercel environment variables. Get a free key at console.groq.com',
          pitch: null,
        }
      }
      return {
        success: false,
        error: emailResult.error,
        pitch: null,
      }
    }

    return {
      success: true,
      pitch: emailResult.data,
    }
  } catch (error) {
    console.error('Generate pitch error:', error)

    // Check for common API key errors
    const errorMsg = error.message?.toLowerCase() || ''
    if (errorMsg.includes('no ai providers') || errorMsg.includes('no api key') || errorMsg.includes('401') || errorMsg.includes('invalid')) {
      return {
        success: false,
        error: 'AI API key not configured. Please add VITE_GROQ_API_KEY in Vercel environment variables. Get a free key at console.groq.com',
        pitch: null,
      }
    }

    return {
      success: false,
      error: error.message || 'Failed to generate pitch',
      pitch: null,
    }
  }
}

/**
 * Save discovered business to database
 */
export async function saveDiscoveredBusiness(userId, runId, business, analysis = null, pitch = null) {
  const data = {
    user_id: userId,
    run_id: runId,
    source: business.source,
    source_place_id: business.source_place_id,
    business_name: business.business_name,
    category: business.category,
    address: business.address,
    city: business.city,
    country: business.country,
    latitude: business.latitude,
    longitude: business.longitude,
    phone: business.phone,
    website: business.website,
    email: business.email,
    rating: business.rating,
    review_count: business.review_count,
    opportunity_score: analysis?.opportunity_score || 0,
    ai_analysis: analysis || {},
    whats_missing: analysis?.whats_missing || [],
    whats_broken: analysis?.whats_broken || [],
    pain_points: analysis?.pain_points || [],
    opportunities: analysis?.opportunities || [],
    suggested_budget: analysis?.suggested_budget || {},
    status: analysis ? BUSINESS_STATUS.ANALYZED : BUSINESS_STATUS.DISCOVERED,
    discovered_at: new Date().toISOString(),
    analyzed_at: analysis ? new Date().toISOString() : null,
  }

  try {
    const { data: saved, error } = await supabase
      .from('map_discovered_businesses')
      .upsert(data, {
        onConflict: 'user_id,source,source_place_id',
      })
      .select()
      .single()

    if (error) throw error

    return { success: true, business: saved }
  } catch (error) {
    console.error('Error saving discovered business:', error)

    // Fallback to localStorage
    try {
      const storageKey = `map_discoveries_${userId}`
      const existing = JSON.parse(localStorage.getItem(storageKey) || '[]')
      const localBusiness = {
        ...data,
        id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        created_at: new Date().toISOString(),
      }
      existing.push(localBusiness)
      localStorage.setItem(storageKey, JSON.stringify(existing))

      return { success: true, business: localBusiness, local: true }
    } catch (localError) {
      return { success: false, error: error.message }
    }
  }
}

/**
 * Create a new discovery run
 */
export async function createDiscoveryRun(userId, settings) {
  const data = {
    user_id: userId,
    status: DISCOVERY_STATUS.SEARCHING,
    started_at: new Date().toISOString(),
    search_location: settings.locationString,
    search_categories: settings.categories,
    search_radius_km: settings.radiusKm,
  }

  try {
    const { data: run, error } = await supabase
      .from('map_discovery_runs')
      .insert(data)
      .select()
      .single()

    if (error) throw error

    return { success: true, run }
  } catch (error) {
    console.error('Error creating discovery run:', error)

    // Fallback to localStorage
    const localRun = {
      ...data,
      id: `local_run_${Date.now()}`,
      created_at: new Date().toISOString(),
    }

    const storageKey = `map_discovery_runs_${userId}`
    const existing = JSON.parse(localStorage.getItem(storageKey) || '[]')
    existing.push(localRun)
    localStorage.setItem(storageKey, JSON.stringify(existing))

    return { success: true, run: localRun, local: true }
  }
}

/**
 * Update discovery run status
 */
export async function updateDiscoveryRun(runId, updates) {
  try {
    const { data, error } = await supabase
      .from('map_discovery_runs')
      .update(updates)
      .eq('id', runId)
      .select()
      .single()

    if (error) throw error

    return { success: true, run: data }
  } catch (error) {
    console.error('Error updating discovery run:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Main Auto Discovery Flow
 * This is the main orchestrator that runs the full automation
 */
export async function runAutoDiscovery(userId, settings, callbacks = {}) {
  const {
    onProgress,
    onBusinessFound,
    onBusinessAnalyzed,
    onPitchGenerated,
    onError,
    onComplete,
  } = callbacks

  const mergedSettings = { ...DEFAULT_SETTINGS, ...settings }
  let isPaused = false
  let isStopped = false

  // Control functions
  const pause = () => { isPaused = true }
  const resume = () => { isPaused = false }
  const stop = () => { isStopped = true }

  // Create discovery run
  const runResult = await createDiscoveryRun(userId, mergedSettings)
  if (!runResult.success) {
    onError?.({ phase: 'init', error: runResult.error })
    return { success: false, error: runResult.error }
  }

  const runId = runResult.run.id
  const results = {
    runId,
    businessesFound: 0,
    businessesAnalyzed: 0,
    businessesQualified: 0,
    pitchesGenerated: 0,
    errors: [],
  }

  try {
    // ==========================================
    // STEP 1: SEARCH BUSINESSES
    // ==========================================
    onProgress?.({ phase: 'searching', progress: 0, message: 'Searching for businesses...' })

    let allBusinesses = []

    for (const category of mergedSettings.categories) {
      if (isStopped) break
      while (isPaused) await sleep(1000)

      const searchResult = await searchBusinesses(
        mergedSettings.locationString,
        category,
        {
          radiusKm: mergedSettings.radiusKm,
          limit: 100,
          providers: mergedSettings.providers,
          requireEmail: mergedSettings.requireEmail || false,
          requirePhone: mergedSettings.requirePhone || false,
        }
      )

      if (searchResult.success) {
        allBusinesses = [...allBusinesses, ...searchResult.businesses]
        onProgress?.({
          phase: 'searching',
          progress: 50,
          message: `Found ${allBusinesses.length} businesses...`,
        })
      }
    }

    results.businessesFound = allBusinesses.length

    if (allBusinesses.length === 0) {
      throw new Error('No businesses found in this location')
    }

    await updateDiscoveryRun(runId, {
      status: DISCOVERY_STATUS.ANALYZING,
      businesses_found: allBusinesses.length,
    })

    // ==========================================
    // STEP 2: ANALYZE EACH BUSINESS
    // ==========================================
    onProgress?.({ phase: 'analyzing', progress: 0, message: 'Analyzing businesses...' })

    const analyzedBusinesses = []

    for (let i = 0; i < allBusinesses.length; i++) {
      if (isStopped) break
      while (isPaused) await sleep(1000)

      const business = allBusinesses[i]

      // Quick filter - skip if no name
      if (!business.business_name) continue

      // Analyze
      const analysisResult = await analyzeBusiness(business)

      if (analysisResult.success) {
        const analysis = analysisResult.analysis

        // Save to database
        await saveDiscoveredBusiness(userId, runId, business, analysis)

        // Check if qualified
        if (analysis.opportunity_score >= mergedSettings.minOpportunityScore) {
          analyzedBusinesses.push({ business, analysis })
          results.businessesQualified++
        }

        results.businessesAnalyzed++
        onBusinessAnalyzed?.({ business, analysis, index: i, total: allBusinesses.length })
      }

      onProgress?.({
        phase: 'analyzing',
        progress: Math.round((i / allBusinesses.length) * 100),
        message: `Analyzed ${i + 1} of ${allBusinesses.length}...`,
      })

      // Small delay to avoid rate limiting
      await sleep(500)
    }

    await updateDiscoveryRun(runId, {
      status: DISCOVERY_STATUS.GENERATING,
      businesses_analyzed: results.businessesAnalyzed,
      businesses_qualified: results.businessesQualified,
    })

    // ==========================================
    // STEP 3: GENERATE PITCHES
    // ==========================================
    if (mergedSettings.autoGeneratePitch && analyzedBusinesses.length > 0) {
      onProgress?.({ phase: 'generating', progress: 0, message: 'Generating pitches...' })

      for (let i = 0; i < analyzedBusinesses.length; i++) {
        if (isStopped) break
        while (isPaused) await sleep(1000)

        const { business, analysis } = analyzedBusinesses[i]

        const pitchResult = await generatePitch(business, analysis)

        if (pitchResult.success) {
          results.pitchesGenerated++
          onPitchGenerated?.({ business, analysis, pitch: pitchResult.pitch })
        }

        onProgress?.({
          phase: 'generating',
          progress: Math.round((i / analyzedBusinesses.length) * 100),
          message: `Generated ${i + 1} of ${analyzedBusinesses.length} pitches...`,
        })

        // Delay between generations
        await sleep(1000)
      }
    }

    // ==========================================
    // COMPLETE
    // ==========================================
    await updateDiscoveryRun(runId, {
      status: DISCOVERY_STATUS.COMPLETED,
      completed_at: new Date().toISOString(),
      pitches_generated: results.pitchesGenerated,
    })

    onProgress?.({ phase: 'completed', progress: 100, message: 'Discovery completed!' })
    onComplete?.(results)

    return {
      success: true,
      results,
      control: { pause, resume, stop },
    }

  } catch (error) {
    console.error('Auto discovery error:', error)

    await updateDiscoveryRun(runId, {
      status: DISCOVERY_STATUS.FAILED,
      error_message: error.message,
    })

    onError?.({ phase: 'unknown', error: error.message })

    return {
      success: false,
      error: error.message,
      results,
    }
  }
}

/**
 * Sleep utility
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Get discovery history for a user
 */
export async function getDiscoveryHistory(userId) {
  try {
    const { data, error } = await supabase
      .from('map_discovery_runs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw error

    return { success: true, runs: data }
  } catch (error) {
    // Fallback to localStorage
    const storageKey = `map_discovery_runs_${userId}`
    const runs = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return { success: true, runs, local: true }
  }
}

/**
 * Get discovered businesses for a user
 */
export async function getDiscoveredBusinesses(userId, filters = {}) {
  const { status, minScore, category, limit = 100 } = filters

  try {
    let query = supabase
      .from('map_discovered_businesses')
      .select('*')
      .eq('user_id', userId)
      .order('opportunity_score', { ascending: false })
      .limit(limit)

    if (status) query = query.eq('status', status)
    if (minScore) query = query.gte('opportunity_score', minScore)
    if (category) query = query.eq('category', category)

    const { data, error } = await query

    if (error) throw error

    return { success: true, businesses: data }
  } catch (error) {
    // Fallback to localStorage
    const storageKey = `map_discoveries_${userId}`
    let businesses = JSON.parse(localStorage.getItem(storageKey) || '[]')

    // Apply filters
    if (status) businesses = businesses.filter(b => b.status === status)
    if (minScore) businesses = businesses.filter(b => b.opportunity_score >= minScore)
    if (category) businesses = businesses.filter(b => b.category === category)

    // Sort by score
    businesses.sort((a, b) => (b.opportunity_score || 0) - (a.opportunity_score || 0))

    return { success: true, businesses: businesses.slice(0, limit), local: true }
  }
}

export default {
  runAutoDiscovery,
  analyzeBusiness,
  generatePitch,
  calculateOpportunityScore,
  calculateSuggestedBudget,
  saveDiscoveredBusiness,
  createDiscoveryRun,
  updateDiscoveryRun,
  getDiscoveryHistory,
  getDiscoveredBusinesses,
  DISCOVERY_STATUS,
  BUSINESS_STATUS,
  DEFAULT_SETTINGS,
}
