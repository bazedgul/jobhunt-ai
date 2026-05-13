/**
 * Automation Panel
 * Controls for full automation: auto-scrape, auto-proposal, auto-submit
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useFreelancePlatform } from '../../context/FreelancePlatformContext'
import { generateAIProposal, calculateProposedRate } from '../../lib/freelancePlatform/aiProposalGenerator'
import toast from 'react-hot-toast'

// Icons
const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  robot: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
      <path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>
    </svg>
  ),
  zap: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  play: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
  ),
  pause: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  check: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
}

function AutomationPanel({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const {
    jobs,
    extensionJobs,
    proposals,
    profile,
    createProposal,
    saveProposal,
    updateProfile,
    runScraper,
    isScraping,
  } = useFreelancePlatform()

  // Available platforms for auto-scraping
  const AUTO_SCRAPE_PLATFORMS = [
    { key: 'remoteok', name: 'RemoteOK', color: '#ff6347' },
    { key: 'arbeitnow', name: 'Arbeitnow', color: '#3b82f6' },
    { key: 'jobicy', name: 'Jobicy', color: '#10b981' },
    { key: 'himalayas', name: 'Himalayas', color: '#8b5cf6' },
    { key: 'findwork', name: 'FindWork', color: '#f59e0b' },
    { key: 'cryptojobs', name: 'CryptoJobs', color: '#eab308' },
    { key: 'web3career', name: 'Web3Career', color: '#06b6d4' },
    { key: 'joboard', name: 'JoBoard', color: '#ec4899' },
    { key: 'fourDayWeek', name: '4DayWeek', color: '#14b8a6' },
    { key: 'dynamite', name: 'DynamiteJobs', color: '#f97316' },
  ]

  // Automation settings state
  const [settings, setSettings] = useState({
    autoScrapeEnabled: true,
    autoProposalEnabled: false,
    autoSubmitEnabled: false,
    minScoreForProposal: 75,
    minScoreForAutoSubmit: 85,
    dailyProposalLimit: 10,
    requireReview: true,
    skills: ['javascript', 'react', 'node', 'typescript', 'python', 'php', 'laravel', 'vue', 'mongodb', 'sql'],
    excludeKeywords: [],
    enabledPlatforms: AUTO_SCRAPE_PLATFORMS.map(p => p.key), // All enabled by default
    groqApiKey: '', // FREE AI API key
    proposalTone: 'professional', // professional, friendly, technical
  })

  const [isRunning, setIsRunning] = useState(false)
  const [lastRun, setLastRun] = useState(null)

  // Session stats (for tracking automation runs in current session)
  const [sessionStats, setSessionStats] = useState({
    jobsScrapedThisSession: 0,
    proposalsGeneratedThisSession: 0,
  })

  // Load settings from localStorage AND database profile
  useEffect(() => {
    // First load from localStorage (fast)
    const saved = localStorage.getItem('automationSettings')
    if (saved) {
      const parsedSettings = JSON.parse(saved)
      setSettings(prev => ({ ...prev, ...parsedSettings }))
    }

    // Load Groq API key - priority: localStorage > .env
    const groqKey = localStorage.getItem('groq_api_key') || import.meta.env.VITE_GROQ_API_KEY || ''
    if (groqKey) {
      setSettings(prev => ({ ...prev, groqApiKey: groqKey }))
    }

    const savedLastRun = localStorage.getItem('automationLastRun')
    if (savedLastRun) {
      setLastRun(savedLastRun)
    }

    // Then sync from database profile (if available)
    if (profile?.automation_settings) {
      setSettings(prev => ({
        ...prev,
        ...profile.automation_settings,
        skills: profile.skills || prev.skills,
        // Keep local API key (not stored in DB)
        groqApiKey: prev.groqApiKey,
      }))
    }
  }, [profile])

  // Save settings to localStorage AND sync to database
  const saveSettings = async (newSettings, showToast = true) => {
    setSettings(newSettings)
    localStorage.setItem('automationSettings', JSON.stringify(newSettings))

    // Save Groq API key separately for security
    if (newSettings.groqApiKey) {
      localStorage.setItem('groq_api_key', newSettings.groqApiKey)
    }

    // Sync to database (user_freelance_profile table)
    try {
      await updateProfile({
        automation_settings: {
          autoScrapeEnabled: newSettings.autoScrapeEnabled,
          autoProposalEnabled: newSettings.autoProposalEnabled,
          autoSubmitEnabled: newSettings.autoSubmitEnabled,
          minScoreForProposal: newSettings.minScoreForProposal,
          minScoreForAutoSubmit: newSettings.minScoreForAutoSubmit,
          dailyProposalLimit: newSettings.dailyProposalLimit,
          requireReview: newSettings.requireReview,
          proposalTone: newSettings.proposalTone,
          enabledPlatforms: newSettings.enabledPlatforms,
        },
        skills: newSettings.skills,
        // Don't store API key in database for security
      })
    } catch (err) {
      console.log('Settings synced to localStorage (database sync failed)')
    }

    if (showToast) toast.success('Settings saved!')
  }

  // Run scraper to fetch jobs from FREE APIs
  const runAutoScraper = async () => {
    if (isScraping) return

    const result = await runScraper(null, settings.enabledPlatforms)

    if (result.success) {
      // Update session stats
      setSessionStats(prev => ({
        ...prev,
        jobsScrapedThisSession: prev.jobsScrapedThisSession + (result.count || 0),
      }))
    }
  }

  // Run full automation cycle (scrape + generate proposals)
  const runAutomation = async () => {
    if (isRunning) return

    setIsRunning(true)
    toast.loading('Running full automation...', { id: 'automation' })

    try {
      let generated = 0
      let submitted = 0
      let scraped = 0

      // Step 1: Scrape new jobs if auto-scrape is enabled
      if (settings.autoScrapeEnabled) {
        toast.loading('Step 1/2: Scraping jobs...', { id: 'automation' })
        const scrapeResult = await runScraper(null, settings.enabledPlatforms)
        scraped = scrapeResult.count || 0
      }

      // Step 2: Generate proposals for high-scoring jobs
      toast.loading('Step 2/2: Generating proposals...', { id: 'automation' })

      // Get all jobs (extension + database)
      const allJobs = [...(extensionJobs || []), ...jobs]

      // Filter high-scoring jobs without proposals
      const existingProposalJobIds = new Set(proposals.map(p => p.job_id))
      const eligibleJobs = allJobs
        .filter(job => {
          const score = job.match_score || job.composite_score || 0
          return score >= settings.minScoreForProposal
        })
        .filter(job => !existingProposalJobIds.has(job.id))
        .slice(0, settings.dailyProposalLimit)

      console.log(`[Automation] Found ${eligibleJobs.length} eligible jobs for proposals`)

      // Generate proposals for eligible jobs
      if (settings.autoProposalEnabled && eligibleJobs.length > 0) {
        for (const job of eligibleJobs) {
          try {
            // Check if API key is configured for AI proposals
            if (!settings.groqApiKey) {
              console.log('[Automation] No Groq API key, skipping AI proposal generation')
              break
            }

            // Use AI proposal generator
            const userProfile = {
              skills: settings.skills,
              hourly_rate: profile?.hourly_rate || 50,
              experience_level: profile?.experience_level || 'mid',
              name: profile?.title || 'Freelancer',
            }

            const result = await generateAIProposal(job, userProfile, {
              tone: settings.proposalTone || 'professional',
              length: 'medium',
            })

            const proposalText = result.proposal
            const proposedRate = calculateProposedRate(job, userProfile)

            if (settings.requireReview) {
              // Save as draft for review
              await saveProposal({
                job_id: job.id,
                cover_letter: proposalText,
                proposed_rate: proposedRate,
                rate_type: job.budget?.type || 'fixed',
                status: 'pending_review',
                ai_generated: result.ai_generated,
              })
            } else if (settings.autoSubmitEnabled && (job.match_score || job.composite_score || 0) >= settings.minScoreForAutoSubmit) {
              // Auto-submit high scoring ones (queued, not actually submitted)
              await createProposal({
                job_id: job.id,
                cover_letter: proposalText,
                proposed_rate: proposedRate,
                rate_type: job.budget?.type || 'fixed',
                status: 'queued',
                ai_generated: result.ai_generated,
              })
              submitted++
            } else {
              // Save as draft
              await saveProposal({
                job_id: job.id,
                cover_letter: proposalText,
                proposed_rate: proposedRate,
                rate_type: job.budget?.type || 'fixed',
                status: 'draft',
                ai_generated: result.ai_generated,
              })
            }

            generated++

            // Small delay between API calls to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500))
          } catch (err) {
            console.error(`Failed to generate proposal for job ${job.id}:`, err)
          }
        }
      }

      // Update session stats
      setSessionStats(prev => ({
        jobsScrapedThisSession: prev.jobsScrapedThisSession + scraped,
        proposalsGeneratedThisSession: prev.proposalsGeneratedThisSession + generated,
      }))

      // Update last run
      const now = new Date().toISOString()
      setLastRun(now)
      localStorage.setItem('automationLastRun', now)

      // Build success message
      const parts = []
      if (scraped > 0) parts.push(`Scraped ${scraped} jobs`)
      if (generated > 0) parts.push(`Generated ${generated} proposals`)
      if (submitted > 0) parts.push(`Queued ${submitted} for submit`)

      const message = parts.length > 0 ? parts.join(', ') : 'Automation complete (no new actions)'
      toast.success(message, { id: 'automation' })

    } catch (error) {
      console.error('Automation error:', error)
      toast.error('Automation failed: ' + error.message, { id: 'automation' })
    } finally {
      setIsRunning(false)
    }
  }

  
  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-2xl rounded-2xl overflow-hidden ${
            isDark ? 'bg-gray-900' : 'bg-white'
          } max-h-[90vh] flex flex-col`}
        >
          {/* Header */}
          <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
            <div>
              <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {Icons.robot}
                Automation Center
              </h2>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Configure auto-scraping, proposal generation & submission
              </p>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
              }`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Status Banner */}
            <div className={`p-4 rounded-xl ${
              isRunning
                ? 'bg-yellow-500/10 border border-yellow-500/30'
                : settings.autoProposalEnabled
                  ? 'bg-green-500/10 border border-green-500/30'
                  : isDark ? 'bg-gray-800' : 'bg-gray-100'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${
                    isRunning ? 'bg-yellow-500/20' : settings.autoProposalEnabled ? 'bg-green-500/20' : 'bg-gray-500/20'
                  }`}>
                    {isRunning ? (
                      <span className="animate-spin">{Icons.refresh}</span>
                    ) : settings.autoProposalEnabled ? (
                      <span className="text-green-500">{Icons.zap}</span>
                    ) : (
                      <span className="text-gray-500">{Icons.pause}</span>
                    )}
                  </div>
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {isRunning ? 'Automation Running...' : settings.autoProposalEnabled ? 'Automation Active' : 'Automation Paused'}
                    </p>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {lastRun ? `Last run: ${new Date(lastRun).toLocaleString()}` : 'Never run'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={runAutoScraper}
                    disabled={isRunning || isScraping}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg font-medium transition-colors ${
                      isScraping
                        ? 'bg-blue-500/50 cursor-not-allowed'
                        : 'bg-blue-500 hover:bg-blue-600'
                    } text-white text-sm`}
                  >
                    {isScraping ? <span className="animate-spin">{Icons.refresh}</span> : Icons.refresh}
                    {isScraping ? 'Scraping...' : 'Scrape Jobs'}
                  </button>
                  <button
                    onClick={runAutomation}
                    disabled={isRunning || isScraping}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      isRunning
                        ? 'bg-gray-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700'
                    } text-white`}
                  >
                    {isRunning ? <span className="animate-spin">{Icons.refresh}</span> : Icons.play}
                    {isRunning ? 'Running...' : 'Full Automation'}
                  </button>
                </div>
              </div>
            </div>

            {/* Stats - LIVE from actual data */}
            <div className="grid grid-cols-3 gap-4">
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {(extensionJobs?.length || 0) + (jobs?.length || 0)}
                </p>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Total Jobs</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <p className={`text-2xl font-bold text-purple-500`}>
                  {proposals?.length || 0}
                </p>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Proposals Created</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <p className={`text-2xl font-bold text-green-500`}>
                  {proposals?.filter(p => p.status === 'submitted').length || 0}
                </p>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Submitted</p>
              </div>
            </div>

            {/* Settings */}
            <div className="space-y-4">
              <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Automation Settings
              </h3>

              {/* Auto Scrape Toggle */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Auto-Scrape Jobs
                    </p>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Scrape jobs from FREE APIs during full automation
                    </p>
                  </div>
                  <button
                    onClick={() => saveSettings({ ...settings, autoScrapeEnabled: !settings.autoScrapeEnabled })}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      settings.autoScrapeEnabled ? 'bg-green-500' : 'bg-gray-500'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.autoScrapeEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
              </div>

              {/* Auto Proposal Toggle */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Auto-Generate Proposals
                    </p>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Automatically create proposals for high-scoring jobs
                    </p>
                  </div>
                  <button
                    onClick={() => saveSettings({ ...settings, autoProposalEnabled: !settings.autoProposalEnabled })}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      settings.autoProposalEnabled ? 'bg-green-500' : 'bg-gray-500'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.autoProposalEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
              </div>

              {/* Min Score for Proposal */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Minimum Score for Proposals
                  </p>
                  <span className="text-purple-500 font-bold">{settings.minScoreForProposal}+</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="95"
                  value={settings.minScoreForProposal}
                  onChange={(e) => saveSettings({ ...settings, minScoreForProposal: parseInt(e.target.value) })}
                  className="w-full"
                />
              </div>

              {/* Require Review Toggle */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Require Review Before Submit
                    </p>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Review proposals before they are submitted
                    </p>
                  </div>
                  <button
                    onClick={() => saveSettings({ ...settings, requireReview: !settings.requireReview })}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      settings.requireReview ? 'bg-green-500' : 'bg-gray-500'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.requireReview ? 'translate-x-7' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
              </div>

              {/* Auto Submit Toggle */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Auto-Submit High Scores
                    </p>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Automatically submit proposals for {settings.minScoreForAutoSubmit}+ score jobs
                    </p>
                  </div>
                  <button
                    onClick={() => saveSettings({ ...settings, autoSubmitEnabled: !settings.autoSubmitEnabled })}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      settings.autoSubmitEnabled ? 'bg-green-500' : 'bg-gray-500'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.autoSubmitEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
              </div>

              {/* Daily Limit */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Daily Proposal Limit
                  </p>
                  <span className="text-purple-500 font-bold">{settings.dailyProposalLimit}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={settings.dailyProposalLimit}
                  onChange={(e) => saveSettings({ ...settings, dailyProposalLimit: parseInt(e.target.value) })}
                  className="w-full"
                />
              </div>

              {/* Skills */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <p className={`font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Your Skills (for matching)
                </p>
                <input
                  type="text"
                  placeholder="Add skills separated by comma..."
                  value={settings.skills.join(', ')}
                  onChange={(e) => saveSettings({
                    ...settings,
                    skills: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                  }, false)}
                  onBlur={() => toast.success('Skills saved!')}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300'
                  }`}
                />
              </div>

              {/* AI Proposal Settings */}
              <div className={`p-4 rounded-xl border-2 border-dashed ${isDark ? 'bg-purple-900/20 border-purple-500/50' : 'bg-purple-50 border-purple-300'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">🤖</span>
                  <p className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    AI Proposal Generator (FREE)
                  </p>
                </div>

                {/* Groq API Key */}
                <div className="mb-3">
                  <label className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    Groq API Key (FREE - get from{' '}
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-500 hover:underline"
                    >
                      console.groq.com
                    </a>)
                  </label>
                  <input
                    type="password"
                    placeholder="gsk_..."
                    value={settings.groqApiKey || ''}
                    onChange={(e) => saveSettings({ ...settings, groqApiKey: e.target.value }, false)}
                    onBlur={() => settings.groqApiKey && toast.success('API Key saved!')}
                    className={`w-full mt-1 px-3 py-2 rounded-lg border ${
                      isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300'
                    }`}
                  />
                  {settings.groqApiKey ? (
                    <p className="text-xs text-green-500 mt-1">✓ API Key configured</p>
                  ) : (
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Without API key, template-based proposals will be used
                    </p>
                  )}
                </div>

                {/* Proposal Tone */}
                <div>
                  <label className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    Proposal Tone
                  </label>
                  <div className="flex gap-2 mt-1">
                    {[
                      { key: 'professional', label: '👔 Professional' },
                      { key: 'friendly', label: '😊 Friendly' },
                      { key: 'technical', label: '🔧 Technical' },
                    ].map(tone => (
                      <button
                        key={tone.key}
                        onClick={() => saveSettings({ ...settings, proposalTone: tone.key })}
                        className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          settings.proposalTone === tone.key
                            ? 'bg-purple-500 text-white'
                            : isDark
                              ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                              : 'bg-white hover:bg-gray-100 text-gray-700'
                        }`}
                      >
                        {tone.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Platforms Section */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="flex items-center justify-between mb-3">
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Auto-Scrape Platforms ({settings.enabledPlatforms?.length || AUTO_SCRAPE_PLATFORMS.length})
                  </p>
                  <button
                    onClick={() => saveSettings({
                      ...settings,
                      enabledPlatforms: settings.enabledPlatforms?.length === AUTO_SCRAPE_PLATFORMS.length
                        ? []
                        : AUTO_SCRAPE_PLATFORMS.map(p => p.key)
                    })}
                    className={`text-xs px-2 py-1 rounded ${
                      isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'
                    }`}
                  >
                    {settings.enabledPlatforms?.length === AUTO_SCRAPE_PLATFORMS.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {AUTO_SCRAPE_PLATFORMS.map(platform => {
                    const isEnabled = settings.enabledPlatforms?.includes(platform.key) ?? true
                    return (
                      <button
                        key={platform.key}
                        onClick={() => {
                          const current = settings.enabledPlatforms || AUTO_SCRAPE_PLATFORMS.map(p => p.key)
                          const updated = isEnabled
                            ? current.filter(k => k !== platform.key)
                            : [...current, platform.key]
                          saveSettings({ ...settings, enabledPlatforms: updated })
                        }}
                        className={`flex items-center gap-2 p-2 rounded-lg text-left transition-all ${
                          isEnabled
                            ? 'ring-2 ring-green-500/50'
                            : ''
                        } ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-50'}`}
                      >
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: platform.color }}
                        />
                        <span className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {platform.name}
                        </span>
                        {isEnabled && (
                          <span className="ml-auto text-green-500">
                            {Icons.check}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Extension scrapes these platforms every 30 minutes automatically
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`px-6 py-4 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              🤖 Automation runs when you click "Run Now" or on schedule. Extension auto-scrapes jobs every 30 minutes.
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default AutomationPanel
