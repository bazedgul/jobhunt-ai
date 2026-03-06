import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { generateAIResponse } from '../lib/ai'

const resumeSections = [
  { id: 'summary', label: 'Professional Summary', icon: '📝', description: 'A compelling overview of your experience' },
  { id: 'experience', label: 'Work Experience', icon: '💼', description: 'Highlight your relevant work history' },
  { id: 'skills', label: 'Technical Skills', icon: '⚡', description: 'Key skills and technologies' },
  { id: 'achievements', label: 'Key Achievements', icon: '🏆', description: 'Quantifiable accomplishments' },
  { id: 'education', label: 'Education', icon: '🎓', description: 'Academic background and certifications' },
  { id: 'projects', label: 'Projects', icon: '🚀', description: 'Notable projects and contributions' },
]

function ResumeBuilderPage({ jobs }) {
  const { isDark } = useTheme()
  const [selectedSection, setSelectedSection] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedContent, setGeneratedContent] = useState({})
  const [userInput, setUserInput] = useState({
    currentRole: '',
    yearsExperience: '',
    targetRole: '',
    keySkills: '',
    achievements: ''
  })
  const [selectedJob, setSelectedJob] = useState(null)

  // Generate section content
  const generateSection = async (sectionId) => {
    setIsGenerating(true)
    setSelectedSection(sectionId)

    try {
      const section = resumeSections.find(s => s.id === sectionId)
      const jobContext = selectedJob
        ? `Target job: ${selectedJob.title} at ${selectedJob.company}. Job description: ${selectedJob.description?.substring(0, 500) || 'Not available'}`
        : 'General job search'

      const prompts = {
        summary: `Write a professional summary (3-4 sentences) for a ${userInput.currentRole || 'professional'} with ${userInput.yearsExperience || 'several'} years of experience, targeting ${userInput.targetRole || 'similar'} roles. Key skills: ${userInput.keySkills || 'various technical skills'}. ${jobContext}. Make it compelling and ATS-friendly.`,

        experience: `Write 3 impactful bullet points for a ${userInput.currentRole || 'professional'} role. Include metrics and achievements. Skills highlighted: ${userInput.keySkills || 'technical skills'}. ${jobContext}. Use action verbs and quantify results where possible.`,

        skills: `Create a well-organized technical skills section for a ${userInput.currentRole || 'professional'}. Skills to include: ${userInput.keySkills || 'various skills'}. ${jobContext}. Group by category (Languages, Frameworks, Tools, etc.) and format for ATS optimization.`,

        achievements: `Write 4 quantifiable achievements for a ${userInput.currentRole || 'professional'}. Achievements context: ${userInput.achievements || 'various accomplishments'}. ${jobContext}. Use the STAR method and include specific metrics.`,

        education: `Write a compelling education section for a ${userInput.currentRole || 'professional'} with ${userInput.yearsExperience || 'several'} years experience. Include relevant coursework, certifications, and any academic achievements. ${jobContext}.`,

        projects: `Write descriptions for 2 notable projects that would be relevant for a ${userInput.currentRole || 'professional'} targeting ${userInput.targetRole || 'similar'} roles. Include technologies used and impact. ${jobContext}.`
      }

      const response = await generateAIResponse(prompts[sectionId])
      setGeneratedContent(prev => ({ ...prev, [sectionId]: response }))
    } catch (error) {
      console.error('Generation error:', error)
      setGeneratedContent(prev => ({
        ...prev,
        [sectionId]: 'Unable to generate content. Please try again.'
      }))
    }
    setIsGenerating(false)
  }

  // Copy to clipboard
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
  }

  // Export all sections
  const exportResume = () => {
    let content = ''
    resumeSections.forEach(section => {
      if (generatedContent[section.id]) {
        content += `\n=== ${section.label.toUpperCase()} ===\n\n`
        content += generatedContent[section.id]
        content += '\n\n'
      }
    })

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `resume-content-${new Date().toISOString().split('T')[0]}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const hasGeneratedContent = Object.keys(generatedContent).length > 0

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            AI Resume Builder
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Generate ATS-optimized resume sections with AI
          </p>
        </div>
        {hasGeneratedContent && (
          <button
            onClick={exportResume}
            className="px-4 py-2 bg-neon-green/10 text-neon-green rounded-lg text-sm font-medium hover:bg-neon-green/20 transition-colors flex items-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Export All
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Input Section */}
        <div className={`lg:col-span-1 rounded-xl border overflow-hidden ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
        }`}>
          <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
            <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Your Details
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
              Help AI generate personalized content
            </p>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Current Role
              </label>
              <input
                type="text"
                value={userInput.currentRole}
                onChange={(e) => setUserInput(prev => ({ ...prev, currentRole: e.target.value }))}
                placeholder="e.g., Full Stack Developer"
                className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                    : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                }`}
              />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Years of Experience
              </label>
              <input
                type="text"
                value={userInput.yearsExperience}
                onChange={(e) => setUserInput(prev => ({ ...prev, yearsExperience: e.target.value }))}
                placeholder="e.g., 5"
                className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                    : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                }`}
              />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Target Role
              </label>
              <input
                type="text"
                value={userInput.targetRole}
                onChange={(e) => setUserInput(prev => ({ ...prev, targetRole: e.target.value }))}
                placeholder="e.g., Senior Engineer"
                className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                    : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                }`}
              />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Key Skills
              </label>
              <textarea
                value={userInput.keySkills}
                onChange={(e) => setUserInput(prev => ({ ...prev, keySkills: e.target.value }))}
                placeholder="React, Node.js, TypeScript, AWS..."
                rows={2}
                className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors resize-none ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                    : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                }`}
              />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Key Achievements
              </label>
              <textarea
                value={userInput.achievements}
                onChange={(e) => setUserInput(prev => ({ ...prev, achievements: e.target.value }))}
                placeholder="Reduced load time by 40%, Led team of 5..."
                rows={2}
                className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors resize-none ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                    : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                }`}
              />
            </div>

            {/* Target Job Selection */}
            {jobs.length > 0 && (
              <div>
                <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Tailor for Job (Optional)
                </label>
                <select
                  value={selectedJob?.id || ''}
                  onChange={(e) => setSelectedJob(jobs.find(j => j.id === e.target.value) || null)}
                  className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white'
                      : 'bg-gray-50 border-black/10 text-gray-900'
                  }`}
                >
                  <option value="">General (no specific job)</option>
                  {jobs.slice(0, 20).map(job => (
                    <option key={job.id} value={job.id}>
                      {job.title} at {job.company}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Sections */}
        <div className="lg:col-span-2 space-y-4">
          <div className={`rounded-xl border overflow-hidden ${
            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
          }`}>
            <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
              <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Resume Sections
              </h2>
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                Click to generate AI-powered content for each section
              </p>
            </div>
            <div className="p-4 grid sm:grid-cols-2 gap-3">
              {resumeSections.map((section) => (
                <motion.button
                  key={section.id}
                  onClick={() => generateSection(section.id)}
                  disabled={isGenerating && selectedSection === section.id}
                  className={`p-4 rounded-lg text-left transition-all border ${
                    generatedContent[section.id]
                      ? isDark
                        ? 'bg-neon-green/5 border-neon-green/20 hover:border-neon-green/40'
                        : 'bg-green-50 border-green-200 hover:border-green-300'
                      : isDark
                        ? 'bg-white/[0.02] border-white/5 hover:border-white/10'
                        : 'bg-gray-50 border-black/5 hover:border-black/10'
                  }`}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">{section.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {section.label}
                        </span>
                        {generatedContent[section.id] && (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-neon-green">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                            <polyline points="22 4 12 14.01 9 11.01"/>
                          </svg>
                        )}
                      </div>
                      <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        {section.description}
                      </p>
                      {isGenerating && selectedSection === section.id && (
                        <div className="flex items-center gap-2 mt-2">
                          <div className="w-3 h-3 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
                          <span className="text-xs text-neon-cyan">Generating...</span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Generated Content */}
          <AnimatePresence mode="popLayout">
            {Object.entries(generatedContent).map(([sectionId, content]) => {
              const section = resumeSections.find(s => s.id === sectionId)
              return (
                <motion.div
                  key={sectionId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`rounded-xl border overflow-hidden ${
                    isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
                  }`}
                >
                  <div className={`p-4 border-b flex items-center justify-between ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                    <div className="flex items-center gap-2">
                      <span>{section?.icon}</span>
                      <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {section?.label}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(content)}
                        className={`p-1.5 rounded-md transition-colors ${
                          isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                        }`}
                        title="Copy to clipboard"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2"/>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                      </button>
                      <button
                        onClick={() => generateSection(sectionId)}
                        disabled={isGenerating}
                        className={`p-1.5 rounded-md transition-colors ${
                          isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                        }`}
                        title="Regenerate"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
                          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className={`text-sm leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {content}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>

          {/* Tips */}
          {!hasGeneratedContent && (
            <div className={`rounded-xl p-4 border ${
              isDark ? 'bg-neon-cyan/5 border-neon-cyan/20' : 'bg-cyan-50 border-cyan-200'
            }`}>
              <h3 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Tips for Best Results
              </h3>
              <ul className={`text-xs space-y-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                <li>• Fill in your details above for personalized content</li>
                <li>• Select a target job to tailor content for specific roles</li>
                <li>• Regenerate sections if you want different versions</li>
                <li>• Copy sections individually or export all at once</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ResumeBuilderPage
