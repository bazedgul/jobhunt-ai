/**
 * Auto-Submit Panel
 * Manage proposal queue and auto-submission settings
 * Phase 5: Auto-Submit System
 *
 * NOTE: "Submit" marks proposals as ready and copies to clipboard.
 * Actual submission must be done manually on each platform.
 */

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useFreelancePlatform, PROPOSAL_STATUSES } from '../../context/FreelancePlatformContext'
import toast from 'react-hot-toast'

// =====================================================
// ICONS
// =====================================================
const Icons = {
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
  check: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  send: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  zap: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  settings: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  eye: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
}

// =====================================================
// CONFIRMATION MODAL
// =====================================================
function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmText, confirmColor, isDark }) {
  if (!isOpen) return null

  const colorClasses = {
    red: 'bg-red-500 hover:bg-red-600',
    green: 'bg-green-500 hover:bg-green-600',
    blue: 'bg-blue-500 hover:bg-blue-600',
    purple: 'bg-purple-500 hover:bg-purple-600',
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-2xl p-6 ${isDark ? 'bg-gray-800' : 'bg-white'}`}
      >
        <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          {title}
        </h3>
        <p className={`mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          {message}
        </p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className={`px-4 py-2 rounded-lg font-medium ${
              isDark ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            Cancel
          </button>
          <button
            onClick={() => { onConfirm(); onClose(); }}
            className={`px-4 py-2 rounded-lg font-medium text-white ${colorClasses[confirmColor] || colorClasses.blue}`}
          >
            {confirmText}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// =====================================================
// PROPOSAL QUEUE ITEM
// =====================================================
function QueueItem({ proposal, onApprove, onReject, onEdit, onSubmit, isDark }) {
  const [expanded, setExpanded] = useState(false)

  const getStatusColor = (status) => {
    const statusObj = PROPOSAL_STATUSES.find(s => s.id === status)
    return statusObj?.color || 'gray'
  }

  return (
    <div className={`rounded-xl border overflow-hidden ${
      isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
    }`}>
      {/* Header */}
      <div
        className="p-4 cursor-pointer flex items-center justify-between"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ backgroundColor: proposal.job?.platform?.color || '#6b7280' }}
          >
            {proposal.job?.platform?.display_name?.[0] || 'P'}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {proposal.job?.title || 'Unknown Job'}
            </h4>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {proposal.job?.platform?.display_name}
              </span>
              <span className={`px-2 py-0.5 rounded text-xs font-medium bg-${getStatusColor(proposal.status)}-500/20 text-${getStatusColor(proposal.status)}-500`}>
                {proposal.status}
              </span>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="flex items-center gap-2 ml-4">
          {/* Approve button for pending_review */}
          {proposal.status === 'pending_review' && (
            <button
              onClick={(e) => { e.stopPropagation(); onApprove(proposal.id) }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors text-sm font-medium"
              title="Approve & Queue"
            >
              {Icons.check}
              Approve
            </button>
          )}

          {/* Submit button - for all EXCEPT pending_review */}
          {proposal.status !== 'pending_review' && (
            <button
              onClick={(e) => { e.stopPropagation(); onSubmit(proposal.id) }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors text-sm font-medium"
            >
              {Icons.send}
              Submit
            </button>
          )}

          {/* Edit button */}
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(proposal) }}
            className={`p-2 rounded-lg transition-colors ${
              isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
            }`}
            title="Edit"
          >
            {Icons.edit}
          </button>

          {/* Delete button */}
          <button
            onClick={(e) => { e.stopPropagation(); onReject(proposal.id) }}
            className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors"
            title="Delete"
          >
            {Icons.trash}
          </button>
        </div>
      </div>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
          >
            <div className="p-4 space-y-3">
              {/* Proposal preview */}
              <div>
                <h5 className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Proposal Preview
                </h5>
                <div className={`p-3 rounded-lg max-h-48 overflow-y-auto text-sm whitespace-pre-wrap ${
                  isDark ? 'bg-gray-900 text-gray-300' : 'bg-gray-50 text-gray-600'
                }`}>
                  {proposal.cover_letter || 'No content'}
                </div>
              </div>

              {/* Rate & Duration */}
              <div className="flex items-center gap-4">
                {proposal.proposed_rate && (
                  <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    <span className="font-medium">Rate:</span> ${proposal.proposed_rate}
                    {proposal.rate_type === 'hourly' ? '/hr' : ' fixed'}
                  </div>
                )}
                {proposal.estimated_duration && (
                  <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    <span className="font-medium">Duration:</span> {proposal.estimated_duration}
                  </div>
                )}
              </div>

              {/* Created at */}
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                Created: {new Date(proposal.created_at).toLocaleString()}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// =====================================================
// AUTO-SUBMIT SETTINGS
// =====================================================
function AutoSubmitSettings({ profile, onUpdate, isDark }) {
  const [settings, setSettings] = useState({
    auto_apply_enabled: profile?.auto_apply_enabled || false,
    auto_apply_score_threshold: profile?.auto_apply_score_threshold || 75,
    auto_apply_daily_limit: profile?.auto_apply_daily_limit || 10,
    require_review: profile?.require_review ?? true,
  })
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await onUpdate(settings)
      toast.success('Settings saved!')
    } catch (error) {
      toast.error('Failed to save settings')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'}`}>
      <h3 className={`font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {Icons.settings}
        Auto-Submit Settings
      </h3>

      <div className="space-y-4">
        {/* Enable/Disable */}
        <div className="flex items-center justify-between">
          <div>
            <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Auto-Submit Enabled
            </p>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Automatically submit approved proposals
            </p>
          </div>
          <button
            onClick={() => setSettings(s => ({ ...s, auto_apply_enabled: !s.auto_apply_enabled }))}
            className={`w-12 h-6 rounded-full transition-colors relative ${
              settings.auto_apply_enabled ? 'bg-green-500' : isDark ? 'bg-gray-700' : 'bg-gray-300'
            }`}
          >
            <div className={`absolute w-5 h-5 rounded-full bg-white top-0.5 transition-all ${
              settings.auto_apply_enabled ? 'left-6' : 'left-0.5'
            }`} />
          </button>
        </div>

        {/* Require Review */}
        <div className="flex items-center justify-between">
          <div>
            <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Require Review
            </p>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Review proposals before submitting
            </p>
          </div>
          <button
            onClick={() => setSettings(s => ({ ...s, require_review: !s.require_review }))}
            className={`w-12 h-6 rounded-full transition-colors relative ${
              settings.require_review ? 'bg-green-500' : isDark ? 'bg-gray-700' : 'bg-gray-300'
            }`}
          >
            <div className={`absolute w-5 h-5 rounded-full bg-white top-0.5 transition-all ${
              settings.require_review ? 'left-6' : 'left-0.5'
            }`} />
          </button>
        </div>

        {/* Score Threshold */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Minimum Score
            </p>
            <span className={`text-sm font-medium ${isDark ? 'text-cyan-400' : 'text-blue-600'}`}>
              {settings.auto_apply_score_threshold}
            </span>
          </div>
          <input
            type="range"
            min="50"
            max="95"
            step="5"
            value={settings.auto_apply_score_threshold}
            onChange={(e) => setSettings(s => ({ ...s, auto_apply_score_threshold: parseInt(e.target.value) }))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer bg-gray-700"
          />
          <div className="flex justify-between text-xs mt-1">
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>50</span>
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>95</span>
          </div>
        </div>

        {/* Daily Limit */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Daily Limit
            </p>
            <span className={`text-sm font-medium ${isDark ? 'text-cyan-400' : 'text-blue-600'}`}>
              {settings.auto_apply_daily_limit} proposals/day
            </span>
          </div>
          <input
            type="range"
            min="5"
            max="50"
            step="5"
            value={settings.auto_apply_daily_limit}
            onChange={(e) => setSettings(s => ({ ...s, auto_apply_daily_limit: parseInt(e.target.value) }))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer bg-gray-700"
          />
          <div className="flex justify-between text-xs mt-1">
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>5</span>
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>50</span>
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={isSaving}
          className={`w-full py-2 rounded-lg font-medium transition-colors ${
            isSaving
              ? 'bg-gray-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700'
          } text-white`}
        >
          {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}

// =====================================================
// MAIN COMPONENT
// =====================================================
function AutoSubmitPanel({ isOpen, onClose, onEditProposal }) {
  const { isDark } = useTheme()
  const {
    proposals,
    proposalQueue,
    profile,
    updateProfile,
    updateProposal,
    approveProposal,
    rejectProposal,
    submitProposal,
    processSubmitQueue,
    isSubmitting,
  } = useFreelancePlatform()

  const [activeTab, setActiveTab] = useState('queue') // queue, submitted, settings
  const [isProcessing, setIsProcessing] = useState(false)

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    confirmColor: 'blue',
    onConfirm: () => {},
  })

  const showConfirm = (title, message, onConfirm, confirmText = 'Confirm', confirmColor = 'blue') => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      confirmText,
      confirmColor,
      onConfirm,
    })
  }

  const closeConfirm = () => {
    setConfirmModal(prev => ({ ...prev, isOpen: false }))
  }

  // Filter proposals by tab
  const queuedProposals = proposals.filter(p =>
    ['draft', 'pending_review', 'approved', 'queued'].includes(p.status)
  )
  const submittedProposals = proposals.filter(p =>
    ['submitted', 'viewed', 'responded', 'interviewing', 'won', 'lost'].includes(p.status)
  )

  // Handle approve
  const handleApprove = async (proposalId) => {
    await approveProposal(proposalId)
    toast.success('Proposal approved!')
  }

  // Handle reject (delete proposal)
  const handleReject = (proposalId) => {
    showConfirm(
      'Delete Proposal?',
      'This will permanently remove this proposal from your queue.',
      async () => {
        await rejectProposal(proposalId)
        toast.success('Proposal deleted!')
      },
      'Delete',
      'red'
    )
  }

  // Handle submit single - copies to clipboard and marks as submitted
  const handleSubmit = (proposalId) => {
    const proposal = proposals.find(p => p.id === proposalId)
    if (!proposal) {
      toast.error('Proposal not found')
      return
    }

    showConfirm(
      'Submit Proposal?',
      `Copy proposal to clipboard and mark as submitted for "${proposal.job?.title || 'this job'}"?`,
      async () => {
        // Copy proposal to clipboard for manual submission
        try {
          await navigator.clipboard.writeText(proposal.cover_letter || '')
          toast.success('📋 Proposal copied to clipboard!')
        } catch (err) {
          console.error('Failed to copy:', err)
        }

        // Mark as submitted
        const result = await submitProposal(proposalId)
        if (result.success) {
          toast.success(
            <div>
              <p className="font-medium">✅ Marked as Submitted</p>
              <p className="text-sm opacity-80">Paste on {proposal.job?.platform?.display_name || 'platform'}</p>
            </div>,
            { duration: 4000 }
          )

          // Open the job URL if available
          if (proposal.job?.url) {
            window.open(proposal.job.url, '_blank')
          }
        }
      },
      'Submit',
      'green'
    )
  }

  // Handle submit all
  const handleSubmitAll = () => {
    const queuedCount = proposals.filter(p => p.status === 'queued').length
    if (queuedCount === 0) {
      toast.error('No proposals ready to submit. Approve pending proposals first.')
      return
    }

    showConfirm(
      `Submit ${queuedCount} Proposals?`,
      'Each proposal will be copied to clipboard and marked as submitted. You\'ll need to paste them on each platform.',
      async () => {
        setIsProcessing(true)
        try {
          const result = await processSubmitQueue()
          toast.success(`${result.count} proposals submitted!`)
          setActiveTab('submitted') // Switch to submitted tab
        } catch (error) {
          toast.error('Some proposals failed to submit')
        } finally {
          setIsProcessing(false)
        }
      },
      'Submit All',
      'green'
    )
  }

  // Handle reject all
  const handleRejectAll = () => {
    if (queuedProposals.length === 0) {
      toast.error('No proposals to delete')
      return
    }

    showConfirm(
      `Delete ALL ${queuedProposals.length} Proposals?`,
      'This will permanently remove all proposals from your queue. This cannot be undone.',
      async () => {
        setIsProcessing(true)
        let rejected = 0
        try {
          for (const proposal of queuedProposals) {
            await rejectProposal(proposal.id, 'Bulk rejected')
            rejected++
          }
          toast.success(`${rejected} proposals deleted!`)
        } catch (error) {
          toast.error(`Deleted ${rejected} proposals, some failed`)
        } finally {
          setIsProcessing(false)
        }
      },
      'Delete All',
      'red'
    )
  }

  // Handle approve all pending review
  const handleApproveAll = () => {
    const pendingReview = proposals.filter(p => p.status === 'pending_review')
    if (pendingReview.length === 0) {
      toast.error('No proposals pending review')
      return
    }

    showConfirm(
      `Approve ${pendingReview.length} Proposals?`,
      'This will move all pending proposals to the ready-to-submit queue.',
      async () => {
        setIsProcessing(true)
        let approved = 0
        try {
          for (const proposal of pendingReview) {
            await approveProposal(proposal.id)
            approved++
          }
          toast.success(`${approved} proposals approved!`)
        } catch (error) {
          toast.error(`Approved ${approved} proposals, some failed`)
        } finally {
          setIsProcessing(false)
        }
      },
      'Approve All',
      'blue'
    )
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
          className={`w-full max-w-4xl rounded-2xl overflow-hidden ${
            isDark ? 'bg-gray-900' : 'bg-white'
          } max-h-[90vh] flex flex-col`}
        >
          {/* Header */}
          <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
            <div>
              <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {Icons.zap}
                Auto-Submit Center
              </h2>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Manage and submit your proposals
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

          {/* Tabs */}
          <div className={`px-6 py-2 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
            <div className="flex items-center gap-4">
              {[
                { id: 'queue', label: 'Queue', count: queuedProposals.length },
                { id: 'submitted', label: 'Submitted', count: submittedProposals.length },
                { id: 'settings', label: 'Settings', count: null },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-cyan-500/20 text-cyan-500'
                      : isDark
                        ? 'hover:bg-gray-800 text-gray-400'
                        : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  {tab.label}
                  {tab.count !== null && (
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                      activeTab === tab.id
                        ? 'bg-cyan-500 text-white'
                        : isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'queue' && (
              <div className="space-y-4">
                {/* Bulk Actions Banner */}
                {queuedProposals.length > 0 && (
                  <div className={`p-4 rounded-xl border ${
                    isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {queuedProposals.length} proposals in queue
                        </p>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {queuedProposals.filter(p => p.status === 'queued').length} ready to submit,
                          {' '}{queuedProposals.filter(p => p.status === 'pending_review').length} pending review
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Approve All (for pending review) */}
                        {queuedProposals.filter(p => p.status === 'pending_review').length > 0 && (
                          <button
                            onClick={handleApproveAll}
                            disabled={isSubmitting || isProcessing}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                              isProcessing
                                ? 'bg-gray-500 cursor-not-allowed'
                                : 'bg-blue-500 hover:bg-blue-600'
                            } text-white text-sm`}
                          >
                            {Icons.check}
                            Approve All ({queuedProposals.filter(p => p.status === 'pending_review').length})
                          </button>
                        )}

                        {/* Submit All (for queued) */}
                        {queuedProposals.filter(p => p.status === 'queued').length > 0 && (
                          <button
                            onClick={handleSubmitAll}
                            disabled={isSubmitting || isProcessing}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                              isSubmitting || isProcessing
                                ? 'bg-gray-500 cursor-not-allowed'
                                : 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700'
                            } text-white text-sm`}
                          >
                            {isSubmitting || isProcessing ? (
                              <>
                                <span className="animate-spin">{Icons.refresh}</span>
                                Processing...
                              </>
                            ) : (
                              <>
                                {Icons.send}
                                Submit All ({queuedProposals.filter(p => p.status === 'queued').length})
                              </>
                            )}
                          </button>
                        )}

                        {/* Reject All */}
                        <button
                          onClick={handleRejectAll}
                          disabled={isSubmitting || isProcessing}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                            isProcessing
                              ? 'bg-gray-500 cursor-not-allowed'
                              : 'bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/30'
                          } text-sm`}
                        >
                          {Icons.trash}
                          Reject All
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Queue List */}
                {queuedProposals.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-4xl mb-3">📭</p>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      No proposals in queue
                    </p>
                    <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Generate proposals from qualified jobs to add them here
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Warning for invalid proposals */}
                    {queuedProposals.some(p => !p.job?.title || p.job?.title === 'Unknown Job') && (
                      <div className={`mb-4 p-3 rounded-lg border ${isDark ? 'bg-yellow-900/20 border-yellow-500/30' : 'bg-yellow-50 border-yellow-200'}`}>
                        <div className="flex items-center justify-between">
                          <p className={`text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>
                            ⚠️ Some proposals have missing job data
                          </p>
                          <button
                            onClick={handleRejectAll}
                            className="text-xs px-3 py-1 rounded bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30"
                          >
                            Clear All Invalid
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="space-y-3">
                      {queuedProposals.map(proposal => (
                        <QueueItem
                          key={proposal.id}
                          proposal={proposal}
                          onApprove={handleApprove}
                          onReject={handleReject}
                          onEdit={onEditProposal}
                          onSubmit={handleSubmit}
                          isDark={isDark}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'submitted' && (
              <div className="space-y-4">
                {/* Info Banner */}
                <div className={`p-4 rounded-xl border ${
                  isDark ? 'bg-blue-900/20 border-blue-500/30' : 'bg-blue-50 border-blue-200'
                }`}>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    📋 Submitted Proposals Tracker
                  </p>
                  <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Track proposals you've submitted to freelance platforms. Update status as you receive responses.
                  </p>
                </div>

                {submittedProposals.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-4xl mb-3">📤</p>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      No submitted proposals yet
                    </p>
                    <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Submit proposals from the Queue tab to track them here
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Status Summary */}
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { status: 'submitted', label: 'Pending Response', color: 'blue' },
                        { status: 'responded', label: 'Got Response', color: 'green' },
                        { status: 'won', label: 'Won', color: 'emerald' },
                      ].map(item => {
                        const count = submittedProposals.filter(p => p.status === item.status).length
                        return (
                          <div key={item.status} className={`p-3 rounded-lg text-center ${
                            isDark ? 'bg-gray-800' : 'bg-gray-50'
                          }`}>
                            <p className={`text-2xl font-bold text-${item.color}-500`}>{count}</p>
                            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{item.label}</p>
                          </div>
                        )
                      })}
                    </div>

                    {/* Submitted List */}
                    {submittedProposals.map(proposal => (
                      <div
                        key={proposal.id}
                        className={`p-4 rounded-xl border ${
                          isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {proposal.job?.title || 'Unknown Job'}
                            </h4>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span
                                className="px-2 py-0.5 rounded text-xs font-medium"
                                style={{
                                  backgroundColor: (proposal.job?.platform?.color || '#6b7280') + '20',
                                  color: proposal.job?.platform?.color || '#6b7280'
                                }}
                              >
                                {proposal.job?.platform?.display_name || 'Unknown'}
                              </span>
                              <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                Submitted: {new Date(proposal.submitted_at || proposal.updated_at || proposal.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>

                          {/* Status Badge & Actions */}
                          <div className="flex items-center gap-2">
                            <select
                              value={proposal.status}
                              onChange={async (e) => {
                                // Update status
                                try {
                                  await updateProposal(proposal.id, { status: e.target.value })
                                  toast.success('Status updated!')
                                } catch (err) {
                                  toast.error('Failed to update')
                                }
                              }}
                              className={`px-2 py-1 rounded text-xs font-medium border ${
                                proposal.status === 'won' ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30' :
                                proposal.status === 'responded' ? 'bg-green-500/20 text-green-500 border-green-500/30' :
                                proposal.status === 'interviewing' ? 'bg-purple-500/20 text-purple-500 border-purple-500/30' :
                                proposal.status === 'lost' ? 'bg-red-500/20 text-red-500 border-red-500/30' :
                                isDark ? 'bg-gray-700 text-gray-300 border-gray-600' : 'bg-gray-100 text-gray-600 border-gray-300'
                              }`}
                            >
                              <option value="submitted">📤 Submitted</option>
                              <option value="viewed">👀 Viewed</option>
                              <option value="responded">💬 Responded</option>
                              <option value="interviewing">🎤 Interviewing</option>
                              <option value="won">🏆 Won</option>
                              <option value="lost">❌ Lost</option>
                            </select>

                            {proposal.job?.url && (
                              <a
                                href={proposal.job.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`p-2 rounded-lg transition-colors ${
                                  isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                                }`}
                                title="Open Job"
                              >
                                {Icons.eye}
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Rate info */}
                        {proposal.proposed_rate && (
                          <div className={`mt-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Rate: ${proposal.proposed_rate}{proposal.rate_type === 'hourly' ? '/hr' : ' fixed'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <AutoSubmitSettings
                profile={profile}
                onUpdate={updateProfile}
                isDark={isDark}
              />
            )}
          </div>
        </motion.div>
      </motion.div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={closeConfirm}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmColor={confirmModal.confirmColor}
        isDark={isDark}
      />
    </AnimatePresence>
  )
}

export default AutoSubmitPanel
