import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useUserProfile } from '../context/UserProfileContext'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { calculateSuccessScore, getAIRecommendations } from '../services/successPredictorService'

const Icons = {
  target: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  warning: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  sparkles: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
    </svg>
  ),
  briefcase: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
}

function SuccessPredictorPage() {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const { profile, skills, loading: profileLoading } = useUserProfile()

  const [jobs, setJobs] = useState([])
  const [selectedJob, setSelectedJob] = useState(null)
  const [scores, setScores] = useState(null)
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingRecs, setLoadingRecs] = useState(false)

  // Load user's saved jobs
  useEffect(() => {
    if (user) {
      loadJobs()
    }
  }, [user])

  const loadJobs = async () => {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (!error && data) {
        setJobs(data)
      }
    } catch (err) {
      console.error('Error loading jobs:', err)
    }
  }

  // Calculate scores when job is selected
  useEffect(() => {
    if (selectedJob && profile) {
      setLoading(true)
      const result = calculateSuccessScore(selectedJob, profile, skills)
      setScores(result)
      setLoading(false)

      // Load AI recommendations
      loadRecommendations(result)
    }
  }, [selectedJob, profile, skills])

  const loadRecommendations = async (scoreData) => {
    if (!selectedJob || !scoreData) return

    setLoadingRecs(true)
    try {
      const recs = await getAIRecommendations(selectedJob, scoreData, profile)
      setRecommendations(recs)
    } catch (err) {
      console.error('Error loading recommendations:', err)
    } finally {
      setLoadingRecs(false)
    }
  }

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-400'
    if (score >= 60) return 'text-cyan-400'
    if (score >= 40) return 'text-yellow-400'
    return 'text-red-400'
  }

  const getScoreBgColor = (score) => {
    if (score >= 80) return 'bg-green-500'
    if (score >= 60) return 'bg-cyan-500'
    if (score >= 40) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getStatusIcon = (status) => {
    if (status === 'strong' || status === 'perfect' || status === 'aligned' || status === 'excellent') {
      return <span className="text-green-400">{Icons.check}</span>
    }
    if (status === 'close' || status === 'good' || status === 'partial' || status === 'fair') {
      return <span className="text-yellow-400">{Icons.warning}</span>
    }
    return <span className="text-red-400">{Icons.x}</span>
  }

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className={`min-h-screen p-6 ${isDark ? 'bg-dark-900' : 'bg-gray-50'}`}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className={`p-2 rounded-xl ${isDark ? 'bg-green-500/10' : 'bg-green-50'}`}>
              <span className="text-green-400">{Icons.target}</span>
            </div>
            <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Success Predictor
            </h1>
          </div>
          <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Predict your chances of getting an interview and offer based on your profile
          </p>
        </div>

        {/* Profile Check */}
        {(!profile.parsed_skills || profile.parsed_skills.length === 0) && (
          <div className={`mb-6 p-4 rounded-xl border ${isDark ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-yellow-50 border-yellow-200'}`}>
            <p className={`text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-700'}`}>
              <strong>Tip:</strong> Upload your resume in Settings to get more accurate predictions based on your actual skills and experience.
            </p>
          </div>
        )}

        {/* Job Selector */}
        <div className={`p-6 rounded-xl border mb-6 ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
          <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Select a Job to Analyze
          </label>
          <select
            value={selectedJob?.id || ''}
            onChange={(e) => {
              const job = jobs.find(j => j.id === e.target.value)
              setSelectedJob(job)
            }}
            className={`w-full p-3 rounded-lg border ${
              isDark
                ? 'bg-dark-700 border-white/10 text-white'
                : 'bg-gray-50 border-gray-200 text-gray-900'
            }`}
          >
            <option value="">Choose a saved job...</option>
            {jobs.map(job => (
              <option key={job.id} value={job.id}>
                {job.title} at {job.company}
              </option>
            ))}
          </select>

          {jobs.length === 0 && (
            <p className={`mt-3 text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              No saved jobs yet. Save some jobs first to analyze them.
            </p>
          )}
        </div>

        {/* Results */}
        {selectedJob && scores && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Job Info */}
            <div className={`p-4 rounded-xl border ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
                  {Icons.briefcase}
                </div>
                <div>
                  <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {selectedJob.title}
                  </h3>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {selectedJob.company} • {selectedJob.location || 'Location not specified'}
                  </p>
                </div>
              </div>
            </div>

            {/* Score Cards */}
            <div className="grid grid-cols-2 gap-4">
              {/* Interview Chance */}
              <div className={`p-6 rounded-xl border ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
                <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Interview Chance
                </h3>
                <div className={`text-4xl font-bold mb-3 ${getScoreColor(scores.interviewChance)}`}>
                  {scores.interviewChance}%
                </div>
                <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${scores.interviewChance}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className={`h-full rounded-full ${getScoreBgColor(scores.interviewChance)}`}
                  />
                </div>
              </div>

              {/* Offer Probability */}
              <div className={`p-6 rounded-xl border ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
                <h3 className={`text-sm font-medium mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Offer Probability
                </h3>
                <div className={`text-4xl font-bold mb-3 ${getScoreColor(scores.offerChance)}`}>
                  {scores.offerChance}%
                </div>
                <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${scores.offerChance}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                    className={`h-full rounded-full ${getScoreBgColor(scores.offerChance)}`}
                  />
                </div>
              </div>
            </div>

            {/* Breakdown */}
            <div className={`p-6 rounded-xl border ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
              <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Analysis Breakdown
              </h3>

              <div className="space-y-4">
                {/* Skills */}
                <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.breakdown.skills.score >= 70 ? 'strong' : scores.breakdown.skills.score >= 50 ? 'close' : 'below')}
                      <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Skills Match</span>
                    </div>
                    <span className={`font-semibold ${getScoreColor(scores.breakdown.skills.score)}`}>
                      {scores.breakdown.skills.score}%
                    </span>
                  </div>
                  {scores.breakdown.skills.matched.length > 0 && (
                    <p className={`text-sm ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                      Matched: {scores.breakdown.skills.matched.join(', ')}
                    </p>
                  )}
                  {scores.breakdown.skills.missing.length > 0 && (
                    <p className={`text-sm ${isDark ? 'text-red-400' : 'text-red-600'}`}>
                      Missing: {scores.breakdown.skills.missing.join(', ')}
                    </p>
                  )}
                </div>

                {/* Experience */}
                <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.breakdown.experience.status)}
                      <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Experience</span>
                    </div>
                    <span className={`font-semibold ${getScoreColor(scores.breakdown.experience.score)}`}>
                      {scores.breakdown.experience.score}%
                    </span>
                  </div>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {scores.breakdown.experience.details}
                  </p>
                </div>

                {/* Location */}
                <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.breakdown.location.status)}
                      <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Location</span>
                    </div>
                    <span className={`font-semibold ${getScoreColor(scores.breakdown.location.score)}`}>
                      {scores.breakdown.location.score}%
                    </span>
                  </div>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {scores.breakdown.location.details}
                  </p>
                </div>

                {/* Salary */}
                <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.breakdown.salary.status)}
                      <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Salary Alignment</span>
                    </div>
                    <span className={`font-semibold ${getScoreColor(scores.breakdown.salary.score)}`}>
                      {scores.breakdown.salary.score}%
                    </span>
                  </div>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {scores.breakdown.salary.details}
                  </p>
                </div>
              </div>
            </div>

            {/* AI Recommendations */}
            <div className={`p-6 rounded-xl border ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-purple-400">{Icons.sparkles}</span>
                <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  AI Recommendations
                </h3>
              </div>

              {loadingRecs ? (
                <div className="flex items-center gap-3 py-4">
                  <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                  <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Generating personalized recommendations...
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  {recommendations.map((rec, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-lg border-l-4 ${
                        rec.priority === 'high'
                          ? 'border-red-500 bg-red-500/5'
                          : rec.priority === 'medium'
                            ? 'border-yellow-500 bg-yellow-500/5'
                            : 'border-blue-500 bg-blue-500/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {rec.recommendation}
                        </p>
                        {rec.impact && (
                          <span className={`text-xs font-medium px-2 py-1 rounded ${
                            isDark ? 'bg-green-500/10 text-green-400' : 'bg-green-50 text-green-600'
                          }`}>
                            {rec.impact}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {!selectedJob && (
          <div className={`text-center py-16 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-green-500/20 to-cyan-500/20 flex items-center justify-center">
              {Icons.target}
            </div>
            <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Select a Job to Analyze
            </h3>
            <p className="text-sm max-w-md mx-auto">
              Choose from your saved jobs to see your predicted success rate based on skills, experience, and profile match.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default SuccessPredictorPage
