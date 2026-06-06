import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useUserProfile } from '../../context/UserProfileContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'
import { useSubscription } from '../../hooks/useSubscription'
import { generateAIResponse } from '../../lib/gemini'

function AIResumeGenerator({ isOpen, onClose, jobs = [] }) {
  const { isDark } = useTheme()
  const { profile } = useUserProfile()
  const {
    setPersonalInfo,
    setSummary,
    setExperience,
    setEducation,
    setSkills,
    setProjects,
    setCertifications,
    personalInfo,
  } = useResumeBuilder()
  const { canUseFeature } = useSubscription()

  const [mode, setMode] = useState('job') // 'job' or 'description'
  const [selectedJobId, setSelectedJobId] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState({ step: '', percent: 0 })
  const [generatedContent, setGeneratedContent] = useState(null)
  const [selectedSections, setSelectedSections] = useState({
    summary: true,
    experience: true,
    skills: true,
    projects: true,
  })

  // Get selected job data
  const selectedJob = jobs.find(j => j.id === selectedJobId)

  // Generate AI Resume
  const handleGenerate = async () => {
    if (!canUseFeature('aiAnalysis')) return

    const jd = mode === 'job' && selectedJob
      ? `${selectedJob.title} at ${selectedJob.company}\n\n${selectedJob.description || ''}\n\nRequired Skills: ${selectedJob.skills?.join(', ') || ''}`
      : jobDescription

    if (!jd.trim()) return

    setGenerating(true)
    setGeneratedContent(null)

    try {
      // Step 1: Analyze job description
      setProgress({ step: 'Analyzing job requirements...', percent: 10 })

      const analysisPrompt = `Analyze this job description and extract:
1. Key required skills (technical and soft)
2. Required experience level
3. Main responsibilities
4. Important keywords for ATS

Job Description:
${jd}

Target Role: ${targetRole || (selectedJob?.title || 'Software Developer')}

Return as JSON: { skills: [], experienceLevel: "", responsibilities: [], keywords: [] }`

      const analysisResult = await generateAIResponse(analysisPrompt)
      let analysis = {}
      try {
        const jsonMatch = analysisResult.match(/\{[\s\S]*\}/)
        if (jsonMatch) analysis = JSON.parse(jsonMatch[0])
      } catch (e) {
        analysis = { skills: [], responsibilities: [], keywords: [] }
      }

      // Step 2: Generate optimized summary
      setProgress({ step: 'Crafting professional summary...', percent: 30 })

      const existingBackground = profile.parsed_summary || profile.headline || ''
      const summaryPrompt = `Write a compelling 2-3 sentence professional summary for someone applying to this role:

Target Role: ${targetRole || selectedJob?.title || 'Software Developer'}
Job Keywords: ${analysis.keywords?.join(', ') || ''}
Required Skills: ${analysis.skills?.slice(0, 10).join(', ') || ''}
${existingBackground ? `Candidate Background: ${existingBackground}` : ''}

The summary should:
- Start with years of experience or expertise area
- Highlight relevant skills from the job
- Show value proposition
- Be ATS-friendly with relevant keywords

Return ONLY the summary text, no quotes or labels.`

      const generatedSummary = await generateAIResponse(summaryPrompt)

      // Step 3: Generate/enhance experience bullets
      setProgress({ step: 'Optimizing experience bullets...', percent: 50 })

      const existingExp = profile.parsed_experience || []
      let enhancedExperience = []

      if (existingExp.length > 0) {
        // Enhance existing experience
        const expPrompt = `Enhance these work experiences to match this job:

Target Role: ${targetRole || selectedJob?.title}
Key Skills Needed: ${analysis.skills?.slice(0, 8).join(', ')}
Keywords: ${analysis.keywords?.slice(0, 5).join(', ')}

Existing Experience:
${existingExp.map(e => `${e.title || e.position} at ${e.company}: ${(e.bullets || e.description || []).join('; ')}`).join('\n')}

For each position, write 3-4 impactful bullet points that:
- Start with strong action verb (Developed, Led, Implemented, Designed)
- Include specific technologies/tools used
- End with measurable result (% improvement, user count, revenue impact)
- Length: 20-30 words each (1.5 lines max)

Return as JSON array: [{ company, title, bullets: [] }, ...]`

        const expResult = await generateAIResponse(expPrompt)
        try {
          const jsonMatch = expResult.match(/\[[\s\S]*\]/)
          if (jsonMatch) enhancedExperience = JSON.parse(jsonMatch[0])
        } catch (e) {
          enhancedExperience = []
        }
      } else {
        // Generate sample experience based on role
        const sampleExpPrompt = `Create 2 realistic work experience entries for someone applying to:

Target Role: ${targetRole || selectedJob?.title || 'Software Developer'}
Key Skills: ${analysis.skills?.slice(0, 8).join(', ')}

Generate professional experiences that would qualify someone for this role. Each entry should have:
- A realistic company name (use generic names like "Tech Solutions Inc")
- Job title progression
- 3-4 impactful bullet points (20-30 words each)

Each bullet should: start with action verb, include technologies, end with measurable result.

Return as JSON array: [{ company, title, startDate: "2022", endDate: "Present", bullets: [] }, ...]`

        const expResult = await generateAIResponse(sampleExpPrompt)
        try {
          const jsonMatch = expResult.match(/\[[\s\S]*\]/)
          if (jsonMatch) enhancedExperience = JSON.parse(jsonMatch[0])
        } catch (e) {
          enhancedExperience = []
        }
      }

      // Step 4: Generate skills section
      setProgress({ step: 'Matching skills to job...', percent: 70 })

      const existingSkills = profile.parsed_skills || profile.all_skills || []
      const skillsPrompt = `Create a categorized skills section for this job application:

Target Role: ${targetRole || selectedJob?.title}
Job Required Skills: ${analysis.skills?.join(', ')}
Candidate's Existing Skills: ${existingSkills.map(s => typeof s === 'string' ? s : s.name).join(', ')}

Create 4 categories of skills that match the job:
1. Technical Skills (programming languages, frameworks, tools)
2. Tools & Technologies (software, platforms)
3. Soft Skills (relevant to the role)
4. Other relevant skills

Prioritize skills that appear in both job requirements AND candidate's existing skills.
Add relevant skills the candidate should highlight even if not explicitly listed.

Return as JSON: { technical: [], tools: [], soft: [], other: [] }`

      const skillsResult = await generateAIResponse(skillsPrompt)
      let categorizedSkills = { technical: [], tools: [], soft: [], other: [] }
      try {
        const jsonMatch = skillsResult.match(/\{[\s\S]*\}/)
        if (jsonMatch) categorizedSkills = JSON.parse(jsonMatch[0])
      } catch (e) {
        categorizedSkills = { technical: analysis.skills || [], tools: [], soft: [], other: [] }
      }

      // Step 5: Generate relevant projects
      setProgress({ step: 'Creating project highlights...', percent: 85 })

      const existingProjects = profile.parsed_projects || []
      let optimizedProjects = []

      const projectPrompt = existingProjects.length > 0
        ? `Optimize these projects to match the job requirements:

Target Role: ${targetRole || selectedJob?.title}
Key Technologies: ${analysis.skills?.slice(0, 5).join(', ')}

Existing Projects:
${existingProjects.map(p => `${p.name || p.title}: ${p.description}`).join('\n')}

Rewrite with impactful bullet points (20-25 words each):
- Start with action verb, include technologies
- End with measurable impact (users, performance, etc.)
- Keep each bullet to 1.5 lines max

Return as JSON array: [{ name, description, technologies: [], bullets: [] }, ...]`
        : `Suggest 2 portfolio project ideas for someone applying to:

Target Role: ${targetRole || selectedJob?.title}
Key Technologies: ${analysis.skills?.slice(0, 5).join(', ')}

Create realistic project descriptions with impactful bullets (20-25 words each, 1.5 lines max).

Return as JSON array: [{ name, description, technologies: [], bullets: [] }, ...]`

      const projectResult = await generateAIResponse(projectPrompt)
      try {
        const jsonMatch = projectResult.match(/\[[\s\S]*\]/)
        if (jsonMatch) optimizedProjects = JSON.parse(jsonMatch[0])
      } catch (e) {
        optimizedProjects = []
      }

      // Step 6: Compile results
      setProgress({ step: 'Finalizing resume...', percent: 95 })

      const generated = {
        summary: generatedSummary?.trim() || '',
        experience: enhancedExperience.map((exp, i) => ({
          id: Date.now() + i,
          company: exp.company || '',
          title: exp.title || '',
          startDate: exp.startDate || exp.start_date || '',
          endDate: exp.endDate || exp.end_date || 'Present',
          current: (exp.endDate || exp.end_date || '').toLowerCase() === 'present',
          bullets: exp.bullets || [],
        })),
        skills: {
          technical: categorizedSkills.technical || [],
          tools: categorizedSkills.tools || [],
          soft: categorizedSkills.soft || [],
          languages: categorizedSkills.other || [],
        },
        projects: optimizedProjects.map((proj, i) => ({
          id: Date.now() + i + 100,
          name: proj.name || '',
          description: proj.description || '',
          technologies: proj.technologies || [],
          link: proj.link || '',
          bullets: proj.bullets || [],
        })),
        analysis: analysis,
      }

      setGeneratedContent(generated)
      setProgress({ step: 'Complete!', percent: 100 })

    } catch (error) {
      console.error('AI generation error:', error)
      setProgress({ step: 'Error occurred. Please try again.', percent: 0 })
    } finally {
      setGenerating(false)
    }
  }

  // Apply generated content
  const handleApply = () => {
    if (!generatedContent) return

    // Keep existing personal info
    if (selectedSections.summary && generatedContent.summary) {
      setSummary(generatedContent.summary)
    }

    if (selectedSections.experience && generatedContent.experience.length > 0) {
      setExperience(generatedContent.experience)
    }

    if (selectedSections.skills && generatedContent.skills) {
      setSkills(generatedContent.skills)
    }

    if (selectedSections.projects && generatedContent.projects.length > 0) {
      setProjects(generatedContent.projects)
    }

    onClose()
  }

  const toggleSection = (section) => {
    setSelectedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className={`w-full max-w-3xl max-h-[85vh] rounded-xl overflow-hidden shadow-2xl flex flex-col ${
            isDark ? 'bg-gray-900' : 'bg-white'
          }`}
        >
          {/* Header */}
          <div className={`px-6 py-4 border-b flex-shrink-0 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${isDark ? 'bg-neon-purple/10' : 'bg-purple-50'}`}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={isDark ? '#a855f7' : '#9333ea'} strokeWidth="2">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                </div>
                <div>
                  <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    AI Resume Generator
                  </h2>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Generate a job-matched resume to get shortlisted
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {!generatedContent ? (
              <>
                {/* Mode Selection */}
                <div className="flex gap-2 mb-6">
                  <button
                    onClick={() => setMode('job')}
                    className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-colors ${
                      mode === 'job'
                        ? isDark
                          ? 'bg-neon-purple/10 text-neon-purple border border-neon-purple/30'
                          : 'bg-purple-50 text-purple-600 border border-purple-200'
                        : isDark
                          ? 'bg-white/5 text-gray-400 border border-transparent'
                          : 'bg-gray-50 text-gray-600 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="7" width="20" height="14" rx="2"/>
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                      </svg>
                      Select Saved Job
                    </div>
                  </button>
                  <button
                    onClick={() => setMode('description')}
                    className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-colors ${
                      mode === 'description'
                        ? isDark
                          ? 'bg-neon-purple/10 text-neon-purple border border-neon-purple/30'
                          : 'bg-purple-50 text-purple-600 border border-purple-200'
                        : isDark
                          ? 'bg-white/5 text-gray-400 border border-transparent'
                          : 'bg-gray-50 text-gray-600 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                        <line x1="16" y1="13" x2="8" y2="13"/>
                        <line x1="16" y1="17" x2="8" y2="17"/>
                      </svg>
                      Paste Job Description
                    </div>
                  </button>
                </div>

                {/* Job Selection / Description Input */}
                {mode === 'job' ? (
                  <div className="space-y-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Select a Saved Job
                      </label>
                      {jobs.length > 0 ? (
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {jobs.map(job => (
                            <label
                              key={job.id}
                              className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                                selectedJobId === job.id
                                  ? isDark
                                    ? 'bg-neon-purple/10 border border-neon-purple/30'
                                    : 'bg-purple-50 border border-purple-200'
                                  : isDark
                                    ? 'bg-white/5 border border-transparent hover:bg-white/10'
                                    : 'bg-gray-50 border border-transparent hover:bg-gray-100'
                              }`}
                            >
                              <input
                                type="radio"
                                name="job"
                                value={job.id}
                                checked={selectedJobId === job.id}
                                onChange={() => setSelectedJobId(job.id)}
                                className="mt-1"
                              />
                              <div className="flex-1 min-w-0">
                                <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                  {job.title}
                                </p>
                                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                  {job.company}
                                </p>
                                {job.skills && job.skills.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {job.skills.slice(0, 4).map((skill, i) => (
                                      <span
                                        key={i}
                                        className={`text-xs px-1.5 py-0.5 rounded ${
                                          isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-200 text-gray-600'
                                        }`}
                                      >
                                        {skill}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <p className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          No saved jobs found. Switch to "Paste Job Description" mode.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Target Role Title
                      </label>
                      <input
                        type="text"
                        value={targetRole}
                        onChange={e => setTargetRole(e.target.value)}
                        placeholder="e.g., Senior Frontend Developer"
                        className={`w-full px-4 py-2 rounded-lg border ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                        } focus:outline-none focus:ring-2 focus:ring-purple-500/50`}
                      />
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Job Description
                      </label>
                      <textarea
                        value={jobDescription}
                        onChange={e => setJobDescription(e.target.value)}
                        placeholder="Paste the full job description here..."
                        rows={10}
                        className={`w-full px-4 py-3 rounded-lg border resize-none ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                        } focus:outline-none focus:ring-2 focus:ring-purple-500/50`}
                      />
                    </div>
                  </div>
                )}

                {/* Progress */}
                {generating && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        {progress.step}
                      </span>
                      <span className={`text-sm font-medium ${isDark ? 'text-neon-purple' : 'text-purple-600'}`}>
                        {progress.percent}%
                      </span>
                    </div>
                    <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progress.percent}%` }}
                        className={`h-full rounded-full ${isDark ? 'bg-neon-purple' : 'bg-purple-500'}`}
                      />
                    </div>
                  </div>
                )}

                {/* Tips */}
                <div className={`mt-6 p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    💡 How it works
                  </h4>
                  <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <li>• AI analyzes the job description for key requirements</li>
                    <li>• Generates an optimized summary with relevant keywords</li>
                    <li>• Enhances experience bullets to match job requirements</li>
                    <li>• Suggests skills that align with the position</li>
                    <li>• Creates project highlights that demonstrate fit</li>
                  </ul>
                </div>
              </>
            ) : (
              /* Generated Content Preview */
              <div className="space-y-6">
                <div className={`p-4 rounded-lg ${isDark ? 'bg-neon-green/10 border border-neon-green/30' : 'bg-green-50 border border-green-200'}`}>
                  <div className="flex items-center gap-2">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={isDark ? '#22c55e' : '#16a34a'} strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                      <polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                    <span className={`font-medium ${isDark ? 'text-neon-green' : 'text-green-700'}`}>
                      Resume Generated Successfully!
                    </span>
                  </div>
                  <p className={`mt-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Select which sections you want to apply to your resume
                  </p>
                </div>

                {/* Generated Summary */}
                {generatedContent.summary && (
                  <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedSections.summary}
                        onChange={() => toggleSection('summary')}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Professional Summary
                        </h4>
                        <p className={`mt-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {generatedContent.summary}
                        </p>
                      </div>
                    </label>
                  </div>
                )}

                {/* Generated Experience */}
                {generatedContent.experience.length > 0 && (
                  <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedSections.experience}
                        onChange={() => toggleSection('experience')}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Experience ({generatedContent.experience.length} positions)
                        </h4>
                        <div className="mt-2 space-y-3">
                          {generatedContent.experience.slice(0, 2).map((exp, i) => (
                            <div key={i}>
                              <p className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                {exp.title} at {exp.company}
                              </p>
                              <ul className={`mt-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                {exp.bullets.slice(0, 2).map((bullet, j) => (
                                  <li key={j} className="flex items-start gap-2">
                                    <span>•</span>
                                    <span className="line-clamp-1">{bullet}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    </label>
                  </div>
                )}

                {/* Generated Skills */}
                {Object.values(generatedContent.skills).some(arr => arr.length > 0) && (
                  <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedSections.skills}
                        onChange={() => toggleSection('skills')}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Skills
                        </h4>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {[
                            ...generatedContent.skills.technical,
                            ...generatedContent.skills.tools,
                          ].slice(0, 10).map((skill, i) => (
                            <span
                              key={i}
                              className={`text-xs px-2 py-1 rounded ${
                                isDark ? 'bg-white/10 text-gray-300' : 'bg-gray-200 text-gray-700'
                              }`}
                            >
                              {skill}
                            </span>
                          ))}
                          {[...generatedContent.skills.technical, ...generatedContent.skills.tools].length > 10 && (
                            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                              +{[...generatedContent.skills.technical, ...generatedContent.skills.tools].length - 10} more
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                  </div>
                )}

                {/* Generated Projects */}
                {generatedContent.projects.length > 0 && (
                  <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedSections.projects}
                        onChange={() => toggleSection('projects')}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Projects ({generatedContent.projects.length})
                        </h4>
                        <div className="mt-2 space-y-2">
                          {generatedContent.projects.slice(0, 2).map((proj, i) => (
                            <div key={i}>
                              <p className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                {proj.name}
                              </p>
                              <p className={`text-sm line-clamp-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                {proj.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </label>
                  </div>
                )}

                {/* Keywords matched */}
                {generatedContent.analysis?.keywords?.length > 0 && (
                  <div className={`p-4 rounded-lg border ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                    <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      🎯 ATS Keywords Included
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {generatedContent.analysis.keywords.slice(0, 15).map((keyword, i) => (
                        <span
                          key={i}
                          className={`text-xs px-2 py-0.5 rounded ${
                            isDark ? 'bg-neon-green/10 text-neon-green' : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Regenerate button */}
                <button
                  onClick={() => setGeneratedContent(null)}
                  className={`text-sm ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  ← Back to edit job description
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className={`px-6 py-4 border-t flex-shrink-0 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="flex justify-end gap-3">
              <button
                onClick={onClose}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isDark
                    ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Cancel
              </button>
              {!generatedContent ? (
                <button
                  onClick={handleGenerate}
                  disabled={generating || (mode === 'job' ? !selectedJobId : !jobDescription.trim())}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isDark
                      ? 'bg-neon-purple text-white hover:bg-neon-purple/90'
                      : 'bg-purple-500 text-white hover:bg-purple-600'
                  } disabled:opacity-50 flex items-center gap-2`}
                >
                  {generating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                      </svg>
                      Generate Resume
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={handleApply}
                  disabled={!Object.values(selectedSections).some(v => v)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isDark
                      ? 'bg-neon-green text-gray-900 hover:bg-neon-green/90'
                      : 'bg-green-500 text-white hover:bg-green-600'
                  } disabled:opacity-50`}
                >
                  Apply to Resume
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default AIResumeGenerator
