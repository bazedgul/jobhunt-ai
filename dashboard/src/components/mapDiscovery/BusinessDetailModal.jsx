/**
 * Business Detail Modal
 * Shows full analysis and pitch for a business
 * Complete workflow: Review → Send/Reject/Regenerate → Pipeline
 */

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  HiOutlineX,
  HiOutlineGlobeAlt,
  HiOutlinePhone,
  HiOutlineMail,
  HiOutlineLocationMarker,
  HiOutlineStar,
  HiOutlineExclamationCircle,
  HiOutlineCheckCircle,
  HiOutlineChartBar,
  HiOutlinePencil,
  HiOutlineClipboardCopy,
  HiOutlinePaperAirplane,
  HiOutlineCurrencyDollar,
  HiOutlineRefresh,
  HiOutlineTrash,
  HiOutlineChat,
  HiOutlineCheck,
  HiOutlineClock,
  HiOutlineTemplate,
} from 'react-icons/hi'
import toast from 'react-hot-toast'

// Pitch status enum
const PITCH_STATUS = {
  NONE: 'none',
  GENERATED: 'generated',
  APPROVED: 'approved',
  SENT: 'sent',
  REJECTED: 'rejected',
}

export default function BusinessDetailModal({
  business,
  onClose,
  onAnalyze,
  onGeneratePitch,
  onRegeneratePitch,
  onApprovePitch,
  onRejectPitch,
  onSendToPipeline,
  isDark = false,
}) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [localBusiness, setLocalBusiness] = useState(business)

  // Regenerate with feedback
  const [showRegenerateInput, setShowRegenerateInput] = useState(false)
  const [regenerateFeedback, setRegenerateFeedback] = useState('')

  // Pitch status tracking
  const [pitchStatus, setPitchStatus] = useState(
    business.pitch?.subject ? PITCH_STATUS.GENERATED : PITCH_STATUS.NONE
  )

  const score = localBusiness.opportunity_score || 0
  const analysis = localBusiness.ai_analysis || {}
  const missingItems = localBusiness.whats_missing || analysis.whats_missing || []
  const brokenItems = localBusiness.whats_broken || analysis.whats_broken || []
  const opportunities = localBusiness.opportunities || analysis.opportunities || []
  const budget = localBusiness.suggested_budget || analysis.suggested_budget || {}
  const pitch = localBusiness.pitch || {}

  const scoreColor = score >= 80 ? 'text-green-500' : score >= 60 ? 'text-yellow-500' : 'text-gray-400'
  const scoreBg = score >= 80 ? 'bg-green-500/20' : score >= 60 ? 'bg-yellow-500/20' : 'bg-gray-500/20'

  // Handlers
  const handleAnalyze = async () => {
    setIsAnalyzing(true)
    const result = await onAnalyze?.(localBusiness)
    if (result?.success) {
      setLocalBusiness(prev => ({ ...prev, ...result.analysis, ai_analysis: result.analysis }))
      toast.success('Analysis complete!')
    }
    setIsAnalyzing(false)
  }

  const handleGeneratePitch = async () => {
    setIsGenerating(true)
    const result = await onGeneratePitch?.(localBusiness)
    if (result?.success) {
      setLocalBusiness(prev => ({ ...prev, pitch: result.pitch }))
      setPitchStatus(PITCH_STATUS.GENERATED)
      toast.success('Pitch generated! Review and approve to send.')
    }
    setIsGenerating(false)
  }

  const handleRegeneratePitch = async () => {
    if (!regenerateFeedback.trim()) {
      toast.error('Please provide feedback for regeneration')
      return
    }

    setIsGenerating(true)
    const result = await onRegeneratePitch?.(localBusiness, regenerateFeedback)
    if (result?.success) {
      setLocalBusiness(prev => ({ ...prev, pitch: result.pitch }))
      setPitchStatus(PITCH_STATUS.GENERATED)
      setShowRegenerateInput(false)
      setRegenerateFeedback('')
      toast.success('Pitch regenerated with your feedback!')
    }
    setIsGenerating(false)
  }

  const handleApprovePitch = async () => {
    setPitchStatus(PITCH_STATUS.APPROVED)
    await onApprovePitch?.(localBusiness, pitch)
    toast.success('Pitch approved! Ready to send.')
  }

  const handleRejectPitch = async () => {
    setPitchStatus(PITCH_STATUS.REJECTED)
    setLocalBusiness(prev => ({ ...prev, pitch: {} }))
    await onRejectPitch?.(localBusiness)
    toast.info('Pitch rejected. You can regenerate with feedback.')
  }

  const handleSendToPipeline = async () => {
    setIsSending(true)

    const result = await onSendToPipeline?.(localBusiness, pitch)

    if (result?.success) {
      setPitchStatus(PITCH_STATUS.SENT)
      setLocalBusiness(prev => ({ ...prev, status: 'queued' }))
      toast.success('Added to Pipeline! Email will be sent automatically.')
    } else {
      toast.error(result?.error || 'Failed to add to pipeline')
    }

    setIsSending(false)
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  }

  // Get status badge
  const getStatusBadge = () => {
    const badges = {
      [PITCH_STATUS.NONE]: null,
      [PITCH_STATUS.GENERATED]: { text: 'Review Pending', color: 'bg-yellow-500/20 text-yellow-500' },
      [PITCH_STATUS.APPROVED]: { text: 'Approved', color: 'bg-green-500/20 text-green-500' },
      [PITCH_STATUS.SENT]: { text: 'In Pipeline', color: 'bg-blue-500/20 text-blue-500' },
      [PITCH_STATUS.REJECTED]: { text: 'Rejected', color: 'bg-red-500/20 text-red-500' },
    }
    return badges[pitchStatus]
  }

  const statusBadge = getStatusBadge()

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl ${
          isDark ? 'bg-gray-800' : 'bg-white'
        } shadow-2xl`}
      >
        {/* Header */}
        <div className={`sticky top-0 z-10 p-6 border-b ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {localBusiness.business_name}
                </h2>
                {statusBadge && (
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge.color}`}>
                    {statusBadge.text}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-2">
                <span className={`text-sm px-2 py-0.5 rounded-full ${
                  isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
                }`}>
                  {localBusiness.category}
                </span>
                {localBusiness.rating && (
                  <span className="flex items-center text-sm text-yellow-500">
                    <HiOutlineStar className="w-4 h-4 mr-1" />
                    {localBusiness.rating}
                    {localBusiness.review_count && ` (${localBusiness.review_count} reviews)`}
                  </span>
                )}
              </div>
            </div>

            {/* Score */}
            <div className={`flex flex-col items-center p-4 rounded-xl ${scoreBg}`}>
              <span className={`text-4xl font-bold ${scoreColor}`}>{score}</span>
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Score</span>
            </div>

            <button
              onClick={onClose}
              className={`ml-4 p-2 rounded-lg ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
            >
              <HiOutlineX className="w-6 h-6" />
            </button>
          </div>

          {/* Contact Info */}
          <div className="flex flex-wrap gap-4 mt-4">
            {localBusiness.address && (
              <div className={`flex items-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                <HiOutlineLocationMarker className="w-4 h-4 mr-1" />
                {localBusiness.address}
              </div>
            )}
            {localBusiness.phone && (
              <div className={`flex items-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                <HiOutlinePhone className="w-4 h-4 mr-1" />
                {localBusiness.phone}
              </div>
            )}
            {localBusiness.website ? (
              <a
                href={localBusiness.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center text-sm text-blue-500 hover:underline"
              >
                <HiOutlineGlobeAlt className="w-4 h-4 mr-1" />
                {localBusiness.website.replace(/^https?:\/\//, '')}
              </a>
            ) : (
              <span className="flex items-center text-sm text-red-500">
                <HiOutlineExclamationCircle className="w-4 h-4 mr-1" />
                No Website
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                isDark
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              } disabled:opacity-50`}
            >
              {isAnalyzing ? (
                <HiOutlineRefresh className="w-5 h-5 animate-spin" />
              ) : (
                <HiOutlineChartBar className="w-5 h-5" />
              )}
              {score > 0 ? 'Re-Analyze' : 'Analyze Business'}
            </button>

            {pitchStatus !== PITCH_STATUS.SENT && (
              <button
                onClick={handleGeneratePitch}
                disabled={isGenerating || !analysis.whats_missing}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                  isDark
                    ? 'bg-purple-600 hover:bg-purple-700 text-white'
                    : 'bg-purple-500 hover:bg-purple-600 text-white'
                } disabled:opacity-50`}
              >
                {isGenerating ? (
                  <HiOutlineRefresh className="w-5 h-5 animate-spin" />
                ) : (
                  <HiOutlinePencil className="w-5 h-5" />
                )}
                {pitch.subject ? 'Regenerate Pitch' : 'Generate Pitch'}
              </button>
            )}
          </div>

          {/* What's Missing */}
          {missingItems.length > 0 && (
            <Section title="What's Missing" isDark={isDark}>
              <div className="space-y-3">
                {missingItems.map((item, idx) => (
                  <div key={idx} className={`p-3 rounded-lg ${isDark ? 'bg-red-500/10' : 'bg-red-50'}`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className={`font-medium ${isDark ? 'text-red-400' : 'text-red-600'}`}>
                          {item.item || item}
                        </h4>
                        {item.why_critical && (
                          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {item.why_critical}
                          </p>
                        )}
                      </div>
                      {item.fix_cost && (
                        <span className={`text-sm font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                          {item.fix_cost}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Opportunities */}
          {opportunities.length > 0 && (
            <Section title="Opportunities" isDark={isDark}>
              <div className="space-y-2">
                {opportunities.map((opp, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg flex items-center justify-between ${
                      isDark ? 'bg-green-500/10' : 'bg-green-50'
                    }`}
                  >
                    <div>
                      <h4 className={`font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                        {opp.service || opp}
                      </h4>
                    </div>
                    {opp.estimated_value && (
                      <span className={`text-sm font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                        ${opp.estimated_value.min} - ${opp.estimated_value.max}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Budget */}
          {budget.services && budget.services.length > 0 && (
            <Section title="Suggested Budget" isDark={isDark}>
              <div className="space-y-2">
                {budget.services.map((service, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between p-2 rounded-lg ${
                      isDark ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>{service.name}</span>
                    <span className={`font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                      ${service.min} - ${service.max}
                    </span>
                  </div>
                ))}
                <div className={`flex items-center justify-between p-3 rounded-lg mt-2 ${
                  isDark ? 'bg-green-500/20' : 'bg-green-100'
                }`}>
                  <span className={`font-bold ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                    Total Project Value
                  </span>
                  <span className={`text-xl font-bold ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                    ${budget.total_min} - ${budget.total_max}
                  </span>
                </div>
              </div>
            </Section>
          )}

          {/* =====================================================
              PITCH REVIEW SECTION - Main Workflow
              ===================================================== */}
          {pitch.subject && (
            <Section
              title={
                <div className="flex items-center gap-2">
                  <span>Generated Pitch</span>
                  {pitchStatus === PITCH_STATUS.SENT && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400">
                      In Pipeline
                    </span>
                  )}
                </div>
              }
              isDark={isDark}
            >
              <div className={`rounded-xl border-2 ${
                pitchStatus === PITCH_STATUS.APPROVED
                  ? 'border-green-500'
                  : pitchStatus === PITCH_STATUS.SENT
                    ? 'border-blue-500'
                    : isDark ? 'border-gray-700' : 'border-gray-200'
              }`}>
                {/* Subject */}
                <div className={`p-4 border-b ${isDark ? 'border-gray-700 bg-gray-700/50' : 'border-gray-200 bg-gray-50'}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Subject:
                    </span>
                    <button
                      onClick={() => copyToClipboard(pitch.subject)}
                      className={`p-1.5 rounded-lg ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'}`}
                      title="Copy subject"
                    >
                      <HiOutlineClipboardCopy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className={`mt-2 font-medium text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {pitch.subject}
                  </p>
                </div>

                {/* Body */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Email Body:
                    </span>
                    <button
                      onClick={() => copyToClipboard(pitch.body)}
                      className={`p-1.5 rounded-lg ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'}`}
                      title="Copy body"
                    >
                      <HiOutlineClipboardCopy className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`whitespace-pre-wrap text-sm leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {pitch.body}
                  </div>
                </div>

                {/* Regenerate with Feedback */}
                <AnimatePresence>
                  {showRegenerateInput && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className={`px-4 pb-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
                    >
                      <div className="pt-4">
                        <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          What changes do you want?
                        </label>
                        <textarea
                          value={regenerateFeedback}
                          onChange={(e) => setRegenerateFeedback(e.target.value)}
                          placeholder="e.g., Make it more casual, mention specific services, add urgency..."
                          rows={3}
                          className={`w-full px-3 py-2 rounded-lg border ${
                            isDark
                              ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                              : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                          } focus:outline-none focus:ring-2 focus:ring-purple-500`}
                        />
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={handleRegeneratePitch}
                            disabled={isGenerating || !regenerateFeedback.trim()}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                              isDark
                                ? 'bg-purple-600 hover:bg-purple-700 text-white'
                                : 'bg-purple-500 hover:bg-purple-600 text-white'
                            } disabled:opacity-50`}
                          >
                            {isGenerating ? (
                              <HiOutlineRefresh className="w-4 h-4 animate-spin" />
                            ) : (
                              <HiOutlineRefresh className="w-4 h-4" />
                            )}
                            Regenerate
                          </button>
                          <button
                            onClick={() => {
                              setShowRegenerateInput(false)
                              setRegenerateFeedback('')
                            }}
                            className={`px-4 py-2 rounded-lg ${
                              isDark
                                ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                            }`}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Action Buttons */}
                {pitchStatus !== PITCH_STATUS.SENT && (
                  <div className={`p-4 border-t ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50'}`}>
                    {pitchStatus === PITCH_STATUS.GENERATED && (
                      <>
                        <p className={`text-sm mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          Review the pitch above. Approve to send, or regenerate with changes.
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {/* Approve & Send to Pipeline */}
                          <button
                            onClick={handleSendToPipeline}
                            disabled={isSending}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium ${
                              isDark
                                ? 'bg-green-600 hover:bg-green-700 text-white'
                                : 'bg-green-500 hover:bg-green-600 text-white'
                            } disabled:opacity-50`}
                          >
                            {isSending ? (
                              <HiOutlineRefresh className="w-5 h-5 animate-spin" />
                            ) : (
                              <HiOutlinePaperAirplane className="w-5 h-5" />
                            )}
                            Approve & Send to Pipeline
                          </button>

                          {/* Regenerate with Changes */}
                          <button
                            onClick={() => setShowRegenerateInput(!showRegenerateInput)}
                            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium ${
                              isDark
                                ? 'bg-purple-600/20 text-purple-400 hover:bg-purple-600/30'
                                : 'bg-purple-100 text-purple-600 hover:bg-purple-200'
                            }`}
                          >
                            <HiOutlineChat className="w-5 h-5" />
                            Regenerate with Feedback
                          </button>

                          {/* Reject */}
                          <button
                            onClick={handleRejectPitch}
                            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium ${
                              isDark
                                ? 'bg-red-600/20 text-red-400 hover:bg-red-600/30'
                                : 'bg-red-100 text-red-600 hover:bg-red-200'
                            }`}
                          >
                            <HiOutlineTrash className="w-5 h-5" />
                            Reject
                          </button>
                        </div>
                      </>
                    )}

                    {pitchStatus === PITCH_STATUS.APPROVED && (
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={handleSendToPipeline}
                          disabled={isSending}
                          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium ${
                            isDark
                              ? 'bg-green-600 hover:bg-green-700 text-white'
                              : 'bg-green-500 hover:bg-green-600 text-white'
                          } disabled:opacity-50`}
                        >
                          {isSending ? (
                            <HiOutlineRefresh className="w-5 h-5 animate-spin" />
                          ) : (
                            <HiOutlinePaperAirplane className="w-5 h-5" />
                          )}
                          Send to Pipeline
                        </button>
                      </div>
                    )}

                    {pitchStatus === PITCH_STATUS.REJECTED && (
                      <div className={`text-center py-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        <p>Pitch rejected. Click "Generate Pitch" above to create a new one.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Sent to Pipeline Status */}
                {pitchStatus === PITCH_STATUS.SENT && (
                  <div className={`p-4 border-t ${isDark ? 'border-blue-500/30 bg-blue-500/10' : 'border-blue-200 bg-blue-50'}`}>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-500/20">
                        <HiOutlineCheckCircle className="w-6 h-6 text-blue-500" />
                      </div>
                      <div>
                        <p className={`font-medium ${isDark ? 'text-blue-400' : 'text-blue-700'}`}>
                          Added to Pipeline!
                        </p>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          Email will be sent according to your outreach settings.
                          Check Pipeline for status updates.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Section>
          )}

          {/* No Pitch Yet */}
          {!pitch.subject && score > 0 && (
            <div className={`text-center py-8 rounded-xl border-2 border-dashed ${
              isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-300 bg-gray-50'
            }`}>
              <HiOutlineTemplate className={`w-12 h-12 mx-auto mb-3 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
              <p className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                No pitch generated yet
              </p>
              <p className={`text-sm mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                Click "Generate Pitch" to create a personalized email
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

// Section Component
function Section({ title, children, isDark }) {
  return (
    <div>
      <h3 className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {title}
      </h3>
      {children}
    </div>
  )
}
