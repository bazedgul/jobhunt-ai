import { useState } from 'react'
import { useResumeBuilder } from '../../../context/ResumeBuilderContext'
import { useTheme } from '../../../context/ThemeContext'
import { generateAIResponse } from '../../../lib/ai'
import { useSubscription } from '../../../hooks/useSubscription'

function ProjectsSection({ onShowUpgrade }) {
  const { isDark } = useTheme()
  const { projects, addProject, updateProject, removeProject } = useResumeBuilder()
  const { shouldShowUpgrade } = useSubscription()
  const [generatingFor, setGeneratingFor] = useState(null)
  const [techInput, setTechInput] = useState({})

  const inputClass = `w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
    isDark
      ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-neon-cyan/50'
      : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400 focus:border-cyan-500'
  } focus:outline-none`

  const labelClass = `block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`

  const addTechnology = (projectId, tech) => {
    const project = projects.find(p => p.id === projectId)
    if (project && tech && !project.technologies.includes(tech)) {
      updateProject(projectId, 'technologies', [...project.technologies, tech])
    }
    setTechInput(prev => ({ ...prev, [projectId]: '' }))
  }

  const removeTechnology = (projectId, index) => {
    const project = projects.find(p => p.id === projectId)
    if (project) {
      const newTech = project.technologies.filter((_, i) => i !== index)
      updateProject(projectId, 'technologies', newTech)
    }
  }

  const handleTechKeyDown = (projectId, e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const value = techInput[projectId]?.trim()
      if (value) {
        addTechnology(projectId, value)
      }
    }
  }

  const addBullet = (projectId) => {
    const project = projects.find(p => p.id === projectId)
    if (project) {
      updateProject(projectId, 'bullets', [...(project.bullets || []), ''])
    }
  }

  const updateBullet = (projectId, index, value) => {
    const project = projects.find(p => p.id === projectId)
    if (project) {
      const newBullets = [...(project.bullets || [])]
      newBullets[index] = value
      updateProject(projectId, 'bullets', newBullets)
    }
  }

  const removeBullet = (projectId, index) => {
    const project = projects.find(p => p.id === projectId)
    if (project && project.bullets?.length > 1) {
      const newBullets = project.bullets.filter((_, i) => i !== index)
      updateProject(projectId, 'bullets', newBullets)
    }
  }

  const generateDescription = async (projectId) => {
    if (shouldShowUpgrade('aiAnalysis')) {
      onShowUpgrade?.()
      return
    }

    const project = projects.find(p => p.id === projectId)
    if (!project || !project.name) return

    setGeneratingFor(projectId)
    try {
      const techContext = project.technologies?.length > 0
        ? `Technologies used: ${project.technologies.join(', ')}.`
        : ''

      const prompt = `Write 2-3 impactful bullet points for a resume project called "${project.name}".
${techContext}

Requirements for EACH bullet:
- Start with action verb
- Include specific technologies used
- End with measurable impact or result
- Length: 20-25 words (1.5 lines max)

Example: "Built a real-time dashboard using React and WebSockets, enabling 500+ users to track metrics with sub-second latency."

Format as plain bullet points without numbers, one per line.`

      const response = await generateAIResponse(prompt)
      const bullets = response
        .split('\n')
        .map(line => line.replace(/^[-•*]\s*/, '').trim())
        .filter(line => line.length > 0)
        .slice(0, 4)

      if (bullets.length > 0) {
        updateProject(projectId, 'bullets', bullets)
      }
    } catch (error) {
      console.error('Error generating description:', error)
    }
    setGeneratingFor(null)
  }

  return (
    <div className="space-y-4">
      {projects.length === 0 ? (
        <div className={`text-center py-6 rounded-lg border-2 border-dashed ${
          isDark ? 'border-white/10 text-gray-500' : 'border-gray-200 text-gray-400'
        }`}>
          <p className="text-sm mb-2">No projects added yet</p>
          <button
            onClick={addProject}
            className={`text-xs font-medium ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}
          >
            + Add your first project
          </button>
        </div>
      ) : (
        projects.map((project, projectIndex) => (
          <div
            key={project.id}
            className={`p-4 rounded-lg border ${
              isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
            }`}
          >
            {/* Header with delete button */}
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Project {projectIndex + 1}
              </span>
              <button
                onClick={() => removeProject(project.id)}
                className={`p-1 rounded transition-colors ${
                  isDark ? 'hover:bg-white/10 text-gray-500 hover:text-red-400' : 'hover:bg-gray-100 text-gray-400 hover:text-red-500'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </div>

            {/* Project Name and Link */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className={labelClass}>Project Name *</label>
                <input
                  type="text"
                  value={project.name}
                  onChange={(e) => updateProject(project.id, 'name', e.target.value)}
                  placeholder="E-commerce Platform"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Link (Optional)</label>
                <input
                  type="url"
                  value={project.link || ''}
                  onChange={(e) => updateProject(project.id, 'link', e.target.value)}
                  placeholder="github.com/user/project"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Technologies */}
            <div className="mb-3">
              <label className={labelClass}>Technologies Used</label>
              {project.technologies?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {project.technologies.map((tech, index) => (
                    <span
                      key={index}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
                        isDark
                          ? 'bg-neon-cyan/10 text-neon-cyan'
                          : 'bg-cyan-50 text-cyan-700'
                      }`}
                    >
                      {tech}
                      <button
                        onClick={() => removeTechnology(project.id, index)}
                        className="p-0.5 rounded hover:bg-black/10"
                      >
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                        </svg>
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <input
                type="text"
                value={techInput[project.id] || ''}
                onChange={(e) => setTechInput(prev => ({ ...prev, [project.id]: e.target.value }))}
                onKeyDown={(e) => handleTechKeyDown(project.id, e)}
                placeholder="React, Node.js, PostgreSQL..."
                className={inputClass}
              />
            </div>

            {/* Description / Bullets */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={labelClass}>Description</label>
                <button
                  onClick={() => generateDescription(project.id)}
                  disabled={generatingFor === project.id || !project.name}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium transition-colors ${
                    isDark
                      ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                      : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
                  } disabled:opacity-50`}
                >
                  {generatingFor === project.id ? (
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

              {(!project.bullets || project.bullets.length === 0) ? (
                <textarea
                  value={project.description || ''}
                  onChange={(e) => updateProject(project.id, 'description', e.target.value)}
                  placeholder="Describe what you built and the impact it had..."
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
              ) : (
                <div className="space-y-2">
                  {project.bullets.map((bullet, bulletIndex) => (
                    <div key={bulletIndex} className="flex items-start gap-2">
                      <span className={`mt-2.5 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>•</span>
                      <textarea
                        value={bullet}
                        onChange={(e) => updateBullet(project.id, bulletIndex, e.target.value)}
                        placeholder="Describe a feature or achievement..."
                        rows={2}
                        className={`${inputClass} flex-1 resize-none`}
                      />
                      {project.bullets.length > 1 && (
                        <button
                          onClick={() => removeBullet(project.id, bulletIndex)}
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
                  <button
                    onClick={() => addBullet(project.id)}
                    className={`text-xs font-medium ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}
                  >
                    + Add bullet point
                  </button>
                </div>
              )}
            </div>
          </div>
        ))
      )}

      {/* Add Project Button */}
      {projects.length > 0 && (
        <button
          onClick={addProject}
          className={`w-full py-2.5 rounded-lg border-2 border-dashed text-sm font-medium transition-colors ${
            isDark
              ? 'border-white/10 text-gray-400 hover:border-neon-cyan/30 hover:text-neon-cyan'
              : 'border-gray-200 text-gray-500 hover:border-cyan-300 hover:text-cyan-600'
          }`}
        >
          + Add Another Project
        </button>
      )}
    </div>
  )
}

export default ProjectsSection
