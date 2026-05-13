/**
 * Business Detail Modal
 * Shows full analysis and pitch for a business
 */

import { useState } from 'react'
import { motion } from 'framer-motion'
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
} from 'react-icons/hi'
import toast from 'react-hot-toast'

export default function BusinessDetailModal({
  business,
  onClose,
  onAnalyze,
  onGeneratePitch,
  onSendPitch,
  isDark = false,
}) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [localBusiness, setLocalBusiness] = useState(business)

  const score = localBusiness.opportunity_score || 0
  const analysis = localBusiness.ai_analysis || {}
  const missingItems = localBusiness.whats_missing || analysis.whats_missing || []
  const brokenItems = localBusiness.whats_broken || analysis.whats_broken || []
  const painPoints = localBusiness.pain_points || analysis.pain_points || []
  const opportunities = localBusiness.opportunities || analysis.opportunities || []
  const budget = localBusiness.suggested_budget || analysis.suggested_budget || {}
  const pitch = localBusiness.pitch || {}

  const scoreColor = score >= 80 ? 'text-green-500' : score >= 60 ? 'text-yellow-500' : 'text-gray-400'
  const scoreBg = score >= 80 ? 'bg-green-500/20' : score >= 60 ? 'bg-yellow-500/20' : 'bg-gray-500/20'

  const handleAnalyze = async () => {
    setIsAnalyzing(true)
    const result = await onAnalyze?.(localBusiness)
    if (result?.success) {
      setLocalBusiness(prev => ({ ...prev, ...result.analysis, ai_analysis: result.analysis }))
    }
    setIsAnalyzing(false)
  }

  const handleGeneratePitch = async () => {
    setIsGenerating(true)
    const result = await onGeneratePitch?.(localBusiness)
    if (result?.success) {
      setLocalBusiness(prev => ({ ...prev, pitch: result.pitch }))
    }
    setIsGenerating(false)
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  }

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
              <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {localBusiness.business_name}
              </h2>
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
              className={`ml-4 p-2 rounded-lg ${
                isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
              }`}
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
          </div>

          {/* What's Missing */}
          {missingItems.length > 0 && (
            <Section title="❌ What's Missing" isDark={isDark}>
              <div className="space-y-3">
                {missingItems.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg ${isDark ? 'bg-red-500/10' : 'bg-red-50'}`}
                  >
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

          {/* What's Broken */}
          {brokenItems.length > 0 && (
            <Section title="⚠️ What's Broken/Weak" isDark={isDark}>
              <div className="space-y-2">
                {brokenItems.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg ${isDark ? 'bg-yellow-500/10' : 'bg-yellow-50'}`}
                  >
                    <h4 className={`font-medium ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>
                      {item.item || item}
                    </h4>
                    {item.problem && (
                      <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        {item.problem}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Opportunities */}
          {opportunities.length > 0 && (
            <Section title="💡 Opportunities" isDark={isDark}>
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
                      {opp.description && (
                        <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {opp.description}
                        </p>
                      )}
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
            <Section title="💰 Suggested Budget" isDark={isDark}>
              <div className="space-y-2">
                {budget.services.map((service, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between p-2 rounded-lg ${
                      isDark ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                      {service.name}
                    </span>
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

          {/* Generated Pitch */}
          {pitch.subject && (
            <Section title="📧 Generated Pitch" isDark={isDark}>
              <div className={`rounded-lg border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                {/* Subject */}
                <div className={`p-3 border-b ${isDark ? 'border-gray-700 bg-gray-700/50' : 'border-gray-200 bg-gray-50'}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Subject:
                    </span>
                    <button
                      onClick={() => copyToClipboard(pitch.subject)}
                      className={`p-1 rounded ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'}`}
                    >
                      <HiOutlineClipboardCopy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className={`mt-1 font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {pitch.subject}
                  </p>
                </div>

                {/* Body */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Body:
                    </span>
                    <button
                      onClick={() => copyToClipboard(pitch.body)}
                      className={`p-1 rounded ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'}`}
                    >
                      <HiOutlineClipboardCopy className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`whitespace-pre-wrap text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {pitch.body}
                  </div>
                </div>

                {/* Send Button */}
                <div className={`p-3 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                  <button
                    onClick={() => onSendPitch?.(localBusiness, pitch)}
                    className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg font-medium ${
                      isDark
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-green-500 hover:bg-green-600 text-white'
                    }`}
                  >
                    <HiOutlinePaperAirplane className="w-5 h-5" />
                    Send Pitch Email
                  </button>
                </div>
              </div>
            </Section>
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
