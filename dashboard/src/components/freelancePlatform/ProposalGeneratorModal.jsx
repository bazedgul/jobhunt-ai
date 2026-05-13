/**
 * AI Proposal Generator Modal
 * Generates winning proposals using AI based on job requirements and user profile
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useFreelancePlatform } from '../../context/FreelancePlatformContext'
import { useAIConfig } from '../../context/AIConfigContext'

// =====================================================
// ICONS
// =====================================================
const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  sparkles: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707"/>
      <circle cx="12" cy="12" r="4"/>
    </svg>
  ),
  send: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  copy: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  check: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  dollarSign: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  star: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  template: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>
    </svg>
  ),
  briefcase: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
}

// =====================================================
// PROPOSAL TEMPLATES
// =====================================================
const PROPOSAL_TEMPLATES = [
  {
    id: 'professional',
    name: 'Professional',
    description: 'Formal and structured approach',
    tone: 'professional',
  },
  {
    id: 'friendly',
    name: 'Friendly',
    description: 'Warm and approachable',
    tone: 'friendly',
  },
  {
    id: 'direct',
    name: 'Direct',
    description: 'Straight to the point',
    tone: 'direct',
  },
  {
    id: 'storytelling',
    name: 'Storytelling',
    description: 'Engage with a relevant story',
    tone: 'storytelling',
  },
]

// =====================================================
// AI PROPOSAL GENERATION
// =====================================================
async function generateProposalWithAI(job, profile, template, apiKey, provider = 'openai') {
  const systemPrompt = `You are an expert freelance proposal writer with a 90%+ win rate.
Your proposals are personalized, specific, and never generic.
You always reference something specific from the job post in your opening line.
You keep proposals concise (under 250 words) but impactful.
You never use phrases like "I am confident" or "I am excited" - they're too generic.`

  const userPrompt = `Write a winning freelance proposal for this job:

JOB TITLE: ${job.title}

JOB DESCRIPTION:
${job.description || 'No description provided'}

REQUIRED SKILLS: ${(job.skills_required || []).join(', ') || 'Not specified'}

BUDGET: ${job.budget_type === 'hourly'
  ? `$${job.budget_min || 0}-$${job.budget_max || 0}/hr`
  : `$${job.budget_min || 0}-$${job.budget_max || 0} fixed`}

CLIENT INFO:
- Country: ${job.client_country || 'Unknown'}
- Rating: ${job.client_rating || 'N/A'}
- Total Spent: ${job.client_total_spent ? `$${job.client_total_spent}` : 'Unknown'}

MY PROFILE:
- Skills: ${(profile?.skills || []).map(s => s.name || s).join(', ') || 'React, Node.js, Python'}
- Hourly Rate: $${profile?.hourly_rate_preferred || 50}/hr
- Experience: ${profile?.experience_years || 5}+ years

TONE: ${template.tone}

INSTRUCTIONS:
1. Start with a hook that references something SPECIFIC from the job description
2. Show you understand their exact problem/need
3. Propose a clear solution approach
4. Mention 1-2 relevant past projects (make them realistic)
5. End with 2 smart clarifying questions
6. Keep it under 250 words
7. Use ${template.tone} tone throughout

OUTPUT FORMAT:
Return ONLY the proposal text, nothing else. No markdown, no explanations.`

  try {
    if (provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.7,
          max_tokens: 500
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to generate proposal')
      }

      const data = await response.json()
      return data.choices[0].message.content.trim()
    }

    // Fallback to mock if no API
    throw new Error('API key not configured')

  } catch (error) {
    console.error('AI Generation Error:', error)
    // Return a template-based fallback
    return generateFallbackProposal(job, profile, template)
  }
}

function generateFallbackProposal(job, profile, template) {
  const skills = (profile?.skills || []).slice(0, 3).map(s => s.name || s).join(', ') || 'your required technologies'
  const jobSkills = (job.skills_required || []).slice(0, 2).join(' and ') || 'the technologies you mentioned'

  const openings = {
    professional: `I noticed your project requires ${jobSkills}. Having delivered similar solutions for clients in the ${job.category || 'tech'} space, I'm confident I can help you achieve your goals.`,
    friendly: `Hey there! Your project caught my eye because I've been working with ${jobSkills} for the past few years and this sounds like an exciting challenge!`,
    direct: `I can build this. ${jobSkills} is my specialty, and I've done similar projects before.`,
    storytelling: `Last month, I helped a client facing a similar challenge with ${jobSkills}. The result? They saw a 40% improvement in their workflow.`,
  }

  return `${openings[template.tone] || openings.professional}

Based on your requirements, I understand you need:
- ${job.title || 'A custom solution'}
- Built with ${jobSkills}
${job.duration ? `- Delivered within ${job.duration}` : ''}

Here's my approach:
1. First, I'll review your existing setup and requirements
2. Build a scalable solution using ${skills}
3. Deliver with documentation and support

I recently completed a similar project where I [relevant achievement]. Happy to share more details.

A couple of questions to ensure I deliver exactly what you need:
1. Do you have any existing codebase or starting from scratch?
2. What's your timeline expectation for the MVP?

Looking forward to discussing this further!

Best regards`
}

// =====================================================
// MAIN COMPONENT
// =====================================================
function ProposalGeneratorModal({ isOpen, onClose, job }) {
  const { isDark } = useTheme()
  const { profile, createProposal, saveProposal } = useFreelancePlatform()
  const { config: aiConfig } = useAIConfig()

  // State
  const [selectedTemplate, setSelectedTemplate] = useState(PROPOSAL_TEMPLATES[0])
  const [proposal, setProposal] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [proposedRate, setProposedRate] = useState('')
  const [estimatedDuration, setEstimatedDuration] = useState('')
  const [error, setError] = useState('')

  // Initialize rate from job budget
  useEffect(() => {
    if (job) {
      if (job.budget_type === 'hourly') {
        setProposedRate(profile?.hourly_rate_preferred?.toString() || job.budget_min?.toString() || '50')
      } else {
        setProposedRate(job.budget_min?.toString() || '')
      }
      setEstimatedDuration(job.duration || '')
    }
  }, [job, profile])

  // Generate proposal
  const handleGenerate = async () => {
    setIsGenerating(true)
    setError('')

    try {
      const generatedProposal = await generateProposalWithAI(
        job,
        profile,
        selectedTemplate,
        aiConfig?.openaiKey || '',
        'openai'
      )
      setProposal(generatedProposal)
    } catch (err) {
      setError(err.message || 'Failed to generate proposal')
    } finally {
      setIsGenerating(false)
    }
  }

  // Copy to clipboard
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(proposal)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Copy failed:', err)
    }
  }

  // Save proposal
  const handleSave = async () => {
    if (!proposal.trim()) return

    setIsSaving(true)
    try {
      await saveProposal({
        job_id: job.id,
        cover_letter: proposal,
        proposed_rate: parseFloat(proposedRate) || null,
        rate_type: job.budget_type || 'fixed',
        estimated_duration: estimatedDuration,
        status: 'draft',
        ai_generated: true,
        template_used: selectedTemplate.id,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to save proposal')
    } finally {
      setIsSaving(false)
    }
  }

  // Submit proposal
  const handleSubmit = async () => {
    if (!proposal.trim()) return

    setIsSaving(true)
    try {
      await createProposal({
        job_id: job.id,
        cover_letter: proposal,
        proposed_rate: parseFloat(proposedRate) || null,
        rate_type: job.budget_type || 'fixed',
        estimated_duration: estimatedDuration,
        status: 'queued', // Ready to submit
        ai_generated: true,
        template_used: selectedTemplate.id,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to submit proposal')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen || !job) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-4xl rounded-2xl overflow-hidden ${
            isDark ? 'bg-gray-900' : 'bg-white'
          } max-h-[90vh] flex flex-col`}
        >
          {/* Header */}
          <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
            <div>
              <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {Icons.sparkles}
                AI Proposal Generator
              </h2>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Generate a winning proposal for this job
              </p>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
              }`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Job Details + Templates */}
              <div className="space-y-4">
                {/* Job Summary */}
                <div className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                  <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {job.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-2 text-sm">
                    <span className={`flex items-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {Icons.dollarSign}
                      {job.budget_type === 'hourly'
                        ? `$${job.budget_min || 0}-${job.budget_max || 0}/hr`
                        : `$${job.budget_min || 0}-${job.budget_max || 0}`
                      }
                    </span>
                    {job.client_rating && (
                      <span className={`flex items-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        <span className="text-yellow-500">{Icons.star}</span>
                        {job.client_rating}
                      </span>
                    )}
                    {job.duration && (
                      <span className={`flex items-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {Icons.clock}
                        {job.duration}
                      </span>
                    )}
                  </div>
                  {job.skills_required?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {job.skills_required.slice(0, 6).map((skill, i) => (
                        <span
                          key={i}
                          className={`px-2 py-0.5 rounded text-xs ${
                            isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Template Selection */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Proposal Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {PROPOSAL_TEMPLATES.map(template => (
                      <button
                        key={template.id}
                        onClick={() => setSelectedTemplate(template)}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          selectedTemplate.id === template.id
                            ? isDark
                              ? 'border-cyan-500 bg-cyan-500/10'
                              : 'border-blue-500 bg-blue-50'
                            : isDark
                              ? 'border-gray-700 hover:border-gray-600'
                              : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <p className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {template.name}
                        </p>
                        <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {template.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rate & Duration */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Your Rate ($)
                    </label>
                    <input
                      type="number"
                      value={proposedRate}
                      onChange={(e) => setProposedRate(e.target.value)}
                      placeholder={job.budget_type === 'hourly' ? 'Per hour' : 'Fixed price'}
                      className={`w-full px-3 py-2 rounded-lg border ${
                        isDark
                          ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                          : 'bg-white border-gray-300 placeholder-gray-400'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Duration
                    </label>
                    <input
                      type="text"
                      value={estimatedDuration}
                      onChange={(e) => setEstimatedDuration(e.target.value)}
                      placeholder="e.g., 2 weeks"
                      className={`w-full px-3 py-2 rounded-lg border ${
                        isDark
                          ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                          : 'bg-white border-gray-300 placeholder-gray-400'
                      }`}
                    />
                  </div>
                </div>

                {/* Generate Button */}
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className={`w-full py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                    isGenerating
                      ? 'bg-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600'
                  } text-white`}
                >
                  {isGenerating ? (
                    <>
                      <span className="animate-spin">{Icons.refresh}</span>
                      Generating...
                    </>
                  ) : (
                    <>
                      {Icons.sparkles}
                      Generate Proposal
                    </>
                  )}
                </button>
              </div>

              {/* Right: Proposal Editor */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className={`block text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Your Proposal
                  </label>
                  {proposal && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleGenerate}
                        disabled={isGenerating}
                        className={`p-1.5 rounded-lg transition-colors ${
                          isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
                        }`}
                        title="Regenerate"
                      >
                        <span className={isGenerating ? 'animate-spin' : ''}>{Icons.refresh}</span>
                      </button>
                      <button
                        onClick={handleCopy}
                        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-sm transition-colors ${
                          copied
                            ? 'bg-green-500/20 text-green-500'
                            : isDark
                              ? 'hover:bg-gray-800 text-gray-400'
                              : 'hover:bg-gray-100 text-gray-500'
                        }`}
                      >
                        {copied ? Icons.check : Icons.copy}
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>

                <textarea
                  value={proposal}
                  onChange={(e) => setProposal(e.target.value)}
                  placeholder="Click 'Generate Proposal' to create an AI-powered proposal, or write your own here..."
                  rows={14}
                  className={`w-full px-4 py-3 rounded-xl border resize-none ${
                    isDark
                      ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                      : 'bg-white border-gray-300 placeholder-gray-400'
                  }`}
                />

                {/* Word count */}
                <div className="flex items-center justify-between text-sm">
                  <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
                    {proposal.split(/\s+/).filter(Boolean).length} words
                  </span>
                  {proposal.length > 0 && (
                    <span className={proposal.length > 2500 ? 'text-red-500' : isDark ? 'text-gray-500' : 'text-gray-400'}>
                      {proposal.length}/2500 characters
                    </span>
                  )}
                </div>

                {/* Error */}
                {error && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
                    {error}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`px-6 py-4 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
            <button
              onClick={onClose}
              className={`px-4 py-2 rounded-lg font-medium ${
                isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
              }`}
            >
              Cancel
            </button>
            <div className="flex items-center gap-3">
              <button
                onClick={handleSave}
                disabled={!proposal.trim() || isSaving}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  !proposal.trim() || isSaving
                    ? 'bg-gray-500 cursor-not-allowed text-gray-300'
                    : isDark
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                }`}
              >
                Save Draft
              </button>
              <button
                onClick={handleSubmit}
                disabled={!proposal.trim() || isSaving}
                className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
                  !proposal.trim() || isSaving
                    ? 'bg-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700'
                } text-white`}
              >
                {isSaving ? (
                  <>
                    <span className="animate-spin">{Icons.refresh}</span>
                    Saving...
                  </>
                ) : (
                  <>
                    {Icons.send}
                    Queue to Submit
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default ProposalGeneratorModal
