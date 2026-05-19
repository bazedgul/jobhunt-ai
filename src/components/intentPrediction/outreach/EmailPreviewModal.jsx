/**
 * Email Preview Modal
 * Preview, edit and send outreach emails
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../../context/ThemeContext'
import { useAuth } from '../../../context/AuthContext'
import { useGmail } from '../../../context/GmailContext'
import { supabase } from '../../../lib/supabase'
import conversationHandler from '../../../lib/intentPrediction/conversationHandler'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  mail: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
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
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  reply: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>
    </svg>
  ),
  sparkles: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
    </svg>
  ),
  loader: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-spin">
      <line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/>
      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
      <line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>
      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
    </svg>
  ),
}

const sentimentLabels = {
  positive_meeting: 'Wants to meet',
  positive_interested: 'Interested',
  neutral_question: 'Has questions',
  neutral_timing: 'Bad timing',
  negative_not_interested: 'Not interested',
  negative_unsubscribe: 'Unsubscribe',
}

function EmailPreviewModal({ isOpen, onClose, outreach, onRefresh }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const { accessToken, connectedEmail } = useGmail()
  const [editMode, setEditMode] = useState(false)
  const [editedSubject, setEditedSubject] = useState('')
  const [editedBody, setEditedBody] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [sendResult, setSendResult] = useState(null)

  // Check if this is a queued/draft email that can be edited
  const isQueuedEmail = outreach?.status === 'queued' || outreach?.status === 'draft' || outreach?.status === 'failed'

  useEffect(() => {
    if (outreach) {
      setEditedSubject(outreach.subject || '')
      setEditedBody(outreach.ai_response_generated || outreach.body || '')
      setEditMode(false)
      setSendResult(null)
    }
  }, [outreach])

  // Save edited queued email
  const handleSaveEdit = async () => {
    if (!outreach?.id) return

    setIsSaving(true)
    try {
      const { error } = await supabase
        .from('intent_outreach')
        .update({
          subject: editedSubject,
          body: editedBody,
          updated_at: new Date().toISOString(),
        })
        .eq('id', outreach.id)

      if (error) throw error

      setSendResult({ success: true, message: 'Email saved successfully!' })
      setEditMode(false)
      setTimeout(() => {
        onRefresh()
      }, 1000)
    } catch (error) {
      setSendResult({ success: false, error: error.message })
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen || !outreach) return null

  const handleGenerateAIResponse = async () => {
    setIsGenerating(true)

    try {
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      const userProfile = {
        name: profile?.full_name || 'there',
        services: profile?.services || [],
        portfolioUrl: profile?.portfolio_url,
        calendlyUrl: null,
        hourlyRate: profile?.hourly_rate,
        caseStudies: profile?.case_studies || [],
      }

      const result = await conversationHandler.generateResponse({
        outreach,
        prospect: {
          company: outreach.company,
          contact: outreach.contact,
        },
        reply: outreach.reply_content,
        replyAnalysis: {
          category: outreach.reply_sentiment,
          questions: [],
          objections: [],
        },
        userProfile,
      })

      if (result.success) {
        setEditedBody(result.email.body)
        setEditMode(true)
      }
    } catch (error) {
      console.error('Error generating AI response:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleApproveAndSend = async () => {
    setIsSending(true)
    setSendResult(null)

    try {
      if (!accessToken) {
        setSendResult({ success: false, error: 'Not connected to Gmail' })
        return
      }

      const result = await conversationHandler.approveAndSend({
        outreachId: outreach.id,
        editedBody,
        accessToken,
        userEmail: connectedEmail,
        userId: user.id,
      })

      setSendResult(result)

      if (result.success) {
        setTimeout(() => {
          onClose()
          onRefresh()
        }, 1500)
      }
    } catch (error) {
      setSendResult({ success: false, error: error.message })
    } finally {
      setIsSending(false)
    }
  }

  const handleReject = async () => {
    await conversationHandler.rejectResponse(outreach.id)
    onClose()
    onRefresh()
  }

  const showReplyContext = outreach.status === 'replied' || outreach.status === 'pending_approval'

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className={`
            relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl
            ${isDark ? 'bg-gray-800' : 'bg-white'}
          `}
        >
          {/* Header */}
          <div className={`
            sticky top-0 flex items-center justify-between p-4 border-b
            ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
          `}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                {Icons.mail}
              </div>
              <div>
                <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Email Preview
                </h2>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {outreach.company?.company_name} - {outreach.contact?.name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Contact Info */}
            <div className={`
              p-4 rounded-lg
              ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}
            `}>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>To:</span>
                  <span className={`ml-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {outreach.contact?.email}
                  </span>
                </div>
                <div>
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Title:</span>
                  <span className={`ml-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {outreach.contact?.job_title}
                  </span>
                </div>
                <div>
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Status:</span>
                  <span className={`ml-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {outreach.status}
                  </span>
                </div>
                {outreach.reply_sentiment && (
                  <div>
                    <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Sentiment:</span>
                    <span className={`ml-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {sentimentLabels[outreach.reply_sentiment] || outreach.reply_sentiment}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Original Email - Editable for queued emails */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {isQueuedEmail ? (editMode ? 'Edit Email' : 'Email Preview') : 'Original Email'}
                </h3>
                {isQueuedEmail && !showReplyContext && (
                  <button
                    onClick={() => setEditMode(!editMode)}
                    className={`
                      flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg
                      ${editMode
                        ? isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'
                        : isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }
                    `}
                  >
                    {Icons.edit}
                    {editMode ? 'Editing' : 'Edit'}
                  </button>
                )}
              </div>

              {isQueuedEmail && editMode && !showReplyContext ? (
                <div className={`p-4 rounded-lg space-y-4 ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                  {/* Editable Subject */}
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Subject
                    </label>
                    <input
                      type="text"
                      value={editedSubject}
                      onChange={(e) => setEditedSubject(e.target.value)}
                      className={`
                        w-full px-3 py-2 rounded-lg border
                        ${isDark
                          ? 'bg-gray-800 border-gray-600 text-white'
                          : 'bg-white border-gray-200 text-gray-900'
                        }
                      `}
                    />
                  </div>
                  {/* Editable Body */}
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Email Body
                    </label>
                    <textarea
                      value={editedBody}
                      onChange={(e) => setEditedBody(e.target.value)}
                      rows={10}
                      className={`
                        w-full px-3 py-2 rounded-lg border resize-none
                        ${isDark
                          ? 'bg-gray-800 border-gray-600 text-white'
                          : 'bg-white border-gray-200 text-gray-900'
                        }
                      `}
                    />
                  </div>
                </div>
              ) : (
                <div className={`p-4 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                  <p className={`font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Subject: {outreach.subject}
                  </p>
                  <p className={`text-sm whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {outreach.body}
                  </p>
                </div>
              )}
            </div>

            {/* Their Reply */}
            {showReplyContext && outreach.reply_content && (
              <div>
                <h3 className={`font-medium mb-2 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {Icons.reply}
                  Their Reply
                </h3>
                <div className={`
                  p-4 rounded-lg border-l-4 border-blue-500
                  ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'}
                `}>
                  <p className={`text-sm whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {outreach.reply_content}
                  </p>
                </div>
              </div>
            )}

            {/* AI Response / Edit */}
            {showReplyContext && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className={`font-medium flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {Icons.sparkles}
                    {editMode ? 'Edit Response' : 'AI Generated Response'}
                  </h3>
                  {!editMode && !outreach.ai_response_generated && (
                    <button
                      onClick={handleGenerateAIResponse}
                      disabled={isGenerating}
                      className={`
                        flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg
                        ${isDark ? 'bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'}
                      `}
                    >
                      {isGenerating ? Icons.loader : Icons.sparkles}
                      Generate AI Reply
                    </button>
                  )}
                  {(outreach.ai_response_generated || editMode) && (
                    <button
                      onClick={() => setEditMode(!editMode)}
                      className={`
                        flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg
                        ${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}
                      `}
                    >
                      {Icons.edit}
                      {editMode ? 'Preview' : 'Edit'}
                    </button>
                  )}
                </div>

                {editMode ? (
                  <textarea
                    value={editedBody}
                    onChange={(e) => setEditedBody(e.target.value)}
                    rows={8}
                    className={`
                      w-full px-4 py-3 rounded-lg border resize-none
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                      }
                    `}
                  />
                ) : outreach.ai_response_generated || editedBody ? (
                  <div className={`
                    p-4 rounded-lg border-l-4 border-indigo-500
                    ${isDark ? 'bg-indigo-500/10' : 'bg-indigo-50'}
                  `}>
                    <p className={`text-sm whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {outreach.ai_response_generated || editedBody}
                    </p>
                  </div>
                ) : (
                  <div className={`
                    p-4 rounded-lg text-center
                    ${isDark ? 'bg-gray-700/50 text-gray-400' : 'bg-gray-50 text-gray-500'}
                  `}>
                    No AI response generated yet
                  </div>
                )}
              </div>
            )}

            {/* Send/Save Result */}
            {sendResult && (
              <div className={`
                p-4 rounded-lg
                ${sendResult.success
                  ? isDark ? 'bg-green-500/10 text-green-400' : 'bg-green-50 text-green-700'
                  : isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-700'
                }
              `}>
                {sendResult.success
                  ? (sendResult.message || 'Email sent successfully!')
                  : `Error: ${sendResult.error}`
                }
              </div>
            )}
          </div>

          {/* Footer for Reply Context */}
          {showReplyContext && (outreach.ai_response_generated || editedBody) && (
            <div className={`
              sticky bottom-0 flex items-center justify-end gap-3 p-4 border-t
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
            `}>
              <button
                onClick={handleReject}
                className={`px-4 py-2 rounded-lg ${isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                Reject
              </button>
              <button
                onClick={handleApproveAndSend}
                disabled={isSending}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
              >
                {isSending ? Icons.loader : Icons.send}
                {isSending ? 'Sending...' : 'Approve & Send'}
              </button>
            </div>
          )}

          {/* Footer for Queued Email Edit */}
          {isQueuedEmail && editMode && !showReplyContext && (
            <div className={`
              sticky bottom-0 flex items-center justify-end gap-3 p-4 border-t
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
            `}>
              <button
                onClick={() => {
                  setEditMode(false)
                  setEditedSubject(outreach.subject || '')
                  setEditedBody(outreach.body || '')
                }}
                className={`px-4 py-2 rounded-lg ${isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {isSaving ? Icons.loader : Icons.check}
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export default EmailPreviewModal
