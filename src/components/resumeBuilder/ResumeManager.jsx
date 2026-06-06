import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'
import { deleteResume, duplicateResume, setDefaultResume, getResumeVersions, restoreResumeVersion } from '../../services/resumeService'
import { formatDistanceToNow } from 'date-fns'

function ResumeManager({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const {
    currentResumeId,
    resumeName,
    savedResumes,
    loadSavedResumes,
    loadResume,
    createNewResume,
    setResumeName,
    resetResume,
  } = useResumeBuilder()

  const [isLoading, setIsLoading] = useState(false)
  const [showNewResumeInput, setShowNewResumeInput] = useState(false)
  const [newResumeName, setNewResumeName] = useState('')
  const [showVersionHistory, setShowVersionHistory] = useState(null)
  const [versions, setVersions] = useState([])
  const [editingName, setEditingName] = useState(null)
  const [editNameValue, setEditNameValue] = useState('')

  // Load resumes on open
  useEffect(() => {
    if (isOpen) {
      loadSavedResumes()
    }
  }, [isOpen, loadSavedResumes])

  const handleCreateNew = async () => {
    if (!newResumeName.trim()) return

    setIsLoading(true)
    resetResume()
    await createNewResume(newResumeName.trim())
    setNewResumeName('')
    setShowNewResumeInput(false)
    setIsLoading(false)
    onClose?.()
  }

  const handleLoadResume = async (resumeId) => {
    setIsLoading(true)
    await loadResume(resumeId)
    setIsLoading(false)
    onClose?.()
  }

  const handleDelete = async (resumeId, e) => {
    e.stopPropagation()
    if (!confirm('Are you sure you want to delete this resume?')) return

    setIsLoading(true)
    await deleteResume(resumeId)
    await loadSavedResumes()
    if (currentResumeId === resumeId) {
      resetResume()
    }
    setIsLoading(false)
  }

  const handleDuplicate = async (resumeId, name, e) => {
    e.stopPropagation()
    setIsLoading(true)
    await duplicateResume(resumeId, `${name} (Copy)`)
    await loadSavedResumes()
    setIsLoading(false)
  }

  const handleSetDefault = async (resumeId, e) => {
    e.stopPropagation()
    setIsLoading(true)
    await setDefaultResume(resumeId)
    await loadSavedResumes()
    setIsLoading(false)
  }

  const handleShowVersions = async (resumeId, e) => {
    e.stopPropagation()
    setIsLoading(true)
    const { data } = await getResumeVersions(resumeId)
    setVersions(data || [])
    setShowVersionHistory(resumeId)
    setIsLoading(false)
  }

  const handleRestoreVersion = async (resumeId, versionId) => {
    setIsLoading(true)
    await restoreResumeVersion(resumeId, versionId)
    await loadResume(resumeId)
    setShowVersionHistory(null)
    setIsLoading(false)
    onClose?.()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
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
            <div className={`p-2 rounded-lg ${isDark ? 'bg-neon-cyan/10' : 'bg-cyan-50'}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isDark ? 'text-neon-cyan' : 'text-cyan-600'}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
            </div>
            <div>
              <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                My Resumes
              </h3>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                Manage your saved resumes
              </p>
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
        <div className="p-4 overflow-y-auto max-h-[calc(80vh-140px)]">
          {/* Create New Button */}
          {!showNewResumeInput ? (
            <button
              onClick={() => setShowNewResumeInput(true)}
              className={`w-full mb-4 p-4 rounded-lg border-2 border-dashed transition-colors ${
                isDark
                  ? 'border-white/10 text-gray-400 hover:border-neon-cyan/30 hover:text-neon-cyan'
                  : 'border-gray-200 text-gray-500 hover:border-cyan-300 hover:text-cyan-600'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Create New Resume
              </div>
            </button>
          ) : (
            <div className={`mb-4 p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Resume Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newResumeName}
                  onChange={(e) => setNewResumeName(e.target.value)}
                  placeholder="e.g., Full Stack Developer Resume"
                  autoFocus
                  className={`flex-1 px-3 py-2 rounded-lg text-sm border transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500'
                      : 'bg-white border-gray-200 text-gray-900 placeholder:text-gray-400'
                  } focus:outline-none`}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateNew()}
                />
                <button
                  onClick={handleCreateNew}
                  disabled={!newResumeName.trim() || isLoading}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isDark
                      ? 'bg-neon-cyan text-black hover:bg-neon-cyan/90'
                      : 'bg-cyan-600 text-white hover:bg-cyan-700'
                  } disabled:opacity-50`}
                >
                  Create
                </button>
                <button
                  onClick={() => {
                    setShowNewResumeInput(false)
                    setNewResumeName('')
                  }}
                  className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                    isDark
                      ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Resumes List */}
          {savedResumes.length === 0 ? (
            <div className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-3 opacity-50">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              <p className="text-sm">No saved resumes yet</p>
              <p className="text-xs mt-1">Create your first resume to get started</p>
            </div>
          ) : (
            <div className="space-y-2">
              {savedResumes.map((resume) => (
                <div
                  key={resume.id}
                  onClick={() => handleLoadResume(resume.id)}
                  className={`p-4 rounded-lg border cursor-pointer transition-all ${
                    currentResumeId === resume.id
                      ? isDark
                        ? 'bg-neon-cyan/10 border-neon-cyan/30'
                        : 'bg-cyan-50 border-cyan-200'
                      : isDark
                        ? 'bg-white/[0.02] border-white/10 hover:border-white/20'
                        : 'bg-white border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {resume.name}
                        </h4>
                        {resume.is_default && (
                          <span className={`px-1.5 py-0.5 rounded text-xs ${
                            isDark ? 'bg-neon-green/10 text-neon-green' : 'bg-green-100 text-green-700'
                          }`}>
                            Default
                          </span>
                        )}
                        {currentResumeId === resume.id && (
                          <span className={`px-1.5 py-0.5 rounded text-xs ${
                            isDark ? 'bg-neon-cyan/10 text-neon-cyan' : 'bg-cyan-100 text-cyan-700'
                          }`}>
                            Current
                          </span>
                        )}
                      </div>
                      <div className={`flex items-center gap-3 mt-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        <span>
                          Updated {formatDistanceToNow(new Date(resume.updated_at), { addSuffix: true })}
                        </span>
                        <span>•</span>
                        <span className="capitalize">{resume.template} template</span>
                        {resume.ats_score && (
                          <>
                            <span>•</span>
                            <span>ATS: {resume.ats_score}%</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleShowVersions(resume.id, e)}
                        className={`p-1.5 rounded transition-colors ${
                          isDark ? 'hover:bg-white/10 text-gray-500' : 'hover:bg-gray-100 text-gray-400'
                        }`}
                        title="Version History"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10"/>
                          <polyline points="12 6 12 12 16 14"/>
                        </svg>
                      </button>
                      <button
                        onClick={(e) => handleDuplicate(resume.id, resume.name, e)}
                        className={`p-1.5 rounded transition-colors ${
                          isDark ? 'hover:bg-white/10 text-gray-500' : 'hover:bg-gray-100 text-gray-400'
                        }`}
                        title="Duplicate"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2"/>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                      </button>
                      {!resume.is_default && (
                        <button
                          onClick={(e) => handleSetDefault(resume.id, e)}
                          className={`p-1.5 rounded transition-colors ${
                            isDark ? 'hover:bg-white/10 text-gray-500' : 'hover:bg-gray-100 text-gray-400'
                          }`}
                          title="Set as Default"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                          </svg>
                        </button>
                      )}
                      <button
                        onClick={(e) => handleDelete(resume.id, e)}
                        className={`p-1.5 rounded transition-colors ${
                          isDark ? 'hover:bg-red-500/10 text-gray-500 hover:text-red-400' : 'hover:bg-red-50 text-gray-400 hover:text-red-500'
                        }`}
                        title="Delete"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Version History Modal */}
        <AnimatePresence>
          {showVersionHistory && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                className={`w-full max-w-md rounded-lg ${isDark ? 'bg-gray-800' : 'bg-white'}`}
              >
                <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Version History
                  </h4>
                </div>
                <div className="p-4 max-h-60 overflow-y-auto">
                  {versions.length === 0 ? (
                    <p className={`text-sm text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      No previous versions available
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {versions.map((version) => (
                        <div
                          key={version.id}
                          className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                Version {version.version_number}
                              </p>
                              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                {formatDistanceToNow(new Date(version.created_at), { addSuffix: true })}
                              </p>
                            </div>
                            <button
                              onClick={() => handleRestoreVersion(showVersionHistory, version.id)}
                              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                isDark
                                  ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                                  : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
                              }`}
                            >
                              Restore
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className={`p-4 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <button
                    onClick={() => setShowVersionHistory(null)}
                    className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
                      isDark
                        ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </motion.div>
    </div>
  )
}

export default ResumeManager
