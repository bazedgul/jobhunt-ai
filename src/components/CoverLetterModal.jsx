import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useSubscription } from '../hooks/useSubscription.jsx'
import UpgradeModal from './UpgradeModal'

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || ''
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  sparkles: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
      <path d="M5 19l1 3 1-3 3-1-3-1-1-3-1 3-3 1 3 1z"/>
    </svg>
  ),
  copy: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  download: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  check: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
}

const CoverLetterModal = ({ isOpen, job, onClose }) => {
  const { isDark } = useTheme()
  const { shouldShowUpgrade } = useSubscription()
  const [coverLetter, setCoverLetter] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const [userInfo, setUserInfo] = useState({
    name: '',
    experience: '',
    skills: '',
    tone: 'professional'
  })

  // Check if upgrade is needed
  const needsUpgrade = shouldShowUpgrade('coverLetters')

  if (!isOpen || !job) return null

  // Show upgrade modal if feature is not available
  if (needsUpgrade) {
    return (
      <UpgradeModal
        isOpen={true}
        onClose={onClose}
        feature="coverLetters"
      />
    )
  }

  const generateCoverLetter = async () => {
    if (!GROQ_API_KEY) {
      setError('AI API key not configured')
      return
    }

    setIsGenerating(true)
    setError(null)
    setCoverLetter('')

    try {
      const prompt = `Generate a professional cover letter for this job application:

Job Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Job Description: ${job.description?.substring(0, 1500) || 'Not provided'}

Applicant Info:
Name: ${userInfo.name || 'Candidate'}
Experience: ${userInfo.experience || 'Relevant experience in the field'}
Key Skills: ${userInfo.skills || 'Relevant skills for the position'}
Tone: ${userInfo.tone}

Write a compelling cover letter that:
1. Has a strong opening that shows enthusiasm for the role
2. Highlights relevant experience and skills
3. Shows knowledge of the company (use generic positive statements if unknown)
4. Ends with a clear call to action
5. Is concise (250-350 words)
6. Uses ${userInfo.tone} tone

Format: Write the cover letter directly without any markdown or headers. Start with "Dear Hiring Manager," and end with a professional sign-off.`

      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: 'You are an expert career coach who writes compelling, personalized cover letters. Write naturally without markdown formatting.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 1024,
          temperature: 0.7
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to generate cover letter')
      }

      const data = await response.json()
      const letter = data.choices?.[0]?.message?.content || ''
      setCoverLetter(letter.trim())
    } catch (err) {
      setError(err.message)
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(coverLetter)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const downloadAsText = () => {
    const blob = new Blob([coverLetter], { type: 'text/plain' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `cover-letter-${job.company?.toLowerCase().replace(/\s+/g, '-') || 'job'}.txt`
    link.click()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col rounded-xl border shadow-2xl pointer-events-auto ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`flex items-start justify-between p-5 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-cyan-500/20">
                    {Icons.sparkles}
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      AI Cover Letter Generator
                    </h2>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {job.title} at {job.company}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/10 text-gray-500'
                  }`}
                >
                  {Icons.close}
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-5">
                {!coverLetter && !isGenerating && (
                  <div className="space-y-4">
                    {/* User Info Form */}
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-sm font-medium mb-2 ${
                          isDark ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          Your Name
                        </label>
                        <input
                          type="text"
                          value={userInfo.name}
                          onChange={(e) => setUserInfo({ ...userInfo, name: e.target.value })}
                          placeholder="John Doe"
                          className={`w-full px-3 py-2 rounded-lg text-sm border focus:outline-none focus:border-neon-cyan/50 ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                              : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                          }`}
                        />
                      </div>
                      <div>
                        <label className={`block text-sm font-medium mb-2 ${
                          isDark ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          Tone
                        </label>
                        <select
                          value={userInfo.tone}
                          onChange={(e) => setUserInfo({ ...userInfo, tone: e.target.value })}
                          className={`w-full px-3 py-2 rounded-lg text-sm border focus:outline-none focus:border-neon-cyan/50 ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-white'
                              : 'bg-gray-50 border-gray-200 text-gray-900'
                          }`}
                        >
                          <option value="professional">Professional</option>
                          <option value="enthusiastic">Enthusiastic</option>
                          <option value="confident">Confident</option>
                          <option value="friendly">Friendly</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        isDark ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Your Key Skills (comma separated)
                      </label>
                      <input
                        type="text"
                        value={userInfo.skills}
                        onChange={(e) => setUserInfo({ ...userInfo, skills: e.target.value })}
                        placeholder="React, Node.js, Python, Team Leadership"
                        className={`w-full px-3 py-2 rounded-lg text-sm border focus:outline-none focus:border-neon-cyan/50 ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                            : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        isDark ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Brief Experience Summary
                      </label>
                      <textarea
                        value={userInfo.experience}
                        onChange={(e) => setUserInfo({ ...userInfo, experience: e.target.value })}
                        placeholder="5 years of full-stack development experience, led a team of 4 developers..."
                        rows={3}
                        className={`w-full px-3 py-2 rounded-lg text-sm border focus:outline-none focus:border-neon-cyan/50 resize-none ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                            : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                        }`}
                      />
                    </div>

                    {error && (
                      <div className="p-3 rounded-lg bg-red-500/10 text-red-400 text-sm">
                        {error}
                      </div>
                    )}

                    <button
                      onClick={generateCoverLetter}
                      className="w-full py-3 bg-gradient-to-r from-purple-500 to-cyan-500 text-white rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                    >
                      {Icons.sparkles}
                      Generate Cover Letter
                    </button>
                  </div>
                )}

                {isGenerating && (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="w-12 h-12 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mb-4" />
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Generating your cover letter...
                    </p>
                  </div>
                )}

                {coverLetter && !isGenerating && (
                  <div className="space-y-4">
                    <div className={`p-4 rounded-lg border ${
                      isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'
                    }`}>
                      <pre className={`whitespace-pre-wrap text-sm font-sans leading-relaxed ${
                        isDark ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {coverLetter}
                      </pre>
                    </div>

                    {error && (
                      <div className="p-3 rounded-lg bg-red-500/10 text-red-400 text-sm">
                        {error}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              {coverLetter && !isGenerating && (
                <div className={`flex items-center justify-between p-5 border-t shrink-0 ${
                  isDark ? 'border-white/10' : 'border-black/10'
                }`}>
                  <button
                    onClick={() => setCoverLetter('')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isDark
                        ? 'bg-white/5 text-white hover:bg-white/10'
                        : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                    }`}
                  >
                    Regenerate
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={copyToClipboard}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                        copied
                          ? 'bg-green-500/10 text-green-400'
                          : isDark
                            ? 'bg-white/5 text-white hover:bg-white/10'
                            : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                      }`}
                    >
                      {copied ? Icons.check : Icons.copy}
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                    <button
                      onClick={downloadAsText}
                      className="px-4 py-2 bg-neon-cyan text-black rounded-lg text-sm font-medium hover:bg-neon-cyan/90 flex items-center gap-2"
                    >
                      {Icons.download}
                      Download
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export default CoverLetterModal
