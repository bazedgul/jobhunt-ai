import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Toaster } from 'react-hot-toast'

// Context
import { AuthProvider, useAuth } from './context/AuthContext'
import { NotificationProvider } from './context/NotificationContext'
import { useTheme } from './context/ThemeContext'
import { LearningProvider } from './context/LearningContext'
import { AIConfigProvider } from './context/AIConfigContext'
import { OrganizationProvider, useOrganization } from './context/OrganizationContext'
import { GmailProvider } from './context/GmailContext'
import { FreelancingProvider } from './context/FreelancingContext'
import { OutreachProvider } from './context/OutreachContext'
import { IntentPredictionProvider } from './context/IntentPredictionContext'
import { FreelancePlatformProvider } from './context/FreelancePlatformContext'

// Hooks
import { useJobs, useModals, useComparison } from './hooks'
import { SubscriptionProvider, useSubscription } from './hooks/useSubscription.jsx'
import { UserProfileProvider } from './context/UserProfileContext'
import { ToastProvider } from './components/Toast'

// Layout Components
import Sidebar from './components/Sidebar'
import { MobileHeader, MobileNav, ModalsContainer } from './components/layout'
import { Icons } from './components/common/Icons'
import NotificationPanel from './components/NotificationPanel'

// Pages
import {
  DashboardPage,
  JobsListPage,
  SettingsPage,
  AnalyticsPage,
  SkillGapPage,
  MarketInsightsPage,
  ResumeBuilderPage,
  CalendarPage,
  ExtensionPage,
  ReferralsPage,
  LandingPage,
  InterviewPrepPage,
  LearningHubPage,
  AIJobFinderPage,
  OrganizationsPage,
  OrganizationDashboard,
  OrganizationSettings,
  AcceptInvitePage,
  ContactsPage,
  GmailCallbackPage,
  ApplicationTrackerPage,
  FreelancingClientsPage,
  FreelancingPipelinePage,
  FreelancingTemplatesPage,
  FreelancingAnalyticsPage,
  InterviewMobilePage,
  RecruiterOutreachPage,
  HiddenMarketPage,
} from './pages'
import { lazy, Suspense } from 'react'

// Lazy load heavy pages for faster initial load
const IntentPredictionPage = lazy(() => import('./pages/IntentPredictionPage'))
const IntentWatchlistPage = lazy(() => import('./pages/IntentWatchlistPage'))
const AIOutreachPage = lazy(() => import('./pages/AIOutreachPage'))
const MapDiscoveryPage = lazy(() => import('./pages/MapDiscoveryPage'))
const FreelancePlatformPage = lazy(() => import('./pages/FreelancePlatformPage'))

// Auth Components
import AuthPage from './components/AuthPage'
import ForgotPassword from './components/ForgotPassword'
import SuperAdminPanel from './components/SuperAdminPanel'
import ProtectedRoute from './components/ProtectedRoute'
import SubscriptionSuccessModal from './components/SubscriptionSuccessModal'
import PlanBadge from './components/PlanBadge'
import Onboarding from './components/Onboarding'
import VersionUpdateModal from './components/VersionUpdateModal'

// Lib
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { useUserProfile } from './context/UserProfileContext'
import { scoreApplicationFit } from './lib/applicationFit/scoreApplicationFit.js'
import { buildJobContentVersion, buildProfileVersion, getCachedApplicationFit, saveApplicationFit } from './services/applicationFitScoreService.js'

// ============================================
// Page Loader for Lazy Components
// ============================================
function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-gray-400">Loading...</span>
      </div>
    </div>
  )
}

// ============================================
// App Content Component
// ============================================
function AppContent() {
  const { isDark, toggleTheme } = useTheme()
  const { user, isSuperAdmin, signOut } = useAuth()
  const { planChanged, acknowledgePlanChange, subscription } = useSubscription()
  const { organizations } = useOrganization()
  const { profile } = useUserProfile()

  // Custom Hooks
  const jobsHook = useJobs()
  const modals = useModals()
  const comparison = useComparison()

  // Local State - restore active tab from localStorage
  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = localStorage.getItem('jobhunt_activeTab')
    const savedMode = localStorage.getItem('jobhunt_mode')

    // If in organization mode, restore org dashboard
    if (savedMode) {
      try {
        const { mode } = JSON.parse(savedMode)
        if (mode === 'organization') {
          return savedTab || 'orgDashboard'
        }
      } catch (e) {}
    }

    return savedTab || 'dashboard'
  })
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [inviteToken, setInviteToken] = useState(null)
  const [cachedApplicationFitScores, setCachedApplicationFitScores] = useState({})

  // Save active tab to localStorage
  useEffect(() => {
    localStorage.setItem('jobhunt_activeTab', activeTab)
  }, [activeTab])

  // Check for invite token in URL on mount
  useEffect(() => {
    const checkInviteUrl = () => {
      const path = window.location.pathname
      const inviteMatch = path.match(/\/invite\/([^/]+)/)
      if (inviteMatch) {
        setInviteToken(inviteMatch[1])
        // Clean up URL
        window.history.replaceState({}, '', '/')
      }
    }
    checkInviteUrl()
  }, [])

  // Destructure from hooks
  const {
    jobs,
    stats,
    isLoading,
    filters,
    quickFilter,
    currentPage,
    blacklist,
    setFilters,
    setQuickFilter,
    setCurrentPage,
    loadJobs,
    getFilteredJobs,
    getPaginatedJobs,
    isBlacklisted,
    updateBlacklist,
    handleAddJob,
    handleStatusChange,
    handleDeleteJob,
    handleUpdateJob,
    handleExportCSV,
    handleClearData,
  } = jobsHook

  const {
    selectedForComparison,
    toggleComparison,
    clearComparison,
    isSelectedForComparison,
    canOpenComparison,
  } = comparison

  // Filter and paginate jobs based on active tab
  const filteredJobs = useMemo(() => getFilteredJobs(activeTab), [getFilteredJobs, activeTab])
  const { paginatedJobs, totalPages } = useMemo(() => getPaginatedJobs(filteredJobs), [getPaginatedJobs, filteredJobs])
  const applicationFitScores = useMemo(() => Object.fromEntries(jobs.map(job => [job.id, scoreApplicationFit({ job, profile })])), [jobs, profile])

  useEffect(() => {
    let cancelled = false
    if (!user?.id || !jobs.length) { setCachedApplicationFitScores({}); return undefined }
    const syncFitCache = async () => {
      const next = {}
      await Promise.all(jobs.map(async (job) => {
        const score = applicationFitScores[job.id]
        const versions = {
          profile_version: buildProfileVersion(profile),
          job_content_hash: buildJobContentVersion(job),
          feature_version: 'stage1-v1',
          weights_version: 'stage1-v1',
          model_version: 'deterministic-stage1',
        }
        const cached = await getCachedApplicationFit(user.id, job.id, versions)
        if (!cached.error && cached.data?.score_breakdown) next[job.id] = cached.data.score_breakdown
        else {
          next[job.id] = score
          await saveApplicationFit(user.id, job.id, score, versions)
        }
      }))
      if (!cancelled) setCachedApplicationFitScores(next)
    }
    syncFitCache()
    return () => { cancelled = true }
  }, [user?.id, jobs, profile, applicationFitScores])

  // Reset page when tab changes
  useEffect(() => {
    setCurrentPage(1)
  }, [activeTab, filters, quickFilter, setCurrentPage])

  // Handle delete with confirmation
  const handleDeleteWithConfirm = (id) => {
    const job = jobs.find(j => j.id === id)
    if (job) {
      modals.openDeleteConfirm(job)
    }
  }

  // Handle comparison
  const handleOpenComparison = () => {
    if (canOpenComparison) {
      modals.openComparisonModal(selectedForComparison)
    }
  }

  // Page title helper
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
      interviewCalendar: 'Calendar',
      referrals: 'Referral Network',
      interviewPrep: 'Interview Prep',
      learningPaths: 'Learning Paths',
      aiJobFinder: 'AI Job Finder',
      organizations: 'Organizations',
      orgDashboard: 'Organization',
      orgSettings: 'Organization Settings',
      contacts: 'Contacts',
      applicationTracker: 'Application Tracker',
      freelancingClients: 'Freelancing Clients',
      freelancingPipeline: 'Client Pipeline',
      freelancingTemplates: 'Email Templates',
      freelancingAnalytics: 'Freelancing Analytics',
      recruiterOutreach: 'Recruiter Outreach',
      intentPrediction: 'Client Intent Prediction',
      intentWatchlist: 'Intent Watchlist',
      aiOutreach: 'AI Outreach Agent',
      mapDiscovery: 'Map Discovery',
      freelancePlatformAgent: 'Freelance Platform Agent',
      hiddenMarket: 'Hidden Job Market',
    }
    return titles[activeTab] || 'Dashboard'
  }

  // Loading state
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

  // Common props for job-related pages
  const jobPageProps = {
    jobs,
    stats,
    filteredJobs,
    paginatedJobs,
    applicationFitScores: Object.keys(cachedApplicationFitScores).length ? cachedApplicationFitScores : applicationFitScores,
    totalPages,
    currentPage,
    setCurrentPage,
    filters,
    setFilters,
    setQuickFilter,
    selectedForComparison,
    isBlacklisted,
    blacklist,
    onAddJob: modals.openAddModal,
    onStatusChange: handleStatusChange,
    onDeleteJob: handleDeleteWithConfirm,
    onViewJob: modals.openJobDetail,
    onAIAnalysis: modals.openAiAnalysis,
    onCoverLetter: modals.openCoverLetter,
    onResumeMatcher: modals.openResumeMatcher,
    onCompanyResearch: modals.openCompanyResearch,
    onShareJob: modals.openShareJob,
    hasOrganizations: organizations.length > 0,
    onToggleComparison: toggleComparison,
    onOpenComparison: handleOpenComparison,
    onClearComparison: clearComparison,
    onBlacklist: modals.openBlacklistModal,
    onWeeklyReport: modals.openWeeklyReportModal,
    onEmailTemplates: modals.openEmailTemplates,
    setActiveTab,
  }

  return (
    <div className={`min-h-screen transition-colors ${isDark ? 'bg-dark-900' : 'bg-light-100'}`}>
      {/* Mobile Header */}
      <MobileHeader
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`lg:hidden fixed inset-0 z-40 backdrop-blur-sm ${
                isDark ? 'bg-dark-900/80' : 'bg-black/20'
              }`}
              onClick={() => setIsMobileMenuOpen(false)}
            />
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
                onSignOut={signOut}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <div className="hidden lg:block fixed left-0 top-0 h-screen z-40">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          stats={stats}
          user={user}
          isSuperAdmin={isSuperAdmin}
          onSignOut={signOut}
        />
      </div>

      {/* Main Content */}
      <main className="lg:ml-64 min-h-screen p-4 lg:p-6 pt-20 lg:pt-6 pb-24 lg:pb-6">
        {/* Admin Panel */}
        {activeTab === 'admin' && (
          <ProtectedRoute requireAdmin>
            <SuperAdminPanel />
          </ProtectedRoute>
        )}

        {/* Regular Content */}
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
                {/* Plan Badge */}
                <PlanBadge />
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

            {/* Page Content */}
            {activeTab === 'dashboard' && <DashboardPage {...jobPageProps} />}

            {['jobs', 'saved', 'applied', 'interview', 'offers'].includes(activeTab) && (
              <JobsListPage {...jobPageProps} />
            )}

            {activeTab === 'extension' && <ExtensionPage />}

            {activeTab === 'settings' && (
              <SettingsPage
                user={user}
                isSuperAdmin={isSuperAdmin}
                onClearData={handleClearData}
                onSync={loadJobs}
                onExportCSV={handleExportCSV}
                onEmailTemplates={modals.openEmailTemplates}
                onBlacklist={modals.openBlacklistModal}
                onWeeklyReport={modals.openWeeklyReportModal}
                onSignOut={signOut}
                jobsCount={jobs.length}
                blacklistCount={blacklist.length}
              />
            )}

            {activeTab === 'analytics' && <AnalyticsPage jobs={jobs} stats={stats} />}

            {activeTab === 'skillGap' && <SkillGapPage jobs={jobs} />}

            {activeTab === 'marketInsights' && <MarketInsightsPage jobs={jobs} />}

            {activeTab === 'resumeBuilder' && <ResumeBuilderPage jobs={jobs} />}

            {activeTab === 'interviewCalendar' && (
              <CalendarPage jobs={jobs} onUpdateJob={handleUpdateJob} onViewJob={modals.openJobDetail} />
            )}

            {activeTab === 'referrals' && <ReferralsPage jobs={jobs} />}

            {activeTab === 'interviewPrep' && <InterviewPrepPage jobs={jobs} />}

            {activeTab === 'learningPaths' && <LearningHubPage />}

            {activeTab === 'aiJobFinder' && <AIJobFinderPage />}

            {activeTab === 'organizations' && <OrganizationsPage setActiveTab={setActiveTab} />}

            {activeTab === 'orgDashboard' && <OrganizationDashboard setActiveTab={setActiveTab} />}

            {activeTab === 'orgSettings' && <OrganizationSettings setActiveTab={setActiveTab} />}

            {activeTab === 'contacts' && <ContactsPage />}

            {activeTab === 'applicationTracker' && <ApplicationTrackerPage />}

            {/* Freelancing Pages (Admin Only) */}
            {activeTab === 'freelancingClients' && (
              <ProtectedRoute requireAdmin>
                <FreelancingClientsPage />
              </ProtectedRoute>
            )}

            {activeTab === 'freelancingPipeline' && (
              <ProtectedRoute requireAdmin>
                <FreelancingPipelinePage />
              </ProtectedRoute>
            )}

            {activeTab === 'freelancingTemplates' && (
              <ProtectedRoute requireAdmin>
                <FreelancingTemplatesPage />
              </ProtectedRoute>
            )}

            {activeTab === 'freelancingAnalytics' && (
              <ProtectedRoute requireAdmin>
                <FreelancingAnalyticsPage />
              </ProtectedRoute>
            )}

            {/* Recruiter Outreach Page */}
            {activeTab === 'recruiterOutreach' && <RecruiterOutreachPage />}

            {/* Intent Prediction Pages (Admin Only) - Lazy Loaded */}
            {activeTab === 'intentPrediction' && (
              <ProtectedRoute requireAdmin>
                <Suspense fallback={<PageLoader />}>
                  <IntentPredictionPage setActiveTab={setActiveTab} />
                </Suspense>
              </ProtectedRoute>
            )}

            {activeTab === 'intentWatchlist' && (
              <ProtectedRoute requireAdmin>
                <Suspense fallback={<PageLoader />}>
                  <IntentWatchlistPage setActiveTab={setActiveTab} />
                </Suspense>
              </ProtectedRoute>
            )}

            {activeTab === 'aiOutreach' && (
              <ProtectedRoute requireAdmin>
                <Suspense fallback={<PageLoader />}>
                  <AIOutreachPage setActiveTab={setActiveTab} />
                </Suspense>
              </ProtectedRoute>
            )}

            {activeTab === 'mapDiscovery' && (
              <ProtectedRoute requireAdmin>
                <Suspense fallback={<PageLoader />}>
                  <MapDiscoveryPage setActiveTab={setActiveTab} />
                </Suspense>
              </ProtectedRoute>
            )}

            {/* Freelance Platform Agent Page - Lazy Loaded */}
            {activeTab === 'freelancePlatformAgent' && (
              <Suspense fallback={<PageLoader />}>
                <FreelancePlatformPage setActiveTab={setActiveTab} />
              </Suspense>
            )}

            {/* Hidden Job Market Engine */}
            {activeTab === 'hiddenMarket' && (
              <HiddenMarketPage setActiveTab={setActiveTab} />
            )}

            {/* Invite Accept Page - shown when there's an invite token */}
            {inviteToken && (
              <AcceptInvitePage
                token={inviteToken}
                setActiveTab={setActiveTab}
                onClearInviteToken={() => setInviteToken(null)}
              />
            )}
          </>
        )}
      </main>

      {/* All Modals */}
      <ModalsContainer
        modals={modals}
        jobs={jobs}
        stats={stats}
        handlers={{
          handleAddJob,
          handleDeleteJob,
          handleUpdateJob,
          updateBlacklist,
        }}
        comparison={comparison}
      />

      {/* Subscription Success Modal */}
      <SubscriptionSuccessModal
        isOpen={planChanged.changed}
        onClose={acknowledgePlanChange}
        newPlan={planChanged.to}
        previousPlan={planChanged.from}
      />

      {/* Version Update Modal */}
      <VersionUpdateModal />

      {/* Mobile Bottom Nav */}
      <MobileNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  )
}

// ============================================
// Auth Wrapper Component
// ============================================
function AuthWrapper() {
  const { user, loading, mfaPending, completeMFAVerification } = useAuth()
  const { isDark } = useTheme()
  const [authView, setAuthView] = useState('landing') // 'landing', 'login', 'forgot'
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [onboardingChecked, setOnboardingChecked] = useState(false)

  // MFA verification state
  const [mfaCode, setMfaCode] = useState('')
  const [mfaError, setMfaError] = useState('')
  const [mfaLoading, setMfaLoading] = useState(false)

  // Check if user needs onboarding
  useEffect(() => {
    const checkOnboarding = async () => {
      if (user && !onboardingChecked) {
        // Set a hard timeout - no matter what, mark as checked after 5s
        const hardTimeout = setTimeout(() => {
          console.log('Hard timeout triggered - forcing onboarding checked')
          setOnboardingChecked(true)
          setShowOnboarding(false)
        }, 5000)

        try {
          // Quick check if Supabase is available
          if (!supabase) {
            console.log('Supabase not configured, skipping onboarding check')
            setOnboardingChecked(true)
            setShowOnboarding(false)
            clearTimeout(hardTimeout)
            return
          }

          const { data, error } = await supabase
            .from('user_profiles')
            .select('onboarding_complete')
            .eq('user_id', user.id)
            .maybeSingle()

          clearTimeout(hardTimeout)

          if (error) {
            console.log('Onboarding check error:', error.message)
            setShowOnboarding(false)
          } else if (!data || !data.onboarding_complete) {
            setShowOnboarding(true)
          } else {
            setShowOnboarding(false)
          }
        } catch (error) {
          clearTimeout(hardTimeout)
          console.log('Onboarding check failed:', error.message)
          setShowOnboarding(false)
        } finally {
          setOnboardingChecked(true)
        }
      }
    }

    checkOnboarding()
  }, [user, onboardingChecked])

  if (loading) {
    // Special case: Gmail callback page - show loading while auth loads
    if (window.location.pathname === '/gmail-callback') {
      return (
        <div className="min-h-screen bg-dark-900 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white">Loading authentication...</p>
          </div>
        </div>
      )
    }
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-dark-900' : 'bg-light-100'}`}>
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Loading...</p>
        </div>
      </div>
    )
  }

  // Handle Gmail OAuth callback - after auth is loaded
  if (window.location.pathname === '/gmail-callback') {
    return <GmailCallbackPage />
  }

  // Handle Interview Mobile companion page (no auth required)
  if (window.location.pathname === '/interview-mobile') {
    return <InterviewMobilePage />
  }

  if (!user) {
    if (authView === 'forgot') {
      return <ForgotPassword onBackToLogin={() => setAuthView('login')} />
    }
    if (authView === 'login') {
      return <AuthPage onForgotPassword={() => setAuthView('forgot')} onBack={() => setAuthView('landing')} />
    }
    // Show Landing Page by default
    return <LandingPage onGetStarted={(type) => setAuthView('login')} />
  }

  // MFA verification required (for OAuth users with 2FA enabled)
  if (mfaPending) {
    const handleMFAVerify = async (e) => {
      e.preventDefault()
      setMfaError('')
      setMfaLoading(true)

      if (!mfaCode || mfaCode.length !== 6) {
        setMfaError('Please enter a valid 6-digit code')
        setMfaLoading(false)
        return
      }

      const { error } = await completeMFAVerification(mfaCode)

      if (error) {
        setMfaError(error.message || 'Invalid verification code')
        setMfaCode('')
      }

      setMfaLoading(false)
    }

    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-dark-900' : 'bg-light-100'}`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold">
              <span className={isDark ? 'text-white' : 'text-gray-900'}>JobHunt</span>
              <span className="text-neon-cyan">AI</span>
            </h1>
          </div>

          <div className={`rounded-2xl p-8 border backdrop-blur-xl ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-lg'}`}>
            <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Two-Factor Authentication
            </h2>
            <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Enter the 6-digit code from your authenticator app to continue
            </p>

            <form onSubmit={handleMFAVerify} className="space-y-4">
              <div>
                <input
                  type="text"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                  className={`w-full px-4 py-3 border rounded-lg text-center text-2xl tracking-widest font-mono placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none focus:ring-1 focus:ring-neon-cyan/50 ${isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                />
              </div>

              {mfaError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                  {mfaError}
                </div>
              )}

              <button
                type="submit"
                disabled={mfaLoading || mfaCode.length !== 6}
                className={`w-full py-3 font-medium rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${isDark ? 'bg-white text-dark-900 hover:bg-gray-100' : 'bg-gray-900 text-white hover:bg-gray-800'}`}
              >
                {mfaLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Verify & Continue'
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    )
  }

  // Show onboarding for new users
  if (showOnboarding) {
    return <Onboarding onComplete={() => setShowOnboarding(false)} />
  }

  // Wait for onboarding check
  if (!onboardingChecked) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-dark-900' : 'bg-light-100'}`}>
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Setting up...</p>
        </div>
      </div>
    )
  }

  return <AppContent />
}

// ============================================
// Main App Component
// ============================================
function App() {
  return (
    <AuthProvider>
      <SubscriptionProvider>
        <UserProfileProvider>
          <AIConfigProvider>
            <LearningProvider>
              <OrganizationProvider>
                <GmailProvider>
                  <FreelancingProvider>
                    <OutreachProvider>
                      <IntentPredictionProvider>
                        <FreelancePlatformProvider>
                          <ToastProvider>
                            <NotificationProvider>
                              <AuthWrapper />
                          <Toaster
                            position="top-right"
                            toastOptions={{
                              duration: 3000,
                              style: {
                                background: '#1f2937',
                                color: '#fff',
                                borderRadius: '12px',
                                border: '1px solid rgba(255,255,255,0.1)',
                              },
                              success: {
                                iconTheme: {
                                  primary: '#10b981',
                                  secondary: '#fff',
                                },
                              },
                              error: {
                                iconTheme: {
                                  primary: '#ef4444',
                                  secondary: '#fff',
                                },
                              },
                            }}
                          />
                              </NotificationProvider>
                            </ToastProvider>
                          </FreelancePlatformProvider>
                        </IntentPredictionProvider>
                    </OutreachProvider>
                  </FreelancingProvider>
                </GmailProvider>
              </OrganizationProvider>
            </LearningProvider>
          </AIConfigProvider>
        </UserProfileProvider>
      </SubscriptionProvider>
    </AuthProvider>
  )
}

export default App
