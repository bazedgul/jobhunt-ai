import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { generateAIResponse } from '../lib/ai'
import { useSubscription } from '../hooks/useSubscription.jsx'
import { useUserProfile } from '../context/UserProfileContext'
import UpgradeModal from './UpgradeModal'

function SkillGapPage({ jobs }) {
  const { isDark } = useTheme()
  const { canUseFeature, shouldShowUpgrade } = useSubscription()
  const { profile, loading: profileLoading } = useUserProfile()
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [aiAnalysis, setAiAnalysis] = useState(null)
  const [selectedSkills, setSelectedSkills] = useState([])
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)

  // Get user's skills from profile (resume + GitHub)
  const userSkills = useMemo(() => {
    const skills = new Set()

    // Add skills from parsed resume
    if (profile?.parsed_skills) {
      profile.parsed_skills.forEach(skill => {
        if (typeof skill === 'string') {
          skills.add(skill.toLowerCase())
        } else if (skill?.name) {
          skills.add(skill.name.toLowerCase())
        }
      })
    }

    // Add skills from GitHub
    if (profile?.github_skills) {
      Object.keys(profile.github_skills).forEach(skill => {
        skills.add(skill.toLowerCase())
      })
    }

    // Add tech stack from GitHub
    if (profile?.github_data?.techStack) {
      profile.github_data.techStack.forEach(tech => {
        skills.add(tech.toLowerCase())
      })
    }

    return Array.from(skills)
  }, [profile])

  // Auto-select user skills on load
  useEffect(() => {
    if (userSkills.length > 0 && selectedSkills.length === 0) {
      setSelectedSkills(userSkills)
    }
  }, [userSkills])

  // Extract all skills from job descriptions
  const skillsData = useMemo(() => {
    const skillCounts = {}
    const skillsByJob = {}

    const commonSkills = [
      'javascript', 'typescript', 'python', 'java', 'react', 'vue', 'angular',
      'node', 'nodejs', 'express', 'django', 'laravel', 'php', 'ruby',
      'sql', 'mongodb', 'postgresql', 'mysql', 'redis', 'graphql',
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'ci/cd',
      'git', 'agile', 'scrum', 'rest', 'api', 'microservices',
      'html', 'css', 'tailwind', 'sass', 'bootstrap',
      'testing', 'jest', 'cypress', 'selenium', 'unittest',
      'machine learning', 'ai', 'data science', 'tensorflow', 'pytorch',
      'figma', 'design', 'ui/ux', 'responsive', 'accessibility',
      'communication', 'leadership', 'problem-solving', 'teamwork'
    ]

    jobs.forEach(job => {
      const text = `${job.title || ''} ${job.description || ''}`.toLowerCase()
      const jobSkills = []

      commonSkills.forEach(skill => {
        if (text.includes(skill.toLowerCase())) {
          skillCounts[skill] = (skillCounts[skill] || 0) + 1
          jobSkills.push(skill)
        }
      })

      skillsByJob[job.id] = jobSkills
    })

    // Sort by frequency
    const sorted = Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([skill, count]) => ({
        skill,
        count,
        percentage: Math.round((count / jobs.length) * 100)
      }))

    return { skills: sorted, skillsByJob }
  }, [jobs])

  // Calculate skill categories
  const categories = useMemo(() => {
    const cats = {
      'Frontend': ['react', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css', 'tailwind', 'sass'],
      'Backend': ['node', 'nodejs', 'express', 'django', 'laravel', 'php', 'python', 'java', 'ruby'],
      'Database': ['sql', 'mongodb', 'postgresql', 'mysql', 'redis', 'graphql'],
      'DevOps': ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'ci/cd', 'git'],
      'Testing': ['testing', 'jest', 'cypress', 'selenium', 'unittest'],
      'Soft Skills': ['communication', 'leadership', 'problem-solving', 'teamwork', 'agile', 'scrum']
    }

    return Object.entries(cats).map(([category, skills]) => {
      const matchingSkills = skillsData.skills.filter(s =>
        skills.some(cs => s.skill.includes(cs) || cs.includes(s.skill))
      )
      return {
        category,
        skills: matchingSkills,
        totalDemand: matchingSkills.reduce((acc, s) => acc + s.count, 0)
      }
    }).sort((a, b) => b.totalDemand - a.totalDemand)
  }, [skillsData])

  // Calculate skill gap stats
  const skillGapStats = useMemo(() => {
    const demandedSkills = skillsData.skills.map(s => s.skill.toLowerCase())
    const userHas = selectedSkills.filter(s =>
      demandedSkills.some(ds => ds.includes(s) || s.includes(ds))
    )
    const userNeeds = demandedSkills.filter(s =>
      !selectedSkills.some(us => us.includes(s) || s.includes(us))
    )

    return {
      hasCount: userHas.length,
      needsCount: Math.min(userNeeds.length, 10),
      matchPercentage: demandedSkills.length > 0
        ? Math.round((userHas.length / demandedSkills.length) * 100)
        : 0,
      topMissing: userNeeds.slice(0, 5),
    }
  }, [skillsData.skills, selectedSkills])

  // AI Analysis
  const runAIAnalysis = async () => {
    // Check if user can use this feature
    if (shouldShowUpgrade('skillGap')) {
      setShowUpgradeModal(true)
      return
    }

    setIsAnalyzing(true)
    try {
      const topSkills = skillsData.skills.slice(0, 15).map(s => s.skill).join(', ')
      const userCurrentSkills = selectedSkills.join(', ') || 'Not specified'
      const targetRoles = profile?.target_roles?.join(', ') || 'Software Developer'
      const experienceLevel = profile?.experience_level || 'mid'

      const prompt = `Based on job market analysis:
- Most demanded skills: ${topSkills}
- User's current skills: ${userCurrentSkills}
- Target roles: ${targetRoles}
- Experience level: ${experienceLevel}

Provide a PERSONALIZED skill gap analysis with:
1. TOP 5 PRIORITY SKILLS - Skills to learn first based on the user's goals and current skills
2. LEARNING PATH - Suggested order to learn skills (consider what they already know)
3. QUICK WINS - Skills that can be learned in 1-2 weeks
4. LONG-TERM INVESTMENTS - Skills worth deeper study for career growth
5. SKILL COMBINATIONS - Powerful skill pairs that boost their profile

Format each section clearly. Be specific and actionable. Consider what they already know.`

      const response = await generateAIResponse(prompt)
      setAiAnalysis(response)
    } catch (error) {
      console.error('AI analysis error:', error)
      setAiAnalysis('Unable to generate AI analysis. Please try again.')
    }
    setIsAnalyzing(false)
  }

  const toggleSkill = (skill) => {
    setSelectedSkills(prev =>
      prev.includes(skill)
        ? prev.filter(s => s !== skill)
        : [...prev, skill]
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Skill Gap Analysis
          </h1>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Analyze skills from {jobs.length} saved jobs to identify learning priorities
          </p>
        </div>
        <button
          onClick={runAIAnalysis}
          disabled={isAnalyzing || jobs.length === 0}
          className="px-4 py-2 bg-gradient-to-r from-neon-cyan to-neon-purple text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
        >
          {isAnalyzing ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
              </svg>
              AI Analysis
            </>
          )}
        </button>
      </div>

      {jobs.length === 0 ? (
        <div className={`rounded-xl p-8 text-center border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5'
        }`}>
          <div className="text-4xl mb-4">📊</div>
          <h3 className={`font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            No Jobs to Analyze
          </h3>
          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Save some jobs to analyze skill gaps across your target positions
          </p>
        </div>
      ) : (
        <>
          {/* Stats Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className="text-2xl font-bold text-neon-cyan">{skillGapStats.matchPercentage}%</div>
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Skill Match</div>
              <div className={`h-1.5 mt-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                <div
                  className={`h-full rounded-full ${
                    skillGapStats.matchPercentage >= 70 ? 'bg-neon-green' :
                    skillGapStats.matchPercentage >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${skillGapStats.matchPercentage}%` }}
                />
              </div>
            </div>
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className="text-2xl font-bold text-neon-green">{selectedSkills.length}</div>
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                {userSkills.length > 0 ? 'Your Skills (from profile)' : 'Skills You Have'}
              </div>
            </div>
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className="text-2xl font-bold text-neon-orange">{skillGapStats.needsCount}</div>
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Skills to Learn</div>
            </div>
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className="text-2xl font-bold text-neon-purple capitalize truncate">{skillsData.skills[0]?.skill || '-'}</div>
              <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Most In-Demand</div>
            </div>
          </div>

          {/* Profile Skills Banner */}
          {userSkills.length > 0 && (
            <div className={`rounded-xl p-4 border ${
              isDark ? 'bg-neon-cyan/5 border-neon-cyan/20' : 'bg-cyan-50 border-cyan-200'
            }`}>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-neon-cyan/10 flex items-center justify-center text-neon-cyan">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                </div>
                <div>
                  <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {userSkills.length} skills detected from your profile
                  </p>
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    From your resume and GitHub repositories
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Top Skills */}
            <div className={`rounded-xl border overflow-hidden ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Top Skills in Demand
                </h2>
                <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  Click to mark skills you already have
                </p>
              </div>
              <div className="p-4 space-y-2 max-h-[400px] overflow-y-auto">
                {skillsData.skills.slice(0, 20).map((item, index) => (
                  <motion.div
                    key={item.skill}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                    onClick={() => toggleSkill(item.skill)}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                      selectedSkills.includes(item.skill)
                        ? isDark ? 'bg-neon-green/10 border border-neon-green/30' : 'bg-green-50 border border-green-200'
                        : isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-medium ${
                      index < 3 ? 'bg-neon-cyan/10 text-neon-cyan' :
                      index < 10 ? isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-600' :
                      isDark ? 'bg-white/[0.02] text-gray-500' : 'bg-gray-50 text-gray-400'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-sm capitalize ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {item.skill}
                        </span>
                        <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          {item.count} jobs ({item.percentage}%)
                        </span>
                      </div>
                      <div className={`h-1.5 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                        <div
                          className={`h-full rounded-full ${
                            selectedSkills.includes(item.skill) ? 'bg-neon-green' : 'bg-neon-cyan'
                          }`}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                    {selectedSkills.includes(item.skill) && (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-neon-green">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                      </svg>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Categories */}
            <div className={`rounded-xl border overflow-hidden ${
              isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
            }`}>
              <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                <h2 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Skills by Category
                </h2>
              </div>
              <div className="p-4 space-y-4">
                {categories.filter(c => c.skills.length > 0).map((cat, index) => (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {cat.category}
                      </span>
                      <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {cat.skills.length} skills
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cat.skills.slice(0, 8).map(skill => (
                        <span
                          key={skill.skill}
                          onClick={() => toggleSkill(skill.skill)}
                          className={`px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                            selectedSkills.includes(skill.skill)
                              ? 'bg-neon-green/10 text-neon-green border border-neon-green/30'
                              : isDark
                                ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {skill.skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI Analysis Results */}
          <AnimatePresence>
            {aiAnalysis && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`rounded-xl border overflow-hidden ${
                  isDark ? 'bg-gradient-to-br from-neon-cyan/5 to-neon-purple/5 border-white/10' : 'bg-gradient-to-br from-cyan-50 to-purple-50 border-black/5'
                }`}
              >
                <div className={`p-4 border-b flex items-center gap-3 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-neon-cyan to-neon-purple flex items-center justify-center">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      AI Learning Recommendations
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Personalized based on your job interests
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <div className={`text-sm leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {aiAnalysis}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Skills Gap Summary */}
          {selectedSkills.length > 0 && (
            <div className={`rounded-xl p-4 border ${
              isDark ? 'bg-neon-green/5 border-neon-green/20' : 'bg-green-50 border-green-200'
            }`}>
              <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Your Skills ({selectedSkills.length} marked)
              </h3>
              <div className="flex flex-wrap gap-2">
                {selectedSkills.map(skill => (
                  <span
                    key={skill}
                    className="px-3 py-1.5 bg-neon-green/10 text-neon-green rounded-lg text-sm capitalize flex items-center gap-2"
                  >
                    {skill}
                    <button
                      onClick={() => toggleSkill(skill)}
                      className="hover:bg-neon-green/20 rounded p-0.5"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
              <div className={`mt-3 pt-3 border-t ${isDark ? 'border-neon-green/20' : 'border-green-200'}`}>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Skills to learn: <span className="font-medium text-neon-orange">
                    {skillsData.skills.filter(s => !selectedSkills.includes(s.skill)).slice(0, 5).map(s => s.skill).join(', ')}
                  </span>
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        feature="skillGap"
      />
    </div>
  )
}

export default SkillGapPage
