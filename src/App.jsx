import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Sidebar from './components/Sidebar'
import JobCard from './components/JobCard'
import AddJobModal from './components/AddJobModal'
import DeleteConfirmModal from './components/DeleteConfirmModal'
import AIAnalysisModal from './components/AIAnalysisModal'
import JobDetailModal from './components/JobDetailModal'
import CoverLetterModal from './components/CoverLetterModal'
import EmailTemplatesModal from './components/EmailTemplatesModal'
import ApplicationStreak from './components/ApplicationStreak'
import CompanyBlacklistModal, { useBlacklist } from './components/CompanyBlacklist'
import JobComparisonModal from './components/JobComparisonModal'
import WeeklyReportModal from './components/WeeklyReportModal'
import ResumeMatcherModal from './components/ResumeMatcherModal'
import SkillGapPage from './components/SkillGapPage'
import MarketInsightsPage from './components/MarketInsightsPage'
import ResumeBuilderPage from './components/ResumeBuilderPage'
import InterviewCalendarPage from './components/InterviewCalendarPage'
import SalaryNegotiationModal from './components/SalaryNegotiationModal'
import NotificationPanel from './components/NotificationPanel'
import WhatsNewModal from './components/WhatsNewModal'
import StatsCard from './components/StatsCard'
import FilterBar from './components/FilterBar'
import Login from './components/Login'
import ForgotPassword from './components/ForgotPassword'
import AdminPanel from './components/AdminPanel'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider, useAuth } from './context/AuthContext'
import { NotificationProvider, useNotifications } from './context/NotificationContext'
import { mockJobs, statusConfig } from './lib/mockData'
import { jobsApi, isSupabaseConfigured } from './lib/supabase'
import { useTheme } from './context/ThemeContext'

// Icons
const Icons = {
  plus: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/>
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  refresh: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M23 4v6h-6"/>
      <path d="M1 20v-6h6"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  menu: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="3" y1="12" x2="21" y2="12"/>
      <line x1="3" y1="6" x2="21" y2="6"/>
      <line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  ),
  close: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  inbox: (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M22 12h-6l-2 3h-4l-2-3H2"/>
      <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
    </svg>
  ),
  sun: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  ),
  moon: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  ),
  logout: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
}

// Empty State Component - CENTERED on all screen sizes
function EmptyState({ onAddJob }) {
  const { isDark } = useTheme()

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full flex flex-col items-center justify-center py-16 px-4 col-span-full"
    >
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
        isDark ? 'bg-white/5 text-gray-500' : 'bg-black/5 text-gray-400'
      }`}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M22 12h-6l-2 3h-4l-2-3H2"/>
          <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
        </svg>
      </div>
      <h3 className={`text-base font-medium mb-1 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>No jobs yet</h3>
      <p className={`text-sm mb-6 text-center max-w-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
        Add your first job manually or use the browser extension to save jobs from LinkedIn, Indeed & Glassdoor
      </p>
      <motion.button
        onClick={onAddJob}
        className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
          isDark
            ? 'bg-white/5 hover:bg-white/10 border border-white/10 text-white'
            : 'bg-black/5 hover:bg-black/10 border border-black/10 text-gray-900'
        }`}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Add Job
      </motion.button>
    </motion.div>
  )
}

// Main App Content (authenticated)
function AppContent() {
  const { isDark, toggleTheme } = useTheme()
  const { user, isSuperAdmin, signOut } = useAuth()
  const [jobs, setJobs] = useState([])
  const [activeTab, setActiveTab] = useState('dashboard')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, job: null })
  const [aiAnalysis, setAiAnalysis] = useState({ isOpen: false, job: null })
  const [jobDetail, setJobDetail] = useState({ isOpen: false, job: null })
  const [coverLetter, setCoverLetter] = useState({ isOpen: false, job: null })
  const [emailTemplates, setEmailTemplates] = useState({ isOpen: false, job: null })
  const [blacklistModal, setBlacklistModal] = useState(false)
  const [comparisonModal, setComparisonModal] = useState({ isOpen: false, jobs: [] })
  const [weeklyReportModal, setWeeklyReportModal] = useState(false)
  const [resumeMatcher, setResumeMatcher] = useState({ isOpen: false, job: null })
  const [salaryNegotiation, setSalaryNegotiation] = useState({ isOpen: false, job: null })
  const [selectedForComparison, setSelectedForComparison] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Notifications hook
  const { checkReminders } = useNotifications()

  // Blacklist hook
  const { blacklist, isBlacklisted, updateBlacklist } = useBlacklist()
  const [filters, setFilters] = useState({
    search: '',
    jobType: 'all',
    experience: 'all',
    source: 'all',
    sort: 'newest',
  })
  const [quickFilter, setQuickFilter] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const jobsPerPage = 12

  // Track if initial load is done to prevent re-renders
  const [initialLoadDone, setInitialLoadDone] = useState(false)

  // Load jobs - merge Supabase + localStorage without conflicts
  const loadJobs = async (forceReload = false) => {
    // Skip if already loaded (prevents flicker)
    if (initialLoadDone && !forceReload) return

    const localJobs = JSON.parse(localStorage.getItem('jobhunt_jobs') || '[]')

    if (isSupabaseConfigured() && user) {
      const { data: supabaseJobs, error } = await jobsApi.getAll(user.id)

      if (!error && supabaseJobs) {
        // Create URL map for deduplication
        const jobsByUrl = new Map()

        // Add Supabase jobs first (they have IDs and are synced)
        supabaseJobs.forEach(job => {
          jobsByUrl.set(job.url, job)
        })

        // Add localStorage jobs that aren't in Supabase
        localJobs.forEach(job => {
          if (!jobsByUrl.has(job.url)) {
            jobsByUrl.set(job.url, { ...job, user_id: user.id })
          }
        })

        // Convert to array and sort by date
        const allJobs = Array.from(jobsByUrl.values())
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

        setJobs(allJobs)
        localStorage.setItem('jobhunt_jobs', JSON.stringify(allJobs))

        // Sync local-only jobs to Supabase (in background)
        const localOnlyJobs = localJobs.filter(j =>
          !supabaseJobs.some(sj => sj.url === j.url)
        )
        if (localOnlyJobs.length > 0) {
          syncLocalJobsToSupabase(localOnlyJobs, user.id)
        }
      } else {
        setJobs(localJobs)
      }
    } else {
      setJobs(localJobs)
    }

    setIsLoading(false)
    setInitialLoadDone(true)
  }

  // Sync local-only jobs to Supabase
  const syncLocalJobsToSupabase = async (jobs, userId) => {
    for (const job of jobs) {
      try {
        await jobsApi.create({ ...job, user_id: userId })
      } catch (e) {
        console.log('Failed to sync job:', job.title)
      }
    }
    // Reload after sync
    setTimeout(() => loadJobs(true), 1000)
  }

  useEffect(() => {
    setInitialLoadDone(false)
    loadJobs()

    // Reload when extension syncs jobs
    const handleSyncEvent = () => loadJobs(true)
    window.addEventListener('jobhunt-job-added', handleSyncEvent)
    window.addEventListener('jobhunt-extension-synced', handleSyncEvent)

    return () => {
      window.removeEventListener('jobhunt-job-added', handleSyncEvent)
      window.removeEventListener('jobhunt-extension-synced', handleSyncEvent)
    }
  }, [user])

  // Check for notification reminders when jobs change
  useEffect(() => {
    if (jobs.length > 0) {
      checkReminders(jobs)
    }
  }, [jobs, checkReminders])

  // Calculate stats
  const stats = useMemo(() => ({
    total: jobs.length,
    saved: jobs.filter(j => j.status === 'saved').length,
    applied: jobs.filter(j => j.status === 'applied').length,
    interview: jobs.filter(j => j.status === 'interview').length,
    offer: jobs.filter(j => j.status === 'offer').length,
    rejected: jobs.filter(j => j.status === 'rejected').length,
    avgMatch: jobs.length ? Math.round(jobs.reduce((acc, j) => acc + (j.match_score || 0), 0) / jobs.length) : 0,
  }), [jobs])

  // Filter jobs
  const filteredJobs = useMemo(() => {
    let result = [...jobs]

    // Filter out blacklisted companies
    result = result.filter(j => !isBlacklisted(j.company))

    if (['saved', 'applied', 'interview', 'offers'].includes(activeTab)) {
      const statusMap = { offers: 'offer' }
      const status = statusMap[activeTab] || activeTab
      result = result.filter(j => j.status === status)
    }

    // Apply quick filters
    if (quickFilter === 'thisWeek') {
      const oneWeekAgo = new Date()
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
      result = result.filter(j => new Date(j.created_at) >= oneWeekAgo)
    }

    if (quickFilter === 'priority') {
      result = result.filter(j => j.tags?.includes('Priority'))
    }

    if (quickFilter === 'followUp') {
      result = result.filter(j => {
        if (!j.follow_up_date) return false
        return new Date(j.follow_up_date) <= new Date()
      })
    }

    if (filters.search) {
      const search = filters.search.toLowerCase()
      result = result.filter(j =>
        j.title?.toLowerCase().includes(search) ||
        j.company?.toLowerCase().includes(search) ||
        j.location?.toLowerCase().includes(search)
      )
    }

    if (filters.jobType !== 'all') {
      result = result.filter(j => j.job_type === filters.jobType)
    }

    if (filters.experience !== 'all') {
      result = result.filter(j => j.experience_level === filters.experience)
    }

    if (filters.source !== 'all') {
      result = result.filter(j => j.source === filters.source)
    }

    if (filters.sort === 'newest') {
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    } else if (filters.sort === 'match') {
      result.sort((a, b) => (b.match_score || 0) - (a.match_score || 0))
    } else if (filters.sort === 'salary') {
      result.sort((a, b) => (b.salary_max || 0) - (a.salary_max || 0))
    }

    return result
  }, [jobs, activeTab, filters, quickFilter, isBlacklisted])

  // Pagination
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage)
  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * jobsPerPage,
    currentPage * jobsPerPage
  )

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [activeTab, filters, quickFilter])

  // Add job
  const handleAddJob = async (jobData) => {
    const newJob = {
      ...jobData,
      id: jobData.id || crypto.randomUUID(),
      created_at: new Date().toISOString(),
    }

    if (isSupabaseConfigured() && user) {
      const { data, error } = await jobsApi.add(newJob, user.id)
      if (!error && data) {
        setJobs(prev => [data, ...prev])
      }
    }

    // Save to localStorage
    const localJobs = JSON.parse(localStorage.getItem('jobhunt_jobs') || '[]')
    localJobs.unshift(newJob)
    localStorage.setItem('jobhunt_jobs', JSON.stringify(localJobs))

    if (!isSupabaseConfigured() || !user) {
      setJobs(prev => [newJob, ...prev])
    }
  }

  // Update status
  const handleStatusChange = async (id, newStatus) => {
    setJobs(prev => prev.map(j =>
      j.id === id ? { ...j, status: newStatus, applied_date: newStatus === 'applied' ? new Date().toISOString() : j.applied_date } : j
    ))

    if (isSupabaseConfigured()) {
      await jobsApi.updateStatus(id, newStatus)
    }

    const localJobs = JSON.parse(localStorage.getItem('jobhunt_jobs') || '[]')
    const updatedLocal = localJobs.map(j =>
      j.id === id ? { ...j, status: newStatus } : j
    )
    localStorage.setItem('jobhunt_jobs', JSON.stringify(updatedLocal))
  }

  // Show delete confirmation
  const handleDeleteJob = (id) => {
    const job = jobs.find(j => j.id === id)
    if (job) {
      setDeleteConfirm({ isOpen: true, job })
    }
  }

  // Actually delete job after confirmation
  const confirmDeleteJob = async (id) => {
    // Close the confirmation modal first
    setDeleteConfirm({ isOpen: false, job: null })

    // Delete from localStorage FIRST
    const localJobs = JSON.parse(localStorage.getItem('jobhunt_jobs') || '[]')
    const filtered = localJobs.filter(j => j.id !== id)
    localStorage.setItem('jobhunt_jobs', JSON.stringify(filtered))

    // Delete from Supabase
    if (isSupabaseConfigured()) {
      await jobsApi.delete(id)
    }

    // Update state AFTER localStorage is updated
    setJobs(prev => prev.filter(j => j.id !== id))
  }

  // Handle sign out
  const handleSignOut = async () => {
    await signOut()
  }

  // Handle AI analysis
  const handleAIAnalysis = (job) => {
    setAiAnalysis({ isOpen: true, job })
  }

  // Handle view job details
  const handleViewJob = (job) => {
    setJobDetail({ isOpen: true, job })
  }

  // Handle cover letter
  const handleCoverLetter = (job) => {
    setCoverLetter({ isOpen: true, job })
  }

  // Handle resume matcher
  const handleResumeMatcher = (job) => {
    setResumeMatcher({ isOpen: true, job })
  }

  // Handle salary negotiation
  const handleSalaryNegotiation = (job) => {
    setSalaryNegotiation({ isOpen: true, job })
  }

  // Handle job comparison selection
  const [comparisonLimitAlert, setComparisonLimitAlert] = useState(false)

  const handleToggleComparison = (job) => {
    setSelectedForComparison(prev => {
      const exists = prev.find(j => j.id === job.id)
      if (exists) {
        return prev.filter(j => j.id !== job.id)
      }
      if (prev.length >= 4) {
        setComparisonLimitAlert(true)
        setTimeout(() => setComparisonLimitAlert(false), 3000)
        return prev // Max 4 jobs for comparison
      }
      return [...prev, job]
    })
  }

  const handleOpenComparison = () => {
    if (selectedForComparison.length >= 2) {
      setComparisonModal({ isOpen: true, jobs: selectedForComparison })
    }
  }

  // Handle update job (notes, tags, follow-up)
  const handleUpdateJob = async (id, updates) => {
    // Update state
    setJobs(prev => prev.map(j =>
      j.id === id ? { ...j, ...updates } : j
    ))

    // Update localStorage
    const localJobs = JSON.parse(localStorage.getItem('jobhunt_jobs') || '[]')
    const updatedLocal = localJobs.map(j =>
      j.id === id ? { ...j, ...updates } : j
    )
    localStorage.setItem('jobhunt_jobs', JSON.stringify(updatedLocal))

    // Update Supabase if configured
    if (isSupabaseConfigured()) {
      await jobsApi.update(id, updates)
    }
  }

  // Export jobs to CSV
  const handleExportCSV = () => {
    const headers = ['Title', 'Company', 'Location', 'Status', 'Job Type', 'Source', 'Salary Min', 'Salary Max', 'Match Score', 'Applied Date', 'Notes', 'Tags', 'Follow Up', 'URL', 'Created At']

    const csvContent = [
      headers.join(','),
      ...jobs.map(job => [
        `"${(job.title || '').replace(/"/g, '""')}"`,
        `"${(job.company || '').replace(/"/g, '""')}"`,
        `"${(job.location || '').replace(/"/g, '""')}"`,
        job.status || '',
        job.job_type || '',
        job.source || '',
        job.salary_min || '',
        job.salary_max || '',
        job.match_score || '',
        job.applied_date || '',
        `"${(job.notes || '').replace(/"/g, '""')}"`,
        `"${(job.tags || []).join('; ')}"`,
        job.follow_up_date || '',
        job.url || '',
        job.created_at || ''
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `jobhunt-export-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  const getPageTitle = () => {
    const titles = {
      dashboard: 'Dashboard',
      jobs: 'All Jobs',
      saved: 'Saved Jobs',
      applied: 'Applied Jobs',
      interview: 'Interviews',
      offers: 'Job Offers',
      admin: 'Admin Dashboard',
      extension: 'Browser Extension',
      settings: 'Settings',
      analytics: 'Analytics',
      skillGap: 'Skill Gap Analysis',
      marketInsights: 'Market Insights',
      resumeBuilder: 'Resume Builder',
      interviewCalendar: 'Interview Calendar',
    }
    return titles[activeTab] || 'Dashboard'
  }

  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors ${
        isDark ? 'bg-dark-900' : 'bg-light-100'
      }`}>
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors ${isDark ? 'bg-dark-900' : 'bg-light-100'}`}>
      {/* Mobile Header */}
      <div className={`lg:hidden fixed top-0 left-0 right-0 z-50 backdrop-blur-xl border-b px-4 py-3 transition-colors ${
        isDark
          ? 'bg-dark-800/80 border-white/5'
          : 'bg-white/80 border-black/5'
      }`}>
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">
            <span className={isDark ? 'text-white' : 'text-gray-900'}>JobHunt</span>
            <span className="text-neon-cyan">AI</span>
          </h1>
          <div className="flex items-center gap-2">
            {/* Mobile Theme Toggle */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg transition-colors ${
                isDark
                  ? 'text-gray-400 hover:text-white hover:bg-white/10'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-black/10'
              }`}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? Icons.sun : Icons.moon}
            </button>
            <button
              onClick={handleSignOut}
              className={`p-2 rounded-lg transition-colors ${
                isDark
                  ? 'text-gray-400 hover:text-white hover:bg-white/10'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-black/10'
              }`}
              title="Sign Out"
            >
              {Icons.logout}
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`p-2 transition-colors ${
                isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {isMobileMenuOpen ? Icons.close : Icons.menu}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`lg:hidden fixed inset-0 z-40 backdrop-blur-sm ${
                isDark ? 'bg-dark-900/80' : 'bg-black/20'
              }`}
              onClick={() => setIsMobileMenuOpen(false)}
            />
            {/* Sidebar Panel */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25, ease: 'easeOut' }}
              className="lg:hidden fixed left-0 top-0 bottom-0 z-50 w-64"
              onClick={(e) => e.stopPropagation()}
            >
              <Sidebar
                activeTab={activeTab}
                setActiveTab={(tab) => {
                  setActiveTab(tab)
                  setIsMobileMenuOpen(false)
                }}
                stats={stats}
                isMobile={true}
                user={user}
                isSuperAdmin={isSuperAdmin}
                onSignOut={handleSignOut}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar - Fixed */}
      <div className="hidden lg:block fixed left-0 top-0 h-screen z-40">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          stats={stats}
          user={user}
          isSuperAdmin={isSuperAdmin}
          onSignOut={handleSignOut}
        />
      </div>

      {/* Main Content */}
      <main className="lg:ml-64 min-h-screen p-4 lg:p-6 pt-20 lg:pt-6 pb-24 lg:pb-6">
        {/* Admin Panel */}
        {activeTab === 'admin' && (
          <ProtectedRoute requireAdmin>
            <AdminPanel />
          </ProtectedRoute>
        )}

        {/* Regular Dashboard Content */}
        {activeTab !== 'admin' && (
          <>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className={`text-xl lg:text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {getPageTitle()}
                </h1>
                <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  {activeTab === 'dashboard'
                    ? 'Overview of your job hunting progress'
                    : `${filteredJobs.length} jobs found`
                  }
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!isSupabaseConfigured() && (
                  <div className="px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-yellow-500 text-xs">
                    Demo Mode
                  </div>
                )}
                {user && (
                  <div className="hidden sm:block px-3 py-1.5 bg-neon-cyan/10 border border-neon-cyan/20 rounded-lg text-neon-cyan text-xs truncate max-w-[200px]">
                    {user.email}
                  </div>
                )}
                <NotificationPanel />
                <button
                  onClick={loadJobs}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark
                      ? 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                      : 'bg-black/5 text-gray-500 hover:text-gray-900 hover:bg-black/10'
                  }`}
                  title="Refresh"
                >
                  {Icons.refresh}
                </button>
              </div>
            </div>

            {/* Dashboard View */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <StatsCard title="Total Jobs" value={stats.total} icon="briefcase" color="cyan" />
                  <StatsCard title="Applied" value={stats.applied} icon="send" color="purple" trend={stats.applied > 0 ? 12 : 0} />
                  <StatsCard title="Interviews" value={stats.interview} icon="users" color="orange" />
                  <StatsCard title="Avg Match" value={`${stats.avgMatch}%`} icon="target" color="green" />
                </div>

                {/* Pipeline Overview */}
                <div className={`rounded-xl p-4 lg:p-5 border transition-colors ${
                  isDark
                    ? 'bg-white/[0.02] border-white/5'
                    : 'bg-white border-black/5 shadow-sm'
                }`}>
                  <h2 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Application Pipeline
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 lg:gap-3">
                    {['saved', 'applied', 'interview', 'offer', 'rejected'].map((status) => {
                      const config = statusConfig[status]
                      const count = stats[status] || 0
                      return (
                        <motion.div
                          key={status}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setActiveTab(status === 'offer' ? 'offers' : status)}
                          className={`p-3 lg:p-4 rounded-lg cursor-pointer transition-all border ${
                            isDark
                              ? 'bg-white/[0.02] hover:bg-white/[0.04] border-white/5 hover:border-white/10'
                              : 'bg-gray-50 hover:bg-gray-100 border-black/5 hover:border-black/10'
                          }`}
                        >
                          <div className="text-xl mb-1">{config.icon}</div>
                          <div className={`text-xl lg:text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {count}
                          </div>
                          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{config.label}</div>
                        </motion.div>
                      )
                    })}
                  </div>
                </div>

                {/* Application Streak */}
                <div className="grid md:grid-cols-2 gap-6">
                  <ApplicationStreak jobs={jobs} />

                  {/* Quick Actions */}
                  <div className={`rounded-xl border overflow-hidden ${
                    isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
                  }`}>
                    <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                      <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Quick Actions
                      </h3>
                    </div>
                    <div className="p-4 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setIsAddModalOpen(true)}
                        className={`p-3 rounded-lg text-left transition-colors ${
                          isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-lg mb-1 block">➕</span>
                        <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Add Job</span>
                      </button>
                      <button
                        onClick={() => setBlacklistModal(true)}
                        className={`p-3 rounded-lg text-left transition-colors ${
                          isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-lg mb-1 block">🚫</span>
                        <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Blacklist</span>
                        {blacklist.length > 0 && (
                          <span className="ml-1 text-[10px] text-red-400">({blacklist.length})</span>
                        )}
                      </button>
                      <button
                        onClick={() => setWeeklyReportModal(true)}
                        className={`p-3 rounded-lg text-left transition-colors ${
                          isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-lg mb-1 block">📊</span>
                        <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Weekly Report</span>
                      </button>
                      <button
                        onClick={() => setEmailTemplates({ isOpen: true, job: null })}
                        className={`p-3 rounded-lg text-left transition-colors ${
                          isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-lg mb-1 block">📧</span>
                        <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Email Templates</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Comparison Bar for Dashboard */}
                {selectedForComparison.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-3 rounded-xl border flex items-center justify-between ${
                      isDark ? 'bg-neon-purple/10 border-neon-purple/20' : 'bg-purple-50 border-purple-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-neon-purple text-lg">⚖️</span>
                      <span className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {selectedForComparison.length} job{selectedForComparison.length !== 1 ? 's' : ''} selected for comparison
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedForComparison([])}
                        className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
                          isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        Clear
                      </button>
                      <button
                        onClick={handleOpenComparison}
                        disabled={selectedForComparison.length < 2}
                        className="px-4 py-1.5 bg-neon-purple text-white rounded-lg text-xs font-medium hover:bg-neon-purple/80 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Compare Jobs
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Recent Jobs */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Recent Jobs</h2>
                    <button
                      onClick={() => setActiveTab('jobs')}
                      className="text-xs text-neon-cyan hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {jobs.filter(j => !isBlacklisted(j.company)).length > 0 ? (
                      jobs.filter(j => !isBlacklisted(j.company)).slice(0, 6).map((job) => (
                        <JobCard
                          key={job.id}
                          job={job}
                          onStatusChange={handleStatusChange}
                          onDelete={handleDeleteJob}
                          onView={handleViewJob}
                          onAIAnalysis={handleAIAnalysis}
                          onCoverLetter={handleCoverLetter}
                          onResumeMatcher={handleResumeMatcher}
                          onToggleComparison={handleToggleComparison}
                          isSelectedForComparison={selectedForComparison.some(j => j.id === job.id)}
                        />
                      ))
                    ) : (
                      <EmptyState onAddJob={() => setIsAddModalOpen(true)} />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Jobs List View */}
            {['jobs', 'saved', 'applied', 'interview', 'offers'].includes(activeTab) && (
              <div>
                <FilterBar
                  filters={filters}
                  setFilters={setFilters}
                  onAddJob={() => setIsAddModalOpen(true)}
                  jobs={jobs}
                  onQuickFilter={setQuickFilter}
                />

                {/* Comparison Bar */}
                {selectedForComparison.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`mb-4 p-3 rounded-xl border flex items-center justify-between ${
                      isDark ? 'bg-neon-purple/10 border-neon-purple/20' : 'bg-purple-50 border-purple-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-neon-purple text-lg">⚖️</span>
                      <span className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {selectedForComparison.length} job{selectedForComparison.length !== 1 ? 's' : ''} selected for comparison
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedForComparison([])}
                        className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
                          isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        Clear
                      </button>
                      <button
                        onClick={handleOpenComparison}
                        disabled={selectedForComparison.length < 2}
                        className="px-4 py-1.5 bg-neon-purple text-white rounded-lg text-xs font-medium hover:bg-neon-purple/80 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Compare Jobs
                      </button>
                    </div>
                  </motion.div>
                )}

                <AnimatePresence mode="popLayout">
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {paginatedJobs.length > 0 ? (
                      paginatedJobs.map((job) => (
                        <JobCard
                          key={job.id}
                          job={job}
                          onStatusChange={handleStatusChange}
                          onDelete={handleDeleteJob}
                          onView={handleViewJob}
                          onAIAnalysis={handleAIAnalysis}
                          onCoverLetter={handleCoverLetter}
                          onResumeMatcher={handleResumeMatcher}
                          onToggleComparison={handleToggleComparison}
                          isSelectedForComparison={selectedForComparison.some(j => j.id === job.id)}
                        />
                      ))
                    ) : (
                      <EmptyState onAddJob={() => setIsAddModalOpen(true)} />
                    )}
                  </div>
                </AnimatePresence>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-6">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className={`p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                        isDark
                          ? 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-900'
                      }`}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="15 18 9 12 15 6"/>
                      </svg>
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
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                              currentPage === pageNum
                                ? 'bg-neon-cyan text-black'
                                : isDark
                                  ? 'text-gray-400 hover:bg-white/10 hover:text-white'
                                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                            }`}
                          >
                            {pageNum}
                          </button>
                        )
                      })}
                    </div>

                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className={`p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                        isDark
                          ? 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-900'
                      }`}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </button>

                    <span className={`ml-2 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      {filteredJobs.length} jobs
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Extension Page */}
            {activeTab === 'extension' && <ExtensionPage />}

            {/* Settings Page */}
            {activeTab === 'settings' && (
              <SettingsPage
                user={user}
                isSuperAdmin={isSuperAdmin}
                onClearData={() => { localStorage.removeItem('jobhunt_jobs'); loadJobs(); }}
                onSync={loadJobs}
                onExportCSV={handleExportCSV}
                onEmailTemplates={() => setEmailTemplates({ isOpen: true, job: null })}
                onBlacklist={() => setBlacklistModal(true)}
                onWeeklyReport={() => setWeeklyReportModal(true)}
                onSignOut={handleSignOut}
                jobsCount={jobs.length}
                blacklistCount={blacklist.length}
              />
            )}

            {/* Analytics Page */}
            {activeTab === 'analytics' && (
              <AnalyticsPage jobs={jobs} stats={stats} />
            )}

            {/* AI Tools Pages */}
            {activeTab === 'skillGap' && (
              <SkillGapPage jobs={jobs} />
            )}

            {activeTab === 'marketInsights' && (
              <MarketInsightsPage jobs={jobs} />
            )}

            {activeTab === 'resumeBuilder' && (
              <ResumeBuilderPage jobs={jobs} />
            )}

            {activeTab === 'interviewCalendar' && (
              <InterviewCalendarPage jobs={jobs} onUpdateJob={handleUpdateJob} />
            )}
          </>
        )}
      </main>

      {/* Add Job Modal */}
      <AddJobModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddJob}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteConfirm.isOpen}
        job={deleteConfirm.job}
        onConfirm={confirmDeleteJob}
        onCancel={() => setDeleteConfirm({ isOpen: false, job: null })}
      />

      {/* AI Analysis Modal */}
      <AIAnalysisModal
        isOpen={aiAnalysis.isOpen}
        job={aiAnalysis.job}
        onClose={() => setAiAnalysis({ isOpen: false, job: null })}
      />

      {/* Job Detail Modal */}
      <JobDetailModal
        isOpen={jobDetail.isOpen}
        job={jobDetail.job}
        onClose={() => setJobDetail({ isOpen: false, job: null })}
        onUpdate={handleUpdateJob}
      />

      {/* Cover Letter Modal */}
      <CoverLetterModal
        isOpen={coverLetter.isOpen}
        job={coverLetter.job}
        onClose={() => setCoverLetter({ isOpen: false, job: null })}
      />

      {/* Email Templates Modal */}
      <EmailTemplatesModal
        isOpen={emailTemplates.isOpen}
        job={emailTemplates.job}
        onClose={() => setEmailTemplates({ isOpen: false, job: null })}
      />

      {/* Company Blacklist Modal */}
      <CompanyBlacklistModal
        isOpen={blacklistModal}
        onClose={() => setBlacklistModal(false)}
        onUpdate={updateBlacklist}
      />

      {/* Job Comparison Modal */}
      <JobComparisonModal
        isOpen={comparisonModal.isOpen}
        jobs={comparisonModal.jobs}
        onClose={() => {
          setComparisonModal({ isOpen: false, jobs: [] })
          setSelectedForComparison([])
        }}
      />

      {/* Weekly Report Modal */}
      <WeeklyReportModal
        isOpen={weeklyReportModal}
        jobs={jobs}
        stats={stats}
        onClose={() => setWeeklyReportModal(false)}
      />

      {/* Resume Matcher Modal */}
      <ResumeMatcherModal
        isOpen={resumeMatcher.isOpen}
        job={resumeMatcher.job}
        onClose={() => setResumeMatcher({ isOpen: false, job: null })}
      />

      {/* Salary Negotiation Modal */}
      <SalaryNegotiationModal
        isOpen={salaryNegotiation.isOpen}
        job={salaryNegotiation.job}
        onClose={() => setSalaryNegotiation({ isOpen: false, job: null })}
      />

      {/* What's New Modal - Shows on version update */}
      <WhatsNewModal />

      {/* Comparison Limit Alert */}
      <AnimatePresence>
        {comparisonLimitAlert && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={`fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 ${
              isDark ? 'bg-dark-800 border border-neon-orange/30' : 'bg-white border border-orange-200 shadow-xl'
            }`}
          >
            <span className="text-xl">⚠️</span>
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Maximum 4 jobs
              </p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                You can only compare up to 4 jobs at a time
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Nav */}
      <div className={`lg:hidden fixed bottom-0 left-0 right-0 backdrop-blur-xl border-t px-2 py-2 z-30 transition-colors ${
        isDark
          ? 'bg-dark-800/80 border-white/5'
          : 'bg-white/80 border-black/5'
      }`}>
        <div className="flex justify-around">
          {[
            { id: 'dashboard', label: 'Home', icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/>
                <rect x="14" y="14" width="7" height="7" rx="1"/>
              </svg>
            )},
            { id: 'jobs', label: 'Jobs', icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="7" width="20" height="14" rx="2"/>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
              </svg>
            )},
            { id: 'saved', label: 'Saved', icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
            )},
            { id: 'extension', label: 'Extension', icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
              </svg>
            )},
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center py-2 px-4 rounded-lg transition-colors ${
                activeTab === item.id
                  ? 'text-neon-cyan'
                  : isDark ? 'text-gray-500' : 'text-gray-400'
              }`}
            >
              {item.icon}
              <span className="text-[10px] mt-1">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// Auth Wrapper Component
function AuthWrapper() {
  const { user, loading } = useAuth()
  const { isDark } = useTheme()
  const [authView, setAuthView] = useState('login') // 'login' or 'forgot' only - no signup

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-dark-900' : 'bg-light-100'}`}>
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    if (authView === 'forgot') {
      return <ForgotPassword onBackToLogin={() => setAuthView('login')} />
    }
    return (
      <Login
        onForgotPassword={() => setAuthView('forgot')}
      />
    )
  }

  return <AppContent />
}

// Main App with Auth Provider
function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AuthWrapper />
      </NotificationProvider>
    </AuthProvider>
  )
}

// Extension Page Component
function ExtensionPage() {
  const { isDark } = useTheme()

  return (
    <div className="max-w-2xl mx-auto">
      <div className={`rounded-xl p-6 border mb-4 transition-colors ${
        isDark
          ? 'bg-white/[0.02] border-white/5'
          : 'bg-white border-black/5 shadow-sm'
      }`}>
        <div className="text-center mb-8">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-neon-cyan ${
            isDark ? 'bg-white/5' : 'bg-cyan-50'
          }`}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
            </svg>
          </div>
          <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Chrome Extension
          </h2>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Save jobs from LinkedIn, Indeed, and Glassdoor with one click
          </p>
        </div>

        {/* Installation Steps */}
        <div className="space-y-3 mb-8">
          <h3 className={`text-xs font-medium uppercase tracking-wider mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Installation
          </h3>

          {[
            { step: '1', title: 'Open Chrome Extensions', desc: 'chrome://extensions/' },
            { step: '2', title: 'Enable Developer Mode', desc: 'Toggle in top-right corner' },
            { step: '3', title: 'Load Unpacked', desc: 'Select job-hunt-ai/extension folder' },
            { step: '4', title: 'Done!', desc: 'Extension icon appears in toolbar', done: true },
          ].map((item) => (
            <div key={item.step} className={`flex gap-3 p-3 rounded-lg ${
              isDark ? 'bg-white/[0.02]' : 'bg-gray-50'
            }`}>
              <span className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-medium ${
                item.done
                  ? 'bg-neon-green/10 text-neon-green'
                  : isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-200 text-gray-500'
              }`}>
                {item.done ? '✓' : item.step}
              </span>
              <div>
                <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.title}</p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Features */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: '💾', title: 'One-Click Save', desc: 'Save any job instantly' },
            { icon: '🤖', title: 'Auto-Extract', desc: 'Title, company, salary' },
            { icon: '🎯', title: 'Match Score', desc: 'AI skill matching' },
            { icon: '🔄', title: 'Auto Sync', desc: 'Syncs to dashboard' },
          ].map((item) => (
            <div key={item.title} className={`p-3 rounded-lg ${
              isDark ? 'bg-white/[0.02]' : 'bg-gray-50'
            }`}>
              <span className="text-lg mb-1 block">{item.icon}</span>
              <h4 className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.title}</h4>
              <p className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Supported Sites */}
      <div className="text-center">
        <p className={`text-xs mb-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Supported platforms</p>
        <div className="flex justify-center gap-2">
          <span className="px-3 py-1.5 bg-blue-500/10 text-blue-400 rounded-md text-xs">LinkedIn</span>
          <span className="px-3 py-1.5 bg-purple-500/10 text-purple-400 rounded-md text-xs">Indeed</span>
          <span className="px-3 py-1.5 bg-green-500/10 text-green-400 rounded-md text-xs">Glassdoor</span>
        </div>
      </div>
    </div>
  )
}

// Settings Section Component
function SettingsSection({ title, icon, children, isDark, defaultOpen = true }) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className={`rounded-xl border overflow-hidden transition-colors ${
      isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
    }`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between p-4 transition-colors ${
          isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="text-lg">{icon}</span>
          <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
        </div>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`transition-transform ${isOpen ? 'rotate-180' : ''} ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className={`p-4 pt-0 border-t ${isDark ? 'border-white/5' : 'border-black/5'}`}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Settings Page Component
function SettingsPage({ user, isSuperAdmin, onClearData, onSync, onExportCSV, onSignOut, jobsCount, onEmailTemplates, onBlacklist, onWeeklyReport, blacklistCount }) {
  const { isDark, toggleTheme, scheduleSettings, updateSchedule } = useTheme()

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Profile Section */}
      <SettingsSection title="Profile" icon="👤" isDark={isDark}>
        <div className="space-y-3 pt-3">
          <div className="flex items-center gap-4">
            <div className={`w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-semibold ${
              isDark ? 'bg-neon-cyan/10 text-neon-cyan' : 'bg-cyan-50 text-cyan-600'
            }`}>
              {user?.email?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="flex-1">
              <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {user?.user_metadata?.full_name || 'User'}
              </p>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {user?.email}
              </p>
              {isSuperAdmin && (
                <span className="inline-block mt-1 px-2 py-0.5 bg-neon-purple/10 text-neon-purple text-xs rounded-md font-medium">
                  Super Admin
                </span>
              )}
            </div>
          </div>
        </div>
      </SettingsSection>

      {/* Appearance Section */}
      <SettingsSection title="Appearance" icon="🎨" isDark={isDark}>
        <div className="pt-3 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Dark Mode</p>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Toggle dark/light theme</p>
            </div>
            <button
              onClick={toggleTheme}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                isDark ? 'bg-neon-cyan' : 'bg-gray-300'
              }`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                isDark ? 'translate-x-7' : 'translate-x-1'
              }`} />
            </button>
          </div>

          {/* Auto Theme Schedule */}
          <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Auto Schedule</p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Switch theme based on time</p>
              </div>
              <button
                onClick={() => updateSchedule({ enabled: !scheduleSettings.enabled })}
                className={`relative w-10 h-5 rounded-full transition-colors ${
                  scheduleSettings.enabled ? 'bg-neon-cyan' : isDark ? 'bg-white/20' : 'bg-gray-300'
                }`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  scheduleSettings.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`} />
              </button>
            </div>
            {scheduleSettings.enabled && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Light Mode From</label>
                  <input
                    type="time"
                    value={scheduleSettings.lightStart}
                    onChange={(e) => updateSchedule({ lightStart: e.target.value })}
                    className={`w-full mt-1 px-2 py-1.5 rounded text-sm ${
                      isDark ? 'bg-white/5 text-white border-white/10' : 'bg-white text-gray-900 border-gray-200'
                    } border`}
                  />
                </div>
                <div>
                  <label className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Dark Mode From</label>
                  <input
                    type="time"
                    value={scheduleSettings.darkStart}
                    onChange={(e) => updateSchedule({ darkStart: e.target.value })}
                    className={`w-full mt-1 px-2 py-1.5 rounded text-sm ${
                      isDark ? 'bg-white/5 text-white border-white/10' : 'bg-white text-gray-900 border-gray-200'
                    } border`}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </SettingsSection>

      {/* Tools Section */}
      <SettingsSection title="Tools & Resources" icon="🛠️" isDark={isDark}>
        <div className="grid grid-cols-2 gap-2 pt-3">
          <button
            onClick={onEmailTemplates}
            className={`p-3 rounded-lg text-left transition-colors ${
              isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
            }`}
          >
            <span className="text-lg mb-1 block">📧</span>
            <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Email Templates</span>
            <span className={`text-[10px] block ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Professional templates</span>
          </button>
          <button
            onClick={onWeeklyReport}
            className={`p-3 rounded-lg text-left transition-colors ${
              isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
            }`}
          >
            <span className="text-lg mb-1 block">📊</span>
            <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Weekly Report</span>
            <span className={`text-[10px] block ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Download progress</span>
          </button>
          <button
            onClick={onBlacklist}
            className={`p-3 rounded-lg text-left transition-colors ${
              isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
            }`}
          >
            <span className="text-lg mb-1 block">🚫</span>
            <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Blacklist {blacklistCount > 0 && <span className="text-red-400">({blacklistCount})</span>}
            </span>
            <span className={`text-[10px] block ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Block companies</span>
          </button>
          <button
            onClick={onExportCSV}
            disabled={jobsCount === 0}
            className={`p-3 rounded-lg text-left transition-colors disabled:opacity-50 ${
              isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
            }`}
          >
            <span className="text-lg mb-1 block">📥</span>
            <span className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Export CSV</span>
            <span className={`text-[10px] block ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{jobsCount} jobs</span>
          </button>
        </div>
      </SettingsSection>

      {/* Data & Sync Section */}
      <SettingsSection title="Data & Sync" icon="🔄" isDark={isDark}>
        <div className="space-y-2 pt-3">
          <button
            onClick={onSync}
            className="w-full py-2.5 bg-neon-cyan/10 text-neon-cyan rounded-lg hover:bg-neon-cyan/20 transition-colors text-sm font-medium flex items-center justify-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
            </svg>
            Sync from Extension
          </button>
          <button
            onClick={onClearData}
            className={`w-full py-2.5 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 ${
              isDark ? 'bg-white/5 text-gray-400 hover:bg-red-500/10 hover:text-red-400' : 'bg-gray-100 text-gray-500 hover:bg-red-50 hover:text-red-500'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
            Clear Local Data
          </button>
        </div>
      </SettingsSection>

      {/* Account Section */}
      <SettingsSection title="Account" icon="⚙️" isDark={isDark} defaultOpen={false}>
        <div className="pt-3">
          <button
            onClick={onSignOut}
            className="w-full py-2.5 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors text-sm font-medium flex items-center justify-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Sign Out
          </button>
        </div>
      </SettingsSection>

      {/* Version Info */}
      <div className={`text-center py-4 text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
        JobHunt AI v1.4.0
      </div>
    </div>
  )
}

// Analytics Page Component
function AnalyticsPage({ jobs, stats }) {
  const { isDark } = useTheme()

  // Calculate analytics data
  const sourceStats = jobs.reduce((acc, job) => {
    acc[job.source] = (acc[job.source] || 0) + 1
    return acc
  }, {})

  const jobTypeStats = jobs.reduce((acc, job) => {
    acc[job.job_type || 'unknown'] = (acc[job.job_type || 'unknown'] || 0) + 1
    return acc
  }, {})

  const weeklyData = () => {
    const weeks = {}
    jobs.forEach(job => {
      const date = new Date(job.created_at)
      const weekStart = new Date(date)
      weekStart.setDate(date.getDate() - date.getDay())
      const key = weekStart.toISOString().split('T')[0]
      weeks[key] = (weeks[key] || 0) + 1
    })
    return Object.entries(weeks).slice(-8).map(([date, count]) => ({ date, count }))
  }

  const avgMatchBySource = () => {
    const sourceTotals = {}
    const sourceCounts = {}
    jobs.forEach(job => {
      if (job.match_score) {
        sourceTotals[job.source] = (sourceTotals[job.source] || 0) + job.match_score
        sourceCounts[job.source] = (sourceCounts[job.source] || 0) + 1
      }
    })
    return Object.keys(sourceTotals).map(source => ({
      source,
      avg: Math.round(sourceTotals[source] / sourceCounts[source])
    }))
  }

  const responseRate = stats.applied > 0 ? Math.round(((stats.interview + stats.offer) / stats.applied) * 100) : 0

  const appliedJobs = jobs.filter(j => j.status === 'applied' && j.applied_date)
  const avgDaysSinceApply = appliedJobs.length > 0
    ? Math.round(appliedJobs.reduce((acc, j) => {
        return acc + Math.floor((new Date() - new Date(j.applied_date)) / (1000 * 60 * 60 * 24))
      }, 0) / appliedJobs.length)
    : 0

  const followUpsDue = jobs.filter(j => {
    if (!j.follow_up_date) return false
    return new Date(j.follow_up_date) <= new Date()
  }).length

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className="text-2xl font-bold text-neon-cyan">{responseRate}%</div>
          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Response Rate</div>
        </div>
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className="text-2xl font-bold text-neon-purple">{avgDaysSinceApply}</div>
          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Avg Days Since Apply</div>
        </div>
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className="text-2xl font-bold text-neon-green">{stats.avgMatch}%</div>
          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Avg Match Score</div>
        </div>
        <div className={`p-4 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className={`text-2xl font-bold ${followUpsDue > 0 ? 'text-neon-orange' : 'text-gray-400'}`}>
            {followUpsDue}
          </div>
          <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Follow-ups Due</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Jobs by Source */}
        <div className={`p-5 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Jobs by Source</h3>
          <div className="space-y-3">
            {Object.entries(sourceStats).map(([source, count]) => {
              const percentage = Math.round((count / jobs.length) * 100)
              const colors = {
                linkedin: 'bg-blue-500',
                indeed: 'bg-purple-500',
                glassdoor: 'bg-green-500',
                manual: 'bg-gray-500'
              }
              return (
                <div key={source}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className={`capitalize ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{source}</span>
                    <span className={isDark ? 'text-white' : 'text-gray-900'}>{count} ({percentage}%)</span>
                  </div>
                  <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                    <div
                      className={`h-full rounded-full ${colors[source] || 'bg-gray-500'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Jobs by Type */}
        <div className={`p-5 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Jobs by Type</h3>
          <div className="space-y-3">
            {Object.entries(jobTypeStats).map(([type, count]) => {
              const percentage = Math.round((count / jobs.length) * 100)
              const colors = {
                remote: 'bg-neon-green',
                hybrid: 'bg-neon-cyan',
                onsite: 'bg-neon-purple',
                unknown: 'bg-gray-500'
              }
              return (
                <div key={type}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className={`capitalize ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{type}</span>
                    <span className={isDark ? 'text-white' : 'text-gray-900'}>{count} ({percentage}%)</span>
                  </div>
                  <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                    <div
                      className={`h-full rounded-full ${colors[type] || 'bg-gray-500'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Application Pipeline */}
        <div className={`p-5 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Application Funnel</h3>
          <div className="space-y-2">
            {[
              { label: 'Saved', count: stats.saved, color: 'bg-gray-500' },
              { label: 'Applied', count: stats.applied, color: 'bg-neon-cyan' },
              { label: 'Interview', count: stats.interview, color: 'bg-neon-purple' },
              { label: 'Offer', count: stats.offer, color: 'bg-neon-green' },
              { label: 'Rejected', count: stats.rejected, color: 'bg-red-500' },
            ].map((item, i) => {
              const maxCount = Math.max(stats.saved, stats.applied, stats.interview, stats.offer, stats.rejected, 1)
              const width = Math.max((item.count / maxCount) * 100, item.count > 0 ? 10 : 0)
              return (
                <div key={item.label} className="flex items-center gap-3">
                  <span className={`w-20 text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{item.label}</span>
                  <div className={`flex-1 h-6 rounded ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                    <div
                      className={`h-full rounded ${item.color} flex items-center justify-end pr-2`}
                      style={{ width: `${width}%` }}
                    >
                      {item.count > 0 && (
                        <span className="text-xs font-medium text-white">{item.count}</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Match Score by Source */}
        <div className={`p-5 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Avg Match Score by Source</h3>
          <div className="grid grid-cols-2 gap-3">
            {avgMatchBySource().map(({ source, avg }) => (
              <div key={source} className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className={`text-lg font-bold ${
                  avg >= 80 ? 'text-neon-green' : avg >= 60 ? 'text-neon-cyan' : 'text-gray-400'
                }`}>
                  {avg}%
                </div>
                <div className={`text-xs capitalize ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{source}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Salary Comparison */}
      {(() => {
        const jobsWithSalary = jobs.filter(j => j.salary_min || j.salary_max)
        if (jobsWithSalary.length === 0) return null

        const maxSalary = Math.max(...jobsWithSalary.map(j => j.salary_max || j.salary_min || 0))
        const avgSalary = Math.round(
          jobsWithSalary.reduce((acc, j) => acc + ((j.salary_min || 0) + (j.salary_max || 0)) / 2, 0) / jobsWithSalary.length
        )
        const sortedBySalary = [...jobsWithSalary].sort((a, b) =>
          ((b.salary_max || b.salary_min || 0) - (a.salary_max || a.salary_min || 0))
        ).slice(0, 8)

        return (
          <div className={`p-5 rounded-xl border ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Salary Comparison</h3>
              <span className={`text-xs px-2 py-1 rounded-full ${
                isDark ? 'bg-neon-green/10 text-neon-green' : 'bg-green-50 text-green-700'
              }`}>
                Avg: ${(avgSalary / 1000).toFixed(0)}k
              </span>
            </div>
            <div className="space-y-3">
              {sortedBySalary.map((job) => {
                const salary = job.salary_max || job.salary_min || 0
                const width = Math.round((salary / maxSalary) * 100)
                const isAboveAvg = salary >= avgSalary
                return (
                  <div key={job.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className={`truncate max-w-[60%] ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        {job.title} • {job.company}
                      </span>
                      <span className={isAboveAvg ? 'text-neon-green' : isDark ? 'text-gray-400' : 'text-gray-500'}>
                        ${job.salary_min ? `${(job.salary_min/1000).toFixed(0)}k` : ''}
                        {job.salary_min && job.salary_max ? ' - ' : ''}
                        {job.salary_max ? `${(job.salary_max/1000).toFixed(0)}k` : ''}
                      </span>
                    </div>
                    <div className={`h-3 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                      <div
                        className={`h-full rounded-full transition-all ${
                          isAboveAvg
                            ? 'bg-gradient-to-r from-neon-green to-neon-cyan'
                            : isDark ? 'bg-gray-500' : 'bg-gray-400'
                        }`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            {jobsWithSalary.length > 8 && (
              <p className={`text-xs mt-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                Showing top 8 of {jobsWithSalary.length} jobs with salary info
              </p>
            )}
          </div>
        )
      })()}

      {/* Tips */}
      <div className={`p-5 rounded-xl border ${
        isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
      }`}>
        <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>Insights</h3>
        <div className="space-y-2">
          {responseRate < 20 && stats.applied >= 5 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-yellow-500/10 text-yellow-400' : 'bg-yellow-50 text-yellow-700'}`}>
              Your response rate is below 20%. Consider tailoring your resume for each application.
            </div>
          )}
          {avgDaysSinceApply > 14 && appliedJobs.length > 0 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-orange-500/10 text-orange-400' : 'bg-orange-50 text-orange-700'}`}>
              Some applications are over 2 weeks old. Consider following up!
            </div>
          )}
          {followUpsDue > 0 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-700'}`}>
              You have {followUpsDue} follow-up{followUpsDue > 1 ? 's' : ''} due! Check your saved jobs.
            </div>
          )}
          {stats.total === 0 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-cyan-500/10 text-cyan-400' : 'bg-cyan-50 text-cyan-700'}`}>
              Start adding jobs to see your analytics! Use the browser extension to save jobs easily.
            </div>
          )}
          {stats.total > 0 && responseRate >= 20 && (
            <div className={`p-3 rounded-lg text-sm ${isDark ? 'bg-green-500/10 text-green-400' : 'bg-green-50 text-green-700'}`}>
              Great job! Your response rate is healthy. Keep up the good work!
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
