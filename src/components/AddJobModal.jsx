import { useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const AddJobModal = ({ isOpen, onClose, onAdd }) => {
  const { isDark } = useTheme()
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    location: '',
    salary_min: '',
    salary_max: '',
    job_type: 'remote',
    experience_level: 'mid',
    url: '',
    description: '',
    source: 'manual',
  })

  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)

    const jobData = {
      ...formData,
      salary_min: formData.salary_min ? parseInt(formData.salary_min) : null,
      salary_max: formData.salary_max ? parseInt(formData.salary_max) : null,
      status: 'saved',
      match_score: Math.floor(Math.random() * 30) + 70,
      created_at: new Date().toISOString(),
    }

    await onAdd(jobData)
    setIsSubmitting(false)
    setFormData({
      title: '',
      company: '',
      location: '',
      salary_min: '',
      salary_max: '',
      job_type: 'remote',
      experience_level: 'mid',
      url: '',
      description: '',
      source: 'manual',
    })
    onClose()
  }

  const inputClass = isDark
    ? 'w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white text-sm placeholder-gray-500 focus:border-white/20 focus:outline-none'
    : 'w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 text-sm placeholder-gray-400 focus:border-gray-300 focus:outline-none'

  const labelClass = 'block text-xs text-gray-500 mb-1.5'

  // Use portal to render modal at document body level (outside sidebar layout)
  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop - covers entire screen */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className={`fixed inset-0 backdrop-blur-sm z-[100] ${
              isDark ? 'bg-dark-900/80' : 'bg-black/20'
            }`}
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
          />

          {/* Modal Container - truly centered */}
          <div
            className="fixed inset-0 z-[101] flex items-center justify-center p-4"
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`rounded-xl border transition-colors ${
                isDark
                  ? 'bg-dark-800 border-white/10'
                  : 'bg-white border-gray-200 shadow-xl'
              }`}>
                {/* Header */}
                <div className={`flex items-center justify-between p-4 border-b ${
                  isDark ? 'border-white/5' : 'border-gray-100'
                }`}>
                  <div>
                    <h2 className={`text-base font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Add New Job
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Track a job manually
                    </p>
                  </div>
                  <button
                    onClick={onClose}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isDark
                        ? 'hover:bg-white/5 text-gray-400 hover:text-white'
                        : 'hover:bg-gray-100 text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18"/>
                      <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                  {/* Title & Company */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Job Title *</label>
                      <input
                        type="text"
                        required
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="Senior React Developer"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Company *</label>
                      <input
                        type="text"
                        required
                        value={formData.company}
                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        placeholder="Google"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Location & Job Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Location</label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="Remote, New York"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Job Type</label>
                      <select
                        value={formData.job_type}
                        onChange={(e) => setFormData({ ...formData, job_type: e.target.value })}
                        className={inputClass}
                      >
                        <option value="remote">Remote</option>
                        <option value="hybrid">Hybrid</option>
                        <option value="onsite">On-site</option>
                      </select>
                    </div>
                  </div>

                  {/* Salary Range */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Min Salary ($)</label>
                      <input
                        type="number"
                        value={formData.salary_min}
                        onChange={(e) => setFormData({ ...formData, salary_min: e.target.value })}
                        placeholder="100000"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Max Salary ($)</label>
                      <input
                        type="number"
                        value={formData.salary_max}
                        onChange={(e) => setFormData({ ...formData, salary_max: e.target.value })}
                        placeholder="150000"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Experience & Source */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Experience Level</label>
                      <select
                        value={formData.experience_level}
                        onChange={(e) => setFormData({ ...formData, experience_level: e.target.value })}
                        className={inputClass}
                      >
                        <option value="entry">Entry Level</option>
                        <option value="mid">Mid Level</option>
                        <option value="senior">Senior Level</option>
                        <option value="lead">Lead / Manager</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Source</label>
                      <select
                        value={formData.source}
                        onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                        className={inputClass}
                      >
                        <option value="linkedin">LinkedIn</option>
                        <option value="indeed">Indeed</option>
                        <option value="glassdoor">Glassdoor</option>
                        <option value="manual">Manual</option>
                      </select>
                    </div>
                  </div>

                  {/* Job URL */}
                  <div>
                    <label className={labelClass}>Job URL</label>
                    <input
                      type="url"
                      value={formData.url}
                      onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                      placeholder="https://..."
                      className={inputClass}
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className={labelClass}>Description</label>
                    <textarea
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Paste job description..."
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className={`flex-1 py-2.5 border rounded-lg transition-colors text-sm ${
                        isDark
                          ? 'border-white/10 text-gray-400 hover:bg-white/5'
                          : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      Cancel
                    </button>
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      className={`flex-1 py-2.5 rounded-lg font-medium disabled:opacity-50 text-sm ${
                        isDark
                          ? 'bg-white text-dark-900'
                          : 'bg-gray-900 text-white'
                      }`}
                      whileTap={{ scale: 0.98 }}
                    >
                      {isSubmitting ? 'Adding...' : 'Add Job'}
                    </motion.button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )

  // Portal to body to escape sidebar layout
  return createPortal(modalContent, document.body)
}

export default AddJobModal
