import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { generateAIResponse } from '../../lib/ai'
import { useSubscription } from '../../hooks/useSubscription'

// Common job titles for quick selection
const COMMON_JOB_TITLES = [
  'Software Engineer',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'Product Manager',
  'UX Designer',
  'DevOps Engineer',
  'Data Analyst',
  'Project Manager',
  'Marketing Manager',
  'Sales Representative',
  'Business Analyst',
  'QA Engineer',
  'Mobile Developer',
]

function AIBulletWriter({ onInsert, onShowUpgrade }) {
  const { isDark } = useTheme()
  const { shouldShowUpgrade } = useSubscription()
  const [isOpen, setIsOpen] = useState(false)
  const [jobTitle, setJobTitle] = useState('')
  const [context, setContext] = useState('')
  const [bulletCount, setBulletCount] = useState(4)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedBullets, setGeneratedBullets] = useState([])
  const [selectedBullets, setSelectedBullets] = useState([])

  const generateBullets = async () => {
    if (!jobTitle.trim()) return

    if (shouldShowUpgrade('aiAnalysis')) {
      onShowUpgrade?.()
      return
    }

    setIsGenerating(true)
    setGeneratedBullets([])
    setSelectedBullets([])

    try {
      const prompt = `Generate ${bulletCount} impactful resume bullet points for a ${jobTitle} position.
${context ? `Additional context: ${context}` : ''}

Requirements for EACH bullet:
- Start with a strong action verb (Developed, Implemented, Led, Designed, etc.)
- Include specific technologies/tools used
- End with a measurable result (percentage improvement, user count, etc.)
- Length: 20-30 words (1.5 lines max)

Example format: "Developed and deployed a real-time notification system using Node.js and WebSockets, improving user engagement by 40% across 50K+ active users."

Format: Return only the bullet points, one per line, without numbers or bullet symbols.`

      const response = await generateAIResponse(prompt)
      const bullets = response
        .split('\n')
        .map(line => line.replace(/^[-•*\d.)\s]+/, '').trim())
        .filter(line => line.length > 10)
        .slice(0, bulletCount + 2) // Get a few extra in case some are filtered

      setGeneratedBullets(bullets)
    } catch (error) {
      console.error('Error generating bullets:', error)
    }
    setIsGenerating(false)
  }

  const toggleBulletSelection = (index) => {
    setSelectedBullets(prev => {
      if (prev.includes(index)) {
        return prev.filter(i => i !== index)
      }
      return [...prev, index]
    })
  }

  const handleInsert = () => {
    const bulletsToInsert = selectedBullets.map(i => generatedBullets[i])
    if (bulletsToInsert.length > 0) {
      onInsert?.(bulletsToInsert)
      setIsOpen(false)
      setGeneratedBullets([])
      setSelectedBullets([])
      setJobTitle('')
      setContext('')
    }
  }

  const inputClass = `w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
    isDark
      ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-neon-cyan/50'
      : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400 focus:border-cyan-500'
  } focus:outline-none`

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isDark
            ? 'bg-neon-purple/10 text-neon-purple hover:bg-neon-purple/20'
            : 'bg-purple-50 text-purple-600 hover:bg-purple-100'
        }`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
        </svg>
        AI Bullet Writer
      </button>

      {/* Modal */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative w-full max-w-2xl max-h-[80vh] overflow-hidden rounded-xl shadow-2xl ${
                isDark ? 'bg-gray-900' : 'bg-white'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between p-4 border-b ${
                isDark ? 'border-white/10' : 'border-gray-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-neon-purple/10' : 'bg-purple-50'}`}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isDark ? 'text-neon-purple' : 'text-purple-600'}>
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      AI Bullet Writer
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Generate impactful resume bullet points
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="p-4 overflow-y-auto max-h-[calc(80vh-140px)]">
                {/* Job Title Input */}
                <div className="mb-4">
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g., Senior Software Engineer"
                    className={inputClass}
                  />
                  {/* Quick select */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {COMMON_JOB_TITLES.slice(0, 8).map((title) => (
                      <button
                        key={title}
                        onClick={() => setJobTitle(title)}
                        className={`px-2 py-1 rounded text-xs transition-colors ${
                          jobTitle === title
                            ? isDark
                              ? 'bg-neon-cyan/20 text-neon-cyan'
                              : 'bg-cyan-100 text-cyan-700'
                            : isDark
                              ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {title}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Additional Context */}
                <div className="mb-4">
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Additional Context (Optional)
                  </label>
                  <textarea
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                    placeholder="e.g., Led a team of 5, worked with React and Node.js, increased sales by 30%..."
                    rows={2}
                    className={`${inputClass} resize-none`}
                  />
                </div>

                {/* Bullet Count */}
                <div className="mb-4">
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Number of Bullets
                  </label>
                  <div className="flex gap-2">
                    {[3, 4, 5, 6].map((count) => (
                      <button
                        key={count}
                        onClick={() => setBulletCount(count)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          bulletCount === count
                            ? isDark
                              ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan'
                              : 'bg-cyan-100 text-cyan-700 border border-cyan-300'
                            : isDark
                              ? 'bg-white/5 text-gray-400 border border-white/10 hover:border-white/20'
                              : 'bg-gray-100 text-gray-600 border border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Generate Button */}
                <button
                  onClick={generateBullets}
                  disabled={isGenerating || !jobTitle.trim()}
                  className={`w-full py-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    isDark
                      ? 'bg-neon-purple text-white hover:bg-neon-purple/90'
                      : 'bg-purple-600 text-white hover:bg-purple-700'
                  } disabled:opacity-50`}
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                      </svg>
                      Generate Bullets
                    </>
                  )}
                </button>

                {/* Generated Bullets */}
                {generatedBullets.length > 0 && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-3">
                      <label className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Generated Bullets
                      </label>
                      <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {selectedBullets.length} selected
                      </span>
                    </div>
                    <div className="space-y-2">
                      {generatedBullets.map((bullet, index) => (
                        <motion.button
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          onClick={() => toggleBulletSelection(index)}
                          className={`w-full p-3 rounded-lg text-left text-sm transition-all border ${
                            selectedBullets.includes(index)
                              ? isDark
                                ? 'bg-neon-green/10 border-neon-green/50 text-white'
                                : 'bg-green-50 border-green-300 text-gray-900'
                              : isDark
                                ? 'bg-white/5 border-white/10 text-gray-300 hover:border-white/20'
                                : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center flex-shrink-0 ${
                              selectedBullets.includes(index)
                                ? isDark
                                  ? 'bg-neon-green text-black'
                                  : 'bg-green-500 text-white'
                                : isDark
                                  ? 'border border-white/20'
                                  : 'border border-gray-300'
                            }`}>
                              {selectedBullets.includes(index) && (
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                  <polyline points="20 6 9 17 4 12"/>
                                </svg>
                              )}
                            </div>
                            <span>• {bullet}</span>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              {generatedBullets.length > 0 && (
                <div className={`p-4 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <div className="flex gap-3">
                    <button
                      onClick={generateBullets}
                      disabled={isGenerating}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isDark
                          ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Regenerate
                    </button>
                    <button
                      onClick={handleInsert}
                      disabled={selectedBullets.length === 0}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isDark
                          ? 'bg-neon-green text-black hover:bg-neon-green/90'
                          : 'bg-green-600 text-white hover:bg-green-700'
                      } disabled:opacity-50`}
                    >
                      Insert {selectedBullets.length > 0 ? `(${selectedBullets.length})` : ''} Selected
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AIBulletWriter
