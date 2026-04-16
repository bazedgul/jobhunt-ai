/**
 * Client Detail Modal
 * View and edit client details
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useFreelancing, PIPELINE_STAGES, INDUSTRIES, LEAD_SOURCES } from '../../context/FreelancingContext'
import ContactFinderModal from './ContactFinderModal'
import ContactCards, { parseContactDataFromNotes } from './ContactCards'
import FollowUpModal from './FollowUpModal'
import { createFollowUp } from '../../lib/automationService'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  phone: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  globe: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  linkedin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  map: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  dollar: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  calendar: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  user: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  building: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
    </svg>
  ),
  externalLink: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
  ),
  loader: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
  ),
  sparkles: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
      <path d="M5 3v4"/><path d="M3 5h4"/><path d="M19 17v4"/><path d="M17 19h4"/>
    </svg>
  ),
  bell: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
}

const statusColors = {
  lead: 'bg-gray-500',
  contacted: 'bg-blue-500',
  replied: 'bg-cyan-500',
  meeting: 'bg-purple-500',
  proposal: 'bg-orange-500',
  won: 'bg-green-500',
  lost: 'bg-red-500',
}

function ClientDetailModal({ client, isOpen, onClose }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const { updateClient, updateClientStatus } = useFreelancing()

  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({})
  const [showContactFinder, setShowContactFinder] = useState(false)
  const [showFollowUpModal, setShowFollowUpModal] = useState(false)

  useEffect(() => {
    if (client) {
      setEditData(client)
    }
  }, [client])

  const handleStatusChange = async (newStatus) => {
    await updateClientStatus(client.id, newStatus)
  }

  const handleSave = async () => {
    await updateClient(client.id, editData)
    setIsEditing(false)
  }

  const handleCreateFollowUp = async (followUpData) => {
    const { error } = await createFollowUp(followUpData, user?.id)
    if (error) throw new Error(error)
  }

  if (!isOpen || !client) return null

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="client-detail-backdrop"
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
          <div className={`sticky top-0 z-10 p-4 border-b ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200'
          }`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium text-white ${statusColors[client.status]}`}>
                    {PIPELINE_STAGES.find(s => s.id === client.status)?.label}
                  </span>
                  {client.industry && (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {client.industry}
                    </span>
                  )}
                </div>
                <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {client.company_name}
                </h2>
                {client.owner_name && (
                  <p className={`text-sm flex items-center gap-1.5 mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {Icons.user} {client.owner_name}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className={`p-2 rounded-lg transition-colors ${
                    isEditing
                      ? 'bg-neon-cyan/20 text-neon-cyan'
                      : isDark
                        ? 'hover:bg-white/10 text-gray-400'
                        : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  {Icons.edit}
                </button>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                >
                  {Icons.x}
                </button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 space-y-6">
            {/* Quick Actions */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowFollowUpModal(true)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isDark
                    ? 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 border border-yellow-500/30'
                    : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 border border-yellow-200'
                }`}
              >
                {Icons.bell}
                Set Reminder
              </button>
              {client.last_contacted_at && (
                <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs ${
                  isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-50 text-gray-500'
                }`}>
                  {Icons.clock}
                  Last contacted: {new Date(client.last_contacted_at).toLocaleDateString()}
                </div>
              )}
              {client.follow_up_count > 0 && (
                <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs ${
                  isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                }`}>
                  {client.follow_up_count} follow-ups sent
                </div>
              )}
            </div>

            {/* Status Pipeline */}
            <div>
              <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Pipeline Status
              </h3>
              <div className="flex flex-wrap gap-2">
                {PIPELINE_STAGES.map(stage => (
                  <button
                    key={stage.id}
                    onClick={() => handleStatusChange(stage.id)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      client.status === stage.id
                        ? `${statusColors[stage.id]} text-white`
                        : isDark
                          ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {stage.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Contact Info */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Contact Information
                </h3>
                <button
                  onClick={() => setShowContactFinder(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-400 hover:from-purple-500/30 hover:to-pink-500/30"
                  title="Find email, phone, and social media"
                >
                  {Icons.sparkles}
                  Find Contacts
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {client.email && (
                  <a
                    href={`mailto:${client.email}`}
                    className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${
                      isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-neon-cyan">{Icons.mail}</span>
                    <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      {client.email}
                    </span>
                  </a>
                )}
                {client.phone && (
                  <a
                    href={`tel:${client.phone}`}
                    className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${
                      isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-green-400">{Icons.phone}</span>
                    <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      {client.phone}
                    </span>
                  </a>
                )}
                {client.website && (
                  <a
                    href={client.website.startsWith('http') ? client.website : `https://${client.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${
                      isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-blue-400">{Icons.globe}</span>
                    <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      {client.website}
                    </span>
                    <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{Icons.externalLink}</span>
                  </a>
                )}
                {client.linkedin_url && (
                  <a
                    href={client.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${
                      isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-blue-500">{Icons.linkedin}</span>
                    <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      LinkedIn Profile
                    </span>
                    <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{Icons.externalLink}</span>
                  </a>
                )}
              </div>

              {/* Secondary Contacts & Social Media Cards */}
              {client.notes && (
                <div className="mt-4">
                  <ContactCards
                    contactData={parseContactDataFromNotes(client.notes)}
                    primaryEmail={client.email}
                    primaryPhone={client.phone}
                  />
                </div>
              )}
            </div>

            {/* Business Details */}
            <div>
              <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Business Details
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {client.industry && (
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Industry</p>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {client.industry}
                    </p>
                  </div>
                )}
                {client.business_size && (
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Size</p>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {client.business_size}
                    </p>
                  </div>
                )}
                {client.location && (
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Location</p>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {client.location}
                    </p>
                  </div>
                )}
                {client.source && (
                  <div className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Source</p>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {LEAD_SOURCES.find(s => s.id === client.source)?.label || client.source}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Value */}
            {client.estimated_value && (
              <div className={`p-4 rounded-xl ${isDark ? 'bg-green-500/10' : 'bg-green-50'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-xs ${isDark ? 'text-green-400/70' : 'text-green-600/70'}`}>
                      Estimated Value
                    </p>
                    <p className={`text-2xl font-bold ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                      ${parseFloat(client.estimated_value).toLocaleString()}
                    </p>
                  </div>
                  <span className={`text-3xl ${isDark ? 'text-green-400/30' : 'text-green-600/30'}`}>
                    {Icons.dollar}
                  </span>
                </div>
              </div>
            )}

            {/* Tags */}
            {client.tags && client.tags.length > 0 && (
              <div>
                <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  {client.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className={`px-2.5 py-1 rounded-full text-xs ${
                        isDark ? 'bg-white/10 text-gray-300' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Notes */}
            {client.notes && (() => {
              // Filter out JSON contact data marker from display
              const displayNotes = client.notes
                .replace(/<!--CONTACT_DATA:.*?-->/s, '')
                .replace(/\n--- Contact Info Found ---[\s\S]*$/m, '')
                .trim()

              return displayNotes ? (
                <div>
                  <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Notes
                  </h3>
                  <p className={`text-sm leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {displayNotes}
                  </p>
                </div>
              ) : null
            })()}

            {/* Meta Info */}
            <div className={`pt-4 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between text-xs">
                <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
                  Added: {new Date(client.created_at).toLocaleDateString()}
                </span>
                {client.updated_at && (
                  <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
                    Updated: {new Date(client.updated_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Edit Mode - Footer Actions */}
          {isEditing && (
            <div className={`sticky bottom-0 p-4 border-t ${
              isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200'
            }`}>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setIsEditing(false)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    isDark
                      ? 'bg-white/10 text-gray-300 hover:bg-white/20'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-neon-cyan text-black hover:bg-neon-cyan/90"
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Contact Finder Modal */}
      <ContactFinderModal
        isOpen={showContactFinder}
        onClose={() => setShowContactFinder(false)}
        client={client}
      />

      {/* Follow-Up Modal */}
      <FollowUpModal
        isOpen={showFollowUpModal}
        onClose={() => setShowFollowUpModal(false)}
        client={client}
        onSave={handleCreateFollowUp}
      />
    </>
  )
}

export default ClientDetailModal
