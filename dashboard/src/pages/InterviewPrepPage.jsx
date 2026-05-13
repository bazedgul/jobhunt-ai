import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useLearning } from '../context/LearningContext'
import { useUserProfile } from '../context/UserProfileContext'
import { useSubscription } from '../hooks/useSubscription'
import { useToast } from '../components/Toast'
import {
  generateInterviewQuestions,
  evaluateAnswer,
  getQuickPracticeQuestions,
  generateSessionReport
} from '../lib/interviewAI'

const Icons = {
  mic: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>
    </svg>
  ),
  play: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
  ),
  pause: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
    </svg>
  ),
  check: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  arrow: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 12h14m-7-7 7 7-7 7"/>
    </svg>
  ),
  sparkle: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
    </svg>
  ),
  target: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  history: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/>
      <path d="M12 7v5l4 2"/>
    </svg>
  ),
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

// Question categories
const QUESTION_CATEGORIES = [
  { id: 'mixed', label: 'Mixed', icon: '🎯' },
  { id: 'behavioral', label: 'Behavioral', icon: '🧠' },
  { id: 'technical', label: 'Technical', icon: '💻' },
  { id: 'situational', label: 'Situational', icon: '🎭' },
]

// Practice Mode Card
function PracticeModeCard({ mode, isActive, onClick, isDark, disabled }) {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      className={`p-4 rounded-xl border text-left transition-all ${
        isActive
          ? 'bg-neon-cyan/10 border-neon-cyan'
          : isDark
            ? 'bg-white/[0.02] border-white/10 hover:border-white/20'
            : 'bg-white border-gray-200 hover:border-gray-300'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      whileTap={disabled ? {} : { scale: 0.98 }}
    >
      <div className="text-2xl mb-2">{mode.icon}</div>
      <h3 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {mode.title}
      </h3>
      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
        {mode.description}
      </p>
      {mode.badge && (
        <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs font-medium ${
          mode.badge === 'Pro' ? 'bg-neon-purple/20 text-neon-purple' : 'bg-amber-500/20 text-amber-500'
        }`}>
          {mode.badge}
        </span>
      )}
    </motion.button>
  )
}

// Question Card Component
function QuestionCard({ question, index, total, onAnswer, onSkip, isDark, isLoading }) {
  const [answer, setAnswer] = useState('')
  const [showTips, setShowTips] = useState(false)

  return (
    <div className={`rounded-xl border p-6 ${
      isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
    }`}>
      {/* Progress */}
      <div className="flex items-center justify-between mb-4">
        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Question {index + 1} of {total}
        </span>
        <span className={`px-2 py-1 rounded text-xs ${
          question.difficulty === 'easy' ? 'bg-green-500/20 text-green-400' :
          question.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
          'bg-red-500/20 text-red-400'
        }`}>
          {question.difficulty}
        </span>
      </div>

      {/* Progress Bar */}
      <div className={`h-1 rounded-full mb-6 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
        <div
          className="h-full rounded-full bg-neon-cyan transition-all"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>

      {/* Question */}
      <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {question.question}
      </h2>

      {/* Category & Time */}
      <div className="flex items-center gap-3 mb-4">
        <span className={`px-2 py-1 rounded text-xs ${
          isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
        }`}>
          {question.category}
        </span>
        <span className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {Icons.clock} {Math.floor((question.time_limit_seconds || 120) / 60)} min
        </span>
      </div>

      {/* Tips Toggle */}
      <button
        onClick={() => setShowTips(!showTips)}
        className={`text-sm mb-4 ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}
      >
        {showTips ? 'Hide tips' : 'Show tips'}
      </button>

      <AnimatePresence>
        {showTips && question.tips && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`mb-4 p-3 rounded-lg text-sm ${
              isDark ? 'bg-neon-cyan/10 text-gray-300' : 'bg-cyan-50 text-gray-600'
            }`}
          >
            💡 {question.tips}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Answer Input */}
      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        placeholder="Type your answer here..."
        rows={6}
        className={`w-full px-4 py-3 rounded-xl border resize-none focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
          isDark
            ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
            : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
        }`}
      />

      {/* Actions */}
      <div className="flex items-center justify-between mt-4">
        <button
          onClick={onSkip}
          className={`px-4 py-2 rounded-lg text-sm ${
            isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          Skip
        </button>
        <button
          onClick={() => onAnswer(answer)}
          disabled={!answer.trim() || isLoading}
          className="px-6 py-2 bg-neon-cyan text-dark-900 rounded-lg font-medium disabled:opacity-50 flex items-center gap-2"
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            Icons.check
          )}
          Submit Answer
        </button>
      </div>
    </div>
  )
}

// Feedback Card Component
function FeedbackCard({ feedback, question, onNext, isDark }) {
  return (
    <div className={`rounded-xl border p-6 ${
      isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
    }`}>
      {/* Score */}
      <div className="flex items-center justify-between mb-6">
        <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Feedback
        </h3>
        <div className={`text-3xl font-bold ${
          feedback.score >= 80 ? 'text-green-500' :
          feedback.score >= 60 ? 'text-yellow-500' :
          'text-red-500'
        }`}>
          {feedback.score}/100
        </div>
      </div>

      {/* Rating */}
      <div className={`inline-block px-3 py-1 rounded-full text-sm font-medium mb-4 ${
        feedback.rating === 'excellent' ? 'bg-green-500/20 text-green-400' :
        feedback.rating === 'good' ? 'bg-blue-500/20 text-blue-400' :
        feedback.rating === 'fair' ? 'bg-yellow-500/20 text-yellow-400' :
        'bg-red-500/20 text-red-400'
      }`}>
        {feedback.rating?.charAt(0).toUpperCase() + feedback.rating?.slice(1)}
      </div>

      {/* Strengths */}
      {feedback.strengths?.length > 0 && (
        <div className="mb-4">
          <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-green-400' : 'text-green-600'}`}>
            ✓ Strengths
          </h4>
          <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            {feedback.strengths.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvements */}
      {feedback.improvements?.length > 0 && (
        <div className="mb-4">
          <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>
            ↑ Areas to Improve
          </h4>
          <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            {feedback.improvements.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Tips */}
      {feedback.tips?.length > 0 && (
        <div className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
          <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}>
            💡 Tips
          </h4>
          <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            {feedback.tips.slice(0, 3).map((t, i) => (
              <li key={i}>• {t}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Sample Answer */}
      {feedback.revised_answer && (
        <details className="mb-4">
          <summary className={`cursor-pointer text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            See a better answer
          </summary>
          <p className={`mt-2 p-3 rounded-lg text-sm ${isDark ? 'bg-white/5 text-gray-300' : 'bg-gray-50 text-gray-600'}`}>
            {feedback.revised_answer}
          </p>
        </details>
      )}

      {/* Next Button */}
      <button
        onClick={onNext}
        className="w-full py-3 bg-neon-cyan text-dark-900 rounded-lg font-medium flex items-center justify-center gap-2"
      >
        Next Question {Icons.arrow}
      </button>
    </div>
  )
}

// Session Complete Card
function SessionCompleteCard({ report, onNewSession, onViewHistory, isDark }) {
  return (
    <div className={`rounded-xl border p-6 text-center ${
      isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
    }`}>
      <div className="text-5xl mb-4">🎉</div>
      <h2 className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        Session Complete!
      </h2>

      {/* Score */}
      <div className={`text-6xl font-bold my-6 ${
        report.overall_score >= 80 ? 'text-green-500' :
        report.overall_score >= 60 ? 'text-yellow-500' :
        'text-red-500'
      }`}>
        {report.overall_score}
        <span className="text-2xl text-gray-500">/100</span>
      </div>

      <p className={`text-lg mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
        {report.performance_level?.replace('_', ' ')?.toUpperCase()}
      </p>

      <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
        {report.summary}
      </p>

      {/* Category Scores */}
      {report.category_scores && (
        <div className="grid grid-cols-2 gap-3 mb-6">
          {Object.entries(report.category_scores).map(([cat, score]) => (
            <div key={cat} className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
              <p className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {cat.replace('_', ' ')}
              </p>
              <p className={`text-lg font-semibold ${
                score >= 80 ? 'text-green-500' :
                score >= 60 ? 'text-yellow-500' :
                'text-red-500'
              }`}>
                {score}%
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Next Steps */}
      {report.next_steps?.length > 0 && (
        <div className={`text-left p-4 rounded-lg mb-6 ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
          <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Next Steps
          </h4>
          <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            {report.next_steps.map((step, i) => (
              <li key={i}>• {step}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onViewHistory}
          className={`flex-1 py-3 rounded-lg font-medium ${
            isDark ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-900'
          }`}
        >
          View History
        </button>
        <button
          onClick={onNewSession}
          className="flex-1 py-3 bg-neon-cyan text-dark-900 rounded-lg font-medium"
        >
          Practice Again
        </button>
      </div>
    </div>
  )
}

// Main Component
function InterviewPrepPage({ jobs = [] }) {
  const { isDark } = useTheme()
  const toast = useToast()
  const { profile } = useUserProfile()
  const { subscription, shouldShowUpgrade } = useSubscription()
  const {
    interviewSessions,
    createInterviewSession,
    updateInterviewSession,
    completeInterviewSession,
    getInterviewStats,
  } = useLearning()

  // State
  const [activeMode, setActiveMode] = useState(null) // 'quick', 'job', 'mock'
  const [selectedJob, setSelectedJob] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState('mixed')
  const [questions, setQuestions] = useState([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [currentFeedback, setCurrentFeedback] = useState(null)
  const [sessionReport, setSessionReport] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showJobSelector, setShowJobSelector] = useState(false)

  // Get jobs with scheduled interviews
  const jobsWithInterviews = jobs.filter(job =>
    job.status === 'interview' && job.interview_date
  )

  // Practice modes
  const practiceModes = [
    {
      id: 'quick',
      title: 'Quick Practice',
      description: '5 random questions for quick warm-up',
      icon: '⚡',
      badge: null,
    },
    {
      id: 'job',
      title: 'Job-Specific Prep',
      description: 'Questions tailored to your saved jobs',
      icon: '🎯',
      badge: 'Pro',
    },
    {
      id: 'mock',
      title: 'Mock Interview',
      description: 'Full interview simulation with timer',
      icon: '🎬',
      badge: 'Pro',
    },
  ]

  // Stats
  const stats = getInterviewStats()

  // Start quick practice
  const startQuickPractice = async () => {
    setIsLoading(true)
    try {
      const result = await getQuickPracticeQuestions(selectedCategory, 5)
      setQuestions(result.questions)
      setCurrentQuestionIndex(0)
      setAnswers([])
      setCurrentFeedback(null)
      setSessionReport(null)
      setActiveMode('quick')

      // Create session record
      await createInterviewSession({
        session_type: 'quick',
        target_role: profile?.target_roles?.[0] || 'General',
        questions: result.questions,
      })
    } catch (error) {
      toast.error('Error', error.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Start job-specific practice
  const startJobPractice = async (job) => {
    if (shouldShowUpgrade('interviewPrep')) {
      toast.error('Pro Required', 'Upgrade to Pro for job-specific prep')
      return
    }

    setIsLoading(true)
    try {
      const result = await generateInterviewQuestions({
        jobTitle: job.title,
        jobDescription: job.description,
        company: job.company,
        userSkills: profile?.parsed_skills?.map(s => s.name) || [],
        experienceLevel: profile?.experience_level || 'mid',
        questionCount: 10,
      })

      setQuestions(result.questions)
      setCurrentQuestionIndex(0)
      setAnswers([])
      setCurrentFeedback(null)
      setSessionReport(null)
      setSelectedJob(job)
      setActiveMode('job')

      await createInterviewSession({
        session_type: 'job_specific',
        job_id: job.id,
        target_role: job.title,
        company_name: job.company,
        job_title: job.title,
        questions: result.questions,
      })
    } catch (error) {
      toast.error('Error', error.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Start mock interview
  const startMockInterview = async () => {
    if (shouldShowUpgrade('interviewPrep')) {
      toast.error('Pro Required', 'Upgrade to Pro for Mock Interview')
      return
    }

    setIsLoading(true)
    try {
      const targetRole = profile?.target_roles?.[0] || 'Software Engineer'
      const result = await generateInterviewQuestions({
        jobTitle: targetRole,
        jobDescription: `Full mock interview for ${targetRole} position. Include a mix of behavioral, technical, and situational questions.`,
        company: 'Tech Company',
        userSkills: profile?.parsed_skills?.map(s => s.name) || [],
        experienceLevel: profile?.experience_level || 'mid',
        questionCount: 8,
        questionTypes: ['behavioral', 'technical', 'situational'],
      })

      setQuestions(result.questions)
      setCurrentQuestionIndex(0)
      setAnswers([])
      setCurrentFeedback(null)
      setSessionReport(null)
      setActiveMode('mock')

      await createInterviewSession({
        session_type: 'mock',
        target_role: targetRole,
        questions: result.questions,
      })
    } catch (error) {
      toast.error('Error', error.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Handle answer submission
  const handleAnswer = async (answer) => {
    const question = questions[currentQuestionIndex]
    setIsLoading(true)

    try {
      const feedback = await evaluateAnswer({
        question: question.question,
        userAnswer: answer,
        jobTitle: selectedJob?.title || profile?.target_roles?.[0] || 'General',
        idealPoints: question.key_points || [],
      })

      const newAnswer = {
        question_id: question.id,
        answer,
        feedback,
        score: feedback.score,
      }

      setAnswers(prev => [...prev, newAnswer])
      setCurrentFeedback(feedback)
    } catch (error) {
      toast.error('Error', 'Failed to evaluate answer')
      // Continue anyway
      setAnswers(prev => [...prev, { answer, score: 0 }])
      handleNext()
    } finally {
      setIsLoading(false)
    }
  }

  // Handle next question
  const handleNext = async () => {
    setCurrentFeedback(null)

    if (currentQuestionIndex + 1 >= questions.length) {
      // Session complete - generate report
      setIsLoading(true)
      try {
        const report = await generateSessionReport({
          questions,
          answers,
          scores: answers.map(a => a.score),
          jobTitle: selectedJob?.title || 'General Practice',
          duration: Math.round((Date.now() - Date.now()) / 60000), // Simplified
        })
        setSessionReport(report)
      } catch (error) {
        // Show basic report
        const avgScore = Math.round(
          answers.reduce((sum, a) => sum + (a.score || 0), 0) / answers.length
        )
        setSessionReport({
          overall_score: avgScore,
          performance_level: avgScore >= 80 ? 'strong' : avgScore >= 60 ? 'competent' : 'developing',
          summary: 'Practice session completed. Keep practicing to improve!',
        })
      } finally {
        setIsLoading(false)
      }
    } else {
      setCurrentQuestionIndex(prev => prev + 1)
    }
  }

  // Handle skip
  const handleSkip = () => {
    setAnswers(prev => [...prev, { answer: '', score: 0, skipped: true }])
    handleNext()
  }

  // Reset session
  const resetSession = () => {
    setActiveMode(null)
    setSelectedJob(null)
    setQuestions([])
    setCurrentQuestionIndex(0)
    setAnswers([])
    setCurrentFeedback(null)
    setSessionReport(null)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      {!activeMode && (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Sessions</p>
              <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.totalSessions}</p>
            </div>
            <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Avg Score</p>
              <p className={`text-2xl font-bold ${
                stats.avgScore >= 80 ? 'text-green-500' :
                stats.avgScore >= 60 ? 'text-yellow-500' :
                'text-red-500'
              }`}>{stats.avgScore}%</p>
            </div>
            <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Practice Time</p>
              <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.totalTime}m</p>
            </div>
            <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Improvement</p>
              <p className={`text-2xl font-bold ${stats.improvement >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {stats.improvement >= 0 ? '+' : ''}{stats.improvement}%
              </p>
            </div>
          </div>

          {/* Practice Modes */}
          <div>
            <h2 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Choose Practice Mode
            </h2>
            <div className="grid md:grid-cols-3 gap-4">
              {practiceModes.map(mode => (
                <PracticeModeCard
                  key={mode.id}
                  mode={mode}
                  isActive={false}
                  onClick={() => {
                    if (mode.id === 'quick') {
                      startQuickPractice()
                    } else if (mode.badge && shouldShowUpgrade('interviewPrep')) {
                      toast.error('Pro Required', `Upgrade to Pro for ${mode.title}`)
                    } else if (mode.id === 'job') {
                      // Show job selector for job-specific prep
                      if (jobs.length === 0) {
                        toast.error('No Jobs', 'Add some jobs first to practice with job-specific questions')
                      } else {
                        setShowJobSelector(true)
                      }
                    } else if (mode.id === 'mock') {
                      // Start mock interview with general questions
                      startMockInterview()
                    }
                  }}
                  isDark={isDark}
                  disabled={isLoading}
                />
              ))}
            </div>
          </div>

          {/* Category Selection for Quick Practice */}
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
            <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Question Category
            </h3>
            <div className="flex flex-wrap gap-2">
              {QUESTION_CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    selectedCategory === cat.id
                      ? 'bg-neon-cyan text-dark-900'
                      : isDark
                        ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat.icon} {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Upcoming Interviews */}
          {jobsWithInterviews.length > 0 && (
            <div>
              <h2 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Upcoming Interviews - Prepare Now
              </h2>
              <div className="space-y-3">
                {jobsWithInterviews.slice(0, 3).map(job => (
                  <motion.button
                    key={job.id}
                    onClick={() => startJobPractice(job)}
                    className={`w-full p-4 rounded-xl border text-left flex items-center justify-between ${
                      isDark
                        ? 'bg-white/[0.02] border-white/10 hover:border-neon-cyan/50'
                        : 'bg-white border-gray-200 hover:border-cyan-500'
                    }`}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                  >
                    <div>
                      <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {job.title}
                      </h3>
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {job.company} • {new Date(job.interview_date).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="px-3 py-1.5 bg-neon-cyan/10 text-neon-cyan rounded-lg text-sm font-medium">
                      Prepare
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* History */}
          {interviewSessions.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Recent Sessions
                </h2>
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className={`text-sm ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}
                >
                  {showHistory ? 'Hide' : 'View All'}
                </button>
              </div>
              <div className="space-y-2">
                {interviewSessions.slice(0, showHistory ? 10 : 3).map(session => (
                  <div
                    key={session.id}
                    className={`p-3 rounded-lg flex items-center justify-between ${
                      isDark ? 'bg-white/5' : 'bg-gray-50'
                    }`}
                  >
                    <div>
                      <p className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {session.target_role || 'Quick Practice'}
                      </p>
                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {new Date(session.created_at).toLocaleDateString()} • {session.session_type}
                      </p>
                    </div>
                    <span className={`text-lg font-semibold ${
                      session.overall_score >= 80 ? 'text-green-500' :
                      session.overall_score >= 60 ? 'text-yellow-500' :
                      'text-red-500'
                    }`}>
                      {session.overall_score || '-'}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Active Practice Session */}
      {activeMode && !sessionReport && (
        <div>
          {/* Session Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {activeMode === 'quick' ? 'Quick Practice' : selectedJob?.title || 'Interview Practice'}
              </h2>
              {selectedJob && (
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {selectedJob.company}
                </p>
              )}
            </div>
            <button
              onClick={resetSession}
              className={`p-2 rounded-lg ${isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'}`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Question or Feedback */}
          {isLoading && !currentFeedback ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                  {questions.length === 0 ? 'Generating questions...' : 'Evaluating answer...'}
                </p>
              </div>
            </div>
          ) : currentFeedback ? (
            <FeedbackCard
              feedback={currentFeedback}
              question={questions[currentQuestionIndex]}
              onNext={handleNext}
              isDark={isDark}
            />
          ) : questions[currentQuestionIndex] ? (
            <QuestionCard
              question={questions[currentQuestionIndex]}
              index={currentQuestionIndex}
              total={questions.length}
              onAnswer={handleAnswer}
              onSkip={handleSkip}
              isDark={isDark}
              isLoading={isLoading}
            />
          ) : null}
        </div>
      )}

      {/* Session Complete */}
      {sessionReport && (
        <SessionCompleteCard
          report={sessionReport}
          onNewSession={resetSession}
          onViewHistory={() => {
            resetSession()
            setShowHistory(true)
          }}
          isDark={isDark}
        />
      )}

      {/* Job Selector Modal */}
      <AnimatePresence>
        {showJobSelector && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
            onClick={() => setShowJobSelector(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md max-h-[70vh] overflow-y-auto rounded-2xl p-6 ${
                isDark ? 'bg-dark-800' : 'bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Select a Job to Practice
                </h3>
                <button
                  onClick={() => setShowJobSelector(false)}
                  className={isDark ? 'text-gray-400' : 'text-gray-500'}
                >
                  {Icons.x}
                </button>
              </div>

              <div className="space-y-2">
                {jobs.map(job => (
                  <button
                    key={job.id}
                    onClick={() => {
                      setShowJobSelector(false)
                      startJobPractice(job)
                    }}
                    className={`w-full p-4 rounded-xl border text-left transition-all ${
                      isDark
                        ? 'bg-white/[0.02] border-white/10 hover:border-neon-cyan/50'
                        : 'bg-gray-50 border-gray-200 hover:border-cyan-500'
                    }`}
                  >
                    <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {job.title}
                    </h4>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {job.company}
                    </p>
                    {job.status === 'interview' && job.interview_date && (
                      <span className="inline-block mt-2 px-2 py-0.5 bg-neon-cyan/10 text-neon-cyan rounded text-xs">
                        Interview: {new Date(job.interview_date).toLocaleDateString()}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {jobs.length === 0 && (
                <p className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  No jobs found. Add jobs to practice with job-specific questions.
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default InterviewPrepPage
