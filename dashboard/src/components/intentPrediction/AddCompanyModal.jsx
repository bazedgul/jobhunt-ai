/**
 * Add Company Modal
 * Form for manually adding companies to watchlist
 */

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import {
  useIntentPrediction,
  INDUSTRIES,
  COMPANY_SIZES,
  TECHNOLOGIES,
} from '../../context/IntentPredictionContext'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  building: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
    </svg>
  ),
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
}

function AddCompanyModal({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const { addCompany } = useIntentPrediction()

  const [formData, setFormData] = useState({
    company_name: '',
    domain: '',
    linkedin_url: '',
    website: '',
    industry: '',
    company_size: '',
    headquarters_location: '',
    tech_stack: [],
    notes: '',
    tags: '',
  })

  const [techInput, setTechInput] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const addTech = () => {
    if (techInput.trim() && !formData.tech_stack.includes(techInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tech_stack: [...prev.tech_stack, techInput.trim()]
      }))
      setTechInput('')
    }
  }

  const removeTech = (tech) => {
    setFormData(prev => ({
      ...prev,
      tech_stack: prev.tech_stack.filter(t => t !== tech)
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.company_name.trim()) {
      return
    }

    setIsSubmitting(true)

    const companyData = {
      ...formData,
      tags: formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    }

    const { error } = await addCompany(companyData)

    if (!error) {
      setFormData({
        company_name: '',
        domain: '',
        linkedin_url: '',
        website: '',
        industry: '',
        company_size: '',
        headquarters_location: '',
        tech_stack: [],
        notes: '',
        tags: '',
      })
      onClose()
    }

    setIsSubmitting(false)
  }

  const inputClass = `
    w-full px-3 py-2 rounded-lg border transition-colors
    ${isDark
      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
    }
    focus:outline-none focus:ring-2 focus:ring-indigo-500
  `

  const labelClass = `block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              className={`
                w-full max-w-xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl
                ${isDark ? 'bg-gray-800' : 'bg-white'}
              `}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className={`
                flex items-center justify-between p-4 border-b
                ${isDark ? 'border-gray-700' : 'border-gray-200'}
              `}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                    {Icons.building}
                  </div>
                  <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Add Company to Watchlist
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
                >
                  {Icons.x}
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="p-4 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="space-y-4">
                  {/* Company Name */}
                  <div>
                    <label className={labelClass}>Company Name *</label>
                    <input
                      type="text"
                      name="company_name"
                      value={formData.company_name}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="e.g., TechFlow Inc"
                      required
                    />
                  </div>

                  {/* Domain & LinkedIn */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Domain</label>
                      <input
                        type="text"
                        name="domain"
                        value={formData.domain}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="e.g., techflow.com"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>LinkedIn URL</label>
                      <input
                        type="url"
                        name="linkedin_url"
                        value={formData.linkedin_url}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="https://linkedin.com/company/..."
                      />
                    </div>
                  </div>

                  {/* Website */}
                  <div>
                    <label className={labelClass}>Website</label>
                    <input
                      type="url"
                      name="website"
                      value={formData.website}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="https://techflow.com"
                    />
                  </div>

                  {/* Industry & Size */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Industry</label>
                      <select
                        name="industry"
                        value={formData.industry}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        <option value="">Select industry</option>
                        {INDUSTRIES.map(ind => (
                          <option key={ind} value={ind}>{ind}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Company Size</label>
                      <select
                        name="company_size"
                        value={formData.company_size}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        <option value="">Select size</option>
                        {COMPANY_SIZES.map(size => (
                          <option key={size.id} value={size.id}>{size.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Location */}
                  <div>
                    <label className={labelClass}>Headquarters Location</label>
                    <input
                      type="text"
                      name="headquarters_location"
                      value={formData.headquarters_location}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="e.g., San Francisco, USA"
                    />
                  </div>

                  {/* Tech Stack */}
                  <div>
                    <label className={labelClass}>Tech Stack</label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={techInput}
                        onChange={(e) => setTechInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTech())}
                        className={inputClass}
                        placeholder="Add technology..."
                      />
                      <button
                        type="button"
                        onClick={addTech}
                        className="px-3 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
                      >
                        {Icons.plus}
                      </button>
                    </div>
                    {formData.tech_stack.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {formData.tech_stack.map(tech => (
                          <span
                            key={tech}
                            className={`
                              px-2 py-1 rounded-full text-sm flex items-center gap-1
                              ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}
                            `}
                          >
                            {tech}
                            <button
                              type="button"
                              onClick={() => removeTech(tech)}
                              className="hover:text-red-500"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1 mt-2">
                      {TECHNOLOGIES.slice(0, 10).map(tech => (
                        <button
                          key={tech}
                          type="button"
                          onClick={() => {
                            if (!formData.tech_stack.includes(tech)) {
                              setFormData(prev => ({
                                ...prev,
                                tech_stack: [...prev.tech_stack, tech]
                              }))
                            }
                          }}
                          className={`
                            px-2 py-0.5 rounded text-xs transition-colors
                            ${isDark ? 'bg-gray-700 hover:bg-gray-600 text-gray-400' : 'bg-gray-100 hover:bg-gray-200 text-gray-500'}
                          `}
                        >
                          + {tech}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <label className={labelClass}>Tags (comma separated)</label>
                    <input
                      type="text"
                      name="tags"
                      value={formData.tags}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="e.g., high-priority, enterprise, referral"
                    />
                  </div>

                  {/* Notes */}
                  <div>
                    <label className={labelClass}>Notes</label>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      rows={3}
                      className={inputClass}
                      placeholder="Any additional notes about this company..."
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={onClose}
                    className={`
                      px-4 py-2 rounded-lg font-medium transition-colors
                      ${isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}
                    `}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !formData.company_name.trim()}
                    className={`
                      px-4 py-2 rounded-lg font-medium transition-colors
                      bg-indigo-500 text-white hover:bg-indigo-600
                      disabled:opacity-50 disabled:cursor-not-allowed
                    `}
                  >
                    {isSubmitting ? 'Adding...' : 'Add to Watchlist'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export default AddCompanyModal
