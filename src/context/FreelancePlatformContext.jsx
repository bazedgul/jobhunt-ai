/**
 * Freelance Platform Agent Context
 * Manages job scraping, proposals, and auto-submit for freelance platforms
 * Supports: Upwork, Fiverr, FlexJobs, Remotely, and 12+ more platforms
 * ADMIN ONLY feature
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

const FreelancePlatformContext = createContext({})

export const useFreelancePlatform = () => {
  const context = useContext(FreelancePlatformContext)
  if (!context) {
    throw new Error('useFreelancePlatform must be used within a FreelancePlatformProvider')
  }
  return context
}

// =====================================================
// CONSTANTS
// =====================================================

// Score categories for jobs
export const JOB_SCORE_CATEGORIES = [
  { id: 'poor', label: 'Poor Fit', min: 0, max: 30, color: 'red', icon: '❌' },
  { id: 'fair', label: 'Fair', min: 31, max: 50, color: 'yellow', icon: '⚡' },
  { id: 'good', label: 'Good', min: 51, max: 70, color: 'blue', icon: '👍' },
  { id: 'great', label: 'Great', min: 71, max: 85, color: 'green', icon: '🎯' },
  { id: 'excellent', label: 'Excellent', min: 86, max: 100, color: 'emerald', icon: '🔥' },
]

// Job statuses
export const JOB_STATUSES = [
  { id: 'new', label: 'New', color: 'gray', icon: '🆕' },
  { id: 'analyzed', label: 'Analyzed', color: 'blue', icon: '🔍' },
  { id: 'qualified', label: 'Qualified', color: 'green', icon: '✅' },
  { id: 'disqualified', label: 'Disqualified', color: 'red', icon: '❌' },
  { id: 'queued', label: 'In Queue', color: 'yellow', icon: '⏳' },
  { id: 'proposed', label: 'Proposed', color: 'purple', icon: '📨' },
  { id: 'viewed', label: 'Viewed', color: 'cyan', icon: '👀' },
  { id: 'responded', label: 'Responded', color: 'blue', icon: '💬' },
  { id: 'interviewing', label: 'Interviewing', color: 'orange', icon: '🎙️' },
  { id: 'won', label: 'Won', color: 'green', icon: '🏆' },
  { id: 'lost', label: 'Lost', color: 'red', icon: '😢' },
  { id: 'expired', label: 'Expired', color: 'gray', icon: '⌛' },
  { id: 'skipped', label: 'Skipped', color: 'gray', icon: '⏭️' },
]

// Proposal statuses
export const PROPOSAL_STATUSES = [
  { id: 'draft', label: 'Draft', color: 'gray' },
  { id: 'pending_review', label: 'Pending Review', color: 'yellow' },
  { id: 'approved', label: 'Approved', color: 'green' },
  { id: 'queued', label: 'Queued', color: 'blue' },
  { id: 'submitting', label: 'Submitting', color: 'purple' },
  { id: 'submitted', label: 'Submitted', color: 'cyan' },
  { id: 'failed', label: 'Failed', color: 'red' },
  { id: 'viewed', label: 'Viewed', color: 'blue' },
  { id: 'responded', label: 'Responded', color: 'green' },
  { id: 'interviewing', label: 'Interviewing', color: 'orange' },
  { id: 'won', label: 'Won', color: 'green' },
  { id: 'lost', label: 'Lost', color: 'red' },
]

// Experience levels
export const EXPERIENCE_LEVELS = [
  { id: 'entry', label: 'Entry Level', icon: '🌱' },
  { id: 'intermediate', label: 'Intermediate', icon: '📈' },
  { id: 'expert', label: 'Expert', icon: '🏆' },
]

// Budget types
export const BUDGET_TYPES = [
  { id: 'fixed', label: 'Fixed Price' },
  { id: 'hourly', label: 'Hourly' },
]

// Project durations
export const PROJECT_DURATIONS = [
  { id: 'short', label: 'Less than 1 month' },
  { id: 'medium', label: '1-3 months' },
  { id: 'long', label: '3-6 months' },
  { id: 'extended', label: '6+ months' },
]

// Default platforms (used when database is not set up)
// Platform Types:
// - freelance: Projects/Clients (Upwork, Freelancer, Fiverr, Guru, PeoplePerHour, 99designs, Toptal, Contra)
// - job_board: Remote Jobs (WeWorkRemotely, RemoteOK, Remote.co, Working Nomads, FlexJobs, SimplyHired, LinkedIn, Arc.dev)
const DEFAULT_PLATFORMS = [
  // FREELANCE MARKETPLACES - Projects & Clients
  { id: '1', name: 'upwork', display_name: 'Upwork', type: 'freelance', category: 'Projects', base_url: 'https://www.upwork.com', api_available: true, scraper_available: true, color: '#14a800', daily_limit: 20, is_active: true },
  { id: '2', name: 'freelancer', display_name: 'Freelancer.com', type: 'freelance', category: 'Projects', base_url: 'https://www.freelancer.com', api_available: true, scraper_available: true, color: '#0e76a8', daily_limit: 50, is_active: true },
  { id: '4', name: 'fiverr', display_name: 'Fiverr', type: 'freelance', category: 'Gigs', base_url: 'https://www.fiverr.com', api_available: false, scraper_available: true, color: '#1dbf73', daily_limit: 10, is_active: true },
  { id: '10', name: 'toptal', display_name: 'Toptal', type: 'freelance', category: 'Projects', base_url: 'https://www.toptal.com', api_available: false, scraper_available: true, color: '#204ecf', daily_limit: 20, is_active: true },
  { id: '11', name: 'guru', display_name: 'Guru', type: 'freelance', category: 'Projects', base_url: 'https://www.guru.com', api_available: false, scraper_available: true, color: '#4285f4', daily_limit: 30, is_active: true },
  { id: '12', name: 'peopleperhour', display_name: 'PeoplePerHour', type: 'freelance', category: 'Projects', base_url: 'https://www.peopleperhour.com', api_available: false, scraper_available: true, color: '#00bcd4', daily_limit: 15, is_active: true },
  { id: '13', name: '99designs', display_name: '99designs', type: 'freelance', category: 'Contests', base_url: 'https://99designs.com', api_available: false, scraper_available: true, color: '#ff5722', daily_limit: 20, is_active: true },
  { id: '14', name: 'contra', display_name: 'Contra', type: 'freelance', category: 'Projects', base_url: 'https://contra.com', api_available: false, scraper_available: true, color: '#000000', daily_limit: 30, is_active: true },

  // JOB BOARDS - Remote Jobs
  { id: '7', name: 'weworkremotely', display_name: 'We Work Remotely', type: 'job_board', category: 'Jobs', base_url: 'https://weworkremotely.com', api_available: false, scraper_available: true, color: '#3b82f6', daily_limit: 50, is_active: true },
  { id: '3', name: 'remoteok', display_name: 'RemoteOK', type: 'job_board', category: 'Jobs', base_url: 'https://remoteok.com', api_available: true, scraper_available: false, color: '#ff6347', daily_limit: 100, is_active: true },
  { id: '6', name: 'remoteco', display_name: 'Remote.co', type: 'job_board', category: 'Jobs', base_url: 'https://remote.co', api_available: false, scraper_available: true, color: '#4a90d9', daily_limit: 50, is_active: true },
  { id: '8', name: 'workingnomads', display_name: 'Working Nomads', type: 'job_board', category: 'Jobs', base_url: 'https://www.workingnomads.com', api_available: false, scraper_available: true, color: '#ff9800', daily_limit: 50, is_active: true },
  { id: '5', name: 'flexjobs', display_name: 'FlexJobs', type: 'job_board', category: 'Jobs', base_url: 'https://www.flexjobs.com', api_available: false, scraper_available: true, color: '#00a650', daily_limit: 30, is_active: true },
  { id: '9', name: 'simplyhired', display_name: 'SimplyHired', type: 'job_board', category: 'Jobs', base_url: 'https://www.simplyhired.com', api_available: false, scraper_available: true, color: '#5c2d91', daily_limit: 50, is_active: true },
  { id: '16', name: 'linkedin', display_name: 'LinkedIn Jobs', type: 'job_board', category: 'Jobs', base_url: 'https://www.linkedin.com/jobs', api_available: false, scraper_available: true, color: '#0077b5', daily_limit: 25, is_active: true },
  { id: '15', name: 'arcdev', display_name: 'Arc.dev', type: 'job_board', category: 'Jobs', base_url: 'https://arc.dev', api_available: false, scraper_available: true, color: '#7c3aed', daily_limit: 30, is_active: true },
]

// =====================================================
// PROVIDER COMPONENT
// =====================================================

export const FreelancePlatformProvider = ({ children }) => {
  const { user, isSuperAdmin } = useAuth()

  // =====================================================
  // STATE
  // =====================================================

  // Platforms
  const [platforms, setPlatforms] = useState([])
  const [connectedPlatforms, setConnectedPlatforms] = useState([])

  // User Profile
  const [profile, setProfile] = useState(null)

  // Jobs
  const [jobs, setJobs] = useState([])
  const [extensionJobs, setExtensionJobs] = useState([]) // Jobs from extension
  const [jobFilters, setJobFilters] = useState({
    platform: 'all',
    status: 'all',
    scoreMin: 0,
    search: '',
    postedWithin: 7, // days
  })

  // Proposals
  const [proposals, setProposals] = useState([])
  const [proposalQueue, setProposalQueue] = useState([])

  // Templates
  const [templates, setTemplates] = useState([])

  // Stats
  const [stats, setStats] = useState({
    jobsFound: 0,
    jobsQualified: 0,
    proposalsSent: 0,
    responses: 0,
    interviews: 0,
    won: 0,
    revenue: 0,
    responseRate: 0,
    winRate: 0,
  })

  // Daily Stats
  const [dailyStats, setDailyStats] = useState(null)

  // Scraper Status
  const [scraperStatus, setScraperStatus] = useState({})
  const [lastScraperRun, setLastScraperRun] = useState({})

  // Loading States
  const [isLoading, setIsLoading] = useState(true)
  const [isScraping, setIsScraping] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)

  // =====================================================
  // LOAD DATA ON MOUNT
  // =====================================================

  useEffect(() => {
    if (user && isSuperAdmin) {
      loadInitialData()
    }
  }, [user, isSuperAdmin])

  const loadInitialData = async () => {
    setIsLoading(true)
    try {
      await Promise.all([
        loadPlatforms(),
        loadProfile(),
        loadJobs(),
        loadExtensionJobs(),
        loadProposals(),
        loadTemplates(),
        loadDailyStats(),
      ])
    } catch (error) {
      console.error('Error loading initial data:', error)
      toast.error('Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }

  // =====================================================
  // PLATFORMS
  // =====================================================

  const loadPlatforms = async () => {
    try {
      // Try to load from database
      if (supabase) {
        const { data: allPlatforms, error: platformsError } = await supabase
          .from('freelance_platforms')
          .select('*')
          .eq('is_active', true)
          .order('name')

        if (!platformsError && allPlatforms?.length > 0) {
          setPlatforms(allPlatforms)
        } else {
          // Use default platforms if table doesn't exist or is empty
          console.log('Using default platforms')
          setPlatforms(DEFAULT_PLATFORMS)
        }

        // Load user's connected platforms
        if (user) {
          const { data: credentials, error: credError } = await supabase
            .from('user_platform_credentials')
            .select('*, platform:freelance_platforms(*)')
            .eq('user_id', user.id)
            .eq('is_connected', true)

          if (!credError) {
            setConnectedPlatforms(credentials || [])
          }
        }
      } else {
        // No Supabase, use default platforms
        setPlatforms(DEFAULT_PLATFORMS)
      }
    } catch (error) {
      console.error('Error loading platforms:', error)
      // Fallback to default platforms
      setPlatforms(DEFAULT_PLATFORMS)
    }
  }

  const connectPlatform = async (platformId, credentials) => {
    try {
      const { data, error } = await supabase
        .from('user_platform_credentials')
        .upsert({
          user_id: user.id,
          platform_id: platformId,
          ...credentials,
          is_connected: true,
          last_verified_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,platform_id'
        })
        .select('*, platform:freelance_platforms(*)')
        .single()

      if (error) throw error

      setConnectedPlatforms(prev => {
        const filtered = prev.filter(p => p.platform_id !== platformId)
        return [...filtered, data]
      })

      toast.success('Platform connected successfully!')
      return { success: true, data }
    } catch (error) {
      console.error('Error connecting platform:', error)
      toast.error('Failed to connect platform')
      return { success: false, error }
    }
  }

  const disconnectPlatform = async (platformId) => {
    try {
      const { error } = await supabase
        .from('user_platform_credentials')
        .update({ is_connected: false })
        .eq('user_id', user.id)
        .eq('platform_id', platformId)

      if (error) throw error

      setConnectedPlatforms(prev => prev.filter(p => p.platform_id !== platformId))
      toast.success('Platform disconnected')
      return { success: true }
    } catch (error) {
      console.error('Error disconnecting platform:', error)
      toast.error('Failed to disconnect platform')
      return { success: false, error }
    }
  }

  // =====================================================
  // USER PROFILE
  // =====================================================

  const loadProfile = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('user_freelance_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      setProfile(data)
    } catch (error) {
      console.error('Database profile load failed, checking localStorage:', error)

      // Fallback to localStorage
      const storageKey = `freelanceProfile_${user.id}`
      const localProfile = localStorage.getItem(storageKey)
      if (localProfile) {
        setProfile(JSON.parse(localProfile))
      }
    }
  }

  const updateProfile = async (updates) => {
    try {
      const { data, error } = await supabase
        .from('user_freelance_profiles')
        .upsert({
          user_id: user.id,
          ...updates,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id'
        })
        .select()
        .single()

      if (error) throw error

      setProfile(data)
      return { success: true, data }
    } catch (error) {
      console.error('Database profile update failed, saving locally:', error)

      // Fallback to localStorage
      try {
        const localProfile = {
          user_id: user?.id,
          ...profile,
          ...updates,
          updated_at: new Date().toISOString(),
        }

        const storageKey = `freelanceProfile_${user?.id || 'guest'}`
        localStorage.setItem(storageKey, JSON.stringify(localProfile))

        setProfile(localProfile)
        return { success: true, data: localProfile, isLocal: true }
      } catch (localError) {
        console.error('Local profile save failed:', localError)
        return { success: false, error: localError }
      }
    }
  }

  // =====================================================
  // JOBS
  // =====================================================

  const loadJobs = async () => {
    if (!user) return

    try {
      let query = supabase
        .from('freelance_jobs')
        .select('*, platform:freelance_platforms(name, display_name, color)')
        .eq('user_id', user.id)
        .order('scraped_at', { ascending: false })
        .limit(500)

      const { data, error } = await query

      if (error) throw error

      // Also load local jobs
      const localStorageKey = `localJobs_${user.id}`
      const localJobs = JSON.parse(localStorage.getItem(localStorageKey) || '[]')

      // Merge without duplicates (use URL as primary key, then id)
      const dbUrls = new Set((data || []).map(j => j.url).filter(Boolean))
      const dbIds = new Set((data || []).map(j => j.id))

      const uniqueLocalJobs = localJobs.filter(j => {
        if (j.url && dbUrls.has(j.url)) return false
        if (dbIds.has(j.id)) return false
        return true
      })

      const allJobs = [...(data || []), ...uniqueLocalJobs]
      setJobs(allJobs)
      calculateStats(allJobs)
    } catch (error) {
      console.error('Database error, loading local jobs only:', error)

      // Fallback to local storage only
      const localStorageKey = `localJobs_${user.id}`
      const localJobs = JSON.parse(localStorage.getItem(localStorageKey) || '[]')
      setJobs(localJobs)
      calculateStats(localJobs)
    }
  }

  // Load jobs saved from browser extension
  const loadExtensionJobs = async () => {
    if (!user) return

    const UNIVERSAL_KEY = 'jobHuntAI_savedJobs'

    const checkAndLoadJobs = () => {
      try {
        const stored = localStorage.getItem(UNIVERSAL_KEY)
        if (stored) {
          const parsedJobs = JSON.parse(stored)
          if (parsedJobs.length > 0) {
            setExtensionJobs(parsedJobs)
            console.log(`[Dashboard] Loaded ${parsedJobs.length} jobs from localStorage`)
            return true
          }
        }
      } catch (e) {
        console.error('[Dashboard] Error parsing jobs:', e)
      }
      return false
    }

    // Initial check
    checkAndLoadJobs()

    // Listen for messages from extension
    const handleMessage = (event) => {
      if (event.data?.type === 'EXTENSION_JOBS_SYNC') {
        const jobs = event.data.jobs || []
        console.log(`[Dashboard] Received ${jobs.length} jobs from extension`)
        setExtensionJobs(jobs)
        localStorage.setItem(UNIVERSAL_KEY, JSON.stringify(jobs))
      }
    }

    window.addEventListener('message', handleMessage)

    // Request sync from extension
    window.postMessage({ type: 'REQUEST_EXTENSION_JOBS' }, '*')

    // Poll localStorage every 2 seconds for extension updates
    const pollInterval = setInterval(() => {
      const stored = localStorage.getItem(UNIVERSAL_KEY)
      if (stored) {
        try {
          const parsedJobs = JSON.parse(stored)
          setExtensionJobs(prev => {
            if (JSON.stringify(prev) !== JSON.stringify(parsedJobs)) {
              console.log(`[Dashboard] Poll found ${parsedJobs.length} jobs`)
              return parsedJobs
            }
            return prev
          })
        } catch (e) {}
      }
    }, 2000)

    // Cleanup after 30 seconds
    setTimeout(() => clearInterval(pollInterval), 30000)
  }

  // Sync extension jobs to Supabase (or local storage as fallback)
  const syncExtensionJobsToDatabase = async () => {
    if (!user || extensionJobs.length === 0) {
      toast.error('No jobs to sync')
      return { success: false }
    }

    // Copy jobs to avoid mutation issues
    const jobsToSync = [...extensionJobs]
    const totalCount = jobsToSync.length

    try {
      // Create unique IDs based on URL (most reliable unique identifier)
      const jobsToInsert = jobsToSync.map((job, index) => {
        const uniqueId = job.url
          ? `url_${Buffer.from(job.url).toString('base64').substring(0, 50)}`
          : job.id || `ext_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`

        return {
          user_id: user.id,
          platform_id: getPlatformIdByName(job.source),
          platform_job_id: uniqueId,
          title: job.title || 'Untitled',
          description: job.description || '',
          url: job.url || '',
          client_name: job.company || job.client || '',
          budget_min: job.budget?.min || job.salary_min || 0,
          budget_max: job.budget?.max || job.salary_max || 0,
          budget_type: job.budget?.type || job.job_type || 'fixed',
          skills_required: job.skills_required || job.skills || [],
          posted_at: job.savedAt || job.created_at || new Date().toISOString(),
          scraped_at: new Date().toISOString(),
          status: 'new',
          composite_score: job.match_score || 50,
          source: job.source || 'unknown',
        }
      })

      // Try database first
      const { data, error } = await supabase
        .from('freelance_jobs')
        .upsert(jobsToInsert, {
          onConflict: 'user_id,platform_job_id',
          ignoreDuplicates: false, // Update if exists
        })
        .select()

      if (error) throw error

      // Clear extension jobs AFTER successful database sync
      setExtensionJobs([])
      localStorage.removeItem('jobHuntAI_savedJobs')
      try { window.postMessage({ type: 'CLEAR_EXTENSION_JOBS' }, '*') } catch (e) {}

      // Reload jobs from database
      await loadJobs()

      toast.success(`✅ Synced ${totalCount} jobs to database!`)
      return { success: true, count: totalCount }
    } catch (error) {
      console.error('Database sync failed, saving locally:', error)

      // Fallback: Save to local jobs array with DEDUPLICATION
      try {
        // Get existing jobs for deduplication
        const storageKey = `localJobs_${user.id}`
        const existingLocal = JSON.parse(localStorage.getItem(storageKey) || '[]')

        // Create sets of existing URLs and titles for deduplication
        const existingUrls = new Set([
          ...jobs.map(j => j.url).filter(Boolean),
          ...existingLocal.map(j => j.url).filter(Boolean),
        ])
        const existingTitles = new Set([
          ...jobs.map(j => `${j.source || j.platform?.name}_${j.title}`),
          ...existingLocal.map(j => `${j.source || j.platform?.name}_${j.title}`),
        ])

        // Filter out duplicates
        const newJobs = jobsToSync.filter(job => {
          if (job.url && existingUrls.has(job.url)) return false
          if (existingTitles.has(`${job.source}_${job.title}`)) return false
          return true
        })

        if (newJobs.length === 0) {
          toast.info(`All ${totalCount} jobs already exist locally`)
          setExtensionJobs([])
          localStorage.removeItem('jobHuntAI_savedJobs')
          return { success: true, count: 0, isLocal: true, skipped: totalCount }
        }

        // Convert to local job format
        const localJobs = newJobs.map((job, index) => ({
          id: job.id || `local_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`,
          ...job,
          platform: { display_name: job.source, color: getPlatformColor(job.source) },
          composite_score: job.match_score || 50,
          status: 'new',
          isLocal: true,
        }))

        // Save to localStorage (prepend new jobs)
        localStorage.setItem(storageKey, JSON.stringify([...localJobs, ...existingLocal]))

        // Update state
        setJobs(prev => [...localJobs, ...prev])

        // Clear extension jobs
        setExtensionJobs([])
        localStorage.removeItem('jobHuntAI_savedJobs')
        try { window.postMessage({ type: 'CLEAR_EXTENSION_JOBS' }, '*') } catch (e) {}

        const skipped = totalCount - newJobs.length
        const msg = skipped > 0
          ? `💾 Saved ${newJobs.length} new jobs locally! (${skipped} duplicates skipped)`
          : `💾 Saved ${newJobs.length} jobs locally!`
        toast.success(msg)
        return { success: true, count: newJobs.length, isLocal: true, skipped }
      } catch (localError) {
        console.error('Local save failed:', localError)
        toast.error('Failed to sync jobs')
        return { success: false, error: localError }
      }
    }
  }

  // Helper function for platform colors
  const getPlatformColor = (source) => {
    const colors = {
      upwork: '#14a800', freelancer: '#0e76a8', fiverr: '#1dbf73',
      remoteok: '#ff6347', weworkremotely: '#3b82f6', toptal: '#204ecf',
      linkedin: '#0077b5', guru: '#4285f4', peopleperhour: '#00bcd4',
    }
    return colors[source?.toLowerCase()] || '#6366f1'
  }

  // Get platform ID by name
  const getPlatformIdByName = (name) => {
    if (!name) return null
    const normalizedName = name.toLowerCase().replace(/[^a-z0-9]/g, '')
    const platform = platforms.find(p =>
      p.name.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedName ||
      p.display_name.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedName
    )
    return platform?.id || null
  }

  // Import jobs from extension storage (called manually)
  const importExtensionJobs = async () => {
    if (!user) return

    const UNIVERSAL_KEY = 'jobHuntAI_savedJobs'

    try {
      // Request sync from extension via postMessage first
      window.postMessage({ type: 'REQUEST_EXTENSION_JOBS' }, '*')

      // Try calling extension sync function if available
      if (window.__jobHuntExtension?.syncJobs) {
        console.log('[Dashboard] Calling extension sync function')
        await window.__jobHuntExtension.syncJobs()
      }

      // Wait for sync to complete
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Check localStorage with universal key
      const stored = localStorage.getItem(UNIVERSAL_KEY)
      if (stored) {
        const parsedJobs = JSON.parse(stored)
        if (parsedJobs.length > 0) {
          setExtensionJobs(parsedJobs)
          toast.success(`Found ${parsedJobs.length} jobs from extension!`)
          return
        }
      }

      toast('No extension jobs found. Save jobs from freelance platforms first.', { icon: 'ℹ️' })

    } catch (error) {
      console.error('Error importing extension jobs:', error)
      toast.error('Error loading extension jobs')
    }
  }

  const calculateStats = (jobsData) => {
    const proposalsData = proposals || []

    const stats = {
      jobsFound: jobsData.length,
      jobsQualified: jobsData.filter(j => j.status === 'qualified' || j.composite_score >= 70).length,
      proposalsSent: proposalsData.filter(p => p.status === 'submitted').length,
      responses: proposalsData.filter(p => ['responded', 'interviewing', 'won', 'lost'].includes(p.status)).length,
      interviews: proposalsData.filter(p => p.status === 'interviewing').length,
      won: proposalsData.filter(p => p.status === 'won').length,
      revenue: proposalsData.filter(p => p.status === 'won').reduce((sum, p) => sum + (p.contract_value || 0), 0),
    }

    stats.responseRate = stats.proposalsSent > 0
      ? Math.round((stats.responses / stats.proposalsSent) * 100)
      : 0

    stats.winRate = stats.proposalsSent > 0
      ? Math.round((stats.won / stats.proposalsSent) * 100)
      : 0

    setStats(stats)
  }

  const updateJobStatus = async (jobId, status, reason = null) => {
    try {
      const updates = {
        status,
        updated_at: new Date().toISOString(),
      }

      if (status === 'skipped') updates.skip_reason = reason
      if (status === 'disqualified') updates.disqualify_reason = reason
      if (status === 'analyzed') updates.analyzed_at = new Date().toISOString()

      const { data, error } = await supabase
        .from('freelance_jobs')
        .update(updates)
        .eq('id', jobId)
        .select()
        .single()

      if (error) throw error

      setJobs(prev => prev.map(j => j.id === jobId ? data : j))
      return { success: true, data }
    } catch (error) {
      console.error('Error updating job:', error)
      return { success: false, error }
    }
  }

  const skipJob = async (jobId, reason) => {
    return updateJobStatus(jobId, 'skipped', reason)
  }

  const getFilteredJobs = useCallback(() => {
    return jobs.filter(job => {
      // Platform filter
      if (jobFilters.platform !== 'all' && job.platform_id !== jobFilters.platform) {
        return false
      }

      // Status filter
      if (jobFilters.status !== 'all' && job.status !== jobFilters.status) {
        return false
      }

      // Score filter
      if (job.composite_score < jobFilters.scoreMin) {
        return false
      }

      // Search filter
      if (jobFilters.search) {
        const searchLower = jobFilters.search.toLowerCase()
        const matchesTitle = job.title?.toLowerCase().includes(searchLower)
        const matchesDesc = job.description?.toLowerCase().includes(searchLower)
        const matchesSkills = job.skills_required?.some(s =>
          s.toLowerCase().includes(searchLower)
        )
        if (!matchesTitle && !matchesDesc && !matchesSkills) {
          return false
        }
      }

      // Posted within filter
      if (jobFilters.postedWithin && job.posted_at) {
        const postedDate = new Date(job.posted_at)
        const daysAgo = Math.floor((Date.now() - postedDate) / (1000 * 60 * 60 * 24))
        if (daysAgo > jobFilters.postedWithin) {
          return false
        }
      }

      return true
    })
  }, [jobs, jobFilters])

  // =====================================================
  // PROPOSALS
  // =====================================================

  const loadProposals = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('freelance_proposals')
        .select('*, job:freelance_jobs(title, url, platform:freelance_platforms(name, display_name))')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(200)

      if (error) throw error

      // Also load local proposals and enrich with job data
      const localStorageKey = `proposals_${user.id}`
      const localProposals = JSON.parse(localStorage.getItem(localStorageKey) || '[]')

      // Enrich local proposals with job data if missing
      const enrichedLocalProposals = localProposals.map(p => {
        if (p.job) return p // Already has job data
        const jobData = jobs.find(j => j.id === p.job_id) ||
          extensionJobs.find(j => j.id === p.job_id)
        return {
          ...p,
          job: jobData ? {
            id: jobData.id,
            title: jobData.title,
            url: jobData.url,
            source: jobData.source,
            company: jobData.company,
            platform: jobData.platform || { display_name: jobData.source || 'Unknown', color: '#6b7280' },
          } : { title: 'Unknown Job', platform: { display_name: 'Unknown', color: '#6b7280' } },
        }
      })

      const allProposals = [...(data || []), ...enrichedLocalProposals]
      setProposals(allProposals)

      // Set proposal queue (pending review)
      setProposalQueue(allProposals.filter(p =>
        ['draft', 'pending_review', 'approved', 'queued'].includes(p.status)
      ))
    } catch (error) {
      console.error('Database error, loading local proposals:', error)

      // Fallback to local storage only
      const localStorageKey = `proposals_${user.id}`
      const localProposals = JSON.parse(localStorage.getItem(localStorageKey) || '[]')

      // Enrich with job data
      const enrichedLocalProposals = localProposals.map(p => {
        if (p.job) return p
        const jobData = jobs.find(j => j.id === p.job_id) ||
          extensionJobs.find(j => j.id === p.job_id)
        return {
          ...p,
          job: jobData ? {
            id: jobData.id,
            title: jobData.title,
            url: jobData.url,
            source: jobData.source,
            company: jobData.company,
            platform: jobData.platform || { display_name: jobData.source || 'Unknown', color: '#6b7280' },
          } : { title: 'Unknown Job', platform: { display_name: 'Unknown', color: '#6b7280' } },
        }
      })

      setProposals(enrichedLocalProposals)
      setProposalQueue(enrichedLocalProposals.filter(p =>
        ['draft', 'pending_review', 'approved', 'queued'].includes(p.status)
      ))
    }
  }

  const createProposal = async (proposalData) => {
    try {
      const jobId = proposalData.job_id
      const proposalStatus = proposalData.status || (profile?.require_review ? 'pending_review' : 'queued')

      // Try database first
      const { data, error } = await supabase
        .from('freelance_proposals')
        .insert({
          user_id: user.id,
          ...proposalData,
          status: proposalStatus,
        })
        .select()
        .single()

      if (error) throw error

      setProposals(prev => [data, ...prev])
      if (proposalData.status !== 'draft') {
        await updateJobStatus(jobId, 'queued')
      }

      toast.success('Proposal created!')
      return { success: true, data }
    } catch (error) {
      console.error('Database error, using local storage:', error)

      // Fallback to localStorage
      try {
        // Find job data from jobs or extensionJobs
        const jobData = proposalData.job ||
          jobs.find(j => j.id === proposalData.job_id) ||
          extensionJobs.find(j => j.id === proposalData.job_id)

        const localProposal = {
          id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          user_id: user?.id,
          job_id: proposalData.job_id,
          cover_letter: proposalData.cover_letter,
          proposed_rate: proposalData.proposed_rate,
          rate_type: proposalData.rate_type || 'fixed',
          status: proposalData.status || 'pending_review',
          ai_generated: proposalData.ai_generated || false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          isLocal: true,
          // Attach job data for display
          job: jobData ? {
            id: jobData.id,
            title: jobData.title,
            url: jobData.url,
            source: jobData.source,
            company: jobData.company,
            platform: jobData.platform || { display_name: jobData.source || 'Unknown', color: '#6b7280' },
          } : null,
        }

        const storageKey = `proposals_${user?.id || 'guest'}`
        const existing = JSON.parse(localStorage.getItem(storageKey) || '[]')
        existing.unshift(localProposal)
        localStorage.setItem(storageKey, JSON.stringify(existing))

        setProposals(prev => [localProposal, ...prev])
        toast.success('Proposal saved locally!')
        return { success: true, data: localProposal }
      } catch (localError) {
        console.error('Local save error:', localError)
        toast.error('Failed to create proposal')
        return { success: false, error: localError }
      }
    }
  }

  const saveProposal = async (proposalData) => {
    try {
      // Try database first
      const { data, error } = await supabase
        .from('freelance_proposals')
        .insert({
          user_id: user.id,
          ...proposalData,
          status: 'draft',
        })
        .select()
        .single()

      if (error) throw error

      setProposals(prev => [data, ...prev])
      toast.success('Proposal saved as draft!')
      return { success: true, data }
    } catch (error) {
      console.error('Database error, using local storage:', error)

      // Fallback to localStorage
      try {
        // Find job data from jobs or extensionJobs
        const jobData = proposalData.job ||
          jobs.find(j => j.id === proposalData.job_id) ||
          extensionJobs.find(j => j.id === proposalData.job_id)

        const localProposal = {
          id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          user_id: user.id,
          ...proposalData,
          status: 'draft',
          created_at: new Date().toISOString(),
          isLocal: true,
          // Attach job data for display
          job: jobData ? {
            id: jobData.id,
            title: jobData.title,
            url: jobData.url,
            source: jobData.source,
            company: jobData.company,
            platform: jobData.platform || { display_name: jobData.source || 'Unknown', color: '#6b7280' },
          } : null,
        }

        const storageKey = `proposals_${user.id}`
        const existing = JSON.parse(localStorage.getItem(storageKey) || '[]')
        existing.unshift(localProposal)
        localStorage.setItem(storageKey, JSON.stringify(existing))

        setProposals(prev => [localProposal, ...prev])
        toast.success('Proposal saved locally!')
        return { success: true, data: localProposal }
      } catch (localError) {
        console.error('Local save error:', localError)
        toast.error('Failed to save proposal')
        return { success: false, error: localError }
      }
    }
  }

  const updateProposal = async (proposalId, updates) => {
    // Find current proposal to preserve job data
    const currentProposal = proposals.find(p => p.id === proposalId)

    try {
      // Skip database update for local proposals (they start with 'local_')
      if (proposalId.toString().startsWith('local_')) {
        throw new Error('Local proposal - skip DB')
      }

      const { data, error } = await supabase
        .from('freelance_proposals')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', proposalId)
        .select()
        .single()

      if (error) throw error

      // Preserve job data from current proposal (DB might not return it)
      const updatedData = { ...data, job: currentProposal?.job || data.job }
      setProposals(prev => prev.map(p => p.id === proposalId ? updatedData : p))
      return { success: true, data: updatedData }
    } catch (error) {
      console.error('Database update failed, updating locally:', error)

      // Fallback: Update locally
      const updatedProposal = {
        ...currentProposal,
        ...updates,
        updated_at: new Date().toISOString(),
      }

      // Update state FIRST
      setProposals(prev => prev.map(p => p.id === proposalId ? updatedProposal : p))

      // Update localStorage - USE SAME KEY as loadProposals!
      const storageKey = `proposals_${user?.id || 'guest'}`
      const existing = JSON.parse(localStorage.getItem(storageKey) || '[]')

      // Find and update the proposal in localStorage
      let found = false
      const updated = existing.map(p => {
        if (p.id === proposalId) {
          found = true
          return updatedProposal
        }
        return p
      })

      // If not found in existing, add it
      if (!found) {
        updated.unshift(updatedProposal)
      }

      localStorage.setItem(storageKey, JSON.stringify(updated))
      console.log('[updateProposal] Saved to localStorage:', proposalId, updates.status)

      return { success: true, data: updatedProposal, isLocal: true }
    }
  }

  const approveProposal = async (proposalId) => {
    return updateProposal(proposalId, { status: 'queued', reviewed_at: new Date().toISOString() })
  }

  const rejectProposal = async (proposalId, reason) => {
    const proposal = proposals.find(p => p.id === proposalId)

    try {
      // Try to delete from database
      if (!proposalId.toString().startsWith('local_')) {
        const { error } = await supabase
          .from('freelance_proposals')
          .delete()
          .eq('id', proposalId)

        if (error) throw error
      }

      // Remove from local state
      setProposals(prev => prev.filter(p => p.id !== proposalId))
      setProposalQueue(prev => prev.filter(p => p.id !== proposalId))

      // Also remove from localStorage if it's a local proposal
      if (user) {
        const localStorageKey = `proposals_${user.id}`
        const localProposals = JSON.parse(localStorage.getItem(localStorageKey) || '[]')
        const filtered = localProposals.filter(p => p.id !== proposalId)
        localStorage.setItem(localStorageKey, JSON.stringify(filtered))
      }

      // Update job status if needed
      if (proposal?.job_id) {
        await updateJobStatus(proposal.job_id, 'skipped', reason || 'Proposal rejected')
      }

      return { success: true }
    } catch (error) {
      console.error('Error rejecting proposal:', error)

      // Fallback: just remove from local state
      setProposals(prev => prev.filter(p => p.id !== proposalId))
      setProposalQueue(prev => prev.filter(p => p.id !== proposalId))

      return { success: true, isLocal: true }
    }
  }

  // Delete proposal completely
  const deleteProposal = async (proposalId) => {
    return rejectProposal(proposalId, 'Deleted by user')
  }

  // =====================================================
  // TEMPLATES
  // =====================================================

  const loadTemplates = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('freelance_proposal_templates')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('use_count', { ascending: false })

      if (error) throw error
      setTemplates(data || [])
    } catch (error) {
      console.error('Error loading templates:', error)
    }
  }

  const createTemplate = async (templateData) => {
    try {
      const { data, error } = await supabase
        .from('freelance_proposal_templates')
        .insert({
          user_id: user.id,
          ...templateData,
        })
        .select()
        .single()

      if (error) throw error

      setTemplates(prev => [data, ...prev])
      toast.success('Template created!')
      return { success: true, data }
    } catch (error) {
      console.error('Error creating template:', error)
      toast.error('Failed to create template')
      return { success: false, error }
    }
  }

  // =====================================================
  // DAILY STATS
  // =====================================================

  const loadDailyStats = async () => {
    if (!user) return

    try {
      const today = new Date().toISOString().split('T')[0]
      const { data, error } = await supabase
        .from('freelance_daily_stats')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      setDailyStats(data)
    } catch (error) {
      console.error('Error loading daily stats:', error)
    }
  }

  // =====================================================
  // SCRAPER ACTIONS - FREE APIs
  // =====================================================

  // FREE Job API Endpoints (no authentication required)
  const FREE_JOB_APIS = {
    remoteok: {
      name: 'RemoteOK',
      url: 'https://remoteok.com/api',
      parser: (data) => data.slice(1).map(job => ({ // First item is meta
        title: job.position || job.title || 'Untitled',
        company: job.company || '',
        description: job.description || '',
        url: job.url || `https://remoteok.com/l/${job.id}`,
        location: job.location || 'Remote',
        salary_min: job.salary_min || 0,
        salary_max: job.salary_max || 0,
        tags: job.tags || [],
        posted_at: job.date || new Date().toISOString(),
        source: 'remoteok',
      })),
    },
    arbeitnow: {
      name: 'Arbeitnow',
      url: 'https://www.arbeitnow.com/api/job-board-api',
      parser: (data) => (data.data || []).map(job => ({
        title: job.title || 'Untitled',
        company: job.company_name || '',
        description: job.description || '',
        url: job.url || '',
        location: job.location || 'Remote',
        salary_min: 0,
        salary_max: 0,
        tags: job.tags || [],
        posted_at: job.created_at || new Date().toISOString(),
        source: 'arbeitnow',
        remote: job.remote || false,
      })),
    },
    jobicy: {
      name: 'Jobicy',
      url: 'https://jobicy.com/api/v2/remote-jobs',
      parser: (data) => (data.jobs || []).map(job => ({
        title: job.jobTitle || 'Untitled',
        company: job.companyName || '',
        description: job.jobDescription || '',
        url: job.url || '',
        location: job.jobGeo || 'Remote',
        salary_min: job.annualSalaryMin || 0,
        salary_max: job.annualSalaryMax || 0,
        tags: job.jobIndustry ? [job.jobIndustry] : [],
        posted_at: job.pubDate || new Date().toISOString(),
        source: 'jobicy',
        job_type: job.jobType || 'full-time',
      })),
    },
    himalayas: {
      name: 'Himalayas',
      url: 'https://himalayas.app/jobs/api',
      parser: (data) => (data.jobs || []).map(job => ({
        title: job.title || 'Untitled',
        company: job.companyName || '',
        description: job.description || '',
        url: job.applicationLink || `https://himalayas.app/jobs/${job.slug}`,
        location: job.location || 'Remote',
        salary_min: job.minSalary || 0,
        salary_max: job.maxSalary || 0,
        tags: job.categories || [],
        posted_at: job.pubDate || new Date().toISOString(),
        source: 'himalayas',
      })),
    },
    findwork: {
      name: 'FindWork',
      url: 'https://findwork.dev/api/jobs/',
      parser: (data) => (data.results || []).map(job => ({
        title: job.role || 'Untitled',
        company: job.company_name || '',
        description: job.text || '',
        url: job.url || '',
        location: job.location || 'Remote',
        salary_min: 0,
        salary_max: 0,
        tags: job.keywords || [],
        posted_at: job.date_posted || new Date().toISOString(),
        source: 'findwork',
        remote: job.remote || true,
      })),
    },
  }

  const runScraper = async (platformIds = null, enabledPlatforms = null) => {
    setIsScraping(true)
    toast.loading('Scraping jobs from FREE APIs...', { id: 'scraper' })

    const allScrapedJobs = []
    const errors = []

    // Get platforms to scrape
    const platformsToScrape = enabledPlatforms || Object.keys(FREE_JOB_APIS)

    try {
      // Scrape all enabled platforms in parallel
      const scrapePromises = platformsToScrape.map(async (platformKey) => {
        const api = FREE_JOB_APIS[platformKey]
        if (!api) return []

        try {
          console.log(`[Scraper] Fetching from ${api.name}...`)

          const response = await fetch(api.url, {
            headers: {
              'Accept': 'application/json',
            },
          })

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`)
          }

          const data = await response.json()
          const jobs = api.parser(data)

          console.log(`[Scraper] Found ${jobs.length} jobs from ${api.name}`)
          return jobs
        } catch (err) {
          console.error(`[Scraper] ${api.name} failed:`, err.message)
          errors.push({ platform: api.name, error: err.message })
          return []
        }
      })

      const results = await Promise.all(scrapePromises)
      results.forEach(jobs => allScrapedJobs.push(...jobs))

      if (allScrapedJobs.length === 0) {
        toast.error('No jobs found from any platform', { id: 'scraper' })
        return { success: false, count: 0, errors }
      }

      // Calculate match scores based on user skills
      const automationSettings = JSON.parse(localStorage.getItem('automationSettings') || '{}')
      const userSkills = automationSettings.skills || profile?.skills || []

      const scoredJobs = allScrapedJobs.map(job => {
        // Calculate match score based on skills
        const jobText = `${job.title} ${job.description} ${(job.tags || []).join(' ')}`.toLowerCase()
        const matchingSkills = userSkills.filter(skill =>
          jobText.includes(skill.toLowerCase())
        )
        const matchScore = userSkills.length > 0
          ? Math.min(100, Math.round((matchingSkills.length / userSkills.length) * 100) + 20)
          : 50

        return {
          ...job,
          id: `scraped_${job.source}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          match_score: matchScore,
          composite_score: matchScore,
          skills_required: job.tags || [],
          savedAt: new Date().toISOString(),
          status: 'new',
        }
      })

      // Sort by score
      scoredJobs.sort((a, b) => b.match_score - a.match_score)

      // Deduplicate against existing jobs
      const existingUrls = new Set([
        ...jobs.map(j => j.url).filter(Boolean),
        ...extensionJobs.map(j => j.url).filter(Boolean),
      ])
      const existingTitles = new Set([
        ...jobs.map(j => `${j.source}_${j.title}`),
        ...extensionJobs.map(j => `${j.source}_${j.title}`),
      ])

      const newJobs = scoredJobs.filter(job => {
        if (job.url && existingUrls.has(job.url)) return false
        if (existingTitles.has(`${job.source}_${job.title}`)) return false
        return true
      })

      if (newJobs.length === 0) {
        toast.success('All jobs already synced!', { id: 'scraper' })
        return { success: true, count: 0, total: scoredJobs.length }
      }

      // Save to extension jobs storage (universal key)
      const UNIVERSAL_KEY = 'jobHuntAI_savedJobs'
      const currentExtJobs = JSON.parse(localStorage.getItem(UNIVERSAL_KEY) || '[]')
      const mergedJobs = [...newJobs, ...currentExtJobs]
      localStorage.setItem(UNIVERSAL_KEY, JSON.stringify(mergedJobs))

      // Update state
      setExtensionJobs(mergedJobs)

      // Update last scraper run
      setLastScraperRun(prev => ({
        ...prev,
        all: new Date().toISOString(),
      }))

      const msg = errors.length > 0
        ? `Found ${newJobs.length} new jobs! (${errors.length} platforms had errors)`
        : `Found ${newJobs.length} new jobs from ${platformsToScrape.length} platforms!`

      toast.success(msg, { id: 'scraper' })
      return { success: true, count: newJobs.length, total: scoredJobs.length, errors }

    } catch (error) {
      console.error('Error running scraper:', error)
      toast.error('Scraping failed: ' + error.message, { id: 'scraper' })
      return { success: false, error }
    } finally {
      setIsScraping(false)
    }
  }

  // =====================================================
  // SUBMIT ACTIONS
  // =====================================================

  const submitProposal = async (proposalId) => {
    setIsSubmitting(true)
    console.log('[submitProposal] Starting:', proposalId)

    try {
      // Update status to submitted
      const result = await updateProposal(proposalId, {
        status: 'submitted',
        submitted_at: new Date().toISOString(),
      })

      console.log('[submitProposal] Update result:', result)

      if (!result.success) {
        throw new Error('Failed to update proposal status')
      }

      // Update job status if available
      const proposal = proposals.find(p => p.id === proposalId)
      if (proposal?.job_id) {
        await updateJobStatus(proposal.job_id, 'proposed')
      }

      console.log('[submitProposal] Success!')
      return { success: true, proposal: result.data }
    } catch (error) {
      console.error('[submitProposal] Error:', error)
      toast.error('Failed to submit proposal')
      return { success: false, error }
    } finally {
      setIsSubmitting(false)
    }
  }

  const processSubmitQueue = async () => {
    const queuedProposals = proposals.filter(p => p.status === 'queued')
    let submitted = 0

    for (const proposal of queuedProposals) {
      const result = await submitProposal(proposal.id)
      if (result.success) {
        submitted++
      }
      // Small delay between submissions (500ms)
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    return { success: true, count: submitted, total: queuedProposals.length }
  }

  // =====================================================
  // REFRESH
  // =====================================================

  const refreshData = async () => {
    await loadInitialData()
  }

  // =====================================================
  // CONTEXT VALUE
  // =====================================================

  const value = {
    // Platforms
    platforms,
    connectedPlatforms,
    connectPlatform,
    disconnectPlatform,

    // Profile
    profile,
    updateProfile,

    // Jobs
    jobs,
    extensionJobs,
    jobFilters,
    setJobFilters,
    getFilteredJobs,
    updateJobStatus,
    skipJob,
    loadExtensionJobs,
    importExtensionJobs,
    syncExtensionJobsToDatabase,

    // Proposals
    proposals,
    proposalQueue,
    createProposal,
    saveProposal,
    updateProposal,
    approveProposal,
    rejectProposal,
    deleteProposal,
    submitProposal,
    processSubmitQueue,

    // Templates
    templates,
    createTemplate,

    // Stats
    stats,
    dailyStats,

    // Scraper
    scraperStatus,
    lastScraperRun,
    runScraper,

    // Loading states
    isLoading,
    isScraping,
    isSubmitting,
    isGenerating,

    // Actions
    refreshData,
    loadJobs,
    loadProposals,

    // Constants (exported for convenience)
    JOB_SCORE_CATEGORIES,
    JOB_STATUSES,
    PROPOSAL_STATUSES,
    EXPERIENCE_LEVELS,
    BUDGET_TYPES,
    PROJECT_DURATIONS,
  }

  return (
    <FreelancePlatformContext.Provider value={value}>
      {children}
    </FreelancePlatformContext.Provider>
  )
}

export default FreelancePlatformContext
