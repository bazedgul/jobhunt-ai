import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useSubscription } from '../hooks/useSubscription.jsx'
import UpgradeModal from './UpgradeModal'

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  upload: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  alert: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  ),
}

const ResumeMatcherModal = ({ isOpen, job, onClose }) => {
  const { isDark } = useTheme()
  const { shouldShowUpgrade } = useSubscription()
  const [resumeText, setResumeText] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState(null)

  // Check if upgrade is needed
  const needsUpgrade = shouldShowUpgrade('resumeMatcher')

  // Show upgrade modal if feature is not available
  if (isOpen && needsUpgrade) {
    return (
      <UpgradeModal
        isOpen={true}
        onClose={onClose}
        feature="resumeMatcher"
      />
    )
  }

  const analyzeResume = async () => {
    if (!resumeText.trim() || !job) return

    setIsAnalyzing(true)
    setError(null)
    setAnalysis(null)

    try {
      const prompt = `You are an expert career advisor and resume analyst. Analyze how well this resume matches the job description.

JOB DETAILS:
Title: ${job.title}
Company: ${job.company}
Location: ${job.location || 'Not specified'}
Job Type: ${job.job_type || 'Not specified'}
Description: ${job.description || 'No description available'}

RESUME:
${resumeText}

Provide a detailed analysis in the following JSON format:
{
  "overallScore": <number 0-100>,
  "matchingSummary": "<brief 2-3 sentence summary>",
  "matchingSkills": ["<skill1>", "<skill2>", ...],
  "missingSkills": ["<skill1>", "<skill2>", ...],
  "experienceMatch": {
    "score": <number 0-100>,
    "analysis": "<brief analysis>"
  },
  "educationMatch": {
    "score": <number 0-100>,
    "analysis": "<brief analysis>"
  },
  "suggestions": [
    "<suggestion1>",
    "<suggestion2>",
    "<suggestion3>"
  ],
  "keywordsToAdd": ["<keyword1>", "<keyword2>", ...],
  "redFlags": ["<potential concern if any>"],
  "strengthsToHighlight": ["<strength1>", "<strength2>", ...]
}

Be specific and actionable in your suggestions. Return ONLY valid JSON, no additional text.`

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 2000,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to analyze resume')
      }

      const data = await response.json()
      const content = data.choices[0]?.message?.content

      // Parse JSON response
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        setAnalysis(parsed)
      } else {
        throw new Error('Invalid response format')
      }
    } catch (err) {
      console.error('Resume analysis error:', err)
      setError('Failed to analyze resume. Please try again.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-neon-green'
    if (score >= 60) return 'text-neon-cyan'
    if (score >= 40) return 'text-neon-orange'
    return 'text-red-400'
  }

  const getScoreBg = (score) => {
    if (score >= 80) return 'bg-neon-green'
    if (score >= 60) return 'bg-neon-cyan'
    if (score >= 40) return 'bg-neon-orange'
    return 'bg-red-400'
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col rounded-xl border shadow-2xl pointer-events-auto ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between p-5 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-neon-cyan/10' : 'bg-cyan-50'}`}>
                    <span className="text-neon-cyan text-xl">📄</span>
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Resume Matcher
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      {job?.title} at {job?.company}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/10 text-gray-500'
                  }`}
                >
                  {Icons.close}
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-5">
                {!analysis ? (
                  <div className="space-y-4">
                    {/* Resume Input */}
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Paste Your Resume
                      </label>
                      <textarea
                        value={resumeText}
                        onChange={(e) => setResumeText(e.target.value)}
                        placeholder="Paste your resume content here... Include your skills, experience, education, and any relevant information."
                        className={`w-full h-64 px-4 py-3 rounded-xl border text-sm resize-none focus:outline-none transition-colors ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-neon-cyan/50'
                            : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-cyan-500'
                        }`}
                      />
                      <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        Tip: Copy and paste the text content of your resume for best results
                      </p>
                    </div>

                    {error && (
                      <div className={`p-3 rounded-lg flex items-center gap-2 ${
                        isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600'
                      }`}>
                        {Icons.alert}
                        <span className="text-sm">{error}</span>
                      </div>
                    )}

                    {/* Analyze Button */}
                    <button
                      onClick={analyzeResume}
                      disabled={!resumeText.trim() || isAnalyzing}
                      className="w-full py-3 bg-gradient-to-r from-neon-cyan to-neon-purple text-white rounded-xl font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isAnalyzing ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Analyzing Resume...
                        </>
                      ) : (
                        <>
                          <span>🤖</span>
                          Analyze Match
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Overall Score */}
                    <div className={`p-6 rounded-xl text-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                      <div className={`text-5xl font-bold mb-2 ${getScoreColor(analysis.overallScore)}`}>
                        {analysis.overallScore}%
                      </div>
                      <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        Overall Match Score
                      </div>
                      <div className={`h-2 rounded-full mt-4 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                        <div
                          className={`h-full rounded-full ${getScoreBg(analysis.overallScore)}`}
                          style={{ width: `${analysis.overallScore}%` }}
                        />
                      </div>
                      <p className={`text-sm mt-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        {analysis.matchingSummary}
                      </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      {/* Experience Match */}
                      <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Experience Match
                          </h3>
                          <span className={`text-lg font-bold ${getScoreColor(analysis.experienceMatch.score)}`}>
                            {analysis.experienceMatch.score}%
                          </span>
                        </div>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {analysis.experienceMatch.analysis}
                        </p>
                      </div>

                      {/* Education Match */}
                      <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Education Match
                          </h3>
                          <span className={`text-lg font-bold ${getScoreColor(analysis.educationMatch.score)}`}>
                            {analysis.educationMatch.score}%
                          </span>
                        </div>
                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {analysis.educationMatch.analysis}
                        </p>
                      </div>
                    </div>

                    {/* Matching Skills */}
                    <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                      <h3 className={`text-sm font-medium mb-3 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <span className="text-neon-green">{Icons.check}</span>
                        Matching Skills ({analysis.matchingSkills.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.matchingSkills.map((skill, i) => (
                          <span
                            key={i}
                            className={`px-2 py-1 rounded-md text-xs ${
                              isDark ? 'bg-neon-green/10 text-neon-green' : 'bg-green-50 text-green-700'
                            }`}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Missing Skills */}
                    {analysis.missingSkills.length > 0 && (
                      <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                        <h3 className={`text-sm font-medium mb-3 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          <span className="text-red-400">{Icons.x}</span>
                          Missing Skills ({analysis.missingSkills.length})
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {analysis.missingSkills.map((skill, i) => (
                            <span
                              key={i}
                              className={`px-2 py-1 rounded-md text-xs ${
                                isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600'
                              }`}
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Suggestions */}
                    <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                      <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Improvement Suggestions
                      </h3>
                      <ul className="space-y-2">
                        {analysis.suggestions.map((suggestion, i) => (
                          <li
                            key={i}
                            className={`text-sm flex items-start gap-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                          >
                            <span className="text-neon-cyan mt-0.5">•</span>
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Keywords to Add */}
                    {analysis.keywordsToAdd?.length > 0 && (
                      <div className={`p-4 rounded-xl border ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                        <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Keywords to Add to Your Resume
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {analysis.keywordsToAdd.map((keyword, i) => (
                            <span
                              key={i}
                              className={`px-2 py-1 rounded-md text-xs ${
                                isDark ? 'bg-neon-purple/10 text-neon-purple' : 'bg-purple-50 text-purple-700'
                              }`}
                            >
                              + {keyword}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Strengths to Highlight */}
                    {analysis.strengthsToHighlight?.length > 0 && (
                      <div className={`p-4 rounded-xl border ${
                        isDark ? 'border-neon-green/20 bg-neon-green/5' : 'border-green-200 bg-green-50'
                      }`}>
                        <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Strengths to Highlight
                        </h3>
                        <ul className="space-y-1">
                          {analysis.strengthsToHighlight.map((strength, i) => (
                            <li
                              key={i}
                              className={`text-sm flex items-start gap-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                            >
                              <span className="text-neon-green">✓</span>
                              {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Analyze Again Button */}
                    <button
                      onClick={() => setAnalysis(null)}
                      className={`w-full py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isDark
                          ? 'bg-white/5 hover:bg-white/10 text-white'
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                      }`}
                    >
                      Analyze Different Resume
                    </button>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className={`p-4 border-t ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                <p className={`text-xs text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  AI-powered analysis using Groq. Results are suggestions - always tailor your resume for each application.
                </p>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export default ResumeMatcherModal
