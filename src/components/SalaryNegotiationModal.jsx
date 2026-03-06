import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { generateAIResponse } from '../lib/ai'

function SalaryNegotiationModal({ isOpen, job, onClose }) {
  const { isDark } = useTheme()
  const [isGenerating, setIsGenerating] = useState(false)
  const [tips, setTips] = useState(null)
  const [userInput, setUserInput] = useState({
    currentSalary: '',
    expectedSalary: '',
    yearsExperience: '',
    uniqueSkills: '',
    marketRate: '',
    hasOtherOffers: false
  })

  const generateTips = async () => {
    setIsGenerating(true)
    try {
      const jobSalary = job?.salary_min && job?.salary_max
        ? `$${job.salary_min.toLocaleString()} - $${job.salary_max.toLocaleString()}`
        : 'Not specified'

      const prompt = `You are an expert salary negotiation coach. Generate specific, actionable negotiation strategies.

JOB DETAILS:
- Position: ${job?.title || 'Not specified'}
- Company: ${job?.company || 'Not specified'}
- Listed Salary: ${jobSalary}

CANDIDATE DETAILS:
- Current Salary: ${userInput.currentSalary || 'Not specified'}
- Expected Salary: ${userInput.expectedSalary || 'Not specified'}
- Years Experience: ${userInput.yearsExperience || 'Not specified'}
- Unique Skills/Achievements: ${userInput.uniqueSkills || 'Not specified'}
- Market Rate Knowledge: ${userInput.marketRate || 'Not specified'}
- Has Other Offers: ${userInput.hasOtherOffers ? 'Yes' : 'No'}

Provide a comprehensive negotiation guide with these sections:

1. OPENING STRATEGY
- How to frame the initial conversation
- Best timing to bring up salary
- Exact phrases to use

2. NEGOTIATION TACTICS
- 3-5 specific tactics for this situation
- Counter-offer strategies
- How to handle pushback

3. KEY TALKING POINTS
- Specific value propositions to highlight
- How to quantify your worth
- Addressing any gaps

4. WHAT TO AVOID
- Common mistakes
- Red flag phrases

5. BACKUP PLAN
- Alternative negotiation items (WFH, vacation, signing bonus, etc.)
- Walk-away point considerations

6. SAMPLE SCRIPTS
- Email template for starting negotiation
- Phone/meeting talking points

Be specific and tactical. Use the candidate's unique details.`

      const response = await generateAIResponse(prompt, 2500)
      setTips(response)
    } catch (error) {
      console.error('Error generating tips:', error)
      setTips('Unable to generate negotiation tips. Please check your API configuration and try again.')
    }
    setIsGenerating(false)
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-2xl max-h-[90vh] rounded-xl overflow-hidden border flex flex-col ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
          }`}
        >
          {/* Header */}
          <div className={`p-4 border-b flex items-center justify-between flex-shrink-0 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
            <div className="flex items-center gap-3">
              <span className="text-2xl">💰</span>
              <div>
                <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Salary Negotiation AI
                </h2>
                {job && (
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {job.title} at {job.company}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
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
          <div className="flex-1 overflow-y-auto p-4">
            {!tips ? (
              <div className="space-y-4">
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Fill in your details to get personalized negotiation strategies:
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Current Salary
                    </label>
                    <input
                      type="text"
                      value={userInput.currentSalary}
                      onChange={(e) => setUserInput(prev => ({ ...prev, currentSalary: e.target.value }))}
                      placeholder="e.g., $85,000"
                      className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                          : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Expected/Target Salary
                    </label>
                    <input
                      type="text"
                      value={userInput.expectedSalary}
                      onChange={(e) => setUserInput(prev => ({ ...prev, expectedSalary: e.target.value }))}
                      placeholder="e.g., $110,000"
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
                      placeholder="e.g., 5 years"
                      className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                          : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Market Rate (if known)
                    </label>
                    <input
                      type="text"
                      value={userInput.marketRate}
                      onChange={(e) => setUserInput(prev => ({ ...prev, marketRate: e.target.value }))}
                      placeholder="e.g., $95k-$120k in my area"
                      className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                          : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Unique Skills / Key Achievements
                  </label>
                  <textarea
                    value={userInput.uniqueSkills}
                    onChange={(e) => setUserInput(prev => ({ ...prev, uniqueSkills: e.target.value }))}
                    placeholder="e.g., Led team of 8, increased revenue by 40%, certified in AWS..."
                    rows={3}
                    className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors resize-none ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                        : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400'
                    }`}
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userInput.hasOtherOffers}
                    onChange={(e) => setUserInput(prev => ({ ...prev, hasOtherOffers: e.target.checked }))}
                    className="rounded"
                  />
                  <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    I have other job offers / competing interests
                  </span>
                </label>

                <button
                  onClick={generateTips}
                  disabled={isGenerating}
                  className="w-full py-3 bg-gradient-to-r from-neon-green to-neon-cyan text-black rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                      Generating Strategies...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
                      </svg>
                      Generate Negotiation Strategy
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Generated Tips */}
                <div className={`rounded-xl p-4 border ${
                  isDark ? 'bg-gradient-to-br from-neon-green/5 to-neon-cyan/5 border-white/10' : 'bg-gradient-to-br from-green-50 to-cyan-50 border-black/5'
                }`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">🎯</span>
                    <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Your Negotiation Strategy
                    </h3>
                  </div>
                  <div className={`text-sm leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {tips}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => navigator.clipboard.writeText(tips)}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                      isDark
                        ? 'bg-white/5 text-white hover:bg-white/10'
                        : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                    }`}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2"/>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                    Copy
                  </button>
                  <button
                    onClick={() => setTips(null)}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isDark
                        ? 'bg-white/5 text-white hover:bg-white/10'
                        : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                    }`}
                  >
                    Regenerate
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default SalaryNegotiationModal
