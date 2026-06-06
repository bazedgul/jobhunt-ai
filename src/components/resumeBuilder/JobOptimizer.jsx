import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'
import { generateAIResponse } from '../../lib/ai'
import { useSubscription } from '../../hooks/useSubscription'

function JobOptimizer({ jobs = [], onShowUpgrade, isOpen: externalIsOpen, onClose: externalOnClose }) {
  const { isDark } = useTheme()
  const { shouldShowUpgrade } = useSubscription()
  const {
    summary,
    experience,
    skills,
    updateSummary,
    updateExperience,
    addSkill,
  } = useResumeBuilder()

  const [internalIsOpen, setInternalIsOpen] = useState(false)

  // Use external control if provided, otherwise internal
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen
  const closeModal = () => externalOnClose ? externalOnClose() : setInternalIsOpen(false)
  const [selectedJob, setSelectedJob] = useState(null)
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [suggestions, setSuggestions] = useState(null)
  const [appliedSuggestions, setAppliedSuggestions] = useState(new Set())

  const handleOptimize = async () => {
    if (!selectedJob) return

    if (shouldShowUpgrade('aiAnalysis')) {
      onShowUpgrade?.()
      return
    }

    setIsOptimizing(true)
    setSuggestions(null)

    try {
      const currentSkills = [
        ...skills.technical,
        ...skills.tools,
        ...skills.soft,
      ]

      const prompt = `Analyze this job and provide specific resume optimization suggestions.

JOB TITLE: ${selectedJob.title}
COMPANY: ${selectedJob.company}
JOB DESCRIPTION: ${selectedJob.description?.substring(0, 1500) || 'Not available'}

CURRENT RESUME SUMMARY: ${summary || 'None'}

CURRENT EXPERIENCE BULLETS (first role):
${experience[0]?.bullets?.slice(0, 3).join('\n') || 'None'}

CURRENT SKILLS: ${currentSkills.slice(0, 15).join(', ') || 'None'}

Provide suggestions in this exact JSON format:
{
  "summary": "Optimized professional summary tailored for this role (2-3 sentences)",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "bulletImprovements": [
    {"original": "Original bullet if available", "improved": "Improved version with job-specific keywords"}
  ],
  "missingSkills": ["skill1", "skill2", "skill3"],
  "overallTips": ["tip1", "tip2", "tip3"]
}

Focus on:
1. Including keywords from the job description
2. Quantifying achievements
3. Matching required skills
4. ATS optimization`

      const response = await generateAIResponse(prompt)

      // Try to parse JSON from response
      try {
        // Extract JSON from response (might have markdown code blocks)
        const jsonMatch = response.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0])
          setSuggestions(parsed)
        } else {
          throw new Error('No JSON found')
        }
      } catch {
        // If parsing fails, create structured suggestions from text
        setSuggestions({
          summary: null,
          keywords: [],
          bulletImprovements: [],
          missingSkills: [],
          overallTips: [response],
        })
      }
    } catch (error) {
      console.error('Error optimizing resume:', error)
    }

    setIsOptimizing(false)
  }

  const applySuggestion = (type, value, index) => {
    const key = `${type}-${index || 0}`
    if (appliedSuggestions.has(key)) return

    switch (type) {
      case 'summary':
        updateSummary(value)
        break
      case 'skill':
        // Determine category based on skill type
        const skillLower = value.toLowerCase()
        const softKeywords = ['leadership', 'communication', 'teamwork', 'problem-solving']
        const toolKeywords = ['git', 'docker', 'aws', 'jira']

        if (softKeywords.some(k => skillLower.includes(k))) {
          addSkill('soft', value)
        } else if (toolKeywords.some(k => skillLower.includes(k))) {
          addSkill('tools', value)
        } else {
          addSkill('technical', value)
        }
        break
      case 'bullet':
        if (experience[0] && value.improved) {
          const updatedBullets = [...experience[0].bullets]
          // Find matching bullet or add new one
          const originalIndex = updatedBullets.findIndex(b =>
            b.toLowerCase().includes(value.original?.toLowerCase()?.substring(0, 20) || '')
          )
          if (originalIndex >= 0) {
            updatedBullets[originalIndex] = value.improved
          } else {
            updatedBullets.push(value.improved)
          }
          updateExperience(experience[0].id, 'bullets', updatedBullets)
        }
        break
    }

    setAppliedSuggestions(prev => new Set([...prev, key]))
  }

  return (
    <>
      {/* Trigger Button - only show if not externally controlled */}
      {externalIsOpen === undefined && (
        <button
          onClick={() => setInternalIsOpen(true)}
          disabled={jobs.length === 0}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            isDark
              ? 'bg-neon-purple/10 text-neon-purple hover:bg-neon-purple/20'
              : 'bg-purple-50 text-purple-600 hover:bg-purple-100'
          } disabled:opacity-50`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
          Optimize for Job
        </button>
      )}

      {/* Modal */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={closeModal}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative w-full max-w-2xl max-h-[80vh] overflow-hidden rounded-xl shadow-2xl ${
                isDark ? 'bg-gray-900' : 'bg-white'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between p-4 border-b ${
                isDark ? 'border-white/10' : 'border-gray-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-neon-purple/10' : 'bg-purple-50'}`}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isDark ? 'text-neon-purple' : 'text-purple-600'}>
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Job-Matched Optimization
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Optimize your resume for a specific job
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeModal}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="p-4 overflow-y-auto max-h-[calc(80vh-140px)]">
                {/* Job Selection */}
                <div className="mb-4">
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Select Target Job
                  </label>
                  <select
                    value={selectedJob?.id || ''}
                    onChange={(e) => {
                      const job = jobs.find(j => j.id === e.target.value)
                      setSelectedJob(job || null)
                      setSuggestions(null)
                      setAppliedSuggestions(new Set())
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white'
                        : 'bg-gray-50 border-gray-200 text-gray-900'
                    } focus:outline-none`}
                  >
                    <option value="">Select a job...</option>
                    {jobs.slice(0, 20).map(job => (
                      <option key={job.id} value={job.id}>
                        {job.title} at {job.company}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optimize Button */}
                {selectedJob && !suggestions && (
                  <button
                    onClick={handleOptimize}
                    disabled={isOptimizing}
                    className={`w-full py-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                      isDark
                        ? 'bg-neon-purple text-white hover:bg-neon-purple/90'
                        : 'bg-purple-600 text-white hover:bg-purple-700'
                    } disabled:opacity-50`}
                  >
                    {isOptimizing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Analyzing job and generating suggestions...
                      </>
                    ) : (
                      <>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                        </svg>
                        Analyze & Optimize
                      </>
                    )}
                  </button>
                )}

                {/* Suggestions */}
                {suggestions && (
                  <div className="space-y-4">
                    {/* Optimized Summary */}
                    {suggestions.summary && (
                      <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Optimized Summary
                          </h4>
                          <button
                            onClick={() => applySuggestion('summary', suggestions.summary)}
                            disabled={appliedSuggestions.has('summary-0')}
                            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                              appliedSuggestions.has('summary-0')
                                ? isDark
                                  ? 'bg-neon-green/10 text-neon-green'
                                  : 'bg-green-100 text-green-700'
                                : isDark
                                  ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                                  : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
                            }`}
                          >
                            {appliedSuggestions.has('summary-0') ? 'Applied ✓' : 'Apply'}
                          </button>
                        </div>
                        <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {suggestions.summary}
                        </p>
                      </div>
                    )}

                    {/* Keywords */}
                    {suggestions.keywords?.length > 0 && (
                      <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Important Keywords to Include
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {suggestions.keywords.map((keyword, i) => (
                            <span
                              key={i}
                              className={`px-2 py-1 rounded text-xs ${
                                isDark
                                  ? 'bg-neon-cyan/10 text-neon-cyan'
                                  : 'bg-cyan-50 text-cyan-700'
                              }`}
                            >
                              {keyword}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Missing Skills */}
                    {suggestions.missingSkills?.length > 0 && (
                      <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Suggested Skills to Add
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {suggestions.missingSkills.map((skill, i) => (
                            <button
                              key={i}
                              onClick={() => applySuggestion('skill', skill, i)}
                              disabled={appliedSuggestions.has(`skill-${i}`)}
                              className={`px-2 py-1 rounded text-xs transition-colors ${
                                appliedSuggestions.has(`skill-${i}`)
                                  ? isDark
                                    ? 'bg-neon-green/10 text-neon-green'
                                    : 'bg-green-100 text-green-700'
                                  : isDark
                                    ? 'bg-white/10 text-gray-300 hover:bg-neon-cyan/10 hover:text-neon-cyan'
                                    : 'bg-gray-100 text-gray-700 hover:bg-cyan-50 hover:text-cyan-700'
                              }`}
                            >
                              {appliedSuggestions.has(`skill-${i}`) ? `${skill} ✓` : `+ ${skill}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Bullet Improvements */}
                    {suggestions.bulletImprovements?.length > 0 && (
                      <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Improved Experience Bullets
                        </h4>
                        <div className="space-y-3">
                          {suggestions.bulletImprovements.map((improvement, i) => (
                            <div key={i} className={`p-3 rounded border ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                              <p className={`text-xs mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                {improvement.improved}
                              </p>
                              <button
                                onClick={() => applySuggestion('bullet', improvement, i)}
                                disabled={appliedSuggestions.has(`bullet-${i}`)}
                                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                  appliedSuggestions.has(`bullet-${i}`)
                                    ? isDark
                                      ? 'bg-neon-green/10 text-neon-green'
                                      : 'bg-green-100 text-green-700'
                                    : isDark
                                      ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                                      : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
                                }`}
                              >
                                {appliedSuggestions.has(`bullet-${i}`) ? 'Applied ✓' : 'Apply'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Overall Tips */}
                    {suggestions.overallTips?.length > 0 && (
                      <div className={`p-4 rounded-lg ${isDark ? 'bg-neon-purple/5 border border-neon-purple/20' : 'bg-purple-50 border border-purple-100'}`}>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-neon-purple' : 'text-purple-700'}`}>
                          Additional Tips
                        </h4>
                        <ul className={`text-xs space-y-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {suggestions.overallTips.map((tip, i) => (
                            <li key={i}>• {tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Re-analyze button */}
                    <button
                      onClick={handleOptimize}
                      disabled={isOptimizing}
                      className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
                        isDark
                          ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Re-analyze
                    </button>
                  </div>
                )}

                {/* No jobs message */}
                {jobs.length === 0 && (
                  <div className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    <p className="text-sm">No saved jobs available</p>
                    <p className="text-xs mt-1">Save some jobs first to optimize your resume for them</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

export default JobOptimizer
