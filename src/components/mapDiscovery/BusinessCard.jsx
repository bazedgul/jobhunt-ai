/**
 * Business Card Component
 * Displays a single discovered business
 */

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  HiOutlineGlobeAlt,
  HiOutlinePhone,
  HiOutlineMail,
  HiOutlineLocationMarker,
  HiOutlineStar,
  HiOutlineExclamationCircle,
  HiOutlineChartBar,
  HiOutlineEye,
  HiOutlineLightningBolt,
  HiOutlinePencil,
  HiOutlineX,
  HiOutlineCheck,
  HiOutlineCurrencyDollar,
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlineMailOpen,
  HiOutlineReply,
} from 'react-icons/hi'

// Outreach status config
const OUTREACH_STATUS_CONFIG = {
  queued: {
    label: 'In Queue',
    color: 'text-yellow-500',
    bg: 'bg-yellow-500/10',
    icon: HiOutlineClock,
  },
  sending: {
    label: 'Sending...',
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
    icon: HiOutlineMail,
  },
  sent: {
    label: 'Email Sent',
    color: 'text-green-500',
    bg: 'bg-green-500/10',
    icon: HiOutlineCheckCircle,
  },
  opened: {
    label: 'Opened',
    color: 'text-cyan-500',
    bg: 'bg-cyan-500/10',
    icon: HiOutlineMailOpen,
  },
  replied: {
    label: 'Replied',
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
    icon: HiOutlineReply,
  },
  failed: {
    label: 'Failed',
    color: 'text-red-500',
    bg: 'bg-red-500/10',
    icon: HiOutlineExclamationCircle,
  },
  paused: {
    label: 'Paused',
    color: 'text-gray-500',
    bg: 'bg-gray-500/10',
    icon: HiOutlineClock,
  },
}

export default function BusinessCard({
  business,
  onAnalyze,
  onGeneratePitch,
  onViewDetails,
  onSkip,
  onAddToPipeline,
  isDark = false,
  compact = false,
}) {
  const [isLoading, setIsLoading] = useState(false)

  const score = business.opportunity_score || 0
  const scoreColor = score >= 80 ? 'text-green-500' : score >= 60 ? 'text-yellow-500' : 'text-gray-400'
  const scoreBg = score >= 80 ? 'bg-green-500/10' : score >= 60 ? 'bg-yellow-500/10' : 'bg-gray-500/10'
  const scoreLabel = score >= 80 ? 'Hot' : score >= 60 ? 'Warm' : 'Cold'

  // Missing items
  const missingItems = business.whats_missing || []
  const opportunities = business.opportunities || []
  const budget = business.suggested_budget || {}

  const handleAnalyze = async () => {
    setIsLoading(true)
    await onAnalyze?.(business)
    setIsLoading(false)
  }

  const handleGeneratePitch = async () => {
    setIsLoading(true)
    await onGeneratePitch?.(business)
    setIsLoading(false)
  }

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-3 rounded-lg border ${
          isDark
            ? 'bg-gray-800 border-gray-700'
            : 'bg-white border-gray-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <h4 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {business.business_name}
            </h4>
            <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {business.address || business.city}
            </p>
          </div>
          <div className={`flex items-center gap-2 px-2 py-1 rounded-full ${scoreBg}`}>
            <span className={`text-sm font-bold ${scoreColor}`}>{score}</span>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border overflow-hidden ${
        isDark
          ? 'bg-gray-800 border-gray-700'
          : 'bg-white border-gray-200 shadow-sm'
      }`}
    >
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className={`font-semibold text-lg truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {business.business_name}
            </h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
              }`}>
                {business.category}
              </span>
              {business.rating && (
                <span className="flex items-center text-xs text-yellow-500">
                  <HiOutlineStar className="w-3 h-3 mr-0.5" />
                  {business.rating}
                  {business.review_count && (
                    <span className={`ml-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      ({business.review_count})
                    </span>
                  )}
                </span>
              )}
              {/* Outreach Status Badge */}
              {business.outreachStatus && OUTREACH_STATUS_CONFIG[business.outreachStatus] && (
                <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${OUTREACH_STATUS_CONFIG[business.outreachStatus].bg} ${OUTREACH_STATUS_CONFIG[business.outreachStatus].color}`}>
                  {(() => {
                    const Icon = OUTREACH_STATUS_CONFIG[business.outreachStatus].icon
                    return <Icon className="w-3 h-3" />
                  })()}
                  {OUTREACH_STATUS_CONFIG[business.outreachStatus].label}
                </span>
              )}
            </div>
          </div>

          {/* Score Badge */}
          <div className={`flex flex-col items-center p-2 rounded-lg ${scoreBg}`}>
            <span className={`text-2xl font-bold ${scoreColor}`}>{score}</span>
            <span className="text-xs">{scoreLabel}</span>
          </div>
        </div>

        {/* Contact Info */}
        <div className="mt-3 space-y-1">
          {business.address && (
            <div className={`flex items-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              <HiOutlineLocationMarker className="w-4 h-4 mr-2 flex-shrink-0" />
              <span className="truncate">{business.address}</span>
            </div>
          )}
          {business.phone && (
            <div className={`flex items-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              <HiOutlinePhone className="w-4 h-4 mr-2 flex-shrink-0" />
              <span>{business.phone}</span>
            </div>
          )}
          {business.website ? (
            <div className={`flex items-center text-sm text-blue-500`}>
              <HiOutlineGlobeAlt className="w-4 h-4 mr-2 flex-shrink-0" />
              <a href={business.website} target="_blank" rel="noopener noreferrer" className="truncate hover:underline">
                {business.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          ) : (
            <div className="flex items-center text-sm text-red-500">
              <HiOutlineExclamationCircle className="w-4 h-4 mr-2 flex-shrink-0" />
              <span>No Website</span>
            </div>
          )}
        </div>
      </div>

      {/* Missing Items */}
      {missingItems.length > 0 && (
        <div className={`px-4 py-3 border-t ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-100 bg-gray-50'}`}>
          <p className={`text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            What's Missing:
          </p>
          <div className="flex flex-wrap gap-1">
            {missingItems.slice(0, 4).map((item, idx) => (
              <span
                key={idx}
                className={`text-xs px-2 py-1 rounded-full ${
                  isDark ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-600'
                }`}
              >
                {item.item || item}
              </span>
            ))}
            {missingItems.length > 4 && (
              <span className={`text-xs px-2 py-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                +{missingItems.length - 4} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Budget */}
      {budget.total_min > 0 && (
        <div className={`px-4 py-2 border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Estimated Project Value:
            </span>
            <span className={`font-semibold ${isDark ? 'text-green-400' : 'text-green-600'}`}>
              ${budget.total_min} - ${budget.total_max}
            </span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className={`p-3 border-t flex flex-wrap gap-2 ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
        {!business.ai_analysis && (
          <button
            onClick={handleAnalyze}
            disabled={isLoading}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              isDark
                ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'
                : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
            } disabled:opacity-50`}
          >
            <HiOutlineChartBar className="w-4 h-4" />
            Analyze
          </button>
        )}

        <button
          onClick={() => onViewDetails?.(business)}
          className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            isDark
              ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <HiOutlineEye className="w-4 h-4" />
          View
        </button>

        {business.ai_analysis && !business.pitch && (
          <button
            onClick={handleGeneratePitch}
            disabled={isLoading}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              isDark
                ? 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30'
                : 'bg-purple-100 text-purple-600 hover:bg-purple-200'
            } disabled:opacity-50`}
          >
            <HiOutlinePencil className="w-4 h-4" />
            Generate Pitch
          </button>
        )}

        {score >= 60 && (
          <button
            onClick={() => onAddToPipeline?.(business)}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              isDark
                ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                : 'bg-green-100 text-green-600 hover:bg-green-200'
            }`}
          >
            <HiOutlineCheck className="w-4 h-4" />
            Add to Pipeline
          </button>
        )}

        <button
          onClick={() => onSkip?.(business.id)}
          className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            isDark
              ? 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
        >
          <HiOutlineX className="w-4 h-4" />
          Skip
        </button>
      </div>
    </motion.div>
  )
}
