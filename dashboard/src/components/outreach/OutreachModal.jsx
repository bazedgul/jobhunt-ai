/**
 * Outreach Modal Component
 * Modal for composing and sending outreach emails to recruiters
 * Features: Multiple email types, AI generation, regenerate, resume attachment
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useOutreach } from '../../context/OutreachContext'
import { useGmail } from '../../context/GmailContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import LeadScoreBadge from './LeadScoreBadge'
import { regenerateEmail } from '../../services/outreachAIService'

// Icons
const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  send: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/>
      <polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  sparkles: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3L13.5 8.5L19 10L13.5 11.5L12 17L10.5 11.5L5 10L10.5 8.5L12 3Z"/>
      <path d="M19 15L20 18L23 19L20 20L19 23L18 20L15 19L18 18L19 15Z"/>
    </svg>
  ),
  refresh: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  calendar: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  attachment: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
    </svg>
  ),
  file: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
  ),
  linkedin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  lightbulb: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 18h6"/><path d="M10 22h4"/>
      <path d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2z"/>
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
}

// Email type configurations
const EMAIL_TYPES = [
  { id: 'cold_outreach', label: 'Outreach', icon: '📤', description: 'Initial cold outreach' },
  { id: 'follow_up', label: 'Follow-up', icon: '🔄', description: 'Follow up on previous email' },
  { id: 'thank_you', label: 'Thank You', icon: '🙏', description: 'Thank you after conversation' },
  { id: 'referral', label: 'Referral', icon: '🤝', description: 'Request referral/introduction' },
  { id: 'job_application', label: 'Apply', icon: '📋', description: 'Formal job application' },
  { id: 'opportunities', label: 'Opportunities', icon: '💼', description: 'Inquire about openings' },
]

// Regenerate style options
const REGENERATE_STYLES = [
  { id: 'different_approach', label: 'Different Approach', icon: '🔀' },
  { id: 'more_formal', label: 'More Formal', icon: '👔' },
  { id: 'more_casual', label: 'More Casual', icon: '😊' },
  { id: 'shorter', label: 'Shorter', icon: '✂️' },
  { id: 'more_personal', label: 'More Personal', icon: '💝' },
]

const OutreachModal = ({
  isOpen,
  onClose,
  recruiter,
  jobContext = null,
}) => {
  const { isDark } = useTheme()
  const { generateEmail, startOutreach } = useOutreach()
  const { isConnected: isGmailConnected } = useGmail()
  const { user } = useAuth()

  const [step, setStep] = useState('compose') // compose, preview, success
  const [isGenerating, setIsGenerating] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [emailContent, setEmailContent] = useState({
    subject: '',
    body: '',
    templateName: null,
  })
  const [scheduleDate, setScheduleDate] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('cold_outreach')
  const [attachResume, setAttachResume] = useState(false)
  const [userResume, setUserResume] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [showRegenerateOptions, setShowRegenerateOptions] = useState(false)
  const [userProfile, setUserProfile] = useState(null)

  // Load user profile and resume on mount
  useEffect(() => {
    const loadUserData = async () => {
      if (!user || !supabase) return

      try {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('user_id', user.id)
          .single()

        if (profile) {
          setUserProfile(profile)
          if (profile.resume_url) {
            setUserResume({
              url: profile.resume_url,
              name: profile.resume_filename || 'Resume.pdf',
            })
          }
        }
      } catch (err) {
        console.error('Error loading user profile:', err)
      }
    }

    if (isOpen) {
      loadUserData()
    }
  }, [isOpen, user])

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('compose')
      setEmailContent({ subject: '', body: '', templateName: null })
      setScheduleDate('')
      setAttachResume(false)
      setSuggestions([])
      setShowRegenerateOptions(false)
    }
  }, [isOpen])

  // Auto-enable resume for job application
  useEffect(() => {
    if (selectedTemplate === 'job_application') {
      setAttachResume(true)
    }
  }, [selectedTemplate])

  // Generate AI email
  const handleGenerateEmail = async () => {
    if (!recruiter) return

    setIsGenerating(true)
    setSuggestions([])
    try {
      const result = await generateEmail(recruiter, selectedTemplate, jobContext)
      if (result.error) {
        console.error('Generate error:', result.error)
      } else {
        let body = result.body

        // Add resume mention if attached and not already mentioned
        if (attachResume && userResume && !body.toLowerCase().includes('resume') && !body.toLowerCase().includes('attached')) {
          body = body.replace(
            /Best regards,|Best,|Regards,|Sincerely,/i,
            `I have attached my resume for your review.\n\n$&`
          )
        }

        setEmailContent({
          subject: result.subject,
          body: body,
          templateName: selectedTemplate,
        })
      }
    } catch (err) {
      console.error('Generate failed:', err)
    } finally {
      setIsGenerating(false)
    }
  }

  // Regenerate email with different style
  const handleRegenerateEmail = async (style) => {
    if (!emailContent.subject || !emailContent.body) return

    setIsRegenerating(true)
    setShowRegenerateOptions(false)
    try {
      const result = await regenerateEmail(
        emailContent,
        recruiter,
        userProfile || {},
        style
      )

      if (!result.error) {
        setEmailContent({
          subject: result.subject,
          body: result.body,
          templateName: selectedTemplate,
        })

        if (result.suggestions && result.suggestions.length > 0) {
          setSuggestions(result.suggestions)
        }
      }
    } catch (err) {
      console.error('Regenerate failed:', err)
    } finally {
      setIsRegenerating(false)
    }
  }

  // Send email
  const handleSend = async () => {
    if (!emailContent.subject || !emailContent.body) return

    setIsSending(true)
    try {
      const result = await startOutreach(
        recruiter.id,
        emailContent,
        {
          scheduleFor: scheduleDate || null,
          jobId: jobContext?.id,
          jobTitle: jobContext?.title,
          jobCompany: jobContext?.company,
          attachResume: attachResume && userResume ? userResume.url : null,
        }
      )

      if (result.error) {
        console.error('Send error:', result.error)
      } else {
        setStep('success')
      }
    } catch (err) {
      console.error('Send failed:', err)
    } finally {
      setIsSending(false)
    }
  }

  if (!isOpen || !recruiter) return null

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div
          className={`w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl shadow-xl border ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className={`p-5 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                {/* Recruiter Avatar */}
                {recruiter.profile_image_url ? (
                  <img
                    src={recruiter.profile_image_url}
                    alt={recruiter.name}
                    className="w-12 h-12 rounded-xl object-cover"
                  />
                ) : (
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-semibold ${
                    isDark
                      ? 'bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 text-neon-cyan border border-white/10'
                      : 'bg-gradient-to-br from-cyan-50 to-purple-50 text-cyan-600 border border-gray-200'
                  }`}>
                    {recruiter.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'}
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2">
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {step === 'success' ? 'Email Sent!' : `Email to ${recruiter.name?.split(' ')[0] || 'Recruiter'}`}
                    </h2>
                    <LeadScoreBadge score={recruiter.lead_score || 50} size="sm" showLabel={false} />
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {recruiter.company || 'Unknown Company'}
                    </span>
                    {recruiter.linkedin_url && (
                      <a
                        href={recruiter.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:text-blue-400"
                      >
                        {Icons.linkedin}
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={onClose}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {Icons.close}
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="overflow-y-auto max-h-[calc(90vh-180px)]">
            {step === 'compose' && (
              <div className="p-5 space-y-4">
                {/* Gmail Connection Warning */}
                {!isGmailConnected && (
                  <div className={`p-4 rounded-xl border ${
                    isDark ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-yellow-50 border-yellow-200'
                  }`}>
                    <p className={`text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-700'}`}>
                      Gmail not connected. Please connect Gmail in Settings to send emails directly.
                    </p>
                  </div>
                )}

                {/* Email Type Selection */}
                <div>
                  <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Email Type
                  </label>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {EMAIL_TYPES.map(type => (
                      <button
                        key={type.id}
                        onClick={() => setSelectedTemplate(type.id)}
                        className={`flex flex-col items-center gap-1 px-3 py-3 rounded-xl text-xs font-medium transition-all ${
                          selectedTemplate === type.id
                            ? isDark
                              ? 'bg-neon-cyan/10 text-neon-cyan border-2 border-neon-cyan/30'
                              : 'bg-cyan-50 text-cyan-600 border-2 border-cyan-300'
                            : isDark
                              ? 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                              : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                        }`}
                        title={type.description}
                      >
                        <span className="text-lg">{type.icon}</span>
                        <span>{type.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Resume Attachment Toggle */}
                {userResume && (
                  <div className={`flex items-center justify-between p-3 rounded-xl border ${
                    isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-center gap-3">
                      {Icons.attachment}
                      <div>
                        <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Attach Resume
                        </p>
                        <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                          {userResume.name}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setAttachResume(!attachResume)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${
                        attachResume
                          ? 'bg-neon-cyan'
                          : isDark ? 'bg-gray-700' : 'bg-gray-300'
                      }`}
                    >
                      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        attachResume ? 'left-7' : 'left-1'
                      }`} />
                    </button>
                  </div>
                )}

                {/* Generate with AI */}
                <div className="flex gap-2">
                  <button
                    onClick={handleGenerateEmail}
                    disabled={isGenerating || isRegenerating}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-colors ${
                      isGenerating || isRegenerating
                        ? isDark ? 'bg-white/5 text-gray-500' : 'bg-gray-100 text-gray-400'
                        : isDark
                          ? 'bg-gradient-to-r from-neon-cyan/20 to-neon-purple/20 text-neon-cyan hover:from-neon-cyan/30 hover:to-neon-purple/30 border border-white/10'
                          : 'bg-gradient-to-r from-cyan-50 to-purple-50 text-cyan-600 hover:from-cyan-100 hover:to-purple-100 border border-gray-200'
                    }`}
                  >
                    {isGenerating ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        {Icons.sparkles}
                        Generate with AI
                      </>
                    )}
                  </button>

                  {/* Regenerate Button */}
                  {emailContent.body && (
                    <div className="relative">
                      <button
                        onClick={() => setShowRegenerateOptions(!showRegenerateOptions)}
                        disabled={isRegenerating}
                        className={`flex items-center justify-center gap-1 px-4 py-3 rounded-xl font-medium transition-colors ${
                          isRegenerating
                            ? isDark ? 'bg-white/5 text-gray-500' : 'bg-gray-100 text-gray-400'
                            : isDark
                              ? 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 border border-purple-500/30'
                              : 'bg-purple-50 text-purple-600 hover:bg-purple-100 border border-purple-200'
                        }`}
                        title="Regenerate with different style"
                      >
                        {isRegenerating ? (
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                          Icons.refresh
                        )}
                      </button>

                      {/* Regenerate Options Dropdown */}
                      <AnimatePresence>
                        {showRegenerateOptions && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className={`absolute right-0 top-full mt-2 w-48 rounded-xl border shadow-lg z-10 ${
                              isDark ? 'bg-dark-700 border-white/10' : 'bg-white border-gray-200'
                            }`}
                          >
                            <div className="p-1">
                              {REGENERATE_STYLES.map(style => (
                                <button
                                  key={style.id}
                                  onClick={() => handleRegenerateEmail(style.id)}
                                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                                    isDark
                                      ? 'text-gray-300 hover:bg-white/10'
                                      : 'text-gray-700 hover:bg-gray-100'
                                  }`}
                                >
                                  <span>{style.icon}</span>
                                  <span>{style.label}</span>
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>

                {/* AI Suggestions */}
                {suggestions.length > 0 && (
                  <div className={`p-3 rounded-xl border ${
                    isDark ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-yellow-50 border-yellow-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-2">
                      {Icons.lightbulb}
                      <span className={`text-xs font-medium ${isDark ? 'text-yellow-400' : 'text-yellow-700'}`}>
                        Tips to improve
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {suggestions.map((tip, i) => (
                        <li key={i} className={`flex items-start gap-2 text-xs ${
                          isDark ? 'text-yellow-300/80' : 'text-yellow-600'
                        }`}>
                          <span className="mt-0.5">{Icons.check}</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Subject */}
                <div>
                  <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Subject
                  </label>
                  <input
                    type="text"
                    value={emailContent.subject}
                    onChange={(e) => setEmailContent({ ...emailContent, subject: e.target.value })}
                    placeholder="Email subject..."
                    className={`w-full mt-2 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                </div>

                {/* Body */}
                <div>
                  <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Message
                  </label>
                  <textarea
                    value={emailContent.body}
                    onChange={(e) => setEmailContent({ ...emailContent, body: e.target.value })}
                    placeholder="Write your message..."
                    rows={10}
                    className={`w-full mt-2 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 resize-none ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                </div>

                {/* Attachment Indicator */}
                {attachResume && userResume && (
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                    isDark ? 'bg-green-500/10' : 'bg-green-50'
                  }`}>
                    {Icons.file}
                    <span className={`text-xs ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                      📎 {userResume.name} will be attached
                    </span>
                  </div>
                )}

                {/* Schedule Option */}
                <div>
                  <label className={`flex items-center gap-2 text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {Icons.calendar}
                    Schedule for later (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className={`w-full mt-2 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  />
                </div>
              </div>
            )}

            {step === 'success' && (
              <div className="p-8 text-center">
                <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                  isDark ? 'bg-green-500/20' : 'bg-green-100'
                }`}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-500">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                </div>
                <h3 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {scheduleDate ? 'Email Scheduled!' : 'Email Sent!'}
                </h3>
                <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {scheduleDate
                    ? `Your email will be sent on ${new Date(scheduleDate).toLocaleString()}`
                    : `Your outreach email has been sent to ${recruiter.name}`
                  }
                </p>
                {attachResume && userResume && (
                  <p className={`text-xs mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    📎 Resume attached: {userResume.name}
                  </p>
                )}
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 bg-neon-cyan text-dark-900 rounded-xl text-sm font-medium hover:bg-neon-cyan/90 transition-colors"
                >
                  Done
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          {step === 'compose' && (
            <div className={`p-5 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {recruiter.email
                    ? `Sending to: ${recruiter.email}`
                    : 'No email available - will need to send via LinkedIn'
                  }
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={onClose}
                    className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isDark
                        ? 'text-gray-400 hover:text-white hover:bg-white/5'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSend}
                    disabled={!emailContent.subject || !emailContent.body || isSending || !recruiter.email}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      !emailContent.subject || !emailContent.body || isSending || !recruiter.email
                        ? isDark
                          ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                          : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        : 'bg-neon-cyan text-dark-900 hover:bg-neon-cyan/90'
                    }`}
                  >
                    {isSending ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        {Icons.send}
                        {scheduleDate ? 'Schedule' : 'Send Now'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

export default OutreachModal
