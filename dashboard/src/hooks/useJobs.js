import { useState, useEffect, useMemo, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationContext'
import { useBlacklist } from '../components/CompanyBlacklist'
import { jobsApi, isSupabaseConfigured } from '../lib/supabase'

// Job limits per plan
const JOB_LIMITS = {
  free: 10,
  pro: 50,
  master: -1, // unlimited
}

export function useJobs() {
  const { user } = useAuth()
  const { checkReminders } = useNotifications()
  const { blacklist, isBlacklisted, updateBlacklist } = useBlacklist()

  const [jobs, setJobs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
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

  // Load jobs from Supabase
  const loadJobs = useCallback(async () => {
    // Hard timeout - stop loading after 5s no matter what
    const hardTimeout = setTimeout(() => {
      console.log('Jobs load hard timeout - stopping loading')
      setIsLoading(false)
    }, 5000)

    try {
      if (isSupabaseConfigured() && user) {
        const { data, error } = await jobsApi.getAll(user.id)
        clearTimeout(hardTimeout)
        if (!error && data) {
          setJobs(data)
        } else {
          setJobs([])
        }
      } else {
        clearTimeout(hardTimeout)
        setJobs([])
      }
    } catch (error) {
      clearTimeout(hardTimeout)
      console.error('Jobs load error:', error)
      setJobs([])
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => {
    loadJobs()

    const handleSyncEvent = () => {
      setTimeout(loadJobs, 500)
    }

    // Handle job applied event - immediate refresh
    const handleJobApplied = (event) => {
      console.log('Job applied event received:', event.detail)
      // Immediate reload to get updated status from Supabase
      loadJobs()
    }

    window.addEventListener('jobhunt-job-added', handleSyncEvent)
    window.addEventListener('jobhunt-extension-synced', handleSyncEvent)
    window.addEventListener('jobhunt-jobs-updated', handleSyncEvent)
    window.addEventListener('jobhunt-job-applied', handleJobApplied)

    return () => {
      window.removeEventListener('jobhunt-job-added', handleSyncEvent)
      window.removeEventListener('jobhunt-extension-synced', handleSyncEvent)
      window.removeEventListener('jobhunt-jobs-updated', handleSyncEvent)
      window.removeEventListener('jobhunt-job-applied', handleJobApplied)
    }
  }, [loadJobs])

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
  const getFilteredJobs = useCallback((activeTab) => {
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
  }, [jobs, filters, quickFilter, isBlacklisted])

  // Pagination helper
  const getPaginatedJobs = useCallback((filteredJobs) => {
    const totalPages = Math.ceil(filteredJobs.length / jobsPerPage)
    const paginatedJobs = filteredJobs.slice(
      (currentPage - 1) * jobsPerPage,
      currentPage * jobsPerPage
    )
    return { paginatedJobs, totalPages, currentPage, jobsPerPage }
  }, [currentPage])

  // Add job
  const handleAddJob = useCallback(async (jobData) => {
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
  }, [user])

  // Update status
  const handleStatusChange = useCallback(async (id, newStatus) => {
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
  }, [])

  // Delete job
  const handleDeleteJob = useCallback(async (id) => {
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
  }, [])

  // Update job (notes, tags, follow-up, deadline)
  const handleUpdateJob = useCallback(async (id, updates) => {
    // Update state immediately for UI responsiveness
    setJobs(prev => prev.map(j =>
      j.id === id ? { ...j, ...updates } : j
    ))

    // Update Supabase if configured
    if (isSupabaseConfigured() && user) {
      const { data, error } = await jobsApi.update(id, updates)
      if (error) {
        console.error('Failed to update job in Supabase:', error)
        // Revert on error - reload from DB
        const { data: freshData } = await jobsApi.getAll(user.id)
        if (freshData) setJobs(freshData)
      } else {
        console.log('Job updated successfully:', data)
      }
    }
  }, [user])

  // Export jobs to CSV
  const handleExportCSV = useCallback(() => {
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
  }, [jobs])

  // Clear local data
  const handleClearData = useCallback(() => {
    localStorage.removeItem('jobhunt_jobs')
    loadJobs()
  }, [loadJobs])

  return {
    // State
    jobs,
    stats,
    isLoading,
    filters,
    quickFilter,
    currentPage,
    blacklist,

    // Setters
    setFilters,
    setQuickFilter,
    setCurrentPage,

    // Methods
    loadJobs,
    getFilteredJobs,
    getPaginatedJobs,
    isBlacklisted,
    updateBlacklist,

    // Job limit helpers
    canAddMoreJobs: (plan = 'free') => {
      const limit = JOB_LIMITS[plan]
      if (limit === -1) return true // unlimited
      return jobs.length < limit
    },
    getJobsRemaining: (plan = 'free') => {
      const limit = JOB_LIMITS[plan]
      if (limit === -1) return -1 // unlimited
      return Math.max(0, limit - jobs.length)
    },

    // Handlers
    handleAddJob,
    handleStatusChange,
    handleDeleteJob,
    handleUpdateJob,
    handleExportCSV,
    handleClearData,
  }
}
