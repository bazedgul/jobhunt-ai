/**
 * Email Templates Modal - View, create, edit, and use templates
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import {
  getTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  TEMPLATE_CATEGORIES
} from '../../lib/emailTemplateService'

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  edit: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  trash: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  copy: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  star: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  )
}

export default function EmailTemplatesModal({ isOpen, onClose, onSelectTemplate }) {
  const { isDark } = useTheme()
  const { user } = useAuth()

  const [templates, setTemplates] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('all')
  const [showEditor, setShowEditor] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    body: '',
    category: 'custom'
  })

  useEffect(() => {
    if (isOpen && user?.id) {
      loadTemplates()
    }
  }, [isOpen, user?.id])

  const loadTemplates = async () => {
    setIsLoading(true)
    const { data } = await getTemplates(user.id)
    setTemplates(data || [])
    setIsLoading(false)
  }

  const filteredTemplates = activeCategory === 'all'
    ? templates
    : templates.filter(t => t.category === activeCategory)

  const handleCreateNew = () => {
    setEditingTemplate(null)
    setFormData({ name: '', subject: '', body: '', category: 'custom' })
    setShowEditor(true)
  }

  const handleEdit = (template) => {
    setEditingTemplate(template)
    setFormData({
      name: template.name,
      subject: template.subject,
      body: template.body,
      category: template.category
    })
    setShowEditor(true)
  }

  const handleSave = async () => {
    if (!formData.name || !formData.subject || !formData.body) return

    if (editingTemplate) {
      await updateTemplate(editingTemplate.id, formData)
    } else {
      await createTemplate(user.id, formData)
    }

    await loadTemplates()
    setShowEditor(false)
    setEditingTemplate(null)
  }

  const handleDelete = async (templateId) => {
    if (window.confirm('Delete this template?')) {
      await deleteTemplate(templateId)
      await loadTemplates()
    }
  }

  const handleSelect = (template) => {
    if (onSelectTemplate) {
      onSelectTemplate(template)
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl ${
            isDark ? 'bg-dark-800' : 'bg-white'
          } shadow-2xl flex flex-col`}
        >
          {/* Header */}
          <div className={`px-6 py-4 border-b flex items-center justify-between ${
            isDark ? 'border-white/10' : 'border-gray-200'
          }`}>
            <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Email Templates
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCreateNew}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 text-white text-sm font-medium flex items-center gap-1.5 hover:bg-cyan-600 transition-colors"
              >
                {Icons.plus}
                New Template
              </button>
              <button
                onClick={onClose}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                }`}
              >
                {Icons.close}
              </button>
            </div>
          </div>

          {showEditor ? (
            /* Template Editor */
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4 max-w-2xl mx-auto">
                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Template Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Cold Outreach - Tech Startups"
                    className={`w-full px-3 py-2 rounded-lg border text-sm ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border text-sm ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  >
                    {TEMPLATE_CATEGORIES.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Subject Line
                  </label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="e.g., Quick Question for {{company_name}}"
                    className={`w-full px-3 py-2 rounded-lg border text-sm ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Email Body
                  </label>
                  <textarea
                    value={formData.body}
                    onChange={(e) => setFormData(prev => ({ ...prev, body: e.target.value }))}
                    placeholder="Use {{variable_name}} for dynamic content..."
                    rows={12}
                    className={`w-full px-3 py-2 rounded-lg border text-sm font-mono ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                </div>

                <div className={`p-3 rounded-lg text-xs ${isDark ? 'bg-cyan-500/10 text-cyan-400' : 'bg-cyan-50 text-cyan-700'}`}>
                  <strong>Available Variables:</strong> {`{{company_name}}, {{owner_name}}, {{industry}}, {{services}}, {{sender_name}}, {{sender_title}}`}
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    onClick={() => setShowEditor(false)}
                    className={`px-4 py-2 rounded-lg text-sm ${
                      isDark ? 'bg-white/10 text-gray-300' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="px-4 py-2 rounded-lg bg-cyan-500 text-white text-sm font-medium"
                  >
                    {editingTemplate ? 'Update' : 'Create'} Template
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Category Tabs */}
              <div className={`px-6 py-3 border-b flex gap-2 overflow-x-auto ${
                isDark ? 'border-white/10' : 'border-gray-200'
              }`}>
                <button
                  onClick={() => setActiveCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    activeCategory === 'all'
                      ? 'bg-cyan-500 text-white'
                      : isDark ? 'bg-white/5 text-gray-400 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  All ({templates.length})
                </button>
                {TEMPLATE_CATEGORIES.map(cat => {
                  const count = templates.filter(t => t.category === cat.id).length
                  if (count === 0) return null
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                        activeCategory === cat.id
                          ? 'bg-cyan-500 text-white'
                          : isDark ? 'bg-white/5 text-gray-400 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  )
                })}
              </div>

              {/* Templates Grid */}
              <div className="flex-1 overflow-y-auto p-6">
                {isLoading ? (
                  <div className="flex items-center justify-center h-40">
                    <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : filteredTemplates.length === 0 ? (
                  <div className="text-center py-12">
                    <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      No templates in this category
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredTemplates.map(template => (
                      <div
                        key={template.id}
                        className={`p-4 rounded-xl border transition-colors ${
                          isDark
                            ? 'border-white/10 bg-white/5 hover:bg-white/10'
                            : 'border-gray-200 bg-white hover:shadow-md'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            {template.is_default && (
                              <span className="text-yellow-500" title="Default Template">
                                {Icons.star}
                              </span>
                            )}
                            <h4 className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {template.name}
                            </h4>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {TEMPLATE_CATEGORIES.find(c => c.id === template.category)?.label || template.category}
                          </span>
                        </div>

                        <p className={`text-xs mb-3 ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}>
                          {template.subject}
                        </p>

                        <p className={`text-xs line-clamp-2 mb-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          {template.body}
                        </p>

                        <div className="flex items-center justify-between">
                          <span className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                            Used {template.usage_count || 0} times
                          </span>
                          <div className="flex items-center gap-1">
                            {onSelectTemplate && (
                              <button
                                onClick={() => handleSelect(template)}
                                className="p-1.5 rounded-lg bg-cyan-500 text-white hover:bg-cyan-600 transition-colors"
                                title="Use Template"
                              >
                                {Icons.check}
                              </button>
                            )}
                            {!template.is_default && (
                              <>
                                <button
                                  onClick={() => handleEdit(template)}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                                  }`}
                                  title="Edit"
                                >
                                  {Icons.edit}
                                </button>
                                <button
                                  onClick={() => handleDelete(template.id)}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    isDark ? 'hover:bg-red-500/20 text-gray-400 hover:text-red-400' : 'hover:bg-red-50 text-gray-500 hover:text-red-500'
                                  }`}
                                  title="Delete"
                                >
                                  {Icons.trash}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
