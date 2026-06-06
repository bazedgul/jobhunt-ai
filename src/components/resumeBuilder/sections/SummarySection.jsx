import { useState } from 'react'
import { useResumeBuilder } from '../../../context/ResumeBuilderContext'
import { useTheme } from '../../../context/ThemeContext'
import { generateAIResponse } from '../../../lib/ai'
import { useSubscription } from '../../../hooks/useSubscription'

function SummarySection({ onShowUpgrade }) {
  const { isDark } = useTheme()
  const { summary, updateSummary, personalInfo, experience } = useResumeBuilder()
  const { shouldShowUpgrade } = useSubscription()
  const [isGenerating, setIsGenerating] = useState(false)

  const generateSummary = async () => {
    if (shouldShowUpgrade('aiAnalysis')) {
      onShowUpgrade?.()
      return
    }

    setIsGenerating(true)
    try {
      const context = []
      if (personalInfo.headline) context.push(`Role: ${personalInfo.headline}`)
      if (experience.length > 0) {
        const recentRoles = experience.slice(0, 2).map(e => `${e.title} at ${e.company}`).join(', ')
        context.push(`Recent experience: ${recentRoles}`)
      }

      const prompt = `Write a compelling professional summary (3-4 sentences) for a resume.
${context.length > 0 ? context.join('. ') + '.' : ''}
Make it impactful, highlighting key strengths and value proposition. Use first person or no pronouns. Be concise and ATS-friendly.`

      const response = await generateAIResponse(prompt)
      updateSummary(response)
    } catch (error) {
      console.error('Error generating summary:', error)
    }
    setIsGenerating(false)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Professional Summary
        </label>
        <button
          onClick={generateSummary}
          disabled={isGenerating}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
            isDark
              ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
              : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
          } disabled:opacity-50`}
        >
          {isGenerating ? (
            <>
              <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
              AI Generate
            </>
          )}
        </button>
      </div>
      <textarea
        value={summary}
        onChange={(e) => updateSummary(e.target.value)}
        placeholder="Write a brief professional summary highlighting your experience, skills, and career goals..."
        rows={5}
        className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors resize-none ${
          isDark
            ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-neon-cyan/50'
            : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400 focus:border-cyan-500'
        } focus:outline-none`}
      />
      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
        {summary.length}/500 characters recommended
      </p>
    </div>
  )
}

export default SummarySection
