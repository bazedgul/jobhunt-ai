import { useState, useCallback } from 'react'

export function useModals() {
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
  const [companyResearch, setCompanyResearch] = useState({ isOpen: false, companyName: '', job: null })
  const [shareJobModal, setShareJobModal] = useState({ isOpen: false, job: null })

  // Open handlers
  const openAddModal = useCallback(() => setIsAddModalOpen(true), [])
  const closeAddModal = useCallback(() => setIsAddModalOpen(false), [])

  const openDeleteConfirm = useCallback((job) => setDeleteConfirm({ isOpen: true, job }), [])
  const closeDeleteConfirm = useCallback(() => setDeleteConfirm({ isOpen: false, job: null }), [])

  const openAiAnalysis = useCallback((job) => setAiAnalysis({ isOpen: true, job }), [])
  const closeAiAnalysis = useCallback(() => setAiAnalysis({ isOpen: false, job: null }), [])

  const openJobDetail = useCallback((job) => setJobDetail({ isOpen: true, job }), [])
  const closeJobDetail = useCallback(() => setJobDetail({ isOpen: false, job: null }), [])

  const openCoverLetter = useCallback((job) => setCoverLetter({ isOpen: true, job }), [])
  const closeCoverLetter = useCallback(() => setCoverLetter({ isOpen: false, job: null }), [])

  const openEmailTemplates = useCallback((job = null) => setEmailTemplates({ isOpen: true, job }), [])
  const closeEmailTemplates = useCallback(() => setEmailTemplates({ isOpen: false, job: null }), [])

  const openBlacklistModal = useCallback(() => setBlacklistModal(true), [])
  const closeBlacklistModal = useCallback(() => setBlacklistModal(false), [])

  const openComparisonModal = useCallback((jobs) => setComparisonModal({ isOpen: true, jobs }), [])
  const closeComparisonModal = useCallback(() => setComparisonModal({ isOpen: false, jobs: [] }), [])

  const openWeeklyReportModal = useCallback(() => setWeeklyReportModal(true), [])
  const closeWeeklyReportModal = useCallback(() => setWeeklyReportModal(false), [])

  const openResumeMatcher = useCallback((job) => setResumeMatcher({ isOpen: true, job }), [])
  const closeResumeMatcher = useCallback(() => setResumeMatcher({ isOpen: false, job: null }), [])

  const openSalaryNegotiation = useCallback((job) => setSalaryNegotiation({ isOpen: true, job }), [])
  const closeSalaryNegotiation = useCallback(() => setSalaryNegotiation({ isOpen: false, job: null }), [])

  const openCompanyResearch = useCallback((job) => {
    setCompanyResearch({ isOpen: true, companyName: job.company, job })
  }, [])
  const closeCompanyResearch = useCallback(() => {
    setCompanyResearch({ isOpen: false, companyName: '', job: null })
  }, [])

  const openShareJob = useCallback((job) => setShareJobModal({ isOpen: true, job }), [])
  const closeShareJob = useCallback(() => setShareJobModal({ isOpen: false, job: null }), [])

  return {
    // States
    isAddModalOpen,
    deleteConfirm,
    aiAnalysis,
    jobDetail,
    coverLetter,
    emailTemplates,
    blacklistModal,
    comparisonModal,
    weeklyReportModal,
    resumeMatcher,
    salaryNegotiation,
    companyResearch,
    shareJobModal,

    // Add Modal
    openAddModal,
    closeAddModal,

    // Delete Confirm
    openDeleteConfirm,
    closeDeleteConfirm,

    // AI Analysis
    openAiAnalysis,
    closeAiAnalysis,

    // Job Detail
    openJobDetail,
    closeJobDetail,

    // Cover Letter
    openCoverLetter,
    closeCoverLetter,

    // Email Templates
    openEmailTemplates,
    closeEmailTemplates,

    // Blacklist
    openBlacklistModal,
    closeBlacklistModal,

    // Comparison
    openComparisonModal,
    closeComparisonModal,

    // Weekly Report
    openWeeklyReportModal,
    closeWeeklyReportModal,

    // Resume Matcher
    openResumeMatcher,
    closeResumeMatcher,

    // Salary Negotiation
    openSalaryNegotiation,
    closeSalaryNegotiation,

    // Company Research
    openCompanyResearch,
    closeCompanyResearch,

    // Share Job
    openShareJob,
    closeShareJob,
  }
}
