/**
 * Replies Needing Attention
 * Shows prospect replies that need response
 */

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../../context/ThemeContext'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'
import conversationHandler from '../../../lib/intentPrediction/conversationHandler'

const Icons = {
  alert: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
      <line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  ),
  reply: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>
    </svg>
  ),
  calendar: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  sparkles: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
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

const sentimentColors = {
  positive_meeting: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Wants Meeting' },
  positive_interested: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', label: 'Interested' },
  neutral_question: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Has Questions' },
  neutral_timing: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Bad Timing' },
  negative_not_interested: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Not Interested' },
  negative_unsubscribe: { bg: 'bg-gray-500/10', text: 'text-gray-500', label: 'Unsubscribe' },
}

function RepliesNeedingAttention({ replies, onSelect, onBookMeeting, onRefresh }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const [generatingFor, setGeneratingFor] = useState(null)

  const handleGenerateAIResponse = async (outreach) => {
    setGeneratingFor(outreach.id)

    try {
      // Get user profile for context
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      const userProfile = {
        name: profile?.full_name || 'there',
        services: profile?.services || [],
        portfolioUrl: profile?.portfolio_url,
        calendlyUrl: null, // We use Google Calendar now
        hourlyRate: profile?.hourly_rate,
        caseStudies: profile?.case_studies || [],
      }

      // Generate response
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
        // Queue for approval
        await conversationHandler.queueResponseForApproval({
          outreachId: outreach.id,
          generatedEmail: result.email,
          userId: user.id,
        })

        onRefresh()
      }
    } catch (error) {
      console.error('Error generating AI response:', error)
    } finally {
      setGeneratingFor(null)
    }
  }

  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  return (
    <div className={`
      rounded-xl overflow-hidden
      ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
    `}>
      <div className={`
        flex items-center justify-between p-4 border-b
        ${isDark ? 'border-gray-700' : 'border-gray-200'}
      `}>
        <div className="flex items-center gap-2">
          <span className="text-orange-500">{Icons.alert}</span>
          <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Replies Needing Attention
          </h2>
          {replies.length > 0 && (
            <span className={`
              px-2 py-0.5 text-xs font-medium rounded-full
              ${isDark ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700'}
            `}>
              {replies.length}
            </span>
          )}
        </div>
      </div>

      <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-[400px] overflow-y-auto">
        <AnimatePresence>
          {replies.length > 0 ? (
            replies.map((reply, index) => {
              const sentiment = sentimentColors[reply.reply_sentiment] || sentimentColors.neutral_question
              const isGenerating = generatingFor === reply.id

              return (
                <motion.div
                  key={reply.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className={`p-4 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'} transition-colors`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {reply.contact?.name || 'Unknown'}
                        </span>
                        <span className={`
                          px-2 py-0.5 text-xs font-medium rounded-full
                          ${isDark ? sentiment.bg : sentiment.bg} ${sentiment.text}
                        `}>
                          {sentiment.label}
                        </span>
                      </div>
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {reply.company?.company_name} - {reply.contact?.job_title}
                      </p>
                      <p className={`text-sm mt-2 line-clamp-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        "{reply.reply_content?.substring(0, 150)}..."
                      </p>
                      <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {formatTimeAgo(reply.replied_at)}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      {reply.reply_sentiment === 'positive_meeting' && (
                        <button
                          onClick={() => onBookMeeting(reply)}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                        >
                          {Icons.calendar}
                          Book
                        </button>
                      )}
                      <button
                        onClick={() => handleGenerateAIResponse(reply)}
                        disabled={isGenerating}
                        className={`
                          flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors
                          ${isDark ? 'bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'}
                        `}
                      >
                        {isGenerating ? Icons.loader : Icons.sparkles}
                        AI Reply
                      </button>
                      <button
                        onClick={() => onSelect(reply)}
                        className={`
                          flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors
                          ${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}
                        `}
                      >
                        {Icons.reply}
                        View
                      </button>
                    </div>
                  </div>
                </motion.div>
              )
            })
          ) : (
            <div className={`p-8 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              <span className="text-4xl block mb-2">{Icons.check}</span>
              <p>All caught up!</p>
              <p className="text-sm mt-1">No replies need your attention</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default RepliesNeedingAttention
