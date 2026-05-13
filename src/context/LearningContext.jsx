import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'

const LearningContext = createContext(null)

export function LearningProvider({ children }) {
  const { user } = useAuth()

  // Interview Prep State
  const [interviewSessions, setInterviewSessions] = useState([])
  const [currentSession, setCurrentSession] = useState(null)

  // Learning Paths State
  const [learningPaths, setLearningPaths] = useState([])
  const [activePath, setActivePath] = useState(null)
  const [learningProgress, setLearningProgress] = useState([])

  // Achievements
  const [achievements, setAchievements] = useState([])

  // Loading states
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Load data when user changes
  useEffect(() => {
    if (user) {
      loadAllData()
    } else {
      resetState()
    }
  }, [user])

  const resetState = () => {
    setInterviewSessions([])
    setCurrentSession(null)
    setLearningPaths([])
    setActivePath(null)
    setLearningProgress([])
    setAchievements([])
    setLoading(false)
  }

  const loadAllData = async () => {
    if (!user) return
    setLoading(true)

    try {
      await Promise.all([
        loadInterviewSessions(),
        loadLearningPaths(),
        loadAchievements(),
      ])
    } catch (error) {
      console.error('Error loading learning data:', error)
    } finally {
      setLoading(false)
    }
  }

  // ==========================================
  // Interview Prep Functions
  // ==========================================

  const loadInterviewSessions = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('interview_prep')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (data && !error) {
        setInterviewSessions(data)
      }
    } catch (error) {
      console.error('Error loading interview sessions:', error)
    }
  }

  const createInterviewSession = useCallback(async (sessionData) => {
    if (!user) return { error: 'Not authenticated' }
    setSaving(true)

    try {
      const { data, error } = await supabase
        .from('interview_prep')
        .insert({
          user_id: user.id,
          ...sessionData,
          started_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) throw error

      setInterviewSessions(prev => [data, ...prev])
      setCurrentSession(data)
      return { data, error: null }
    } catch (error) {
      console.error('Error creating session:', error)
      return { data: null, error }
    } finally {
      setSaving(false)
    }
  }, [user])

  const updateInterviewSession = useCallback(async (sessionId, updates) => {
    if (!user) return { error: 'Not authenticated' }
    setSaving(true)

    try {
      const { data, error } = await supabase
        .from('interview_prep')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', sessionId)
        .eq('user_id', user.id)
        .select()
        .single()

      if (error) throw error

      setInterviewSessions(prev =>
        prev.map(s => s.id === sessionId ? data : s)
      )
      if (currentSession?.id === sessionId) {
        setCurrentSession(data)
      }
      return { data, error: null }
    } catch (error) {
      console.error('Error updating session:', error)
      return { data: null, error }
    } finally {
      setSaving(false)
    }
  }, [user, currentSession])

  const completeInterviewSession = useCallback(async (sessionId, results) => {
    return updateInterviewSession(sessionId, {
      status: 'completed',
      completed_at: new Date().toISOString(),
      overall_score: results.overall_score,
      confidence_level: results.confidence_level,
      strengths: results.strengths,
      improvements: results.improvements,
      duration_minutes: results.duration_minutes,
    })
  }, [updateInterviewSession])

  const deleteInterviewSession = useCallback(async (sessionId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { error } = await supabase
        .from('interview_prep')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', user.id)

      if (error) throw error

      setInterviewSessions(prev => prev.filter(s => s.id !== sessionId))
      if (currentSession?.id === sessionId) {
        setCurrentSession(null)
      }
      return { error: null }
    } catch (error) {
      console.error('Error deleting session:', error)
      return { error }
    }
  }, [user, currentSession])

  // Get sessions for a specific job
  const getSessionsForJob = useCallback((jobId) => {
    return interviewSessions.filter(s => s.job_id === jobId)
  }, [interviewSessions])

  // Get interview stats
  const getInterviewStats = useCallback(() => {
    const completed = interviewSessions.filter(s => s.status === 'completed')
    const totalSessions = completed.length
    const avgScore = totalSessions > 0
      ? Math.round(completed.reduce((sum, s) => sum + (s.overall_score || 0), 0) / totalSessions)
      : 0
    const totalTime = completed.reduce((sum, s) => sum + (s.duration_minutes || 0), 0)

    return {
      totalSessions,
      avgScore,
      totalTime,
      lastSession: completed[0] || null,
      improvement: calculateImprovement(completed),
    }
  }, [interviewSessions])

  const calculateImprovement = (sessions) => {
    if (sessions.length < 2) return 0
    const recent = sessions.slice(0, 5)
    const older = sessions.slice(5, 10)
    if (older.length === 0) return 0

    const recentAvg = recent.reduce((sum, s) => sum + (s.overall_score || 0), 0) / recent.length
    const olderAvg = older.reduce((sum, s) => sum + (s.overall_score || 0), 0) / older.length

    return Math.round(recentAvg - olderAvg)
  }

  // ==========================================
  // Learning Paths Functions
  // ==========================================

  const loadLearningPaths = async () => {
    if (!user) return

    try {
      const { data: paths, error: pathsError } = await supabase
        .from('learning_paths')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (paths && !pathsError) {
        setLearningPaths(paths)
        const active = paths.find(p => p.status === 'active')
        if (active) setActivePath(active)
      }

      // Load progress for all paths
      const { data: progress, error: progressError } = await supabase
        .from('learning_progress')
        .select('*')
        .eq('user_id', user.id)

      if (progress && !progressError) {
        setLearningProgress(progress)
      }
    } catch (error) {
      console.error('Error loading learning paths:', error)
    }
  }

  const createLearningPath = useCallback(async (pathData) => {
    if (!user) return { error: 'Not authenticated' }
    setSaving(true)

    try {
      const { data, error } = await supabase
        .from('learning_paths')
        .insert({
          user_id: user.id,
          ...pathData,
          total_skills: pathData.skills?.length || 0,
          completed_skills: 0,
          progress_percent: 0,
          started_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) throw error

      setLearningPaths(prev => [data, ...prev])
      if (!activePath) setActivePath(data)
      return { data, error: null }
    } catch (error) {
      console.error('Error creating learning path:', error)
      return { data: null, error }
    } finally {
      setSaving(false)
    }
  }, [user, activePath])

  const updateLearningPath = useCallback(async (pathId, updates) => {
    if (!user) return { error: 'Not authenticated' }
    setSaving(true)

    try {
      const { data, error } = await supabase
        .from('learning_paths')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', pathId)
        .eq('user_id', user.id)
        .select()
        .single()

      if (error) throw error

      setLearningPaths(prev =>
        prev.map(p => p.id === pathId ? data : p)
      )
      if (activePath?.id === pathId) {
        setActivePath(data)
      }
      return { data, error: null }
    } catch (error) {
      console.error('Error updating learning path:', error)
      return { data: null, error }
    } finally {
      setSaving(false)
    }
  }, [user, activePath])

  const updateSkillProgress = useCallback(async (pathId, skillName, status, hoursSpent = 0) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      // Build upsert data without undefined values
      const upsertData = {
        user_id: user.id,
        path_id: pathId,
        skill_name: skillName,
        status,
        hours_spent: hoursSpent,
        updated_at: new Date().toISOString(),
      }

      // Only add timestamps when relevant
      if (status === 'in_progress') {
        upsertData.started_at = new Date().toISOString()
      }
      if (status === 'completed') {
        upsertData.completed_at = new Date().toISOString()
      }

      // Upsert skill progress
      const { data: progressData, error: progressError } = await supabase
        .from('learning_progress')
        .upsert(upsertData, {
          onConflict: 'user_id,path_id,skill_name'
        })
        .select()
        .single()

      if (progressError) {
        console.error('Supabase upsert error:', progressError)
        throw progressError
      }

      // Update local state
      setLearningProgress(prev => {
        const existing = prev.findIndex(p =>
          p.path_id === pathId && p.skill_name === skillName
        )
        if (existing >= 0) {
          const updated = [...prev]
          updated[existing] = progressData
          return updated
        }
        return [...prev, progressData]
      })

      // Update path progress
      const pathProgress = learningProgress.filter(p => p.path_id === pathId)
      const completedCount = pathProgress.filter(p => p.status === 'completed').length +
        (status === 'completed' ? 1 : 0)
      const path = learningPaths.find(p => p.id === pathId)

      if (path) {
        const progressPercent = Math.round((completedCount / path.total_skills) * 100)
        await updateLearningPath(pathId, {
          completed_skills: completedCount,
          progress_percent: progressPercent,
          status: progressPercent >= 100 ? 'completed' : 'active',
          completed_at: progressPercent >= 100 ? new Date().toISOString() : null,
        })
      }

      return { data: progressData, error: null }
    } catch (error) {
      console.error('Error updating skill progress:', error)
      return { data: null, error }
    }
  }, [user, learningProgress, learningPaths, updateLearningPath])

  const deleteLearningPath = useCallback(async (pathId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      // Delete progress first
      await supabase
        .from('learning_progress')
        .delete()
        .eq('path_id', pathId)

      // Delete path
      const { error } = await supabase
        .from('learning_paths')
        .delete()
        .eq('id', pathId)
        .eq('user_id', user.id)

      if (error) throw error

      setLearningPaths(prev => prev.filter(p => p.id !== pathId))
      setLearningProgress(prev => prev.filter(p => p.path_id !== pathId))
      if (activePath?.id === pathId) {
        setActivePath(learningPaths.find(p => p.id !== pathId && p.status === 'active') || null)
      }
      return { error: null }
    } catch (error) {
      console.error('Error deleting learning path:', error)
      return { error }
    }
  }, [user, activePath, learningPaths])

  // Get learning stats
  const getLearningStats = useCallback(() => {
    const totalPaths = learningPaths.length
    const activePaths = learningPaths.filter(p => p.status === 'active').length
    const completedPaths = learningPaths.filter(p => p.status === 'completed').length
    const totalSkillsLearned = learningProgress.filter(p => p.status === 'completed').length
    const totalHours = learningProgress.reduce((sum, p) => sum + (p.hours_spent || 0), 0)

    return {
      totalPaths,
      activePaths,
      completedPaths,
      totalSkillsLearned,
      totalHours: Math.round(totalHours),
      currentStreak: calculateStreak(),
    }
  }, [learningPaths, learningProgress])

  const calculateStreak = () => {
    // Simplified streak calculation
    const recentProgress = learningProgress
      .filter(p => p.updated_at)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))

    if (recentProgress.length === 0) return 0

    const lastUpdate = new Date(recentProgress[0].updated_at)
    const daysSince = Math.floor((Date.now() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24))

    return daysSince <= 1 ? Math.min(recentProgress.length, 30) : 0
  }

  // ==========================================
  // Achievements Functions
  // ==========================================

  const loadAchievements = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('user_achievements')
        .select('*')
        .eq('user_id', user.id)

      if (data && !error) {
        setAchievements(data)
      }
    } catch (error) {
      console.error('Error loading achievements:', error)
    }
  }

  const checkAndUnlockAchievements = useCallback(async () => {
    // This would check various conditions and unlock achievements
    // Simplified for now
    const stats = {
      ...getInterviewStats(),
      ...getLearningStats(),
    }

    const achievementConditions = [
      { type: 'first_interview', condition: stats.totalSessions >= 1 },
      { type: 'interview_streak_5', condition: stats.totalSessions >= 5 },
      { type: 'interview_streak_10', condition: stats.totalSessions >= 10 },
      { type: 'first_path', condition: stats.totalPaths >= 1 },
      { type: 'skill_master_5', condition: stats.totalSkillsLearned >= 5 },
      { type: 'skill_master_10', condition: stats.totalSkillsLearned >= 10 },
    ]

    // Check and unlock...
    // Implementation would go here
  }, [getInterviewStats, getLearningStats])

  const value = {
    // Interview Prep
    interviewSessions,
    currentSession,
    setCurrentSession,
    createInterviewSession,
    updateInterviewSession,
    completeInterviewSession,
    deleteInterviewSession,
    getSessionsForJob,
    getInterviewStats,

    // Learning Paths
    learningPaths,
    activePath,
    setActivePath,
    learningProgress,
    createLearningPath,
    updateLearningPath,
    updateSkillProgress,
    deleteLearningPath,
    getLearningStats,

    // Achievements
    achievements,
    checkAndUnlockAchievements,

    // State
    loading,
    saving,
    loadAllData,
  }

  return (
    <LearningContext.Provider value={value}>
      {children}
    </LearningContext.Provider>
  )
}

export function useLearning() {
  const context = useContext(LearningContext)
  if (!context) {
    throw new Error('useLearning must be used within LearningProvider')
  }
  return context
}

export default LearningContext
