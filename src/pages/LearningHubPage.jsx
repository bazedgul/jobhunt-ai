import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useLearning } from '../context/LearningContext'
import { useUserProfile } from '../context/UserProfileContext'
import { useSubscription } from '../hooks/useSubscription'
import { useToast } from '../components/Toast'
import {
  generateLearningPath,
  analyzeSkillGap,
  getSkillResources,
} from '../lib/learningAI'

const Icons = {
  book: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
    </svg>
  ),
  plus: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  play: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
  ),
  external: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  clock: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
    </svg>
  ),
  sparkle: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

// Skill Status Badge
function SkillStatusBadge({ status, isDark }) {
  const styles = {
    not_started: isDark ? 'bg-gray-500/20 text-gray-400' : 'bg-gray-100 text-gray-500',
    in_progress: 'bg-yellow-500/20 text-yellow-500',
    completed: 'bg-green-500/20 text-green-500',
  }

  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${styles[status] || styles.not_started}`}>
      {status?.replace('_', ' ') || 'Not started'}
    </span>
  )
}

// Learning Path Card
function LearningPathCard({ path, onClick, onDelete, isDark }) {
  return (
    <motion.div
      className={`p-5 rounded-xl border cursor-pointer transition-all ${
        isDark
          ? 'bg-white/[0.02] border-white/10 hover:border-neon-cyan/50'
          : 'bg-white border-gray-200 hover:border-cyan-500'
      }`}
      onClick={onClick}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {path.title}
          </h3>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {path.target_role}
          </p>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete(path.id)
          }}
          className={`p-1.5 rounded-lg ${isDark ? 'hover:bg-white/10 text-gray-500' : 'hover:bg-gray-100 text-gray-400'}`}
        >
          {Icons.trash}
        </button>
      </div>

      {/* Progress Bar */}
      <div className={`h-2 rounded-full mb-2 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
        <div
          className="h-full rounded-full bg-neon-cyan transition-all"
          style={{ width: `${path.progress_percent || 0}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>
          {path.completed_skills || 0}/{path.total_skills || 0} skills
        </span>
        <span className={`font-medium ${
          path.progress_percent >= 100 ? 'text-green-500' : 'text-neon-cyan'
        }`}>
          {path.progress_percent || 0}%
        </span>
      </div>
    </motion.div>
  )
}

// Skill Card in Path Detail
function SkillCard({ skill, progress, onStatusChange, onViewResources, isDark }) {
  const status = progress?.status || 'not_started'

  return (
    <div className={`p-4 rounded-xl border ${
      isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
    }`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {skill.name}
            </h4>
            <SkillStatusBadge status={status} isDark={isDark} />
          </div>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {skill.description}
          </p>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs ${
          skill.priority === 'critical' ? 'bg-red-500/20 text-red-400' :
          skill.priority === 'high' ? 'bg-orange-500/20 text-orange-400' :
          'bg-blue-500/20 text-blue-400'
        }`}>
          {skill.priority}
        </span>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-4 text-xs mb-3">
        <span className={`flex items-center gap-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {Icons.clock} {skill.estimated_hours || '?'}h
        </span>
        <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
          {skill.category}
        </span>
      </div>

      {/* Resources Preview */}
      {skill.resources?.length > 0 && (
        <div className="mb-3">
          <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Resources ({skill.resources.length})
          </p>
          <div className="flex flex-wrap gap-1">
            {skill.resources.slice(0, 3).map((r, i) => (
              <span key={i} className={`px-2 py-0.5 rounded text-xs ${
                isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
              }`}>
                {r.platform || r.type}
              </span>
            ))}
            {skill.resources.length > 3 && (
              <span className={`px-2 py-0.5 rounded text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                +{skill.resources.length - 3} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2">
        {status === 'not_started' && (
          <button
            onClick={() => onStatusChange('in_progress')}
            className="flex-1 py-2 bg-neon-cyan text-dark-900 rounded-lg text-sm font-medium flex items-center justify-center gap-1"
          >
            {Icons.play} Start Learning
          </button>
        )}
        {status === 'in_progress' && (
          <button
            onClick={() => onStatusChange('completed')}
            className="flex-1 py-2 bg-green-500 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-1"
          >
            {Icons.check} Mark Complete
          </button>
        )}
        {status === 'completed' && (
          <button
            disabled
            className="flex-1 py-2 bg-green-500/20 text-green-500 rounded-lg text-sm font-medium flex items-center justify-center gap-1"
          >
            {Icons.check} Completed
          </button>
        )}
        <button
          onClick={() => onViewResources(skill)}
          className={`px-3 py-2 rounded-lg text-sm ${
            isDark ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-700'
          }`}
        >
          Resources
        </button>
      </div>
    </div>
  )
}

// Resource Modal
function ResourceModal({ skill, isOpen, onClose, isDark }) {
  if (!isOpen || !skill) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-2xl p-6 ${
          isDark ? 'bg-dark-800' : 'bg-white'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {skill.name} Resources
          </h3>
          <button onClick={onClose} className={isDark ? 'text-gray-400' : 'text-gray-500'}>
            {Icons.x}
          </button>
        </div>

        <div className="space-y-3">
          {skill.resources?.map((resource, i) => (
            <a
              key={i}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`block p-4 rounded-xl border transition-all ${
                isDark
                  ? 'bg-white/[0.02] border-white/10 hover:border-neon-cyan/50'
                  : 'bg-gray-50 border-gray-200 hover:border-cyan-500'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {resource.title}
                  </h4>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {resource.platform} • {resource.type}
                  </p>
                </div>
                {Icons.external}
              </div>
              <div className="flex items-center gap-3 mt-2 text-xs">
                <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
                  {resource.duration}
                </span>
                <span className={`px-2 py-0.5 rounded ${
                  resource.cost === 'free'
                    ? 'bg-green-500/20 text-green-500'
                    : 'bg-yellow-500/20 text-yellow-500'
                }`}>
                  {resource.cost}
                </span>
              </div>
            </a>
          ))}

          {(!skill.resources || skill.resources.length === 0) && (
            <p className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              No resources available yet
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

// Create Path Modal
function CreatePathModal({ isOpen, onClose, onCreate, isDark, userProfile, isLoading }) {
  const [targetRole, setTargetRole] = useState('')
  const [hoursPerWeek, setHoursPerWeek] = useState(10)
  const [budget, setBudget] = useState('free')

  const handleCreate = () => {
    if (!targetRole.trim()) return
    onCreate({
      targetRole,
      availableHoursPerWeek: hoursPerWeek,
      budget,
      currentSkills: userProfile?.parsed_skills?.map(s => s.name) || [],
      experienceLevel: userProfile?.experience_level || 'mid',
    })
  }

  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-2xl p-6 ${isDark ? 'bg-dark-800' : 'bg-white'}`}
      >
        <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Create Learning Path
        </h3>

        {/* Target Role */}
        <div className="mb-4">
          <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Target Role *
          </label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g., Senior Frontend Developer"
            className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
              isDark
                ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
            }`}
          />
          {/* Suggestions from profile */}
          {userProfile?.target_roles?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {userProfile.target_roles.map(role => (
                <button
                  key={role}
                  onClick={() => setTargetRole(role)}
                  className={`px-2 py-1 rounded text-xs ${
                    isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Hours per week */}
        <div className="mb-4">
          <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Hours per week: {hoursPerWeek}h
          </label>
          <input
            type="range"
            min="5"
            max="40"
            value={hoursPerWeek}
            onChange={(e) => setHoursPerWeek(parseInt(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Budget */}
        <div className="mb-6">
          <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Budget
          </label>
          <div className="flex gap-2">
            {['free', 'low', 'any'].map(b => (
              <button
                key={b}
                onClick={() => setBudget(b)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                  budget === b
                    ? 'bg-neon-cyan text-dark-900'
                    : isDark
                      ? 'bg-white/5 text-gray-300'
                      : 'bg-gray-100 text-gray-600'
                }`}
              >
                {b === 'free' ? 'Free Only' : b === 'low' ? 'Low Cost' : 'Any'}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className={`flex-1 py-3 rounded-xl font-medium ${
              isDark ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-900'
            }`}
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!targetRole.trim() || isLoading}
            className="flex-1 py-3 bg-neon-cyan text-dark-900 rounded-xl font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              Icons.sparkle
            )}
            Generate Path
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Main Component
function LearningHubPage() {
  const { isDark } = useTheme()
  const toast = useToast()
  const { profile } = useUserProfile()
  const { subscription, shouldShowUpgrade } = useSubscription()
  const {
    learningPaths,
    activePath,
    setActivePath,
    learningProgress,
    createLearningPath,
    updateSkillProgress,
    deleteLearningPath,
    getLearningStats,
  } = useLearning()

  // State
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedPath, setSelectedPath] = useState(null)
  const [selectedSkill, setSelectedSkill] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  // Stats
  const stats = getLearningStats()

  // Get progress for a skill in current path
  const getSkillProgress = (skillName) => {
    if (!selectedPath) return null
    return learningProgress.find(p =>
      p.path_id === selectedPath.id && p.skill_name === skillName
    )
  }

  // Create new path
  const handleCreatePath = async (config) => {
    // Check subscription for multiple paths
    if (learningPaths.length >= 1 && shouldShowUpgrade('learningPaths')) {
      toast.error('Pro Required', 'Upgrade to Pro for multiple learning paths')
      return
    }

    setIsLoading(true)
    try {
      const pathData = await generateLearningPath(config)

      await createLearningPath({
        title: pathData.path_title,
        target_role: pathData.target_role,
        description: pathData.description,
        difficulty: pathData.difficulty,
        skills: pathData.skills,
        estimated_weeks: pathData.estimated_weeks,
      })

      toast.success('Path Created!', `${pathData.skills?.length || 0} skills to learn`)
      setShowCreateModal(false)
    } catch (error) {
      toast.error('Error', error.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Update skill status
  const handleSkillStatusChange = async (skillName, newStatus) => {
    if (!selectedPath) return

    const { error } = await updateSkillProgress(selectedPath.id, skillName, newStatus)

    if (error) {
      console.error('Skill progress error:', error)
      toast.error('Error', error.message || error.code || 'Failed to update progress')
    } else {
      toast.success(
        newStatus === 'completed' ? 'Skill Completed!' : 'Started Learning',
        skillName
      )
    }
  }

  // Delete path
  const handleDeletePath = async (pathId) => {
    if (!confirm('Delete this learning path?')) return

    const { error } = await deleteLearningPath(pathId)

    if (error) {
      toast.error('Error', 'Failed to delete path')
    } else {
      toast.success('Path Deleted')
      if (selectedPath?.id === pathId) {
        setSelectedPath(null)
      }
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Active Paths</p>
          <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.activePaths}</p>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Skills Learned</p>
          <p className={`text-2xl font-bold text-green-500`}>{stats.totalSkillsLearned}</p>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Hours Spent</p>
          <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.totalHours}h</p>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'}`}>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Completed</p>
          <p className={`text-2xl font-bold text-neon-purple`}>{stats.completedPaths}</p>
        </div>
      </div>

      {/* Path Detail View */}
      {selectedPath ? (
        <div>
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <button
                onClick={() => setSelectedPath(null)}
                className={`text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
              >
                ← Back to paths
              </button>
              <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {selectedPath.title}
              </h2>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {selectedPath.target_role} • {selectedPath.estimated_weeks} weeks
              </p>
            </div>
            <div className="text-right">
              <p className={`text-3xl font-bold ${
                selectedPath.progress_percent >= 100 ? 'text-green-500' : 'text-neon-cyan'
              }`}>
                {selectedPath.progress_percent || 0}%
              </p>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {selectedPath.completed_skills}/{selectedPath.total_skills} skills
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className={`h-3 rounded-full mb-6 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
            <div
              className="h-full rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple transition-all"
              style={{ width: `${selectedPath.progress_percent || 0}%` }}
            />
          </div>

          {/* Skills List */}
          <div className="space-y-4">
            {selectedPath.skills?.map((skill, index) => (
              <SkillCard
                key={skill.name || index}
                skill={skill}
                progress={getSkillProgress(skill.name)}
                onStatusChange={(status) => handleSkillStatusChange(skill.name, status)}
                onViewResources={() => setSelectedSkill(skill)}
                isDark={isDark}
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                My Learning Paths
              </h2>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                AI-generated roadmaps to reach your career goals
              </p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-neon-cyan text-dark-900 rounded-lg font-medium flex items-center gap-2"
            >
              {Icons.plus} New Path
            </button>
          </div>

          {/* Paths Grid */}
          {learningPaths.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {learningPaths.map(path => (
                <LearningPathCard
                  key={path.id}
                  path={path}
                  onClick={() => setSelectedPath(path)}
                  onDelete={handleDeletePath}
                  isDark={isDark}
                />
              ))}
            </div>
          ) : (
            <div className={`text-center py-16 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
            }`}>
              <div className="text-5xl mb-4">📚</div>
              <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                No Learning Paths Yet
              </h3>
              <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Create your first AI-powered learning path
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-6 py-3 bg-neon-cyan text-dark-900 rounded-xl font-medium inline-flex items-center gap-2"
              >
                {Icons.sparkle} Create Learning Path
              </button>
            </div>
          )}

          {/* Quick Tips */}
          {learningPaths.length === 0 && (
            <div className={`p-4 rounded-xl border ${
              isDark ? 'bg-neon-cyan/5 border-neon-cyan/20' : 'bg-cyan-50 border-cyan-200'
            }`}>
              <h4 className={`font-medium mb-2 ${isDark ? 'text-neon-cyan' : 'text-cyan-700'}`}>
                💡 How it works
              </h4>
              <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                <li>1. Choose your target role (e.g., "Senior React Developer")</li>
                <li>2. AI analyzes your current skills from your profile</li>
                <li>3. Get a personalized learning path with resources</li>
                <li>4. Track progress as you learn each skill</li>
              </ul>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <AnimatePresence>
        <CreatePathModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreatePath}
          isDark={isDark}
          userProfile={profile}
          isLoading={isLoading}
        />
        <ResourceModal
          skill={selectedSkill}
          isOpen={!!selectedSkill}
          onClose={() => setSelectedSkill(null)}
          isDark={isDark}
        />
      </AnimatePresence>
    </div>
  )
}

export default LearningHubPage
