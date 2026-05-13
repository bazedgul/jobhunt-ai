/**
 * Smart Job Matcher
 * Phase 7: AI-powered job matching using Intent Prediction
 * Analyzes jobs against user profile for intelligent scoring
 */

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useFreelancePlatform } from '../../context/FreelancePlatformContext'
import toast from 'react-hot-toast'

// =====================================================
// ICONS
// =====================================================
const Icons = {
  brain: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2a8 8 0 0 0-8 8c0 5 8 12 8 12s8-7 8-12a8 8 0 0 0-8-8z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  sparkles: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
      <path d="M5 19l1 3 1-3 3-1-3-1-1-3-1 3-3 1 3 1z"/>
      <path d="M19 12l1 3 1-3 3-1-3-1-1-3-1 3-3 1 3 1z"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  target: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  zap: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  chevronLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  chevronsLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>
    </svg>
  ),
  chevronsRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>
    </svg>
  ),
}

// =====================================================
// SKILL MATCH COMPONENT
// =====================================================
function SkillMatch({ skill, matched, isDark }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
      matched
        ? 'bg-green-500/20 text-green-500'
        : isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'
    }`}>
      {matched && <span className="w-3 h-3">{Icons.check}</span>}
      {skill}
    </span>
  )
}

// =====================================================
// JOB MATCH CARD
// =====================================================
function JobMatchCard({ job, matchData, onGenerateProposal, isDark }) {
  const [expanded, setExpanded] = useState(false)

  const getScoreColor = (score) => {
    if (score >= 85) return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30'
    if (score >= 70) return 'text-green-500 bg-green-500/10 border-green-500/30'
    if (score >= 50) return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30'
    return 'text-red-500 bg-red-500/10 border-red-500/30'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border overflow-hidden ${
        isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
      }`}
    >
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {job.title}
            </h4>
            <div className="flex items-center gap-2 mt-1">
              <span
                className="px-2 py-0.5 rounded text-xs font-medium"
                style={{ backgroundColor: job.platform?.color + '20', color: job.platform?.color }}
              >
                {job.platform?.display_name || job.source}
              </span>
              {job.company && (
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {job.company}
                </span>
              )}
            </div>
          </div>

          {/* AI Score */}
          <div className={`px-4 py-2 rounded-xl border ${getScoreColor(matchData.score)}`}>
            <div className="text-center">
              <p className="text-2xl font-bold">{matchData.score}</p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>AI Match</p>
            </div>
          </div>
        </div>

        {/* Match Breakdown */}
        <div className="grid grid-cols-4 gap-2 mt-4">
          {[
            { label: 'Skills', value: matchData.skillMatch },
            { label: 'Budget', value: matchData.budgetMatch },
            { label: 'Experience', value: matchData.experienceMatch },
            { label: 'Availability', value: matchData.availabilityMatch },
          ].map(item => (
            <div key={item.label} className={`text-center p-2 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
              <p className={`text-lg font-medium ${
                item.value >= 80 ? 'text-green-500' :
                item.value >= 60 ? 'text-yellow-500' : 'text-red-500'
              }`}>
                {item.value}%
              </p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{item.label}</p>
            </div>
          ))}
        </div>

        {/* Skills Tags */}
        <div className="flex flex-wrap gap-1 mt-3">
          {(job.skills_required || job.skills || []).slice(0, 8).map((skill, i) => (
            <SkillMatch
              key={i}
              skill={skill}
              matched={matchData.matchedSkills?.includes(skill.toLowerCase())}
              isDark={isDark}
            />
          ))}
        </div>

        {/* AI Insights */}
        {matchData.insights && (
          <div className={`mt-3 p-3 rounded-lg ${isDark ? 'bg-cyan-900/20 border border-cyan-500/30' : 'bg-cyan-50 border border-cyan-200'}`}>
            <p className={`text-sm ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>
              <span className="font-medium">AI Insight:</span> {matchData.insights}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4">
          <button
            onClick={() => onGenerateProposal(job)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-medium transition-colors"
          >
            {Icons.sparkles}
            Generate AI Proposal
          </button>
          <button
            onClick={() => setExpanded(!expanded)}
            className={`px-4 py-2 rounded-lg font-medium ${
              isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'
            } ${isDark ? 'text-white' : 'text-gray-900'}`}
          >
            {expanded ? 'Less' : 'More'}
          </button>
        </div>
      </div>

      {/* Expanded Details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
          >
            <div className="p-4">
              <h5 className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Job Description
              </h5>
              <p className={`text-sm whitespace-pre-wrap ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {job.description?.substring(0, 500) || 'No description available'}
                {job.description?.length > 500 && '...'}
              </p>

              {/* Why Good Fit */}
              {matchData.whyGoodFit && matchData.whyGoodFit.length > 0 && (
                <div className="mt-4">
                  <h5 className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Why You're a Good Fit
                  </h5>
                  <ul className="space-y-1">
                    {matchData.whyGoodFit.map((reason, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-green-500 mt-0.5">{Icons.check}</span>
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Concerns */}
              {matchData.concerns && matchData.concerns.length > 0 && (
                <div className="mt-4">
                  <h5 className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Potential Concerns
                  </h5>
                  <ul className="space-y-1">
                    {matchData.concerns.map((concern, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-yellow-500 mt-0.5">!</span>
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{concern}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// =====================================================
// MAIN SMART JOB MATCHER
// =====================================================
function SmartJobMatcher({ isOpen, onClose, onGenerateProposal }) {
  const { isDark } = useTheme()
  const { jobs, extensionJobs, profile } = useFreelancePlatform()
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [matchedJobs, setMatchedJobs] = useState([])
  const [sortBy, setSortBy] = useState('score') // score, recent, budget

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  // AI Match Analysis
  const analyzeJobMatch = (job) => {
    const userSkills = (profile?.skills || []).map(s => s.toLowerCase())
    const jobSkills = (job.skills_required || job.skills || []).map(s => s.toLowerCase())
    const jobText = `${job.title} ${job.description || ''}`.toLowerCase()

    // Skill matching
    const matchedSkills = userSkills.filter(skill =>
      jobSkills.includes(skill) || jobText.includes(skill)
    )
    const skillMatch = userSkills.length > 0
      ? Math.round((matchedSkills.length / Math.min(userSkills.length, jobSkills.length || 1)) * 100)
      : 50

    // Budget matching (simplified)
    const budgetMatch = job.budget_max || job.salary_max
      ? (job.budget_min || job.salary_min || 0) >= (profile?.min_rate || 0) ? 90 : 60
      : 70

    // Experience matching
    const experienceLevel = job.experience_level || 'mid'
    const userExperience = profile?.experience_level || 'mid'
    const experienceLevels = ['entry', 'mid', 'senior']
    const expDiff = Math.abs(experienceLevels.indexOf(experienceLevel) - experienceLevels.indexOf(userExperience))
    const experienceMatch = expDiff === 0 ? 100 : expDiff === 1 ? 70 : 40

    // Availability matching (simplified - assume always available)
    const availabilityMatch = 85

    // Calculate overall score
    const score = Math.round(
      (skillMatch * 0.4) +
      (budgetMatch * 0.25) +
      (experienceMatch * 0.2) +
      (availabilityMatch * 0.15)
    )

    // Generate insights
    let insights = ''
    if (score >= 85) {
      insights = 'Excellent match! Your skills align perfectly with this job requirements.'
    } else if (score >= 70) {
      insights = 'Good match. You have most of the required skills for this position.'
    } else if (score >= 50) {
      insights = 'Moderate match. Consider highlighting transferable skills in your proposal.'
    } else {
      insights = 'This job may require skills outside your current expertise.'
    }

    // Why good fit
    const whyGoodFit = []
    if (matchedSkills.length > 0) {
      whyGoodFit.push(`You have ${matchedSkills.length} matching skills: ${matchedSkills.slice(0, 3).join(', ')}`)
    }
    if (budgetMatch >= 80) {
      whyGoodFit.push('Budget aligns with your rate expectations')
    }
    if (experienceMatch >= 80) {
      whyGoodFit.push('Experience level is a perfect match')
    }

    // Concerns
    const concerns = []
    if (skillMatch < 50) {
      const missingSkills = jobSkills.filter(s => !userSkills.includes(s)).slice(0, 3)
      if (missingSkills.length > 0) {
        concerns.push(`Missing skills: ${missingSkills.join(', ')}`)
      }
    }
    if (budgetMatch < 60) {
      concerns.push('Budget may be below your preferred rate')
    }

    return {
      score,
      skillMatch,
      budgetMatch,
      experienceMatch,
      availabilityMatch,
      matchedSkills,
      insights,
      whyGoodFit,
      concerns,
    }
  }

  // Run AI Analysis on all jobs
  const runAnalysis = async () => {
    setIsAnalyzing(true)

    try {
      // Combine database jobs and extension jobs
      const allJobs = [
        ...jobs,
        ...(extensionJobs || []).map(j => ({
          ...j,
          platform: { display_name: j.source, color: '#6366f1' }
        }))
      ]

      // Analyze each job
      const analyzed = allJobs.map(job => ({
        job,
        matchData: analyzeJobMatch(job)
      }))

      // Sort by score
      analyzed.sort((a, b) => b.matchData.score - a.matchData.score)

      handleAnalysisComplete(analyzed)
      toast.success(`Analyzed ${analyzed.length} jobs!`)
    } catch (error) {
      console.error('Analysis error:', error)
      toast.error('Failed to analyze jobs')
    } finally {
      setIsAnalyzing(false)
    }
  }

  // Sort matched jobs
  const sortedJobs = useMemo(() => {
    return [...matchedJobs].sort((a, b) => {
      if (sortBy === 'score') return b.matchData.score - a.matchData.score
      if (sortBy === 'recent') return new Date(b.job.created_at || 0) - new Date(a.job.created_at || 0)
      if (sortBy === 'budget') return (b.job.budget_max || 0) - (a.job.budget_max || 0)
      return 0
    })
  }, [matchedJobs, sortBy])

  // Pagination calculations
  const totalPages = Math.ceil(sortedJobs.length / itemsPerPage)
  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    return sortedJobs.slice(startIndex, startIndex + itemsPerPage)
  }, [sortedJobs, currentPage, itemsPerPage])

  // Reset page when sort changes
  const handleSortChange = (newSort) => {
    setSortBy(newSort)
    setCurrentPage(1)
  }

  // Reset page when new analysis runs
  const handleAnalysisComplete = (analyzed) => {
    setMatchedJobs(analyzed)
    setCurrentPage(1)
  }

  if (!isOpen) return null

  return (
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
        className={`w-full max-w-4xl rounded-2xl overflow-hidden ${isDark ? 'bg-gray-900' : 'bg-white'} max-h-[90vh] flex flex-col`}
      >
        {/* Header */}
        <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
          <div>
            <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {Icons.brain}
              Smart Job Matcher
            </h2>
            <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              AI-powered job matching based on your profile
            </p>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
          >
            {Icons.x}
          </button>
        </div>

        {/* Controls */}
        <div className={`px-6 py-3 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
          <div className="flex items-center gap-2">
            <button
              onClick={runAnalysis}
              disabled={isAnalyzing}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                isAnalyzing
                  ? 'bg-gray-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700'
              } text-white`}
            >
              {isAnalyzing ? (
                <><span className="animate-spin">{Icons.refresh}</span> Analyzing...</>
              ) : (
                <>{Icons.zap} Run AI Analysis</>
              )}
            </button>
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {jobs.length + (extensionJobs?.length || 0)} jobs available
            </span>
          </div>

          {/* Sort & Items per page */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Show:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value))
                  setCurrentPage(1)
                }}
                className={`px-2 py-1.5 rounded-lg border ${
                  isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'
                }`}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className={`px-3 py-1.5 rounded-lg border ${
                  isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'
                }`}
              >
                <option value="score">AI Score</option>
                <option value="recent">Most Recent</option>
                <option value="budget">Highest Budget</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {matchedJobs.length === 0 ? (
            <div className="text-center py-16">
              <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center ${
                isDark ? 'bg-gray-800' : 'bg-gray-100'
              }`}>
                {Icons.target}
              </div>
              <h3 className={`mt-4 font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Ready to Match
              </h3>
              <p className={`mt-2 max-w-md mx-auto ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Click "Run AI Analysis" to analyze all your saved jobs and find the best matches based on your profile.
              </p>
              {!profile?.skills?.length && (
                <p className={`mt-4 text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>
                  Tip: Set up your profile skills for better matching accuracy.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Top Matches Banner */}
              {sortedJobs.filter(j => j.matchData.score >= 80).length > 0 && (
                <div className={`p-4 rounded-xl ${
                  isDark ? 'bg-gradient-to-r from-green-900/30 to-emerald-900/30 border border-green-500/30'
                    : 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200'
                }`}>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    🎯 {sortedJobs.filter(j => j.matchData.score >= 80).length} High-Match Jobs Found!
                  </p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    These jobs match 80%+ with your profile
                  </p>
                </div>
              )}

              {/* Pagination Info */}
              <div className={`flex items-center justify-between text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                <span>
                  Showing {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, sortedJobs.length)} of {sortedJobs.length} jobs
                </span>
                <span>Page {currentPage} of {totalPages}</span>
              </div>

              {/* Job Cards - Paginated */}
              {paginatedJobs.map((item, i) => (
                <JobMatchCard
                  key={item.job.id || i}
                  job={item.job}
                  matchData={item.matchData}
                  onGenerateProposal={onGenerateProposal}
                  isDark={isDark}
                />
              ))}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className={`flex items-center justify-center gap-2 p-4 rounded-xl border ${
                  isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
                }`}>
                  {/* First page */}
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className={`p-2 rounded-lg transition-colors ${
                      currentPage === 1
                        ? 'opacity-50 cursor-not-allowed'
                        : isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                    } ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                  >
                    {Icons.chevronsLeft}
                  </button>

                  {/* Previous page */}
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className={`p-2 rounded-lg transition-colors ${
                      currentPage === 1
                        ? 'opacity-50 cursor-not-allowed'
                        : isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                    } ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                  >
                    {Icons.chevronLeft}
                  </button>

                  {/* Page numbers */}
                  {(() => {
                    const pages = []
                    const maxVisible = 5
                    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
                    let end = Math.min(totalPages, start + maxVisible - 1)
                    if (end - start < maxVisible - 1) {
                      start = Math.max(1, end - maxVisible + 1)
                    }

                    if (start > 1) {
                      pages.push(
                        <button
                          key={1}
                          onClick={() => setCurrentPage(1)}
                          className={`w-8 h-8 rounded-lg text-sm font-medium ${
                            isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                          }`}
                        >
                          1
                        </button>
                      )
                      if (start > 2) {
                        pages.push(<span key="ellipsis1" className={isDark ? 'text-gray-500' : 'text-gray-400'}>...</span>)
                      }
                    }

                    for (let i = start; i <= end; i++) {
                      pages.push(
                        <button
                          key={i}
                          onClick={() => setCurrentPage(i)}
                          className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                            i === currentPage
                              ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white'
                              : isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                          }`}
                        >
                          {i}
                        </button>
                      )
                    }

                    if (end < totalPages) {
                      if (end < totalPages - 1) {
                        pages.push(<span key="ellipsis2" className={isDark ? 'text-gray-500' : 'text-gray-400'}>...</span>)
                      }
                      pages.push(
                        <button
                          key={totalPages}
                          onClick={() => setCurrentPage(totalPages)}
                          className={`w-8 h-8 rounded-lg text-sm font-medium ${
                            isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                          }`}
                        >
                          {totalPages}
                        </button>
                      )
                    }

                    return pages
                  })()}

                  {/* Next page */}
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className={`p-2 rounded-lg transition-colors ${
                      currentPage === totalPages
                        ? 'opacity-50 cursor-not-allowed'
                        : isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                    } ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                  >
                    {Icons.chevronRight}
                  </button>

                  {/* Last page */}
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className={`p-2 rounded-lg transition-colors ${
                      currentPage === totalPages
                        ? 'opacity-50 cursor-not-allowed'
                        : isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                    } ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                  >
                    {Icons.chevronsRight}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

export default SmartJobMatcher
