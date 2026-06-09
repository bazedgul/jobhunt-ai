/**
 * Outreach Queue Table
 * Shows all outreach emails with selection, bulk actions, and status
 */

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useTheme } from '../../../context/ThemeContext'
import { useGmail } from '../../../context/GmailContext'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'
import { sendOutreachEmail } from '../../../lib/intentPrediction/outreachQueue'

const Icons = {
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  eye: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  reply: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  send: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  hourglass: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 22h14"/><path d="M5 2h14"/>
      <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/>
      <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>
    </svg>
  ),
  filter: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  paperclip: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
    </svg>
  ),
  file: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <polyline points="10 9 9 9 8 9"/>
    </svg>
  ),
  chevronLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  chevronsLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>
    </svg>
  ),
  chevronsRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>
    </svg>
  ),
}

const statusConfig = {
  queued: { icon: Icons.clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Queued' },
  sent: { icon: Icons.check, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Sent' },
  opened: { icon: Icons.eye, color: 'text-purple-500', bg: 'bg-purple-500/10', label: 'Opened' },
  replied: { icon: Icons.reply, color: 'text-green-500', bg: 'bg-green-500/10', label: 'Replied' },
  pending_approval: { icon: Icons.hourglass, color: 'text-orange-500', bg: 'bg-orange-500/10', label: 'Pending' },
  bounced: { icon: Icons.x, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Bounced' },
  failed: { icon: Icons.x, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Failed' },
  cancelled: { icon: Icons.x, color: 'text-gray-500', bg: 'bg-gray-500/10', label: 'Cancelled' },
}

function OutreachQueueTable({ queue, onSelect, onRefresh }) {
  const { isDark } = useTheme()
  const { accessToken, connectedEmail } = useGmail()
  const { user } = useAuth()
  const [filter, setFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Selection state
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingStatus, setProcessingStatus] = useState('')

  // Resume attachment state
  const [attachResume, setAttachResume] = useState(false)
  const [userProfile, setUserProfile] = useState(null)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  // Fetch user profile to get resume URL
  useEffect(() => {
    async function fetchProfile() {
      if (!user?.id) return
      const { data } = await supabase
        .from('user_profiles')
        .select('resume_url, resume_file_name')
        .eq('user_id', user.id)
        .single()
      setUserProfile(data)
    }
    fetchProfile()
  }, [user?.id])

  const filteredQueue = queue.filter(item => {
    const matchesFilter = filter === 'all' || item.status === filter
    const matchesSearch = searchQuery === '' ||
      item.company?.company_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.contact?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.contact?.email?.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesFilter && matchesSearch
  })

  // Pagination calculations
  const totalPages = Math.ceil(filteredQueue.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedQueue = filteredQueue.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [filter, searchQuery])

  // Ensure current page is valid
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages)
    }
  }, [totalPages, currentPage])

  // Get items that can be selected (queued or failed - can retry failed ones)
  const selectableItems = filteredQueue.filter(item =>
    item.status === 'queued' || item.status === 'failed'
  )

  // Handle checkbox toggle
  const handleToggleSelect = (id, e) => {
    e.stopPropagation()
    setSelectedIds(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  // Select all queued items
  const handleSelectAll = () => {
    if (selectedIds.size === selectableItems.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(selectableItems.map(item => item.id)))
    }
  }

  // Bulk send selected emails
  const handleBulkSend = async () => {
    if (selectedIds.size === 0) return
    if (!accessToken || !connectedEmail) {
      toast.error('Please connect Gmail first')
      return
    }

    // Check if resume attachment is requested but no resume available
    if (attachResume && !userProfile?.resume_url) {
      toast.error('No resume uploaded. Please upload your resume in Profile settings.')
      return
    }

    setIsProcessing(true)
    const selectedItems = queue.filter(item => selectedIds.has(item.id) && (item.status === 'queued' || item.status === 'failed'))
    let successCount = 0
    let failCount = 0

    for (let i = 0; i < selectedItems.length; i++) {
      const item = selectedItems[i]
      setProcessingStatus(`Sending ${i + 1}/${selectedItems.length}: ${item.contact?.name || item.contact?.email}${attachResume ? ' (with resume)' : ''}`)

      try {
        const result = await sendOutreachEmail(item.id, accessToken, connectedEmail, {
          attachResume,
          resumeUrl: userProfile?.resume_url,
          resumeFileName: userProfile?.resume_file_name,
        })
        if (result.success) {
          successCount++
        } else {
          console.error('Send failed for', item.contact?.email || item.contact_email, ':', result.error)
          toast.error(`${item.contact?.name || 'Contact'}: ${result.error}`)
          failCount++
        }
      } catch (error) {
        console.error('Error sending:', error)
        toast.error(`Error: ${error.message}`)
        failCount++
      }

      // Delay between sends
      await new Promise(r => setTimeout(r, 1000))
    }

    setIsProcessing(false)
    setProcessingStatus('')
    setSelectedIds(new Set())

    if (successCount > 0) {
      toast.success(`Sent ${successCount} emails${attachResume ? ' with resume' : ''}${failCount > 0 ? `, ${failCount} failed` : ''}`)
    } else {
      toast.error(`Failed to send emails`)
    }

    onRefresh()
  }

  // Bulk reject/cancel selected
  const handleBulkReject = async () => {
    if (selectedIds.size === 0) return
    if (!confirm(`Cancel ${selectedIds.size} selected emails? They will be removed from queue.`)) return

    setIsProcessing(true)
    setProcessingStatus('Cancelling...')

    const { error } = await supabase
      .from('intent_outreach')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .in('id', Array.from(selectedIds))

    setIsProcessing(false)
    setProcessingStatus('')
    setSelectedIds(new Set())

    if (error) {
      toast.error('Failed to cancel some emails')
    } else {
      toast.success(`Cancelled ${selectedIds.size} emails`)
    }

    onRefresh()
  }

  const handleCancelOutreach = async (outreachId, e) => {
    e.stopPropagation()
    if (!confirm('Cancel this outreach?')) return

    await supabase
      .from('intent_outreach')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', outreachId)

    toast.success('Outreach cancelled')
    onRefresh()
  }

  const handleSendSingle = async (item, e) => {
    e.stopPropagation()
    if (!accessToken || !connectedEmail) {
      toast.error('Please connect Gmail first')
      return
    }

    // Check if we have email to send to
    const recipientEmail = item.contact?.email || item.contact_email
    if (!recipientEmail) {
      toast.error('No recipient email found for this outreach')
      return
    }

    // Check if resume attachment is requested but no resume available
    if (attachResume && !userProfile?.resume_url) {
      toast.error('No resume uploaded. Please upload your resume in Profile settings.')
      return
    }

    setIsProcessing(true)
    setProcessingStatus(`Sending to ${item.contact?.name || item.contact_name || recipientEmail}${attachResume ? ' (with resume)' : ''}...`)

    try {
      const result = await sendOutreachEmail(item.id, accessToken, connectedEmail, {
        attachResume,
        resumeUrl: userProfile?.resume_url,
        resumeFileName: userProfile?.resume_file_name,
      })
      if (result.success) {
        toast.success(`Email sent to ${recipientEmail}${attachResume ? ' with resume!' : '!'}`)
      } else {
        console.error('Send error:', result.error)
        toast.error(result.error || 'Failed to send')
      }
    } catch (error) {
      console.error('Send exception:', error)
      toast.error(`Failed: ${error.message}`)
    }

    setIsProcessing(false)
    setProcessingStatus('')
    onRefresh()
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className={`
      rounded-xl overflow-hidden
      ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
    `}>
      {/* Header */}
      <div className={`
        flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border-b
        ${isDark ? 'border-gray-700' : 'border-gray-200'}
      `}>
        <div className="flex items-center gap-2">
          {Icons.mail}
          <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Outreach Queue
          </h2>
          <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            ({filteredQueue.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`
              px-3 py-1.5 text-sm rounded-lg border
              ${isDark
                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
              }
            `}
          />

          {/* Filter */}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={`
              px-2 py-1.5 text-sm rounded-lg border
              ${isDark
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-200 text-gray-900'
              }
            `}
          >
            <option value="all">All Status</option>
            <option value="queued">Queued</option>
            <option value="failed">Failed</option>
            <option value="sent">Sent</option>
            <option value="opened">Opened</option>
            <option value="replied">Replied</option>
          </select>

          {/* Resume Attachment Toggle */}
          <button
            onClick={() => setAttachResume(!attachResume)}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border transition-colors
              ${attachResume
                ? isDark
                  ? 'bg-green-500/20 border-green-500 text-green-400'
                  : 'bg-green-50 border-green-500 text-green-700'
                : isDark
                  ? 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }
            `}
            title={userProfile?.resume_url ? 'Toggle resume attachment' : 'No resume uploaded'}
          >
            {Icons.paperclip}
            <span>{attachResume ? 'Resume ON' : 'Resume'}</span>
            {attachResume && (
              <span className={`
                w-2 h-2 rounded-full
                ${isDark ? 'bg-green-400' : 'bg-green-500'}
              `} />
            )}
          </button>
        </div>
      </div>

      {/* Resume Status Banner */}
      {attachResume && (
        <div className={`
          flex items-center gap-2 px-4 py-2 text-sm border-b
          ${isDark ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-green-50 border-green-200 text-green-700'}
        `}>
          {Icons.file}
          <span>
            {userProfile?.resume_url
              ? `Resume will be attached: ${userProfile.resume_file_name || 'Resume.pdf'}`
              : 'No resume uploaded. Go to Profile to upload your resume.'
            }
          </span>
        </div>
      )}

      {/* Bulk Actions Bar - Only show when items are selected */}
      {selectedIds.size > 0 && (
        <div className={`
          flex items-center justify-between px-4 py-3
          ${isDark ? 'bg-indigo-500/10 border-b border-indigo-500/20' : 'bg-indigo-50 border-b border-indigo-200'}
        `}>
          <div className="flex items-center gap-3">
            <span className={`text-sm font-medium ${isDark ? 'text-indigo-400' : 'text-indigo-700'}`}>
              {selectedIds.size} selected
            </span>
            <button
              onClick={() => setSelectedIds(new Set())}
              className={`text-xs ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Clear
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Send Selected */}
            <button
              onClick={handleBulkSend}
              disabled={isProcessing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
            >
              {Icons.send}
              {isProcessing ? 'Sending...' : `Send ${selectedIds.size}`}
            </button>

            {/* Reject Selected */}
            <button
              onClick={handleBulkReject}
              disabled={isProcessing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-red-500 text-white hover:bg-red-600 disabled:opacity-50"
            >
              {Icons.x}
              Reject
            </button>
          </div>
        </div>
      )}

      {/* Processing Status */}
      {isProcessing && processingStatus && (
        <div className={`px-4 py-2 text-sm ${isDark ? 'bg-yellow-500/10 text-yellow-400' : 'bg-yellow-50 text-yellow-700'}`}>
          ⏳ {processingStatus}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className={isDark ? 'bg-gray-700/50' : 'bg-gray-50'}>
            <tr>
              {/* Select All Checkbox */}
              <th className="px-4 py-3 w-12">
                <input
                  type="checkbox"
                  checked={selectableItems.length > 0 && selectedIds.size === selectableItems.length}
                  onChange={handleSelectAll}
                  disabled={selectableItems.length === 0}
                  className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                />
              </th>
              <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Company / Contact
              </th>
              <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Subject
              </th>
              <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Status
              </th>
              <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Scheduled
              </th>
              <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {paginatedQueue.length > 0 ? (
              paginatedQueue.map((item, index) => {
                const status = statusConfig[item.status] || statusConfig.queued
                const isQueued = item.status === 'queued'
                const isFailed = item.status === 'failed'
                const canRetry = isQueued || isFailed
                const isSelected = selectedIds.has(item.id)

                return (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.02 }}
                    className={`
                      ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}
                      ${isSelected ? (isDark ? 'bg-indigo-500/10' : 'bg-indigo-50') : ''}
                      transition-colors cursor-pointer
                    `}
                    onClick={() => onSelect(item)}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      {canRetry && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => handleToggleSelect(item.id, e)}
                          className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {item.company?.company_name || 'Unknown Company'}
                        </p>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {item.contact?.name || item.contact_name || 'Unknown'} - {item.contact?.email || item.contact_email || 'No email'}
                        </p>
                        {/* Show error if any */}
                        {item.error_message && (
                          <p className="text-xs text-red-500 mt-1">
                            ⚠️ {item.error_message} {item.retry_count > 0 && `(retry ${item.retry_count}/3)`}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className={`text-sm truncate max-w-xs ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {item.subject}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`
                        inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full
                        ${status.bg} ${status.color}
                      `}>
                        {status.icon}
                        {status.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {formatDate(item.scheduled_at || item.sent_at)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {canRetry && (
                          <>
                            {/* Send/Retry */}
                            <button
                              onClick={(e) => handleSendSingle(item, e)}
                              disabled={isProcessing}
                              className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-green-500/20 text-green-400' : 'hover:bg-green-100 text-green-600'}`}
                              title={isFailed ? 'Retry' : 'Send Now'}
                            >
                              {Icons.send}
                            </button>
                            {/* Edit */}
                            <button
                              onClick={(e) => { e.stopPropagation(); onSelect(item); }}
                              className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-blue-500/20 text-blue-400' : 'hover:bg-blue-100 text-blue-600'}`}
                              title="Edit"
                            >
                              {Icons.edit}
                            </button>
                            {/* Cancel */}
                            <button
                              onClick={(e) => handleCancelOutreach(item.id, e)}
                              disabled={isProcessing}
                              className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-red-500/20 text-red-400' : 'hover:bg-red-100 text-red-600'}`}
                              title="Cancel"
                            >
                              {Icons.trash}
                            </button>
                          </>
                        )}
                        {item.status === 'sending' && (
                          <span className={`text-xs ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>
                            ⏳ Sending...
                          </span>
                        )}
                        {item.status === 'sent' && (
                          <span className={`text-xs ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                            ✓ Sent
                          </span>
                        )}
                        {item.status === 'replied' && (
                          <span className={`text-xs ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                            💬 View Reply
                          </span>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                )
              })
            ) : (
              <tr>
                <td colSpan="6" className={`px-4 py-8 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  No outreach emails found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className={`
          flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t
          ${isDark ? 'border-gray-700' : 'border-gray-200'}
        `}>
          {/* Items per page selector */}
          <div className="flex items-center gap-2">
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Show:
            </span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value))
                setCurrentPage(1)
              }}
              className={`
                px-2 py-1 rounded-lg border text-sm transition-colors
                ${isDark
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
                }
                focus:outline-none focus:ring-2 focus:ring-indigo-500
              `}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              of {filteredQueue.length} emails
            </span>
          </div>

          {/* Page navigation */}
          <div className="flex items-center gap-1">
            {/* First page */}
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className={`
                p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                ${isDark
                  ? 'hover:bg-gray-700 text-gray-400 disabled:hover:bg-transparent'
                  : 'hover:bg-gray-100 text-gray-500 disabled:hover:bg-transparent'
                }
              `}
              title="First page"
            >
              {Icons.chevronsLeft}
            </button>

            {/* Previous page */}
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className={`
                p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                ${isDark
                  ? 'hover:bg-gray-700 text-gray-400 disabled:hover:bg-transparent'
                  : 'hover:bg-gray-100 text-gray-500 disabled:hover:bg-transparent'
                }
              `}
              title="Previous page"
            >
              {Icons.chevronLeft}
            </button>

            {/* Page numbers */}
            <div className="flex items-center gap-1 mx-2">
              {(() => {
                const pages = []
                const maxVisible = 5
                let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
                let end = Math.min(totalPages, start + maxVisible - 1)

                if (end - start + 1 < maxVisible) {
                  start = Math.max(1, end - maxVisible + 1)
                }

                if (start > 1) {
                  pages.push(
                    <button
                      key={1}
                      onClick={() => setCurrentPage(1)}
                      className={`
                        w-8 h-8 rounded-lg text-sm font-medium transition-colors
                        ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}
                      `}
                    >
                      1
                    </button>
                  )
                  if (start > 2) {
                    pages.push(
                      <span key="start-ellipsis" className={`px-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        ...
                      </span>
                    )
                  }
                }

                for (let i = start; i <= end; i++) {
                  pages.push(
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i)}
                      className={`
                        w-8 h-8 rounded-lg text-sm font-medium transition-colors
                        ${currentPage === i
                          ? 'bg-indigo-500 text-white'
                          : isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                        }
                      `}
                    >
                      {i}
                    </button>
                  )
                }

                if (end < totalPages) {
                  if (end < totalPages - 1) {
                    pages.push(
                      <span key="end-ellipsis" className={`px-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        ...
                      </span>
                    )
                  }
                  pages.push(
                    <button
                      key={totalPages}
                      onClick={() => setCurrentPage(totalPages)}
                      className={`
                        w-8 h-8 rounded-lg text-sm font-medium transition-colors
                        ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}
                      `}
                    >
                      {totalPages}
                    </button>
                  )
                }

                return pages
              })()}
            </div>

            {/* Next page */}
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className={`
                p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                ${isDark
                  ? 'hover:bg-gray-700 text-gray-400 disabled:hover:bg-transparent'
                  : 'hover:bg-gray-100 text-gray-500 disabled:hover:bg-transparent'
                }
              `}
              title="Next page"
            >
              {Icons.chevronRight}
            </button>

            {/* Last page */}
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className={`
                p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed
                ${isDark
                  ? 'hover:bg-gray-700 text-gray-400 disabled:hover:bg-transparent'
                  : 'hover:bg-gray-100 text-gray-500 disabled:hover:bg-transparent'
                }
              `}
              title="Last page"
            >
              {Icons.chevronsRight}
            </button>
          </div>

          {/* Page info */}
          <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Page {currentPage} of {totalPages}
          </div>
        </div>
      )}

      {/* Footer with summary */}
      {selectableItems.length > 0 && (
        <div className={`px-4 py-3 text-sm border-t ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-500'}`}>
          {selectableItems.length} emails ready to send • Select and click "Send" to approve
        </div>
      )}
    </div>
  )
}

export default OutreachQueueTable
