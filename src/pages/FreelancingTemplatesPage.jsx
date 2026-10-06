/**
 * Freelancing Templates Page
 * Manage email templates for client outreach
 */

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useFreelancing } from '../context/FreelancingContext'
import toast from 'react-hot-toast'

const Icons = {
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  mail: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  copy: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

// Template types
const TEMPLATE_TYPES = [
  { id: 'cold_outreach', label: 'Cold Outreach', color: 'blue' },
  { id: 'map_discovery', label: 'Map Discovery', color: 'teal' },
  { id: 'follow_up', label: 'Follow Up', color: 'orange' },
  { id: 'proposal', label: 'Proposal', color: 'purple' },
  { id: 'thank_you', label: 'Thank You', color: 'green' },
  { id: 'meeting_request', label: 'Meeting Request', color: 'cyan' },
]

function TemplateCard({ template, onDelete, onCopy, onEdit, isDark }) {
  const typeInfo = TEMPLATE_TYPES.find(t => t.id === template.type) || TEMPLATE_TYPES[0]

  const handleCopy = () => {
    navigator.clipboard.writeText(template.content)
    toast.success('Template copied to clipboard')
    onCopy(template.id)
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-4 rounded-xl border ${
        isDark ? 'bg-dark-700 border-white/10' : 'bg-white border-gray-200'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {template.name}
          </h3>
          <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-${typeInfo.color}-500/20 text-${typeInfo.color}-400`}>
            {typeInfo.label}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopy}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
            }`}
            title="Copy"
          >
            {Icons.copy}
          </button>
          <button
            onClick={() => onEdit(template)}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
            }`}
            title="Edit"
          >
            {Icons.edit}
          </button>
          <button
            onClick={() => onDelete(template.id)}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'hover:bg-red-500/20 text-gray-400 hover:text-red-400' : 'hover:bg-red-50 text-gray-500 hover:text-red-500'
            }`}
            title="Delete"
          >
            {Icons.trash}
          </button>
        </div>
      </div>

      {/* Subject */}
      {template.subject && (
        <p className={`text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          <span className="font-medium">Subject:</span> {template.subject}
        </p>
      )}

      {/* Content Preview */}
      <p className={`text-sm line-clamp-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
        {template.content}
      </p>

      {/* Footer */}
      <div className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
        isDark ? 'border-white/10 text-gray-600' : 'border-gray-100 text-gray-400'
      }`}>
        <span>Used {template.times_used || 0} times</span>
        {template.industry && (
          <span className={`px-2 py-0.5 rounded ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
            {template.industry}
          </span>
        )}
      </div>
    </motion.div>
  )
}

function TemplateModal({ isOpen, onClose, template, onSave, isDark }) {
  const [formData, setFormData] = useState({
    name: template?.name || '',
    type: template?.type || 'cold_outreach',
    subject: template?.subject || '',
    content: template?.content || '',
    industry: template?.industry || '',
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.name || !formData.content) {
      toast.error('Name and content are required')
      return
    }
    onSave(formData)
    onClose()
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
          className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200'
          }`}
        >
          {/* Header */}
          <div className={`sticky top-0 flex items-center justify-between p-4 border-b ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200'
          }`}>
            <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {template ? 'Edit Template' : 'Create Template'}
            </h2>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
              }`}
            >
              {Icons.close}
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            {/* Name */}
            <div>
              <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Template Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Restaurant Cold Outreach"
                className={`w-full px-3 py-2 rounded-lg border transition-colors ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-neon-cyan'
                    : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-cyan-500'
                }`}
              />
            </div>

            {/* Type & Industry Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Type
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white focus:border-neon-cyan'
                      : 'bg-white border-gray-200 text-gray-900 focus:border-cyan-500'
                  }`}
                >
                  {TEMPLATE_TYPES.map(type => (
                    <option key={type.id} value={type.id}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Industry (Optional)
                </label>
                <input
                  type="text"
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  placeholder="e.g., Restaurant"
                  className={`w-full px-3 py-2 rounded-lg border transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-neon-cyan'
                      : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-cyan-500'
                  }`}
                />
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Email Subject
              </label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                placeholder="e.g., Quick question about {{company_name}}"
                className={`w-full px-3 py-2 rounded-lg border transition-colors ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-neon-cyan'
                    : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-cyan-500'
                }`}
              />
              <p className={`mt-1 text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                Use {'{{company_name}}'}, {'{{owner_name}}'}, {'{{industry}}'} as placeholders
              </p>
            </div>

            {/* Content */}
            <div>
              <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Email Content *
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={10}
                placeholder="Write your email template here..."
                className={`w-full px-3 py-2 rounded-lg border transition-colors resize-none ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-neon-cyan'
                    : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-cyan-500'
                }`}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  isDark
                    ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-neon-cyan text-dark-900 font-medium hover:bg-neon-cyan/90 transition-colors"
              >
                {template ? 'Save Changes' : 'Create Template'}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

function FreelancingTemplatesPage() {
  const { isDark } = useTheme()
  const { templates, addTemplate, deleteTemplate } = useFreelancing()

  const [showModal, setShowModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [filterType, setFilterType] = useState('all')

  const handleCreateTemplate = async (data) => {
    await addTemplate(data)
  }

  const handleEditTemplate = (template) => {
    setEditingTemplate(template)
    setShowModal(true)
  }

  const handleDelete = async (templateId) => {
    if (confirm('Are you sure you want to delete this template?')) {
      await deleteTemplate(templateId)
    }
  }

  const handleCopy = async (templateId) => {
    // Could track usage here
  }

  const filteredTemplates = filterType === 'all'
    ? templates
    : templates.filter(t => t.type === filterType)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Email Templates
          </h2>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Create and manage reusable email templates for client outreach
          </p>
        </div>
        <button
          onClick={() => {
            setEditingTemplate(null)
            setShowModal(true)
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-neon-cyan text-dark-900 font-medium hover:bg-neon-cyan/90 transition-colors"
        >
          {Icons.plus}
          New Template
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterType('all')}
          className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
            filterType === 'all'
              ? 'bg-neon-cyan/20 text-neon-cyan'
              : isDark ? 'bg-white/5 text-gray-400 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          All ({templates.length})
        </button>
        {TEMPLATE_TYPES.map(type => {
          const count = templates.filter(t => t.type === type.id).length
          return (
            <button
              key={type.id}
              onClick={() => setFilterType(type.id)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                filterType === type.id
                  ? `bg-${type.color}-500/20 text-${type.color}-400`
                  : isDark ? 'bg-white/5 text-gray-400 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {type.label} ({count})
            </button>
          )
        })}
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTemplates.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              onDelete={handleDelete}
              onCopy={handleCopy}
              onEdit={handleEditTemplate}
              isDark={isDark}
            />
          ))}
        </div>
      ) : (
        <div className={`text-center py-16 rounded-2xl border ${
          isDark ? 'bg-white/[0.02] border-white/5' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center ${
            isDark ? 'bg-white/5' : 'bg-gray-100'
          }`}>
            <span className={isDark ? 'text-gray-600' : 'text-gray-400'}>{Icons.mail}</span>
          </div>
          <h3 className={`font-medium mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            No templates yet
          </h3>
          <p className={`text-sm mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Create your first email template to streamline outreach
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 rounded-xl bg-neon-cyan text-dark-900 font-medium hover:bg-neon-cyan/90 transition-colors"
          >
            Create Template
          </button>
        </div>
      )}

      {/* Modal */}
      <TemplateModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingTemplate(null)
        }}
        template={editingTemplate}
        onSave={handleCreateTemplate}
        isDark={isDark}
      />
    </div>
  )
}

export default FreelancingTemplatesPage
