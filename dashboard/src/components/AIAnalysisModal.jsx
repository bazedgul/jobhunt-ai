import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { analyzeJobMatch, assessJobRisk, getInterviewPrep, isGeminiConfigured } from '../lib/gemini'
import { useSubscription } from '../hooks/useSubscription.jsx'
import UpgradeModal from './UpgradeModal'

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  sparkles: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
      <path d="M5 19l1 3 1-3 3-1-3-1-1-3-1 3-3 1 3 1z"/>
    </svg>
  ),
  shield: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  target: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  users: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  alert: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  lightbulb: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 18h6"/>
      <path d="M10 22h4"/>
      <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/>
    </svg>
  ),
}

const AIAnalysisModal = ({ isOpen, job, onClose }) => {
  const { isDark } = useTheme()
  const { shouldShowUpgrade } = useSubscription()
  const [activeTab, setActiveTab] = useState('match')
  const [isLoading, setIsLoading] = useState(false)
  const [matchAnalysis, setMatchAnalysis] = useState(null)
  const [riskAnalysis, setRiskAnalysis] = useState(null)
  const [interviewPrep, setInterviewPrep] = useState(null)
  const [error, setError] = useState(null)

  // Check upgrade requirement synchronously
  const needsUpgrade = shouldShowUpgrade('aiAnalysis')

  // Load analysis function
  const loadAnalysis = async (type, currentJob) => {
    if (!isGeminiConfigured()) {
      setError('Gemini API key not configured. Add VITE_GEMINI_API_KEY to your .env file.')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      console.log('Loading AI analysis for:', type, currentJob?.title)

      if (type === 'match') {
        const result = await analyzeJobMatch(currentJob)
        console.log('Match result:', result)
        if (result) {
          setMatchAnalysis(result)
        } else {
          setError('No analysis returned. Please try again.')
        }
      } else if (type === 'risk') {
        const result = await assessJobRisk(currentJob)
        console.log('Risk result:', result)
        if (result) {
          setRiskAnalysis(result)
        } else {
          setError('No analysis returned. Please try again.')
        }
      } else if (type === 'interview') {
        const result = await getInterviewPrep(currentJob)
        console.log('Interview result:', result)
        if (result) {
          setInterviewPrep(result)
        } else {
          setError('No analysis returned. Please try again.')
        }
      }
    } catch (err) {
      console.error('AI Analysis error:', err)
      setError(err.message || 'Failed to analyze job. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Reset when modal opens with new job
  useEffect(() => {
    if (isOpen && job && !needsUpgrade) {
      setMatchAnalysis(null)
      setRiskAnalysis(null)
      setInterviewPrep(null)
      setError(null)
      setActiveTab('match')
    }
  }, [isOpen, job?.id, needsUpgrade])

  // Load analysis when tab changes
  useEffect(() => {
    if (isOpen && job && !needsUpgrade) {
      // Don't reload if already have data
      if (activeTab === 'match' && matchAnalysis) return
      if (activeTab === 'risk' && riskAnalysis) return
      if (activeTab === 'interview' && interviewPrep) return
      loadAnalysis(activeTab, job)
    }
  }, [activeTab, isOpen, job?.id, needsUpgrade, matchAnalysis, riskAnalysis, interviewPrep])

  // Don't render anything if modal is closed
  if (!isOpen) return null

  // Show upgrade modal FIRST if feature is not available
  if (needsUpgrade) {
    return (
      <UpgradeModal
        isOpen={true}
        onClose={onClose}
        feature="aiAnalysis"
      />
    )
  }

  // Don't render if no job
  if (!job) return null

  const tabs = [
    { id: 'match', label: 'Match', icon: Icons.target },
    { id: 'risk', label: 'Risk', icon: Icons.shield },
    { id: 'interview', label: 'Interview', icon: Icons.users },
  ]

  const getRiskColor = (level) => {
    if (level === 'low') return 'text-green-400'
    if (level === 'medium') return 'text-yellow-400'
    return 'text-red-400'
  }

  const getRiskBg = (level) => {
    if (level === 'low') return 'bg-green-500/10 border-green-500/20'
    if (level === 'medium') return 'bg-yellow-500/10 border-yellow-500/20'
    return 'bg-red-500/10 border-red-500/20'
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center"
          />

          {/* Modal - Centered */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col rounded-xl border shadow-2xl pointer-events-auto ${
                isDark
                  ? 'bg-dark-800 border-white/10'
                  : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between px-5 py-4 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-white">
                    {Icons.sparkles}
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      AI Analysis
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Powered by Gemini AI
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark
                      ? 'text-gray-400 hover:text-white hover:bg-white/10'
                      : 'text-gray-500 hover:text-gray-900 hover:bg-black/10'
                  }`}
                >
                  {Icons.close}
                </button>
              </div>

              {/* Job Info */}
              <div className={`px-5 py-3 border-b shrink-0 ${
                isDark ? 'border-white/5 bg-white/[0.02]' : 'border-black/5 bg-gray-50'
              }`}>
                <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {job.title}
                </p>
                <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  {job.company} • {job.location}
                </p>
              </div>

              {/* Tabs */}
              <div className={`flex gap-1 px-5 py-3 border-b shrink-0 ${
                isDark ? 'border-white/5' : 'border-black/5'
              }`}>
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? isDark
                          ? 'bg-white/10 text-white'
                          : 'bg-black/10 text-gray-900'
                        : isDark
                          ? 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                          : 'text-gray-500 hover:text-gray-700 hover:bg-black/5'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-5">
                {/* Loading State */}
                {isLoading && (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mb-4" />
                    <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Analyzing with Gemini AI...
                    </p>
                  </div>
                )}

                {/* Error State */}
                {error && !isLoading && (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mb-4 text-red-400">
                      {Icons.alert}
                    </div>
                    <p className={`text-sm text-center mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {error}
                    </p>
                    <button
                      onClick={() => loadAnalysis(activeTab, job)}
                      className="px-4 py-2 bg-neon-cyan/10 text-neon-cyan rounded-lg text-sm hover:bg-neon-cyan/20 transition-colors"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {/* Match Analysis Tab */}
                {activeTab === 'match' && matchAnalysis && !isLoading && !error && (
                  <div className="space-y-4">
                    {/* Match Score */}
                    <div className={`p-4 rounded-lg border ${
                      isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          Match Score
                        </span>
                        <span className={`text-2xl font-bold ${
                          matchAnalysis.matchScore >= 70 ? 'text-green-400' :
                          matchAnalysis.matchScore >= 50 ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {matchAnalysis.matchScore}%
                        </span>
                      </div>
                      <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                        <div
                          className={`h-full rounded-full transition-all ${
                            matchAnalysis.matchScore >= 70 ? 'bg-green-500' :
                            matchAnalysis.matchScore >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${matchAnalysis.matchScore}%` }}
                        />
                      </div>
                    </div>

                    {/* Summary */}
                    {matchAnalysis.summary && (
                      <div className={`p-4 rounded-lg ${
                        isDark ? 'bg-neon-cyan/5 border border-neon-cyan/10' : 'bg-cyan-50 border border-cyan-100'
                      }`}>
                        <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {matchAnalysis.summary}
                        </p>
                      </div>
                    )}

                    {/* Required Skills */}
                    {matchAnalysis.requiredSkills?.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Required Skills
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {matchAnalysis.requiredSkills.map((skill, i) => (
                            <span
                              key={i}
                              className={`px-2 py-1 rounded-md text-xs ${
                                isDark ? 'bg-white/5 text-gray-300' : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Pros & Cons */}
                    <div className="grid grid-cols-2 gap-4">
                      {matchAnalysis.pros?.length > 0 && (
                        <div>
                          <h4 className={`text-sm font-medium mb-2 flex items-center gap-2 ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                            {Icons.check} Pros
                          </h4>
                          <ul className="space-y-1">
                            {matchAnalysis.pros.map((pro, i) => (
                              <li key={i} className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                • {pro}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {matchAnalysis.cons?.length > 0 && (
                        <div>
                          <h4 className={`text-sm font-medium mb-2 flex items-center gap-2 ${isDark ? 'text-red-400' : 'text-red-600'}`}>
                            {Icons.alert} Cons
                          </h4>
                          <ul className="space-y-1">
                            {matchAnalysis.cons.map((con, i) => (
                              <li key={i} className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                • {con}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Tips */}
                    {matchAnalysis.tips?.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-medium mb-2 flex items-center gap-2 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>
                          {Icons.lightbulb} Application Tips
                        </h4>
                        <ul className="space-y-1">
                          {matchAnalysis.tips.map((tip, i) => (
                            <li key={i} className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                              • {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Risk Assessment Tab */}
                {activeTab === 'risk' && riskAnalysis && !isLoading && !error && (
                  <div className="space-y-4">
                    {/* Risk Level */}
                    <div className={`p-4 rounded-lg border ${getRiskBg(riskAnalysis.riskLevel)}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Risk Level</p>
                          <p className={`text-lg font-semibold capitalize ${getRiskColor(riskAnalysis.riskLevel)}`}>
                            {riskAnalysis.riskLevel}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Risk Score</p>
                          <p className={`text-2xl font-bold ${getRiskColor(riskAnalysis.riskLevel)}`}>
                            {riskAnalysis.riskScore}/100
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Legitimacy Score */}
                    {riskAnalysis.legitimacyScore !== undefined && (
                      <div className={`p-4 rounded-lg border ${
                        isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Legitimacy Score
                          </span>
                          <span className={`text-lg font-semibold ${
                            riskAnalysis.legitimacyScore >= 70 ? 'text-green-400' : 'text-yellow-400'
                          }`}>
                            {riskAnalysis.legitimacyScore}%
                          </span>
                        </div>
                        <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                          <div
                            className={`h-full rounded-full ${
                              riskAnalysis.legitimacyScore >= 70 ? 'bg-green-500' : 'bg-yellow-500'
                            }`}
                            style={{ width: `${riskAnalysis.legitimacyScore}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Red Flags */}
                    {riskAnalysis.redFlags?.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-medium mb-2 flex items-center gap-2 text-red-400`}>
                          {Icons.alert} Red Flags
                        </h4>
                        <ul className="space-y-1">
                          {riskAnalysis.redFlags.map((flag, i) => (
                            <li key={i} className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                              • {flag}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Green Flags */}
                    {riskAnalysis.greenFlags?.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-medium mb-2 flex items-center gap-2 text-green-400`}>
                          {Icons.check} Green Flags
                        </h4>
                        <ul className="space-y-1">
                          {riskAnalysis.greenFlags.map((flag, i) => (
                            <li key={i} className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                              • {flag}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Recommendation */}
                    {riskAnalysis.recommendation && (
                      <div className={`p-4 rounded-lg ${
                        isDark ? 'bg-neon-cyan/5 border border-neon-cyan/10' : 'bg-cyan-50 border border-cyan-100'
                      }`}>
                        <p className={`text-sm font-medium mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Recommendation
                        </p>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {riskAnalysis.recommendation}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Interview Prep Tab */}
                {activeTab === 'interview' && interviewPrep && !isLoading && !error && (
                  <div className="space-y-4">
                    {/* Likely Questions */}
                    {interviewPrep.likelyQuestions?.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Likely Interview Questions
                        </h4>
                        <div className="space-y-2">
                          {interviewPrep.likelyQuestions.map((q, i) => (
                            <div key={i} className={`p-3 rounded-lg ${
                              isDark ? 'bg-white/5' : 'bg-gray-50'
                            }`}>
                              <p className={`text-xs ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                {i + 1}. {q}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Technical Topics */}
                    {interviewPrep.technicalTopics?.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Technical Topics to Review
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {interviewPrep.technicalTopics.map((topic, i) => (
                            <span
                              key={i}
                              className={`px-2 py-1 rounded-md text-xs ${
                                isDark ? 'bg-neon-purple/10 text-neon-purple' : 'bg-purple-100 text-purple-600'
                              }`}
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Questions to Ask */}
                    {interviewPrep.questionsToAsk?.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Questions to Ask Interviewer
                        </h4>
                        <ul className="space-y-1">
                          {interviewPrep.questionsToAsk.map((q, i) => (
                            <li key={i} className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                              • {q}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Company Research */}
                    {interviewPrep.companyResearch && (
                      <div className={`p-3 rounded-lg ${
                        isDark ? 'bg-white/5' : 'bg-gray-50'
                      }`}>
                        <p className={`text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          Company Research
                        </p>
                        <p className={`text-xs ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                          {interviewPrep.companyResearch}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export default AIAnalysisModal
