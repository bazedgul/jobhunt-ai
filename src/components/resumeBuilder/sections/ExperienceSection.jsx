import { useState } from 'react'
import { useResumeBuilder } from '../../../context/ResumeBuilderContext'
import { useTheme } from '../../../context/ThemeContext'
import { generateAIResponse } from '../../../lib/ai'
import { useSubscription } from '../../../hooks/useSubscription'
import DateRangePicker from '../DateRangePicker'
import AIBulletWriter from '../AIBulletWriter'

function ExperienceSection({ onShowUpgrade }) {
  const { isDark } = useTheme()
  const { experience, addExperience, updateExperience, removeExperience } = useResumeBuilder()
  const { shouldShowUpgrade } = useSubscription()
  const [generatingFor, setGeneratingFor] = useState(null)

  const inputClass = `w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
    isDark
      ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-neon-cyan/50'
      : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400 focus:border-cyan-500'
  } focus:outline-none`

  const labelClass = `block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`

  const addBullet = (expId) => {
    const exp = experience.find(e => e.id === expId)
    if (exp) {
      updateExperience(expId, 'bullets', [...exp.bullets, ''])
    }
  }

  const updateBullet = (expId, index, value) => {
    const exp = experience.find(e => e.id === expId)
    if (exp) {
      const newBullets = [...exp.bullets]
      newBullets[index] = value
      updateExperience(expId, 'bullets', newBullets)
    }
  }

  const removeBullet = (expId, index) => {
    const exp = experience.find(e => e.id === expId)
    if (exp && exp.bullets.length > 1) {
      const newBullets = exp.bullets.filter((_, i) => i !== index)
      updateExperience(expId, 'bullets', newBullets)
    }
  }

  const insertBullets = (expId, bullets) => {
    const exp = experience.find(e => e.id === expId)
    if (exp) {
      // Filter out empty existing bullets and add new ones
      const existingNonEmpty = exp.bullets.filter(b => b.trim())
      updateExperience(expId, 'bullets', [...existingNonEmpty, ...bullets])
    }
  }

  const generateBullets = async (expId) => {
    if (shouldShowUpgrade('aiAnalysis')) {
      onShowUpgrade?.()
      return
    }

    const exp = experience.find(e => e.id === expId)
    if (!exp || !exp.title) return

    setGeneratingFor(expId)
    try {
      const prompt = `Write 4 impactful resume bullet points for a ${exp.title}${exp.company ? ` at ${exp.company}` : ''} role.

Requirements for EACH bullet:
- Start with action verb (Developed, Implemented, Led, Designed, Optimized)
- Include specific technologies/tools used
- End with measurable result (% improvement, user count, time saved)
- Length: 20-30 words (1.5 lines max)

Example: "Developed and deployed microservices architecture using Node.js and Docker, reducing API response time by 60% and supporting 100K+ daily requests."

Format as plain bullet points without numbers, one per line.`

      const response = await generateAIResponse(prompt)
      const bullets = response
        .split('\n')
        .map(line => line.replace(/^[-•*]\s*/, '').trim())
        .filter(line => line.length > 0)
        .slice(0, 5)

      if (bullets.length > 0) {
        updateExperience(expId, 'bullets', bullets)
      }
    } catch (error) {
      console.error('Error generating bullets:', error)
    }
    setGeneratingFor(null)
  }

  return (
    <div className="space-y-4">
      {/* AI Bullet Writer - Quick Access */}
      <div className={`p-3 rounded-lg ${isDark ? 'bg-neon-purple/5 border border-neon-purple/20' : 'bg-purple-50 border border-purple-100'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-xs font-medium ${isDark ? 'text-neon-purple' : 'text-purple-700'}`}>
              Need help writing bullet points?
            </p>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
              Use AI to generate impactful achievements
            </p>
          </div>
          <AIBulletWriter
            onInsert={(bullets) => {
              // If there's at least one experience, add to the first one
              if (experience.length > 0) {
                insertBullets(experience[0].id, bullets)
              }
            }}
            onShowUpgrade={onShowUpgrade}
          />
        </div>
      </div>

      {experience.length === 0 ? (
        <div className={`text-center py-6 rounded-lg border-2 border-dashed ${
          isDark ? 'border-white/10 text-gray-500' : 'border-gray-200 text-gray-400'
        }`}>
          <p className="text-sm mb-2">No work experience added yet</p>
          <button
            onClick={addExperience}
            className={`text-xs font-medium ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}
          >
            + Add your first experience
          </button>
        </div>
      ) : (
        experience.map((exp, expIndex) => (
          <div
            key={exp.id}
            className={`p-4 rounded-lg border ${
              isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
            }`}
          >
            {/* Header with delete button */}
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Experience {expIndex + 1}
              </span>
              <button
                onClick={() => removeExperience(exp.id)}
                className={`p-1 rounded transition-colors ${
                  isDark ? 'hover:bg-white/10 text-gray-500 hover:text-red-400' : 'hover:bg-gray-100 text-gray-400 hover:text-red-500'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </div>

            {/* Job Title and Company */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className={labelClass}>Job Title *</label>
                <input
                  type="text"
                  value={exp.title}
                  onChange={(e) => updateExperience(exp.id, 'title', e.target.value)}
                  placeholder="Software Engineer"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Company *</label>
                <input
                  type="text"
                  value={exp.company}
                  onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                  placeholder="Google"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Location */}
            <div className="mb-3">
              <label className={labelClass}>Location</label>
              <input
                type="text"
                value={exp.location || ''}
                onChange={(e) => updateExperience(exp.id, 'location', e.target.value)}
                placeholder="San Francisco, CA"
                className={inputClass}
              />
            </div>

            {/* Dates - Using DateRangePicker */}
            <div className="mb-3">
              <DateRangePicker
                startDate={exp.startDate}
                endDate={exp.endDate}
                current={exp.current}
                onStartDateChange={(date) => updateExperience(exp.id, 'startDate', date)}
                onEndDateChange={(date) => updateExperience(exp.id, 'endDate', date)}
                onCurrentChange={(isCurrent) => updateExperience(exp.id, 'current', isCurrent)}
              />
            </div>

            {/* Bullet Points */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={labelClass}>Achievements & Responsibilities</label>
                <button
                  onClick={() => generateBullets(exp.id)}
                  disabled={generatingFor === exp.id || !exp.title}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium transition-colors ${
                    isDark
                      ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                      : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
                  } disabled:opacity-50`}
                >
                  {generatingFor === exp.id ? (
                    <>
                      <div className="w-2.5 h-2.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                      </svg>
                      AI Generate
                    </>
                  )}
                </button>
              </div>
              <div className="space-y-2">
                {exp.bullets.map((bullet, bulletIndex) => (
                  <div key={bulletIndex} className="flex items-start gap-2">
                    <span className={`mt-2.5 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>•</span>
                    <textarea
                      value={bullet}
                      onChange={(e) => updateBullet(exp.id, bulletIndex, e.target.value)}
                      placeholder="Describe an achievement or responsibility..."
                      rows={2}
                      className={`${inputClass} flex-1 resize-none`}
                    />
                    {exp.bullets.length > 1 && (
                      <button
                        onClick={() => removeBullet(exp.id, bulletIndex)}
                        className={`mt-2 p-1 rounded transition-colors ${
                          isDark ? 'hover:bg-white/10 text-gray-500' : 'hover:bg-gray-100 text-gray-400'
                        }`}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                onClick={() => addBullet(exp.id)}
                className={`mt-2 text-xs font-medium ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}
              >
                + Add bullet point
              </button>
            </div>
          </div>
        ))
      )}

      {/* Add Experience Button */}
      {experience.length > 0 && (
        <button
          onClick={addExperience}
          className={`w-full py-2.5 rounded-lg border-2 border-dashed text-sm font-medium transition-colors ${
            isDark
              ? 'border-white/10 text-gray-400 hover:border-neon-cyan/30 hover:text-neon-cyan'
              : 'border-gray-200 text-gray-500 hover:border-cyan-300 hover:text-cyan-600'
          }`}
        >
          + Add Another Experience
        </button>
      )}
    </div>
  )
}

export default ExperienceSection
