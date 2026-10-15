/**
 * Hidden Job Market Engine - Watchlist Dashboard (Phase 1)
 * Spec Reference: docs/01-hidden-job-market-engine.md
 */

import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useSubscription } from '../hooks/useSubscription.jsx'
import {
  getTargetCompanies,
  addCompany,
  updateCompany,
  deleteCompany,
  importFromMapDiscovery,
  importFromJobs,
  normalizeDomain,
  TIER_LIMITS,
} from '../services/hiddenMarket/watchlistService'
import {
  getSignalsFeed,
  getHiringAlerts,
  getHiddenMarketSettings,
  markAlertRead,
  setAlertFeedback,
  updateHiddenMarketSettings,
} from '../services/hiddenMarket/hiringSignalsService'
import NetworkTab from '../components/hiddenMarket/NetworkTab'
import { inferHiringContacts } from '../services/hiddenMarket/hiringContactService'

const SIGNAL_TYPE_META = {
  new_role_page: { label: 'New Role', cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
  careers_change: { label: 'Careers Change', cls: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  funding: { label: 'Funding', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  gh_new_repo: { label: 'New Repo', cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  gh_contrib_growth: { label: 'GitHub Activity', cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  hn_mention: { label: 'HN Mention', cls: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
  news_expansion: { label: 'News', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  exec_hire: { label: 'Exec Hire', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
}

const Icons = {
  radar: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2a10 10 0 1 0 10 10" />
      <path d="M12 6a6 6 0 1 0 6 6" />
      <path d="M12 10a2 2 0 1 0 2 2" />
      <line x1="12" y1="12" x2="20" y2="4" />
    </svg>
  ),
  plus: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  filter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  externalLink: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  mapPin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  briefcase: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  ),
  github: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
    </svg>
  ),
}

export default function HiddenMarketPage({ setActiveTab }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const { plan: subPlan } = useSubscription()

  const currentPlan = (typeof subPlan === 'string' ? subPlan : subPlan?.id || 'free').toLowerCase()
  const companyLimit = TIER_LIMITS[currentPlan] || 10

  // State
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')

  // Phase 3: ranked view, signals feed & alerts
  const [activeView, setActiveView] = useState('companies')
  const [signals, setSignals] = useState([])
  const [alerts, setAlerts] = useState([])
  const [alertsEnabled, setAlertsEnabled] = useState(true)
  const [signalsLoading, setSignalsLoading] = useState(false)
  const [inferenceCompany, setInferenceCompany] = useState(null)
  const [inferenceJd, setInferenceJd] = useState('')
  const [inferenceResult, setInferenceResult] = useState(null)
  const [inferenceLoading, setInferenceLoading] = useState(false)

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isImportJobsModalOpen, setIsImportJobsModalOpen] = useState(false)
  const [isImportMapModalOpen, setIsImportMapModalOpen] = useState(false)

  const [activeCompany, setActiveCompany] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    domain: '',
    careers_url: '',
    github_org: '',
    priority: 3,
  })

  // Load companies
  const loadData = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    const { data, error } = await getTargetCompanies(user.id, {
      query: searchQuery,
      priority: priorityFilter !== 'all' ? parseInt(priorityFilter, 10) : undefined,
      source: sourceFilter !== 'all' ? sourceFilter : undefined,
    })

    if (error) {
      toast.error('Failed to load watchlist companies')
    } else {
      setCompanies(data || [])
    }
    setLoading(false)
  }, [user?.id, searchQuery, priorityFilter, sourceFilter])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Phase 3: signals feed + in-app alerts
  const loadSignalsAndAlerts = useCallback(async () => {
    if (!user?.id) return
    setSignalsLoading(true)
    const [{ data: feed }, { data: alertData }] = await Promise.all([
      getSignalsFeed(user.id, { limit: 50 }),
      getHiringAlerts(user.id, { limit: 20 }),
    ])
    setSignals(feed || [])
    setAlerts(alertData || [])
    setSignalsLoading(false)
  }, [user?.id])

  useEffect(() => {
    loadSignalsAndAlerts()
  }, [loadSignalsAndAlerts])

  useEffect(() => {
    if (!user?.id) return
    getHiddenMarketSettings(user.id).then(s => setAlertsEnabled(s.alerts_enabled !== false))
  }, [user?.id])

  const toggleAlerts = async () => {
    if (!user?.id) return
    const next = !alertsEnabled
    setAlertsEnabled(next)
    const { error } = await updateHiddenMarketSettings(user.id, { alerts_enabled: next })
    if (error) {
      setAlertsEnabled(!next)
      toast.error('Failed to update alert preference')
    } else {
      toast.success(next ? 'Hiring alerts enabled' : 'Hiring alerts muted')
    }
  }

  // Companies ranked by latest hiring score (descending)
  const rankedCompanies = useMemo(
    () => [...companies].sort((a, b) => (b.hiring_score || 0) - (a.hiring_score || 0)),
    [companies]
  )

  const unreadAlerts = useMemo(() => alerts.filter(a => !a.is_read), [alerts])

  const handleDismissAlert = async (alertId) => {
    if (!user?.id) return
    setAlerts(prev => prev.map(a => (a.id === alertId ? { ...a, is_read: true } : a)))
    await markAlertRead(user.id, alertId)
  }

  const handleAlertFeedback = async (alertId, feedback) => {
    if (!user?.id) return
    const next = feedback === 'useful' ? 'not_useful' : 'useful'
    const prevValue = alerts.find(a => a.id === alertId)?.feedback || null
    const value = prevValue === feedback ? next : feedback
    setAlerts(prev => prev.map(a => (a.id === alertId ? { ...a, feedback: value } : a)))
    const { error } = await setAlertFeedback(user.id, alertId, value)
    if (error) toast.error('Failed to save alert feedback')
  }

  const runHiringInference = async (event) => {
    event.preventDefault()
    if (!inferenceCompany || !inferenceJd.trim()) return
    setInferenceLoading(true)
    const { data, error } = await inferHiringContacts({ companyId: inferenceCompany.id, jdText: inferenceJd })
    setInferenceLoading(false)
    if (error) {
      toast.error(error.message || 'Hiring inference failed')
      return
    }
    setInferenceResult(data)
    toast.success('Hiring team inference complete')
  }

  // Count & quota checks
  const totalCount = companies.length
  const isAtLimit = totalCount >= companyLimit

  // Handle Create Company
  const handleCreateCompany = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      toast.error('Please enter a company name')
      return
    }

    if (isAtLimit) {
      toast.error(`Watchlist limit reached for ${currentPlan.toUpperCase()} plan (${companyLimit} companies). Upgrade to add more!`)
      return
    }

    const { data, error } = await addCompany(user.id, formData)
    if (error) {
      toast.error(error.message)
      return
    }

    toast.success(`"${formData.name}" added to watchlist!`)
    setIsAddModalOpen(false)
    setFormData({ name: '', domain: '', careers_url: '', github_org: '', priority: 3 })
    loadData()
  }

  // Handle Update Company
  const handleUpdateCompany = async (e) => {
    e.preventDefault()
    if (!activeCompany?.id) return

    const { error } = await updateCompany(user.id, activeCompany.id, {
      careers_url: formData.careers_url,
      github_org: formData.github_org,
      priority: formData.priority,
    })

    if (error) {
      toast.error(error.message)
      return
    }

    toast.success('Company updated successfully!')
    setIsEditModalOpen(false)
    setActiveCompany(null)
    loadData()
  }

  // Handle Delete Company
  const handleDeleteCompany = async () => {
    if (!activeCompany?.id) return

    const { success, error } = await deleteCompany(user.id, activeCompany.id)
    if (error || !success) {
      toast.error(error?.message || 'Failed to delete company')
      return
    }

    toast.success(`Removed "${activeCompany.name}" from watchlist`)
    setIsDeleteModalOpen(false)
    setActiveCompany(null)
    loadData()
  }

  // Handle 1-Click Import from Saved Jobs
  const handleImportSavedJobs = async () => {
    try {
      // Pull saved jobs from localStorage / window cache
      const storedJobs = JSON.parse(localStorage.getItem('saved_jobs') || '[]')
      if (!storedJobs.length) {
        toast.error('No saved jobs found to import')
        return
      }

      const res = await importFromJobs(user.id, storedJobs)
      if (res.added > 0) {
        toast.success(`Imported ${res.added} companies from your saved jobs!`)
        loadData()
      } else {
        toast.info('No new companies to import (duplicates skipped)')
      }
      setIsImportJobsModalOpen(false)
    } catch (err) {
      toast.error('Error importing from saved jobs')
    }
  }

  // Handle 1-Click Import from Map Discovery
  const handleImportMapDiscovery = async () => {
    try {
      // Pull businesses from map discovery cache
      const storedBusinesses = JSON.parse(localStorage.getItem('map_discovery_businesses') || '[]')
      if (!storedBusinesses.length) {
        toast.error('No businesses found in Map Discovery history')
        return
      }

      const res = await importFromMapDiscovery(user.id, storedBusinesses)
      if (res.added > 0) {
        toast.success(`Imported ${res.added} companies from Map Discovery!`)
        loadData()
      } else {
        toast.info('No new companies to import (duplicates skipped)')
      }
      setIsImportMapModalOpen(false)
    } catch (err) {
      toast.error('Error importing from Map Discovery')
    }
  }

  // Priority color helper
  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 1:
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-red-500/20 text-red-400 border border-red-500/30">P1 - Highest</span>
      case 2:
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">P2 - High</span>
      case 3:
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">P3 - Medium</span>
      case 4:
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">P4 - Low</span>
      default:
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-500/20 text-gray-400 border border-gray-500/30">P5 - Lowest</span>
    }
  }

  return (
    <div className={`min-h-screen p-4 md:p-6 lg:p-8 transition-colors ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6 border-slate-700/40">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                {Icons.radar}
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Hidden Job Market Engine</h1>
                <p className="text-sm text-slate-400">
                  Track target companies and monitor public hiring signals. These are evidence-based indicators, not predictions of who will hire.
                </p>
              </div>
            </div>
          </div>

          {/* Actions & Quota */}
          <div className="flex flex-wrap items-center gap-3">
            <div className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-2 ${
              isAtLimit
                ? 'bg-red-500/10 text-red-400 border-red-500/30'
                : 'bg-slate-800/60 text-slate-300 border-slate-700/60'
            }`}>
              <span className="capitalize font-semibold text-cyan-400">{currentPlan} Plan:</span>
              <span>{totalCount} / {companyLimit} Companies</span>
            </div>

            <button
              onClick={() => setIsImportMapModalOpen(true)}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 hover:border-cyan-500/50 bg-slate-800/40 hover:bg-slate-800 text-slate-200 transition-all flex items-center gap-1.5"
            >
              {Icons.mapPin}
              <span>Import Map</span>
            </button>

            <button
              onClick={() => setIsImportJobsModalOpen(true)}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 hover:border-cyan-500/50 bg-slate-800/40 hover:bg-slate-800 text-slate-200 transition-all flex items-center gap-1.5"
            >
              {Icons.briefcase}
              <span>Import Jobs</span>
            </button>

            <button
              onClick={() => {
                setFormData({ name: '', domain: '', careers_url: '', github_org: '', priority: 3 })
                setIsAddModalOpen(true)
              }}
              disabled={isAtLimit}
              className={`px-4 py-2 text-sm font-semibold rounded-lg flex items-center gap-2 shadow-lg transition-all ${
                isAtLimit
                  ? 'opacity-50 cursor-not-allowed bg-slate-700 text-slate-400'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-cyan-500/20'
              }`}
            >
              {Icons.plus}
              <span>Add Company</span>
            </button>
          </div>
        </div>

        {/* View Tabs + Alert Preference */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900/60 p-1">
            <button
              onClick={() => setActiveView('companies')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeView === 'companies' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Ranked Companies
            </button>
            <button
              onClick={() => setActiveView('signals')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                activeView === 'signals' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Signals Feed
              {signals.length > 0 && (
                <span className="px-1.5 rounded-full text-[10px] bg-slate-800/80 text-cyan-300">{signals.length}</span>
              )}
            </button>
            <button
              onClick={() => setActiveView('network')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeView === 'network' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Network
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input type="checkbox" checked={alertsEnabled} onChange={toggleAlerts} className="accent-cyan-500" />
            In-app hiring alerts
          </label>
        </div>

        {/* Unread Alerts Banner */}
        {unreadAlerts.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-amber-300">
                {unreadAlerts.length} new hiring alert{unreadAlerts.length > 1 ? 's' : ''}
              </h3>
            </div>
            <ul className="space-y-1.5">
              {unreadAlerts.slice(0, 5).map(alert => (
                <li key={alert.id} className="flex items-center justify-between gap-3 text-xs text-slate-200">
                  <span>
                    <span className="font-semibold">{alert.company_name}</span> · score{' '}
                    <span className="font-mono text-amber-300">{Math.round(alert.score)}</span>{' '}
                    <span className="text-slate-400">
                      ({alert.alert_type === 'score_jump' ? 'sharp rise' : 'crossed threshold'})
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleAlertFeedback(alert.id, 'useful')}
                      title="This alert was useful"
                      className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                        alert.feedback === 'useful'
                          ? 'bg-emerald-500/25 border-emerald-500/50 text-emerald-200'
                          : 'border-slate-600 text-slate-300 hover:bg-slate-700/50'
                      }`}
                    >
                      Useful
                    </button>
                    <button
                      onClick={() => handleAlertFeedback(alert.id, 'not_useful')}
                      title="This alert was not useful"
                      className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                        alert.feedback === 'not_useful'
                          ? 'bg-rose-500/25 border-rose-500/50 text-rose-200'
                          : 'border-slate-600 text-slate-300 hover:bg-slate-700/50'
                      }`}
                    >
                      Not useful
                    </button>
                    <button
                      onClick={() => handleDismissAlert(alert.id)}
                      className="px-2 py-0.5 rounded text-[10px] border border-amber-500/30 text-amber-300 hover:bg-amber-500/20"
                    >
                      Dismiss
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {activeView === 'companies' && (
          <>
            <section className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-cyan-300">Hiring-contact discovery</h2>
                <p className="text-xs text-slate-400">Paste a job description to infer the supported function, team, and seniority.</p>
              </div>
              <form onSubmit={runHiringInference} className="space-y-3">
                <select value={inferenceCompany?.id || ''} onChange={(e) => setInferenceCompany(companies.find((company) => company.id === e.target.value) || null)} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100">
                  <option value="">Select a watchlist company</option>
                  {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
                </select>
                <textarea value={inferenceJd} onChange={(e) => setInferenceJd(e.target.value)} maxLength={20000} rows={5} placeholder="Paste the job description (max 20,000 characters)" className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100" />
                <button disabled={inferenceLoading || !inferenceCompany || !inferenceJd.trim()} className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50">{inferenceLoading ? 'Analyzing…' : 'Infer hiring team'}</button>
              </form>
              {inferenceResult?.inference && <div className="rounded-lg border border-slate-700 bg-slate-900/70 p-3 text-xs text-slate-200 space-y-1"><div><b>Function:</b> {inferenceResult.inference.function || 'Unknown'}</div><div><b>Team:</b> {inferenceResult.inference.team || 'Unknown'}</div><div><b>Seniority:</b> {inferenceResult.inference.seniority || 'Unknown'}</div><div><b>Confidence:</b> {inferenceResult.inference.confidence || 'Unknown'}</div></div>}
              {inferenceResult?.candidates?.length > 0 && <div className="space-y-2"><h3 className="text-xs font-semibold text-slate-300">Candidates</h3>{inferenceResult.candidates.map((candidate) => <div key={`${candidate.name}-${candidate.title}-${candidate.evidence_url}`} className="rounded-lg border border-slate-700 bg-slate-900/70 p-3 text-xs"><div className="font-semibold text-slate-100">{candidate.name} · {candidate.title}</div><div className="text-cyan-300">{candidate.confidenceLabel}</div><div className="text-slate-400">{candidate.match_reason}</div>{candidate.evidence_url && <a className="text-cyan-400 hover:underline" href={candidate.evidence_url} target="_blank" rel="noreferrer">View evidence</a>}</div>)}</div>}
            </section>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <span className="absolute left-3 top-3 text-slate-400">{Icons.search}</span>
            <input
              type="text"
              placeholder="Search companies or domain..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border bg-slate-900/60 border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-lg border bg-slate-900/60 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Priorities</option>
              <option value="1">P1 - Highest</option>
              <option value="2">P2 - High</option>
              <option value="3">P3 - Medium</option>
              <option value="4">P4 - Low</option>
              <option value="5">P5 - Lowest</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">Source:</span>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-lg border bg-slate-900/60 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Sources</option>
              <option value="manual">Manual Entry</option>
              <option value="map_discovery">Map Discovery</option>
              <option value="job_board">Job Board</option>
            </select>
          </div>
        </div>

        {/* Company Watchlist Table */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-sm">
          {loading ? (
            <div className="p-12 text-center text-slate-400">
              <div className="w-8 h-8 mx-auto border-3 border-cyan-500 border-t-transparent rounded-full animate-spin mb-3" />
              <span>Loading watchlist...</span>
            </div>
          ) : companies.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-slate-800/80 flex items-center justify-center text-cyan-400">
                {Icons.radar}
              </div>
              <h3 className="text-lg font-medium">No target companies in watchlist</h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Add companies manually or import them from Map Discovery or Saved Jobs to begin collecting early hiring signals.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/50 text-slate-400 uppercase text-xs tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Domain</th>
                    <th className="py-3 px-4">Careers URL</th>
                    <th className="py-3 px-4">GitHub Org</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Hiring Signal Strength</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {rankedCompanies.map((company) => (
                    <tr key={company.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-100 flex items-center gap-2">
                        <span>{company.name}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {company.domain ? (
                          <a
                            href={`https://${company.domain}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:underline flex items-center gap-1 font-mono text-xs"
                          >
                            <span>{company.domain}</span>
                            {Icons.externalLink}
                          </a>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {company.careers_url ? (
                          <a
                            href={company.careers_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:underline flex items-center gap-1 text-xs truncate max-w-[180px]"
                          >
                            <span className="truncate">{company.careers_url}</span>
                            {Icons.externalLink}
                          </a>
                        ) : (
                          <span className="text-slate-500 text-xs">Manual URL not set</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {company.github_org ? (
                          <a
                            href={`https://github.com/${company.github_org}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-300 hover:text-white flex items-center gap-1 text-xs"
                          >
                            {Icons.github}
                            <span>{company.github_org}</span>
                          </a>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {getPriorityBadge(company.priority)}
                      </td>
                      <td className="py-3.5 px-4 capitalize text-xs text-slate-400">
                        {(company.source || 'manual').replace(/_/g, ' ')}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-1.5 min-w-[180px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-700/60 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                                style={{ width: `${Math.min(100, company.hiring_score || 0)}%` }}
                              />
                            </div>
                            <span className="px-2 py-0.5 rounded text-xs font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 whitespace-nowrap">
                              {company.hiring_score > 0 ? `${Math.round(company.hiring_score)}/100` : 'Awaiting'}
                            </span>
                          </div>
                          {company.hiring_reasons?.length > 0 && (
                            <ul className="text-[11px] text-slate-400 space-y-0.5">
                              {company.hiring_reasons.slice(0, 3).map((reason, idx) => (
                                <li key={idx} className="truncate max-w-[260px]" title={reason.note}>
                                  • {reason.note}{' '}
                                  {reason.evidence_url ? (
                                    <a
                                      href={reason.evidence_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-cyan-400 hover:underline"
                                    >
                                      evidence
                                    </a>
                                  ) : (
                                    <span className="text-slate-500 italic">(inference)</span>
                                  )}
                                  {reason.clustered_count > 1 && (
                                    <span className="text-slate-500"> · {reason.clustered_count} reports</span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setActiveCompany(company)
                              setFormData({
                                name: company.name,
                                domain: company.domain || '',
                                careers_url: company.careers_url || '',
                                github_org: company.github_org || '',
                                priority: company.priority || 3,
                              })
                              setIsEditModalOpen(true)
                            }}
                            className="p-1.5 rounded hover:bg-slate-700/60 text-slate-300 hover:text-white transition-colors"
                            title="Edit"
                          >
                            {Icons.edit}
                          </button>
                          <button
                            onClick={() => {
                              setActiveCompany(company)
                              setIsDeleteModalOpen(true)
                            }}
                            className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            {Icons.trash}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        </>
        )}

        {/* Signals Feed */}
        {activeView === 'signals' && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-sm">
            {signalsLoading ? (
              <div className="p-12 text-center text-slate-400">
                <div className="w-8 h-8 mx-auto border-3 border-cyan-500 border-t-transparent rounded-full animate-spin mb-3" />
                <span>Loading signals...</span>
              </div>
            ) : signals.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-800/80 flex items-center justify-center text-cyan-400">
                  {Icons.radar}
                </div>
                <h3 className="text-lg font-medium">No signals detected yet</h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  Signals appear here after the daily collector run detects new roles, funding, GitHub activity, or news.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-800/60">
                {signals.map(sig => {
                  const meta = SIGNAL_TYPE_META[sig.type] || { label: sig.type, cls: 'bg-slate-500/15 text-slate-300 border-slate-500/30' }
                  return (
                    <li key={sig.id} className="p-4 hover:bg-slate-800/30 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${meta.cls}`}>
                              {meta.label}
                            </span>
                            {sig.source_type === 'ats' ? (
                              <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full border bg-emerald-500/15 text-emerald-300 border-emerald-500/30">
                                Official listing
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full border bg-slate-500/15 text-slate-300 border-slate-500/30">
                                Indirect signal
                              </span>
                            )}
                            <span className="text-sm font-semibold text-slate-100">{sig.company_name}</span>
                            <span className="text-xs text-slate-500">
                              {sig.detected_at ? new Date(sig.detected_at).toLocaleDateString() : ''}
                            </span>
                          </div>
                          <p className="text-sm text-slate-300">{sig.summary}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="text-[11px] text-slate-500 font-mono">
                            strength {Number(sig.strength || 0).toFixed(2)}
                          </span>
                          {sig.evidence_url && (
                            <a
                              href={sig.evidence_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
                            >
                              Evidence {Icons.externalLink}
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}

        {/* Network (Phase 4): Connections.csv import + warm-intro finder */}
        {activeView === 'network' && (
          <NetworkTab user={user} companies={companies} currentPlan={currentPlan} />
        )}

      </div>

      {/* Add Company Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-100">Add Target Company</h2>
              <form onSubmit={handleCreateCompany} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Corp"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Company Domain (e.g. acme.com)</label>
                  <input
                    type="text"
                    placeholder="https://www.acme.com/"
                    value={formData.domain}
                    onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">Domain will be automatically normalized.</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Careers Page URL (Manual)</label>
                  <input
                    type="url"
                    placeholder="https://acme.com/careers"
                    value={formData.careers_url}
                    onChange={(e) => setFormData({ ...formData, careers_url: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">Direct URL to careers page for signal diff checks.</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">GitHub Organization (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. stripe"
                    value={formData.github_org}
                    onChange={(e) => setFormData({ ...formData, github_org: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    <option value={1}>P1 - Highest</option>
                    <option value={2}>P2 - High</option>
                    <option value={3}>P3 - Medium</option>
                    <option value={4}>P4 - Low</option>
                    <option value={5}>P5 - Lowest</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium rounded-lg text-slate-300 hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors"
                  >
                    Save Company
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Company Modal */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-100">Edit {activeCompany?.name}</h2>
              <form onSubmit={handleUpdateCompany} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Careers Page URL (Manual)</label>
                  <input
                    type="url"
                    placeholder="https://acme.com/careers"
                    value={formData.careers_url}
                    onChange={(e) => setFormData({ ...formData, careers_url: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">GitHub Organization</label>
                  <input
                    type="text"
                    placeholder="e.g. stripe"
                    value={formData.github_org}
                    onChange={(e) => setFormData({ ...formData, github_org: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    <option value={1}>P1 - Highest</option>
                    <option value={2}>P2 - High</option>
                    <option value={3}>P3 - Medium</option>
                    <option value={4}>P4 - Low</option>
                    <option value={5}>P5 - Lowest</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium rounded-lg text-slate-300 hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl border border-red-500/30 bg-slate-900 p-6 shadow-2xl space-y-4"
            >
              <h2 className="text-lg font-bold text-red-400">Remove from Watchlist?</h2>
              <p className="text-sm text-slate-300">
                Are you sure you want to remove <span className="font-semibold text-white">"{activeCompany?.name}"</span>?
                Its associated hiring signals and scoring history will also be removed.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteCompany}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors"
                >
                  Yes, Remove
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Import from Saved Jobs Confirmation */}
      <AnimatePresence>
        {isImportJobsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2 text-cyan-400">
                {Icons.briefcase}
                <h2 className="text-lg font-bold text-slate-100">Import from Saved Jobs</h2>
              </div>
              <p className="text-sm text-slate-300">
                Automatically extract company names and job links from your saved and applied jobs into your watchlist.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setIsImportJobsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportSavedJobs}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors"
                >
                  Import Now
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Import from Map Discovery Confirmation */}
      <AnimatePresence>
        {isImportMapModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2 text-cyan-400">
                {Icons.mapPin}
                <h2 className="text-lg font-bold text-slate-100">Import from Map Discovery</h2>
              </div>
              <p className="text-sm text-slate-300">
                Import businesses and tech companies discovered on the interactive Map Discovery radar directly to your watchlist.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setIsImportMapModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportMapDiscovery}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors"
                >
                  Import Now
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  )
}
