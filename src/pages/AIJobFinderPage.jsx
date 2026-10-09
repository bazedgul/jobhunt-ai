import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useSubscription } from '../hooks/useSubscription'
import { useToast } from '../components/Toast'
import { searchJobs, getAvailableSources } from '../lib/jobs/jobAggregator'
import { hasValidApiKey } from '../lib/ai/providers'
import { jobsApi, isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const Icons = {
  search: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
  ),
  filter: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  sparkle: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
    </svg>
  ),
  bookmark: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  bookmarkFilled: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  external: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  location: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  clock: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
    </svg>
  ),
  dollar: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  visa: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/>
    </svg>
  ),
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  history: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l4 2"/>
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
}

// AI Provider Buttons
const AI_PROVIDERS = [
  { id: 'openrouter', name: 'OpenRouter', tier: 'free', color: 'pink' },
  { id: 'gemini', name: 'Gemini', tier: 'pro', color: 'cyan' },
  { id: 'groq', name: 'Groq', tier: 'master', color: 'purple' },
]

function AIProviderButtons({ selectedProvider, onSelect, userTier, isDark }) {
  const tierLevel = { free: 0, pro: 1, master: 2 }
  const userLevel = tierLevel[userTier] || 0

  return (
    <div className="flex gap-2">
      {AI_PROVIDERS.map(provider => {
        const providerLevel = tierLevel[provider.tier] || 0
        const isAvailable = providerLevel <= userLevel
        const hasKey = hasValidApiKey(provider.id)
        const isSelected = selectedProvider === provider.id

        return (
          <button
            key={provider.id}
            onClick={() => isAvailable && hasKey && onSelect(provider.id)}
            disabled={!isAvailable || !hasKey}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              isSelected
                ? provider.color === 'pink' ? 'bg-pink-500 text-white' :
                  provider.color === 'cyan' ? 'bg-cyan-500 text-white' :
                  'bg-purple-500 text-white'
                : isAvailable && hasKey
                  ? isDark
                    ? 'bg-white/10 text-gray-300 hover:bg-white/20'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  : 'opacity-40 cursor-not-allowed bg-gray-500/20 text-gray-500'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${
              provider.color === 'pink' ? 'bg-pink-400' :
              provider.color === 'cyan' ? 'bg-cyan-400' : 'bg-purple-400'
            }`} />
            {provider.name}
            {!hasKey && <span className="text-yellow-500">!</span>}
          </button>
        )
      })}
    </div>
  )
}

// Search Progress Animation
function SearchProgress({ isDark, jobsFound, searchPhase }) {
  const phases = [
    { text: 'Connecting to job boards...', icon: '🔌' },
    { text: 'Searching RemoteOK...', icon: '🌐' },
    { text: 'Searching Remotive & Jobicy...', icon: '💼' },
    { text: 'Finding matching jobs...', icon: '🔍' },
    { text: 'Preparing results...', icon: '✨' },
  ]

  const currentPhase = phases[Math.min(searchPhase, phases.length - 1)]

  return (
    <div className={`py-16 text-center rounded-xl border ${
      isDark ? 'bg-gradient-to-b from-neon-cyan/5 to-transparent border-white/10' : 'bg-gradient-to-b from-cyan-50 to-white border-gray-200'
    }`}>
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="text-6xl mb-6"
      >
        🤖
      </motion.div>

      <div className="relative w-20 h-20 mx-auto mb-6">
        <svg className="w-20 h-20 transform -rotate-90">
          <circle cx="40" cy="40" r="36" stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'} strokeWidth="4" fill="none" />
          <motion.circle
            cx="40" cy="40" r="36" stroke="#00D4FF" strokeWidth="4" fill="none" strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: (searchPhase + 1) / 5 }}
            transition={{ duration: 0.5 }}
            style={{ strokeDasharray: '226', strokeDashoffset: '0' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl">{currentPhase.icon}</span>
        </div>
      </div>

      <motion.p
        key={searchPhase}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}
      >
        {currentPhase.text}
      </motion.p>

      {jobsFound > 0 && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neon-cyan/20 text-neon-cyan"
        >
          <span className="text-xl font-bold">{jobsFound}</span>
          <span className="text-sm">jobs found</span>
        </motion.div>
      )}

      <p className={`text-sm mt-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
        Finding the best opportunities for you...
      </p>
    </div>
  )
}

// Job Card Component
function JobCard({ job, onSave, isSaved, isDark }) {
  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000)
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  const getRegionBadge = (loc = '') => {
    const l = (loc || '').toLowerCase()
    if (l.includes('worldwide') || l.includes('anywhere') || l === 'remote' || l.includes('worldwide remote')) {
      return { text: '🌍 Worldwide', cls: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' }
    }
    if (l.includes('usa') || l.includes('united states') || l.includes('us only')) {
      return { text: '🇺🇸 US Only', cls: 'bg-blue-500/20 text-blue-400 border border-blue-500/30' }
    }
    if (l.includes('europe') || l.includes('uk') || l.includes('germany') || l.includes('london')) {
      return { text: '🇪🇺 Europe/UK', cls: 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' }
    }
    if (l.includes('pakistan') || l.includes('asia') || l.includes('apac') || l.includes('india')) {
      return { text: '🌏 Asia/APAC', cls: 'bg-teal-500/20 text-teal-400 border border-teal-500/30' }
    }
    return { text: `📍 ${loc || 'Regional'}`, cls: 'bg-gray-500/20 text-gray-300 border border-gray-500/30' }
  }

  const regionInfo = getRegionBadge(job.candidateRequiredLocation || job.location)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`p-5 rounded-xl border transition-all ${
        isDark ? 'bg-white/[0.02] border-white/10 hover:border-white/20' : 'bg-white border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3">
          {job.logo ? (
            <img src={job.logo} alt="" className="w-12 h-12 rounded-lg object-cover" />
          ) : (
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-lg font-bold ${
              isDark ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-600'
            }`}>
              {job.company?.charAt(0) || '?'}
            </div>
          )}
          <div>
            <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{job.title}</h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{job.company}</p>
          </div>
        </div>
        <button
          onClick={() => onSave(job)}
          className={`p-2 rounded-lg transition-all ${
            isSaved ? 'bg-green-500/20 text-green-400' : isDark ? 'text-gray-500 hover:text-white hover:bg-white/10' : 'text-gray-400 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          {isSaved ? Icons.bookmarkFilled : Icons.bookmark}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs mb-3">
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${regionInfo.cls}`}>
          {regionInfo.text}
        </span>
        <span className={`flex items-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          {Icons.location} {job.location}
        </span>
        {job.remote && <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded">Remote</span>}
        {job.salary && (
          <span className={`flex items-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {Icons.dollar} {job.salary}
          </span>
        )}
        {job.visaSponsorship && (
          <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded flex items-center gap-1">
            {Icons.visa} Visa
          </span>
        )}
        <span className={`flex items-center gap-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {Icons.clock} {timeAgo(job.postedAt)}
        </span>
      </div>

      {job.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {job.tags.slice(0, 4).map((tag, i) => (
            <span key={i} className={`px-2 py-0.5 rounded text-xs ${isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <a href={job.url} target="_blank" rel="noopener noreferrer"
          className="flex-1 py-2 bg-neon-cyan text-dark-900 rounded-lg text-sm font-medium text-center flex items-center justify-center gap-1">
          View Job {Icons.external}
        </a>
        <button
          onClick={() => onSave(job)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            isSaved ? 'bg-green-500/20 text-green-400' : isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {isSaved ? '✓ Saved' : 'Save'}
        </button>
      </div>

      <p className={`text-xs mt-3 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>via {job.source}</p>
    </motion.div>
  )
}

// Search History Component
function SearchHistory({ history, onSelect, onClear, isDark }) {
  if (history.length === 0) return null

  return (
    <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {Icons.history}
          <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Recent Searches</span>
        </div>
        <button onClick={onClear} className={`text-xs ${isDark ? 'text-gray-500 hover:text-red-400' : 'text-gray-400 hover:text-red-500'}`}>
          Clear All
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {history.slice(0, 8).map((item, i) => (
          <button
            key={i}
            onClick={() => onSelect(item.query)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm ${
              isDark ? 'bg-white/5 text-gray-300 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <span>{item.query}</span>
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>({item.count})</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// Main Component
function AIJobFinderPage() {
  const { isDark } = useTheme()
  const toast = useToast()
  const { user } = useAuth()
  const { subscription, isFree, isPro, isMaster } = useSubscription()
  const userTier = subscription?.plan || 'free'

  // State
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({
    workType: 'all',
    region: 'worldwide', // 'worldwide' avoids 'Not available in your region' restrictions
    visaSponsorship: false,
    postedWithin: null,
    jobLimit: 20, // 10, 20, 30 jobs
  })
  const [showFilters, setShowFilters] = useState(false)
  const [jobs, setJobs] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchPhase, setSearchPhase] = useState(0)
  const [jobsFoundCount, setJobsFoundCount] = useState(0)
  const [savedJobs, setSavedJobs] = useState([])
  const [searchHistory, setSearchHistory] = useState([])
  const [sources, setSources] = useState([])
  const [totalFound, setTotalFound] = useState(0)
  const [selectedProvider, setSelectedProvider] = useState('openrouter')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const jobsPerPage = 10
  const totalPages = Math.ceil(jobs.length / jobsPerPage)
  const paginatedJobs = jobs.slice((currentPage - 1) * jobsPerPage, currentPage * jobsPerPage)

  const availableSources = getAvailableSources(userTier)

  // Load saved jobs, history, and cached search results
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('ai_saved_jobs') || '[]')
    setSavedJobs(saved)
    const history = JSON.parse(localStorage.getItem('ai_search_history') || '[]')
    setSearchHistory(history)

    // Load cached search results (persist on refresh)
    const cachedResults = localStorage.getItem('ai_search_results')
    if (cachedResults) {
      try {
        const { jobs: cachedJobs, sources: cachedSources, total, query: cachedQuery } = JSON.parse(cachedResults)
        if (cachedJobs?.length > 0) {
          setJobs(cachedJobs)
          setSources(cachedSources || [])
          setTotalFound(total || cachedJobs.length)
          setQuery(cachedQuery || '')
        }
      } catch (e) {
        console.error('Error loading cached results:', e)
      }
    }
  }, [])

  // Search jobs
  const handleSearch = async (searchQuery = query) => {
    if (!searchQuery.trim()) {
      toast.error('Error', 'Enter a search query')
      return
    }

    setIsLoading(true)
    setJobs([])
    setSearchPhase(0)
    setJobsFoundCount(0)
    setCurrentPage(1) // Reset pagination

    const phaseInterval = setInterval(() => {
      setSearchPhase(prev => Math.min(prev + 1, 4))
    }, 600)

    try {
      const result = await searchJobs({
        query: searchQuery,
        userTier,
        filters: {
          ...filters,
          remote: filters.workType === 'remote',
          region: filters.region || 'worldwide',
        },
        page: 1,
        pageSize: filters.jobLimit,
      })

      clearInterval(phaseInterval)
      setSearchPhase(4)

      // Animate job count
      const targetCount = result.jobs.length
      if (targetCount > 0) {
        let currentCount = 0
        const step = Math.ceil(targetCount / 10)
        const countInterval = setInterval(() => {
          currentCount += step
          if (currentCount >= targetCount) {
            setJobsFoundCount(targetCount)
            clearInterval(countInterval)
          } else {
            setJobsFoundCount(currentCount)
          }
        }, 80)
      }

      await new Promise(resolve => setTimeout(resolve, 1000))

      setJobs(result.jobs)
      setSources(result.sources)
      setTotalFound(result.total)

      // Cache results for refresh persistence
      localStorage.setItem('ai_search_results', JSON.stringify({
        jobs: result.jobs,
        sources: result.sources,
        total: result.total,
        query: searchQuery,
        timestamp: Date.now()
      }))

      // Add to history
      if (result.total > 0) {
        const newHistory = [
          { query: searchQuery, count: result.total, date: new Date().toISOString() },
          ...searchHistory.filter(h => h.query !== searchQuery)
        ].slice(0, 10)
        setSearchHistory(newHistory)
        localStorage.setItem('ai_search_history', JSON.stringify(newHistory))
      }

      if (result.total === 0) {
        toast.info('No Results', 'Try different keywords')
      } else {
        toast.success('Found!', `${result.total} jobs from ${result.sources.length} sources`)
      }
    } catch (error) {
      clearInterval(phaseInterval)
      console.error('Search error:', error)
      toast.error('Error', 'Failed to search. Try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Save job to main dashboard (Supabase + localStorage)
  const handleSaveJob = async (job) => {
    const isAlreadySaved = savedJobs.some(j => j.id === job.id)

    if (isAlreadySaved) {
      // Remove from saved
      const updated = savedJobs.filter(j => j.id !== job.id)
      setSavedJobs(updated)
      localStorage.setItem('ai_saved_jobs', JSON.stringify(updated))
      toast.success('Removed', 'Job removed from saved')
    } else {
      // Save to AI saved list
      const updated = [...savedJobs, { ...job, savedAt: new Date().toISOString() }]
      setSavedJobs(updated)
      localStorage.setItem('ai_saved_jobs', JSON.stringify(updated))

      let savedToDb = false

      // Add to main jobs list using jobsApi
      if (isSupabaseConfigured() && user) {
        try {
          // Extract source name (RemoteOK, Remotive, etc.)
          const sourceName = job.source || 'AI'

          // Minimal job data - only essential fields
          const newJob = {
            title: String(job.title || 'Untitled').slice(0, 200),
            company: String(job.company || 'Unknown').slice(0, 200),
            location: String(job.location || 'Remote').slice(0, 200),
            status: 'saved',
            url: String(job.url || '').slice(0, 500),
            source: `AI (${sourceName})`.slice(0, 100),
          }

          console.log('Saving job to Supabase:', newJob)
          const { data, error } = await jobsApi.add(newJob, user.id)

          if (error) {
            console.error('Supabase error:', error)
            // Try minimal save without optional fields
            toast.error('DB Error', error.message || 'Check console')
          } else {
            console.log('Saved to Supabase:', data)
            savedToDb = true
          }
        } catch (err) {
          console.error('Save error:', err)
          toast.error('Error', err.message || 'Save failed')
        }
      }

      // Dispatch event to refresh jobs list
      window.dispatchEvent(new CustomEvent('jobhunt-job-added'))

      if (savedToDb) {
        toast.success('Saved!', 'Added to Dashboard')
      } else if (!isSupabaseConfigured() || !user) {
        toast.info('Saved', 'Saved locally (login for sync)')
      }
    }
  }

  const isJobSaved = (jobId) => savedJobs.some(j => j.id === jobId)

  const clearHistory = () => {
    setSearchHistory([])
    localStorage.removeItem('ai_search_history')
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            AI Job Finder
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Search {availableSources.length} sources • {savedJobs.length} saved
          </p>
        </div>

        {/* AI Provider Buttons */}
        <AIProviderButtons
          selectedProvider={selectedProvider}
          onSelect={setSelectedProvider}
          userTier={userTier}
          isDark={isDark}
        />
      </div>

      {/* Search Bar */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search jobs (e.g., React Developer, Python...)"
            className={`w-full pl-10 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
              isDark ? 'bg-white/5 border-white/10 text-white placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
            }`}
          />
          <div className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {Icons.search}
          </div>
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`px-4 py-3 rounded-xl border ${
            showFilters ? 'bg-neon-cyan text-dark-900 border-neon-cyan' : isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-gray-200 text-gray-700'
          }`}
        >
          {Icons.filter}
        </button>
        <button
          onClick={() => handleSearch()}
          disabled={isLoading}
          className="px-6 py-3 bg-neon-cyan text-dark-900 rounded-xl font-medium flex items-center gap-2 disabled:opacity-50 hover:bg-neon-cyan/90"
        >
          {Icons.sparkle}
          Find Jobs
        </button>
      </div>

      {/* Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Filters</h3>
              <button onClick={() => setShowFilters(false)} className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                {Icons.x}
              </button>
            </div>

            <div className="space-y-4">
              {/* Work Type */}
              <div>
                <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Work Type</label>
                <div className="flex flex-wrap gap-2">
                  {['all', 'remote', 'hybrid', 'onsite'].map(type => (
                    <button
                      key={type}
                      onClick={() => setFilters({ ...filters, workType: type })}
                      className={`px-4 py-2 rounded-lg text-sm font-medium ${
                        filters.workType === type
                          ? 'bg-neon-cyan text-dark-900'
                          : isDark ? 'bg-white/5 text-gray-300 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Region & Geographic Scope */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`block text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Candidate Region & Eligibility
                  </label>
                  <span className="text-xs text-neon-cyan">Filters out geo-restricted jobs</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'worldwide', label: '🌍 Worldwide / Anywhere (Recommended)' },
                    { id: 'asia', label: '🌏 Asia / Pakistan / APAC' },
                    { id: 'us', label: '🇺🇸 United States (US Only)' },
                    { id: 'europe', label: '🇪🇺 Europe & UK' },
                    { id: 'all', label: '🌐 All Regions' },
                  ].map(reg => (
                    <button
                      key={reg.id}
                      onClick={() => setFilters({ ...filters, region: reg.id })}
                      className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                        (filters.region || 'worldwide') === reg.id
                          ? 'bg-neon-cyan text-dark-900 font-semibold shadow-sm'
                          : isDark ? 'bg-white/5 text-gray-300 hover:bg-white/10' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {reg.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Job Limit */}
              <div>
                <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Jobs to Find</label>
                <div className="flex gap-2">
                  {[10, 20, 30].map(limit => (
                    <button
                      key={limit}
                      onClick={() => setFilters({ ...filters, jobLimit: limit })}
                      className={`px-4 py-2 rounded-lg text-sm font-medium ${
                        filters.jobLimit === limit
                          ? 'bg-neon-purple text-white'
                          : isDark ? 'bg-white/5 text-gray-300 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {limit} Jobs
                    </button>
                  ))}
                </div>
              </div>

              {/* Other Filters */}
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.visaSponsorship}
                    onChange={(e) => setFilters({ ...filters, visaSponsorship: e.target.checked })}
                    className="w-4 h-4 rounded text-neon-cyan"
                  />
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>Visa Sponsorship</span>
                </label>
                <select
                  value={filters.postedWithin || ''}
                  onChange={(e) => setFilters({ ...filters, postedWithin: e.target.value ? parseInt(e.target.value) : null })}
                  className={`px-3 py-2 rounded-lg border text-sm ${
                    isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <option value="">Any time</option>
                  <option value="1">Last 24h</option>
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search History */}
      {!isLoading && jobs.length === 0 && (
        <SearchHistory
          history={searchHistory}
          onSelect={(q) => { setQuery(q); handleSearch(q); }}
          onClear={clearHistory}
          isDark={isDark}
        />
      )}

      {/* Loading State */}
      {isLoading && (
        <SearchProgress isDark={isDark} jobsFound={jobsFoundCount} searchPhase={searchPhase} />
      )}

      {/* Results Stats */}
      {!isLoading && jobs.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center justify-between p-3 rounded-xl ${
            isDark ? 'bg-neon-cyan/10 border border-neon-cyan/20' : 'bg-cyan-50 border border-cyan-200'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-neon-cyan">{totalFound}</span>
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>jobs</span>
            </div>
            <div className={`h-6 w-px ${isDark ? 'bg-white/10' : 'bg-gray-300'}`} />
            <div className="flex items-center gap-2">
              {sources.map(source => (
                <span key={source} className={`px-2 py-1 rounded text-xs font-medium ${
                  isDark ? 'bg-white/10 text-gray-300' : 'bg-white text-gray-600'
                }`}>
                  {source}
                </span>
              ))}
            </div>
          </div>
          {/* Clear Cache Button */}
          <button
            onClick={() => {
              localStorage.removeItem('ai_search_results')
              setJobs([])
              setSources([])
              setTotalFound(0)
              setCurrentPage(1)
              toast.success('Cleared', 'Search cache cleared')
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              isDark ? 'bg-white/10 text-gray-400 hover:bg-red-500/20 hover:text-red-400' : 'bg-gray-100 text-gray-500 hover:bg-red-100 hover:text-red-500'
            }`}
          >
            Clear Cache
          </button>
        </motion.div>
      )}

      {/* Results */}
      {!isLoading && jobs.length > 0 && (
        <div className="space-y-4">
          <AnimatePresence mode="wait">
            {paginatedJobs.map((job, index) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <JobCard job={job} onSave={handleSaveJob} isSaved={isJobSaved(job.id)} isDark={isDark} />
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className={`flex items-center justify-center gap-2 pt-4 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={`px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-40 ${
                  isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                ← Prev
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium ${
                      currentPage === page
                        ? 'bg-neon-cyan text-dark-900'
                        : isDark ? 'bg-white/5 text-gray-400 hover:bg-white/10' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={`px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-40 ${
                  isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Next →
              </button>
            </div>
          )}

          {/* Page Info */}
          <p className={`text-center text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Showing {((currentPage - 1) * jobsPerPage) + 1}-{Math.min(currentPage * jobsPerPage, jobs.length)} of {jobs.length} jobs
          </p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && jobs.length === 0 && searchHistory.length === 0 && (
        <div className={`text-center py-20 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
        }`}>
          <div className="text-6xl mb-4">🔍</div>
          <h3 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Find Your Dream Job
          </h3>
          <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Search across {availableSources.length} job platforms
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {['React Developer', 'Python', 'Full Stack', 'Data Scientist'].map(q => (
              <button
                key={q}
                onClick={() => { setQuery(q); handleSearch(q); }}
                className={`px-4 py-2 rounded-lg text-sm ${
                  isDark ? 'bg-white/5 text-gray-300 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tier Info */}
      {isFree && (
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-neon-purple/5 border-neon-purple/20' : 'bg-purple-50 border-purple-200'
        }`}>
          <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            <strong>Free Plan:</strong> {availableSources.length} source(s). Upgrade for more sources + AI matching.
          </p>
        </div>
      )}

      {/* Cache Tip */}
      {jobs.length > 0 && (
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-amber-500/5 border-amber-500/20' : 'bg-amber-50 border-amber-200'
        }`}>
          <div className="flex items-start gap-3">
            <span className="text-xl">💡</span>
            <div>
              <p className={`text-sm font-medium mb-1 ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                Tip: Clear Cache When Done
              </p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Search results are cached for quick access. When you're done job hunting, clear the cache from
                <strong> Settings → Data & Sync → Clear AI Finder Cache</strong> or use the "Clear Cache" button above.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AIJobFinderPage
