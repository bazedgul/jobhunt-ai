import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useSubscription } from '../hooks/useSubscription.jsx'
import UpgradeModal from './UpgradeModal'

const Icons = {
  users: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  userPlus: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="8.5" cy="7" r="4"/>
      <line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>
    </svg>
  ),
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
    </svg>
  ),
  linkedin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  phone: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  building: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
      <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
    </svg>
  ),
  edit: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  trash: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  link: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
    </svg>
  ),
  star: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
}

const RELATIONSHIP_TYPES = [
  { value: 'friend', label: 'Friend', color: 'bg-green-500' },
  { value: 'former_colleague', label: 'Former Colleague', color: 'bg-blue-500' },
  { value: 'linkedin', label: 'LinkedIn Connection', color: 'bg-cyan-500' },
  { value: 'alumni', label: 'Alumni', color: 'bg-purple-500' },
  { value: 'recruiter', label: 'Recruiter', color: 'bg-orange-500' },
  { value: 'other', label: 'Other', color: 'bg-gray-500' },
]

const REFERRAL_STATUS = [
  { value: 'not_contacted', label: 'Not Contacted', color: 'text-gray-400' },
  { value: 'contacted', label: 'Contacted', color: 'text-yellow-400' },
  { value: 'waiting', label: 'Waiting Response', color: 'text-orange-400' },
  { value: 'referred', label: 'Referred', color: 'text-green-400' },
  { value: 'declined', label: 'Declined', color: 'text-red-400' },
]

const STORAGE_KEY = 'jobhunt_referrals'

function ReferralNetwork({ jobs }) {
  const { isDark } = useTheme()
  const { shouldShowUpgrade } = useSubscription()
  const [referrals, setReferrals] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCompany, setFilterCompany] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [editingReferral, setEditingReferral] = useState(null)
  const [newReferral, setNewReferral] = useState({
    name: '',
    email: '',
    phone: '',
    linkedin: '',
    company: '',
    position: '',
    relationship: 'linkedin',
    status: 'not_contacted',
    notes: '',
    linkedJobIds: [],
  })

  // Load referrals from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      setReferrals(JSON.parse(saved))
    }
  }, [])

  // Save referrals to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(referrals))
  }, [referrals])

  // Get unique companies from jobs and referrals
  const companies = useMemo(() => {
    const jobCompanies = jobs.map(j => j.company).filter(Boolean)
    const referralCompanies = referrals.map(r => r.company).filter(Boolean)
    return [...new Set([...jobCompanies, ...referralCompanies])].sort()
  }, [jobs, referrals])

  // Filter referrals
  const filteredReferrals = useMemo(() => {
    return referrals.filter(referral => {
      const matchesSearch = !searchQuery ||
        referral.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        referral.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        referral.position.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesCompany = !filterCompany || referral.company === filterCompany
      const matchesStatus = !filterStatus || referral.status === filterStatus

      return matchesSearch && matchesCompany && matchesStatus
    })
  }, [referrals, searchQuery, filterCompany, filterStatus])

  // Stats
  const stats = useMemo(() => ({
    total: referrals.length,
    contacted: referrals.filter(r => r.status !== 'not_contacted').length,
    referred: referrals.filter(r => r.status === 'referred').length,
    waiting: referrals.filter(r => r.status === 'waiting').length,
  }), [referrals])

  const handleAddReferral = () => {
    if (!newReferral.name.trim() || !newReferral.company.trim()) return

    const referral = {
      ...newReferral,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    }

    setReferrals(prev => [referral, ...prev])
    setShowAddModal(false)
    resetForm()
  }

  const handleUpdateReferral = () => {
    if (!editingReferral) return

    setReferrals(prev => prev.map(r =>
      r.id === editingReferral.id ? { ...editingReferral, updatedAt: new Date().toISOString() } : r
    ))
    setEditingReferral(null)
  }

  const handleDeleteReferral = (id) => {
    if (confirm('Are you sure you want to delete this referral?')) {
      setReferrals(prev => prev.filter(r => r.id !== id))
    }
  }

  const handleStatusChange = (id, status) => {
    setReferrals(prev => prev.map(r =>
      r.id === id ? { ...r, status, updatedAt: new Date().toISOString() } : r
    ))
  }

  const resetForm = () => {
    setNewReferral({
      name: '',
      email: '',
      phone: '',
      linkedin: '',
      company: '',
      position: '',
      relationship: 'linkedin',
      status: 'not_contacted',
      notes: '',
      linkedJobIds: [],
    })
  }

  const getRelationship = (value) => RELATIONSHIP_TYPES.find(r => r.value === value)
  const getStatus = (value) => REFERRAL_STATUS.find(s => s.value === value)

  // Get jobs for a company
  const getJobsForCompany = (company) => {
    return jobs.filter(j => j.company.toLowerCase() === company.toLowerCase())
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Referral Network
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Track your connections and referrals at target companies
          </p>
        </div>
        <button
          onClick={() => {
            if (shouldShowUpgrade('referrals')) {
              setShowUpgradeModal(true)
            } else {
              setShowAddModal(true)
            }
          }}
          className="px-4 py-2 bg-neon-cyan text-black rounded-lg text-sm font-medium hover:bg-neon-cyan/80 transition-colors flex items-center gap-2"
        >
          {Icons.userPlus}
          Add Contact
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Contacts', value: stats.total, color: 'text-neon-purple' },
          { label: 'Contacted', value: stats.contacted, color: 'text-yellow-400' },
          { label: 'Waiting Response', value: stats.waiting, color: 'text-orange-400' },
          { label: 'Got Referral', value: stats.referred, color: 'text-neon-green' },
        ].map((stat, idx) => (
          <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'}`}>
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'}`}>
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg border ${
            isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-black/10'
          }`}>
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{Icons.search}</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search contacts..."
              className={`flex-1 bg-transparent outline-none text-sm ${
                isDark ? 'text-white placeholder:text-gray-500' : 'text-gray-900 placeholder:text-gray-400'
              }`}
            />
          </div>

          {/* Company Filter */}
          <select
            value={filterCompany}
            onChange={(e) => setFilterCompany(e.target.value)}
            className={`px-3 py-2 rounded-lg border text-sm ${
              isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
            }`}
          >
            <option value="">All Companies</option>
            {companies.map(company => (
              <option key={company} value={company}>{company}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className={`px-3 py-2 rounded-lg border text-sm ${
              isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
            }`}
          >
            <option value="">All Status</option>
            {REFERRAL_STATUS.map(status => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Referrals List */}
      <div className="space-y-3">
        {filteredReferrals.length === 0 ? (
          <div className={`p-8 rounded-xl border text-center ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'}`}>
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
              isDark ? 'bg-white/5 text-gray-500' : 'bg-gray-100 text-gray-400'
            }`}>
              {Icons.users}
            </div>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {referrals.length === 0
                ? 'No contacts yet. Add your first contact to start building your referral network!'
                : 'No contacts match your filters.'}
            </p>
          </div>
        ) : (
          filteredReferrals.map((referral, idx) => {
            const relationship = getRelationship(referral.relationship)
            const status = getStatus(referral.status)
            const companyJobs = getJobsForCompany(referral.company)

            return (
              <motion.div
                key={referral.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'}`}
              >
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold flex-shrink-0 ${
                    isDark ? 'bg-neon-purple/20 text-neon-purple' : 'bg-purple-100 text-purple-600'
                  }`}>
                    {referral.name.charAt(0).toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {referral.name}
                        </h3>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {referral.position} at {referral.company}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditingReferral(referral)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                          }`}
                        >
                          {Icons.edit}
                        </button>
                        <button
                          onClick={() => handleDeleteReferral(referral.id)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isDark ? 'hover:bg-red-500/20 text-gray-400 hover:text-red-400' : 'hover:bg-red-50 text-gray-500 hover:text-red-500'
                          }`}
                        >
                          {Icons.trash}
                        </button>
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className={`px-2 py-0.5 rounded text-xs ${relationship?.color}/20 ${relationship?.color.replace('bg-', 'text-')}`}>
                        {relationship?.label}
                      </span>
                      <span className={`text-xs ${status?.color}`}>
                        • {status?.label}
                      </span>
                    </div>

                    {/* Contact Links */}
                    <div className="flex items-center gap-3 mt-3">
                      {referral.email && (
                        <a
                          href={`mailto:${referral.email}`}
                          className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-400 hover:text-neon-cyan' : 'text-gray-500 hover:text-cyan-600'}`}
                        >
                          {Icons.mail}
                          <span className="hidden sm:inline">{referral.email}</span>
                        </a>
                      )}
                      {referral.phone && (
                        <a
                          href={`tel:${referral.phone}`}
                          className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-400 hover:text-neon-cyan' : 'text-gray-500 hover:text-cyan-600'}`}
                        >
                          {Icons.phone}
                          <span className="hidden sm:inline">{referral.phone}</span>
                        </a>
                      )}
                      {referral.linkedin && (
                        <a
                          href={referral.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-400 hover:text-blue-400' : 'text-gray-500 hover:text-blue-600'}`}
                        >
                          {Icons.linkedin}
                          <span className="hidden sm:inline">LinkedIn</span>
                        </a>
                      )}
                    </div>

                    {/* Notes */}
                    {referral.notes && (
                      <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {referral.notes}
                      </p>
                    )}

                    {/* Linked Jobs */}
                    {companyJobs.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-dashed ${isDark ? 'border-white/10' : 'border-black/10'}">
                        <p className={`text-xs mb-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          Jobs at {referral.company}:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {companyJobs.slice(0, 3).map(job => (
                            <span
                              key={job.id}
                              className={`px-2 py-1 rounded text-xs ${
                                isDark ? 'bg-white/5 text-gray-300' : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {job.title}
                            </span>
                          ))}
                          {companyJobs.length > 3 && (
                            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                              +{companyJobs.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Quick Status Change */}
                    <div className="flex items-center gap-2 mt-3">
                      <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Status:</span>
                      <select
                        value={referral.status}
                        onChange={(e) => handleStatusChange(referral.id, e.target.value)}
                        className={`px-2 py-1 rounded text-xs border ${
                          isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                        }`}
                      >
                        {REFERRAL_STATUS.map(s => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })
        )}
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {(showAddModal || editingReferral) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => {
              setShowAddModal(false)
              setEditingReferral(null)
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-lg max-h-[85vh] rounded-xl overflow-hidden border flex flex-col ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`p-4 border-b flex items-center justify-between flex-shrink-0 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {editingReferral ? 'Edit Contact' : 'Add New Contact'}
                </h3>
                <button
                  onClick={() => {
                    setShowAddModal(false)
                    setEditingReferral(null)
                  }}
                  className={`p-1 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  {Icons.x}
                </button>
              </div>

              {/* Form */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Name & Position */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Name *
                    </label>
                    <input
                      type="text"
                      value={editingReferral ? editingReferral.name : newReferral.name}
                      onChange={(e) => editingReferral
                        ? setEditingReferral({ ...editingReferral, name: e.target.value })
                        : setNewReferral({ ...newReferral, name: e.target.value })
                      }
                      placeholder="John Doe"
                      className={`w-full px-3 py-2 rounded-lg text-sm border ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Position
                    </label>
                    <input
                      type="text"
                      value={editingReferral ? editingReferral.position : newReferral.position}
                      onChange={(e) => editingReferral
                        ? setEditingReferral({ ...editingReferral, position: e.target.value })
                        : setNewReferral({ ...newReferral, position: e.target.value })
                      }
                      placeholder="Software Engineer"
                      className={`w-full px-3 py-2 rounded-lg text-sm border ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                      }`}
                    />
                  </div>
                </div>

                {/* Company */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Company *
                  </label>
                  <input
                    type="text"
                    list="companies"
                    value={editingReferral ? editingReferral.company : newReferral.company}
                    onChange={(e) => editingReferral
                      ? setEditingReferral({ ...editingReferral, company: e.target.value })
                      : setNewReferral({ ...newReferral, company: e.target.value })
                    }
                    placeholder="Google"
                    className={`w-full px-3 py-2 rounded-lg text-sm border ${
                      isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                    }`}
                  />
                  <datalist id="companies">
                    {companies.map(c => <option key={c} value={c} />)}
                  </datalist>
                </div>

                {/* Email & Phone */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Email
                    </label>
                    <input
                      type="email"
                      value={editingReferral ? editingReferral.email : newReferral.email}
                      onChange={(e) => editingReferral
                        ? setEditingReferral({ ...editingReferral, email: e.target.value })
                        : setNewReferral({ ...newReferral, email: e.target.value })
                      }
                      placeholder="john@company.com"
                      className={`w-full px-3 py-2 rounded-lg text-sm border ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={editingReferral ? editingReferral.phone : newReferral.phone}
                      onChange={(e) => editingReferral
                        ? setEditingReferral({ ...editingReferral, phone: e.target.value })
                        : setNewReferral({ ...newReferral, phone: e.target.value })
                      }
                      placeholder="+1 234 567 8900"
                      className={`w-full px-3 py-2 rounded-lg text-sm border ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                      }`}
                    />
                  </div>
                </div>

                {/* LinkedIn */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    LinkedIn URL
                  </label>
                  <input
                    type="url"
                    value={editingReferral ? editingReferral.linkedin : newReferral.linkedin}
                    onChange={(e) => editingReferral
                      ? setEditingReferral({ ...editingReferral, linkedin: e.target.value })
                      : setNewReferral({ ...newReferral, linkedin: e.target.value })
                    }
                    placeholder="https://linkedin.com/in/johndoe"
                    className={`w-full px-3 py-2 rounded-lg text-sm border ${
                      isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                    }`}
                  />
                </div>

                {/* Relationship & Status */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Relationship
                    </label>
                    <select
                      value={editingReferral ? editingReferral.relationship : newReferral.relationship}
                      onChange={(e) => editingReferral
                        ? setEditingReferral({ ...editingReferral, relationship: e.target.value })
                        : setNewReferral({ ...newReferral, relationship: e.target.value })
                      }
                      className={`w-full px-3 py-2 rounded-lg text-sm border ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                      }`}
                    >
                      {RELATIONSHIP_TYPES.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Status
                    </label>
                    <select
                      value={editingReferral ? editingReferral.status : newReferral.status}
                      onChange={(e) => editingReferral
                        ? setEditingReferral({ ...editingReferral, status: e.target.value })
                        : setNewReferral({ ...newReferral, status: e.target.value })
                      }
                      className={`w-full px-3 py-2 rounded-lg text-sm border ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-black/10 text-gray-900'
                      }`}
                    >
                      {REFERRAL_STATUS.map(s => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Notes
                  </label>
                  <textarea
                    value={editingReferral ? editingReferral.notes : newReferral.notes}
                    onChange={(e) => editingReferral
                      ? setEditingReferral({ ...editingReferral, notes: e.target.value })
                      : setNewReferral({ ...newReferral, notes: e.target.value })
                    }
                    placeholder="How did you meet? Any conversation notes..."
                    rows={3}
                    className={`w-full px-3 py-2 rounded-lg text-sm border resize-none ${
                      isDark ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500' : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                    }`}
                  />
                </div>
              </div>

              {/* Footer */}
              <div className={`p-4 border-t flex justify-end gap-2 flex-shrink-0 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <button
                  onClick={() => {
                    setShowAddModal(false)
                    setEditingReferral(null)
                  }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isDark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={editingReferral ? handleUpdateReferral : handleAddReferral}
                  disabled={editingReferral
                    ? !editingReferral.name.trim() || !editingReferral.company.trim()
                    : !newReferral.name.trim() || !newReferral.company.trim()
                  }
                  className="px-4 py-2 bg-neon-cyan text-black rounded-lg text-sm font-medium hover:bg-neon-cyan/80 transition-colors disabled:opacity-50"
                >
                  {editingReferral ? 'Save Changes' : 'Add Contact'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        feature="referrals"
      />
    </div>
  )
}

export default ReferralNetwork
