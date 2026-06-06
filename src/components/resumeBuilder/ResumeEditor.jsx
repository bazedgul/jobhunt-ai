import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'
import { SECTION_CONFIG } from '../../lib/resumeBuilder/templates'
import {
  PersonalInfoSection,
  SummarySection,
  ExperienceSection,
  EducationSection,
  SkillsSection,
  ProjectsSection,
  CertificationsSection,
} from './sections'

const SECTION_COMPONENTS = {
  personalInfo: PersonalInfoSection,
  summary: SummarySection,
  experience: ExperienceSection,
  education: EducationSection,
  skills: SkillsSection,
  projects: ProjectsSection,
  certifications: CertificationsSection,
}

const SECTION_ICONS = {
  personalInfo: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  summary: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  ),
  experience: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  education: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
      <path d="M6 12v5c3 3 9 3 12 0v-5"/>
    </svg>
  ),
  skills: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  projects: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  certifications: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="7"/>
      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>
    </svg>
  ),
}

function ResumeEditor({ onShowUpgrade }) {
  const { isDark } = useTheme()
  const { activeSection, setActiveSection, experience, education, skills, projects, certifications } = useResumeBuilder()
  const [expandedSections, setExpandedSections] = useState(['personalInfo'])

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => {
      if (prev.includes(sectionId)) {
        return prev.filter(s => s !== sectionId)
      }
      return [...prev, sectionId]
    })
    setActiveSection(sectionId)
  }

  // Get section counts for badges
  const getSectionCount = (sectionId) => {
    switch (sectionId) {
      case 'experience':
        return experience.length
      case 'education':
        return education.length
      case 'projects':
        return projects.length
      case 'certifications':
        return certifications.length
      case 'skills':
        const totalSkills = Object.values(skills).flat().length
        return totalSkills > 0 ? totalSkills : null
      default:
        return null
    }
  }

  const sections = Object.keys(SECTION_CONFIG)

  return (
    <div className={`h-full overflow-y-auto ${isDark ? 'scrollbar-dark' : 'scrollbar-light'}`}>
      <div className="p-4 space-y-2">
        {sections.map((sectionId) => {
          const config = SECTION_CONFIG[sectionId]
          const SectionComponent = SECTION_COMPONENTS[sectionId]
          const isExpanded = expandedSections.includes(sectionId)
          const count = getSectionCount(sectionId)

          return (
            <div
              key={sectionId}
              className={`rounded-lg border overflow-hidden transition-colors ${
                isDark
                  ? 'bg-white/[0.02] border-white/5'
                  : 'bg-white border-gray-200 shadow-sm'
              }`}
            >
              {/* Section Header */}
              <button
                onClick={() => toggleSection(sectionId)}
                className={`w-full flex items-center justify-between p-3 transition-colors ${
                  isDark
                    ? 'hover:bg-white/5'
                    : 'hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                    {SECTION_ICONS[sectionId]}
                  </span>
                  <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {config.label}
                  </span>
                  {config.required && (
                    <span className="text-red-400 text-xs">*</span>
                  )}
                  {count !== null && count > 0 && (
                    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                      isDark ? 'bg-neon-cyan/10 text-neon-cyan' : 'bg-cyan-50 text-cyan-600'
                    }`}>
                      {count}
                    </span>
                  )}
                </div>
                <motion.svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={isDark ? 'text-gray-500' : 'text-gray-400'}
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <polyline points="6 9 12 15 18 9"/>
                </motion.svg>
              </button>

              {/* Section Content */}
              <AnimatePresence initial={false}>
                {isExpanded && SectionComponent && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className={`p-4 border-t ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
                      <SectionComponent onShowUpgrade={onShowUpgrade} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>

      {/* Tips */}
      <div className="p-4 pt-0">
        <div className={`p-4 rounded-lg ${
          isDark ? 'bg-neon-cyan/5 border border-neon-cyan/20' : 'bg-cyan-50 border border-cyan-100'
        }`}>
          <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Resume Tips
          </h4>
          <ul className={`text-xs space-y-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            <li>• Keep your resume to 1-2 pages maximum</li>
            <li>• Use action verbs and quantify achievements</li>
            <li>• Tailor content to each job application</li>
            <li>• Use AI Generate buttons for quick content</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default ResumeEditor
