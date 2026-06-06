import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'

function ProgressIndicator({ compact = false }) {
  const { isDark } = useTheme()
  const {
    personalInfo,
    summary,
    experience,
    education,
    skills,
    projects,
    certifications,
    getCompletionPercentage,
  } = useResumeBuilder()

  const percentage = useMemo(() => getCompletionPercentage(), [
    personalInfo,
    summary,
    experience,
    education,
    skills,
    projects,
    certifications,
  ])

  // Section completion status
  const sections = useMemo(() => {
    const allSkillsCount = Object.values(skills).flat().length

    return [
      {
        name: 'Contact',
        complete: !!(personalInfo.fullName && personalInfo.email),
        icon: (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        ),
      },
      {
        name: 'Summary',
        complete: summary && summary.length >= 50,
        icon: (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
        ),
      },
      {
        name: 'Experience',
        complete: experience.some(e => e.title && e.bullets.some(b => b.trim())),
        icon: (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="7" width="20" height="14" rx="2"/>
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
          </svg>
        ),
      },
      {
        name: 'Education',
        complete: education.some(e => e.school && e.degree),
        icon: (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c3 3 9 3 12 0v-5"/>
          </svg>
        ),
      },
      {
        name: 'Skills',
        complete: allSkillsCount >= 5,
        icon: (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
        ),
      },
    ]
  }, [personalInfo, summary, experience, education, skills])

  const completedCount = sections.filter(s => s.complete).length
  const totalSections = sections.length

  const getProgressColor = () => {
    if (percentage >= 80) return isDark ? 'bg-neon-green' : 'bg-green-500'
    if (percentage >= 50) return isDark ? 'bg-neon-orange' : 'bg-orange-500'
    return isDark ? 'bg-neon-cyan' : 'bg-cyan-500'
  }

  const getTextColor = () => {
    if (percentage >= 80) return isDark ? 'text-neon-green' : 'text-green-600'
    if (percentage >= 50) return isDark ? 'text-neon-orange' : 'text-orange-600'
    return isDark ? 'text-neon-cyan' : 'text-cyan-600'
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {/* Circular progress */}
        <div className="relative w-10 h-10">
          <svg className="w-10 h-10 transform -rotate-90">
            <circle
              cx="20"
              cy="20"
              r="16"
              stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}
              strokeWidth="3"
              fill="none"
            />
            <motion.circle
              cx="20"
              cy="20"
              r="16"
              stroke={
                percentage >= 80 ? (isDark ? '#22c55e' : '#22c55e') :
                percentage >= 50 ? (isDark ? '#f97316' : '#f97316') :
                (isDark ? '#0ea5e9' : '#0ea5e9')
              }
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
              initial={{ strokeDasharray: '0 100' }}
              animate={{ strokeDasharray: `${percentage} 100` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </svg>
          <span className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${getTextColor()}`}>
            {percentage}%
          </span>
        </div>
        <div>
          <p className={`text-xs font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Resume Progress
          </p>
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            {completedCount}/{totalSections} sections
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h4 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Resume Completion
        </h4>
        <span className={`text-lg font-bold ${getTextColor()}`}>
          {percentage}%
        </span>
      </div>

      {/* Progress bar */}
      <div className={`h-2 rounded-full overflow-hidden mb-4 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className={`h-full rounded-full ${getProgressColor()}`}
        />
      </div>

      {/* Section checklist */}
      <div className="space-y-2">
        {sections.map((section) => (
          <div key={section.name} className="flex items-center gap-2">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
              section.complete
                ? isDark
                  ? 'bg-neon-green/20 text-neon-green'
                  : 'bg-green-100 text-green-600'
                : isDark
                  ? 'bg-white/10 text-gray-500'
                  : 'bg-gray-100 text-gray-400'
            }`}>
              {section.complete ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              ) : (
                section.icon
              )}
            </div>
            <span className={`text-xs ${
              section.complete
                ? isDark
                  ? 'text-gray-300'
                  : 'text-gray-700'
                : isDark
                  ? 'text-gray-500'
                  : 'text-gray-400'
            }`}>
              {section.name}
            </span>
          </div>
        ))}
      </div>

      {/* Tips */}
      {percentage < 80 && (
        <div className={`mt-4 pt-4 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {percentage < 50
              ? 'Add more details to improve your resume completeness.'
              : 'Almost there! Complete the remaining sections for a stronger resume.'}
          </p>
        </div>
      )}
    </div>
  )
}

export default ProgressIndicator
