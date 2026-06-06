import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'
import { generateAIResponse } from '../../lib/ai'
import { useSubscription } from '../../hooks/useSubscription'

// ATS scoring criteria
const ATS_CRITERIA = {
  contactInfo: {
    label: 'Contact Information',
    weight: 15,
    check: (data) => {
      let score = 0
      if (data.personalInfo.fullName) score += 40
      if (data.personalInfo.email) score += 30
      if (data.personalInfo.phone) score += 20
      if (data.personalInfo.location) score += 10
      return score
    },
    tips: [
      'Include full name, email, and phone number',
      'Add location (city, state/country)',
      'Use a professional email address',
    ]
  },
  summary: {
    label: 'Professional Summary',
    weight: 10,
    check: (data) => {
      if (!data.summary) return 0
      const length = data.summary.length
      if (length >= 150 && length <= 500) return 100
      if (length >= 50 && length < 150) return 70
      if (length > 500) return 60
      return 30
    },
    tips: [
      'Keep summary between 150-500 characters',
      'Include relevant keywords for your target role',
      'Highlight key achievements and skills',
    ]
  },
  experience: {
    label: 'Work Experience',
    weight: 30,
    check: (data) => {
      if (!data.experience?.length) return 0
      let score = 0

      data.experience.forEach(exp => {
        let expScore = 0
        if (exp.title) expScore += 20
        if (exp.company) expScore += 15
        if (exp.startDate) expScore += 10
        if (exp.endDate || exp.current) expScore += 10

        // Check bullets
        const validBullets = exp.bullets?.filter(b => b.trim().length > 20) || []
        if (validBullets.length >= 3) expScore += 30
        else if (validBullets.length >= 2) expScore += 20
        else if (validBullets.length >= 1) expScore += 10

        // Check for metrics in bullets
        const hasMetrics = validBullets.some(b =>
          /\d+%|\$\d+|\d+\+|\d+x|increased|decreased|improved|reduced|saved/i.test(b)
        )
        if (hasMetrics) expScore += 15

        score += expScore
      })

      // Normalize to 100
      return Math.min(100, score / Math.max(data.experience.length, 1))
    },
    tips: [
      'Include at least 3-4 bullet points per role',
      'Use action verbs to start each bullet',
      'Include quantifiable metrics (%, $, numbers)',
      'Add dates for each position',
    ]
  },
  education: {
    label: 'Education',
    weight: 15,
    check: (data) => {
      if (!data.education?.length) return 0
      let score = 0

      data.education.forEach(edu => {
        if (edu.school) score += 30
        if (edu.degree) score += 30
        if (edu.field) score += 20
        if (edu.startDate || edu.endDate) score += 20
      })

      return Math.min(100, score / data.education.length)
    },
    tips: [
      'Include school name and degree type',
      'Add field of study/major',
      'Include graduation year',
    ]
  },
  skills: {
    label: 'Skills',
    weight: 20,
    check: (data) => {
      const allSkills = [
        ...(data.skills?.technical || []),
        ...(data.skills?.tools || []),
        ...(data.skills?.soft || []),
        ...(data.skills?.languages || []),
      ]

      if (!allSkills.length) return 0
      if (allSkills.length >= 15) return 100
      if (allSkills.length >= 10) return 85
      if (allSkills.length >= 5) return 60
      return 30
    },
    tips: [
      'Include 10-15 relevant skills',
      'List technical skills and tools',
      'Include industry-specific keywords',
      'Group skills by category',
    ]
  },
  formatting: {
    label: 'ATS Formatting',
    weight: 10,
    check: (data) => {
      let score = 80 // Base score for using our templates

      // Check for common ATS-friendly patterns
      const allText = JSON.stringify(data).toLowerCase()

      // Penalize for potential issues
      if (allText.includes('📝') || allText.includes('💼')) score -= 10 // Emojis
      if (allText.length < 500) score -= 20 // Too short

      return Math.max(0, Math.min(100, score))
    },
    tips: [
      'Avoid using images or graphics',
      'Use standard section headings',
      'Keep formatting simple and clean',
      'Use standard bullet points',
    ]
  },
}

function ATSScoreChecker({ isOpen: externalIsOpen, onClose: externalOnClose }) {
  const { isDark } = useTheme()
  const resumeContext = useResumeBuilder()
  const { shouldShowUpgrade } = useSubscription()
  const [internalIsOpen, setInternalIsOpen] = useState(false)
  const [isImproving, setIsImproving] = useState(false)
  const [improvementStatus, setImprovementStatus] = useState(null)

  // Use external control if provided, otherwise internal
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen
  const setIsOpen = externalOnClose ? (val) => { if (!val) externalOnClose() } : setInternalIsOpen

  // AI Improve function
  const handleAIImprove = async () => {
    if (shouldShowUpgrade('aiAnalysis')) {
      return
    }

    setIsImproving(true)
    setImprovementStatus('Analyzing resume...')

    try {
      const data = {
        personalInfo: resumeContext.personalInfo,
        summary: resumeContext.summary,
        experience: resumeContext.experience,
        education: resumeContext.education,
        skills: resumeContext.skills,
      }

      // Improve Summary if needed
      if (scores.criteria.summary.score < 80) {
        setImprovementStatus('Improving summary...')

        const summaryPrompt = `Improve this professional summary for ATS optimization. Keep it 150-300 characters, include action words and key skills.

Current Summary: ${data.summary || 'No summary provided'}
Job Title: ${data.experience[0]?.title || 'Professional'}
Skills: ${[...data.skills.technical, ...data.skills.tools].slice(0, 10).join(', ')}

Write an improved summary (150-300 chars). Return ONLY the summary text, no explanations.`

        const newSummary = await generateAIResponse(summaryPrompt)
        if (newSummary && newSummary.length > 50) {
          resumeContext.updateSummary(newSummary.trim())
        }
      }

      // Improve Experience bullets if needed
      if (scores.criteria.experience.score < 80 && data.experience.length > 0) {
        setImprovementStatus('Improving experience bullets...')

        for (const exp of data.experience.slice(0, 2)) { // Only first 2 experiences
          const validBullets = exp.bullets?.filter(b => b.trim().length > 10) || []

          if (validBullets.length < 3) {
            const bulletPrompt = `Generate 3-4 impactful resume bullet points for this role:

Job Title: ${exp.title}
Company: ${exp.company}

Requirements:
- Start with action verb (Developed, Led, Implemented)
- Include metrics (%, numbers)
- 20-30 words each
- ATS-friendly keywords

Return ONLY the bullets, one per line, no numbers or bullet symbols.`

            const bulletResponse = await generateAIResponse(bulletPrompt)
            const newBullets = bulletResponse
              .split('\n')
              .map(b => b.replace(/^[-•*\d.)\s]+/, '').trim())
              .filter(b => b.length > 20)
              .slice(0, 4)

            if (newBullets.length > 0) {
              resumeContext.updateExperience(exp.id, 'bullets', newBullets)
            }
          }
        }
      }

      setImprovementStatus('Done! Resume improved.')
      setTimeout(() => setImprovementStatus(null), 2000)

    } catch (error) {
      console.error('AI improvement error:', error)
      setImprovementStatus('Error: ' + error.message)
      setTimeout(() => setImprovementStatus(null), 3000)
    }

    setIsImproving(false)
  }

  // Calculate scores
  const scores = useMemo(() => {
    const data = {
      personalInfo: resumeContext.personalInfo,
      summary: resumeContext.summary,
      experience: resumeContext.experience,
      education: resumeContext.education,
      skills: resumeContext.skills,
      projects: resumeContext.projects,
      certifications: resumeContext.certifications,
    }

    const results = {}
    let totalScore = 0
    let totalWeight = 0

    Object.entries(ATS_CRITERIA).forEach(([key, criteria]) => {
      const score = criteria.check(data)
      results[key] = {
        ...criteria,
        score,
        weightedScore: (score * criteria.weight) / 100,
      }
      totalScore += (score * criteria.weight) / 100
      totalWeight += criteria.weight
    })

    return {
      criteria: results,
      overall: Math.round((totalScore / totalWeight) * 100),
    }
  }, [resumeContext])

  const getScoreColor = (score) => {
    if (score >= 80) return isDark ? 'text-neon-green' : 'text-green-600'
    if (score >= 60) return isDark ? 'text-neon-orange' : 'text-orange-500'
    return isDark ? 'text-red-400' : 'text-red-500'
  }

  const getScoreBgColor = (score) => {
    if (score >= 80) return isDark ? 'bg-neon-green/10' : 'bg-green-50'
    if (score >= 60) return isDark ? 'bg-neon-orange/10' : 'bg-orange-50'
    return isDark ? 'bg-red-400/10' : 'bg-red-50'
  }

  const getScoreLabel = (score) => {
    if (score >= 90) return 'Excellent'
    if (score >= 80) return 'Good'
    if (score >= 60) return 'Fair'
    if (score >= 40) return 'Needs Work'
    return 'Poor'
  }

  return (
    <>
      {/* Trigger Button - only show if not externally controlled */}
      {externalIsOpen === undefined && (
        <button
          onClick={() => setIsOpen(true)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            isDark
              ? 'bg-white/5 text-gray-400 hover:bg-white/10'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <path d="M9 15l2 2 4-4"/>
          </svg>
          ATS Score
          <span className={`px-1.5 py-0.5 rounded text-xs font-bold ${getScoreBgColor(scores.overall)} ${getScoreColor(scores.overall)}`}>
            {scores.overall}%
          </span>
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
              onClick={() => externalOnClose ? externalOnClose() : setInternalIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative w-full max-w-lg max-h-[80vh] overflow-hidden rounded-xl shadow-2xl ${
                isDark ? 'bg-gray-900' : 'bg-white'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between p-4 border-b ${
                isDark ? 'border-white/10' : 'border-gray-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${getScoreBgColor(scores.overall)}`}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={getScoreColor(scores.overall)}>
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                      <polyline points="14 2 14 8 20 8"/>
                      <path d="M9 15l2 2 4-4"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      ATS Compatibility Score
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      How well your resume will parse through ATS systems
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => externalOnClose ? externalOnClose() : setInternalIsOpen(false)}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              {/* Overall Score */}
              <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className={`text-4xl font-bold ${getScoreColor(scores.overall)}`}>
                      {scores.overall}%
                    </span>
                    <span className={`ml-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {getScoreLabel(scores.overall)}
                    </span>
                  </div>
                  {/* AI Improve Button */}
                  {scores.overall < 90 && (
                    <button
                      onClick={handleAIImprove}
                      disabled={isImproving}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isDark
                          ? 'bg-gradient-to-r from-neon-purple to-neon-cyan text-white hover:opacity-90'
                          : 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white hover:opacity-90'
                      } disabled:opacity-50`}
                    >
                      {isImproving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Improving...
                        </>
                      ) : (
                        <>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                          </svg>
                          AI Improve
                        </>
                      )}
                    </button>
                  )}
                </div>
                {/* Improvement Status */}
                {improvementStatus && (
                  <div className={`mb-3 p-2 rounded-lg text-sm ${
                    improvementStatus.includes('Error')
                      ? isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600'
                      : improvementStatus.includes('Done')
                        ? isDark ? 'bg-neon-green/10 text-neon-green' : 'bg-green-50 text-green-600'
                        : isDark ? 'bg-neon-cyan/10 text-neon-cyan' : 'bg-cyan-50 text-cyan-600'
                  }`}>
                    {improvementStatus}
                  </div>
                )}
                {/* Progress bar */}
                <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${scores.overall}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className={`h-full rounded-full ${
                      scores.overall >= 80 ? (isDark ? 'bg-neon-green' : 'bg-green-500') :
                      scores.overall >= 60 ? (isDark ? 'bg-neon-orange' : 'bg-orange-500') :
                      'bg-red-500'
                    }`}
                  />
                </div>
              </div>

              {/* Criteria Breakdown */}
              <div className="p-4 overflow-y-auto max-h-[calc(80vh-200px)]">
                <h4 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Score Breakdown
                </h4>
                <div className="space-y-3">
                  {Object.entries(scores.criteria).map(([key, criteria]) => (
                    <div
                      key={key}
                      className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {criteria.label}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            {criteria.weight}% weight
                          </span>
                          <span className={`text-sm font-bold ${getScoreColor(criteria.score)}`}>
                            {Math.round(criteria.score)}%
                          </span>
                        </div>
                      </div>
                      {/* Mini progress bar */}
                      <div className={`h-1.5 rounded-full overflow-hidden mb-2 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            criteria.score >= 80 ? (isDark ? 'bg-neon-green' : 'bg-green-500') :
                            criteria.score >= 60 ? (isDark ? 'bg-neon-orange' : 'bg-orange-500') :
                            'bg-red-500'
                          }`}
                          style={{ width: `${criteria.score}%` }}
                        />
                      </div>
                      {/* Tips for low scores */}
                      {criteria.score < 80 && (
                        <div className={`text-xs space-y-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {criteria.tips.slice(0, 2).map((tip, i) => (
                            <p key={i} className="flex items-start gap-1.5">
                              <span className={isDark ? 'text-neon-cyan' : 'text-cyan-600'}>•</span>
                              {tip}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* General Tips */}
                <div className={`mt-4 p-3 rounded-lg ${isDark ? 'bg-neon-cyan/5 border border-neon-cyan/20' : 'bg-cyan-50 border border-cyan-100'}`}>
                  <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-neon-cyan' : 'text-cyan-700'}`}>
                    ATS Tips
                  </h4>
                  <ul className={`text-xs space-y-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <li>• Use standard section headings (Experience, Education, Skills)</li>
                    <li>• Include relevant keywords from the job description</li>
                    <li>• Avoid tables, columns, or complex formatting</li>
                    <li>• Use common file formats (PDF, DOCX)</li>
                  </ul>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

export default ATSScoreChecker
