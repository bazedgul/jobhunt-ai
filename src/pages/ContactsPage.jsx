/**
 * Contacts Page
 * View and manage recruiter/HR contacts extracted from emails
 */

import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGmail } from '../context/GmailContext'
import { useTheme } from '../context/ThemeContext'
import AddContactModal from '../components/gmail/AddContactModal'
import toast from 'react-hot-toast'

// SVG Icons (matching app design system)
const Icons = {
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
  ),
  plus: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  mail: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  phone: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  linkedin: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  star: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  starFilled: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  user: (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  briefcase: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  sort: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 5h10M11 9h7M11 13h4M3 17l3 3 3-3M6 18V4"/>
    </svg>
  ),
}

// Check if email is auto-reply/company type (only filter actual noreply accounts)
const isAutoReplyEmail = (email) => {
  if (!email) return false
  // Only consider actual automated/noreply accounts as auto-reply
  // careers@, jobs@, talent@, recruiting@, hr@ are often real recruiters
  return /^(no-?reply|donotreply|notifications?|updates?|mailer-daemon|postmaster|bounce)@/i.test(email)
}

// Contact Detail Modal
const ContactDetailModal = ({ contact, isOpen, onClose, onEdit, isDark }) => {
  if (!isOpen || !contact) return null

  const isAutoReply = isAutoReplyEmail(contact.email)

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div
          className={`w-full max-w-md rounded-2xl shadow-xl border ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className={`p-5 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="flex items-start gap-4">
              {/* Avatar */}
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-lg font-semibold ${
                isAutoReply
                  ? isDark ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-600'
                  : isDark
                    ? 'bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 text-neon-cyan border border-white/10'
                    : 'bg-gradient-to-br from-cyan-50 to-purple-50 text-cyan-600 border border-gray-200'
              }`}>
                {contact.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || contact.email?.charAt(0).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className={`text-lg font-semibold truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {contact.name || contact.email?.split('@')[0]}
                  </h2>
                  {contact.is_favorite && (
                    <span className="text-yellow-500">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                      </svg>
                    </span>
                  )}
                </div>
                {contact.job_title && (
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{contact.job_title}</p>
                )}
                <span className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-xs ${
                  isAutoReply
                    ? 'bg-orange-500/10 text-orange-400'
                    : 'bg-green-500/10 text-green-400'
                }`}>
                  {isAutoReply ? 'Auto-Reply' : 'Person'}
                </span>
              </div>

              {/* Close */}
              <button
                onClick={onClose}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-5 space-y-4">
            {/* Email */}
            <div>
              <label className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Email</label>
              <a
                href={`mailto:${contact.email}`}
                className={`flex items-center gap-2 mt-1 ${isDark ? 'text-neon-cyan hover:text-neon-cyan/80' : 'text-cyan-600 hover:text-cyan-700'}`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                {contact.email}
              </a>
            </div>

            {/* Phone */}
            {contact.phone && (
              <div>
                <label className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Phone</label>
                <a
                  href={`tel:${contact.phone}`}
                  className={`flex items-center gap-2 mt-1 ${isDark ? 'text-green-400' : 'text-green-600'}`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                  {contact.phone}
                </a>
              </div>
            )}

            {/* Company */}
            {contact.company && (
              <div>
                <label className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Company</label>
                <p className={`flex items-center gap-2 mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
                  </svg>
                  {contact.company}
                </p>
              </div>
            )}

            {/* LinkedIn */}
            {contact.linkedin_url && (
              <div>
                <label className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>LinkedIn</label>
                <a
                  href={contact.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 mt-1 text-blue-500 hover:text-blue-400"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                  View Profile
                </a>
              </div>
            )}

            {/* Relationship */}
            <div>
              <label className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Relationship</label>
              <p className={`mt-1 capitalize ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {contact.relationship?.replace('_', ' ') || 'Unknown'}
              </p>
            </div>

            {/* Notes */}
            {contact.notes && (
              <div>
                <label className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Notes</label>
                <p className={`mt-1 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{contact.notes}</p>
              </div>
            )}

            {/* Meta */}
            <div className={`pt-3 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between text-xs">
                <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
                  Source: <span className="capitalize">{contact.source || 'manual'}</span>
                </span>
                <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
                  Last contact: {contact.last_contacted_at ? new Date(contact.last_contacted_at).toLocaleDateString() : 'Never'}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className={`p-5 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <button
              onClick={() => {
                onClose()
                onEdit(contact)
              }}
              className="w-full py-2.5 bg-neon-cyan text-dark-900 rounded-xl text-sm font-medium hover:bg-neon-cyan/90 transition-colors"
            >
              Edit Contact
            </button>
          </div>
        </div>
      </motion.div>
    </>
  )
}

const ContactCard = ({ contact, onEdit, onDelete, onFavorite, onView, isDark }) => {
  const getInitials = (name, email) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    }
    return email?.charAt(0).toUpperCase() || '?'
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never'
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const isAutoReply = isAutoReplyEmail(contact.email)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onView(contact)}
      className={`p-4 rounded-xl border transition-all group cursor-pointer ${
        isDark
          ? 'bg-white/[0.02] border-white/10 hover:bg-white/[0.04] hover:border-white/20'
          : 'bg-white border-gray-200 hover:border-gray-300 shadow-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-semibold flex-shrink-0 ${
          isAutoReply
            ? isDark ? 'bg-orange-500/20 text-orange-400 border border-orange-500/20' : 'bg-orange-100 text-orange-600 border border-orange-200'
            : isDark
              ? 'bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 text-neon-cyan border border-white/10'
              : 'bg-gradient-to-br from-cyan-50 to-purple-50 text-cyan-600 border border-gray-200'
        }`}>
          {getInitials(contact.name, contact.email)}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className={`font-medium text-sm truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {contact.name || contact.email?.split('@')[0]}
            </h3>
            {contact.is_favorite && (
              <span className="text-yellow-500">{Icons.starFilled}</span>
            )}
          </div>

          {contact.job_title && (
            <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{contact.job_title}</p>
          )}

          {contact.company && (
            <div className="flex items-center gap-1 mt-0.5">
              <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{Icons.briefcase}</span>
              <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{contact.company}</span>
            </div>
          )}

          {/* Contact Methods */}
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                onClick={(e) => e.stopPropagation()}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  isDark ? 'text-neon-cyan hover:text-neon-cyan/80' : 'text-cyan-600 hover:text-cyan-700'
                }`}
              >
                {Icons.mail}
                <span className="truncate max-w-[120px]">{contact.email}</span>
              </a>
            )}

            {contact.phone && (
              <a
                href={`tel:${contact.phone}`}
                onClick={(e) => e.stopPropagation()}
                className={`flex items-center gap-1 text-xs ${
                  isDark ? 'text-green-400 hover:text-green-300' : 'text-green-600 hover:text-green-700'
                }`}
              >
                {Icons.phone}
                {contact.phone}
              </a>
            )}

            {contact.linkedin_url && (
              <a
                href={contact.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400"
              >
                {Icons.linkedin}
                LinkedIn
              </a>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); onFavorite(contact.id, !contact.is_favorite) }}
            className={`p-1.5 rounded-lg transition-colors ${
              contact.is_favorite
                ? 'text-yellow-500'
                : isDark
                  ? 'text-gray-500 hover:text-yellow-500 hover:bg-white/5'
                  : 'text-gray-400 hover:text-yellow-500 hover:bg-gray-100'
            }`}
          >
            {contact.is_favorite ? Icons.starFilled : Icons.star}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(contact) }}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark
                ? 'text-gray-500 hover:text-white hover:bg-white/5'
                : 'text-gray-400 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {Icons.edit}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(contact.id) }}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark
                ? 'text-gray-500 hover:text-red-400 hover:bg-red-500/10'
                : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
            }`}
          >
            {Icons.trash}
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className={`flex items-center justify-between mt-3 pt-3 border-t text-[10px] ${
        isDark ? 'border-white/5 text-gray-600' : 'border-gray-100 text-gray-400'
      }`}>
        <span className="capitalize">{contact.source || 'manual'}</span>
        <span>Last contact: {formatDate(contact.last_contacted_at)}</span>
      </div>
    </motion.div>
  )
}

const ITEMS_PER_PAGE = 12

const ContactsPage = () => {
  const { isDark } = useTheme()
  const {
    contacts,
    contactsLoading,
    addContact,
    updateContact,
    deleteContact,
    isConnected,
  } = useGmail()

  const [searchQuery, setSearchQuery] = useState('')
  const [filterSource, setFilterSource] = useState('all')
  const [filterType, setFilterType] = useState('all') // all, person, auto-reply
  const [sortBy, setSortBy] = useState('newest') // newest, oldest, name, company
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingContact, setEditingContact] = useState(null)
  const [viewingContact, setViewingContact] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)

  // Filter contacts
  const filteredContacts = useMemo(() => {
    let result = [...contacts]

    // Favorites filter
    if (showFavoritesOnly) {
      result = result.filter(c => c.is_favorite)
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(c =>
        c.name?.toLowerCase().includes(query) ||
        c.email?.toLowerCase().includes(query) ||
        c.company?.toLowerCase().includes(query)
      )
    }

    if (filterSource !== 'all') {
      result = result.filter(c => c.source === filterSource)
    }

    if (filterType !== 'all') {
      result = result.filter(c => {
        const isAuto = isAutoReplyEmail(c.email)
        return filterType === 'auto-reply' ? isAuto : !isAuto
      })
    }

    // Sort - favorites first, then by selected option
    result.sort((a, b) => {
      // Favorites always first
      if (a.is_favorite && !b.is_favorite) return -1
      if (!a.is_favorite && b.is_favorite) return 1

      // Then sort by selected option
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at || 0) - new Date(a.created_at || 0)
        case 'oldest':
          return new Date(a.created_at || 0) - new Date(b.created_at || 0)
        case 'name':
          return (a.name || a.email || '').localeCompare(b.name || b.email || '')
        case 'company':
          return (a.company || '').localeCompare(b.company || '')
        default:
          return new Date(b.created_at || 0) - new Date(a.created_at || 0)
      }
    })

    return result
  }, [contacts, searchQuery, filterSource, filterType, sortBy, showFavoritesOnly])

  // Pagination
  const totalPages = Math.ceil(filteredContacts.length / ITEMS_PER_PAGE)
  const paginatedContacts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredContacts.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredContacts, currentPage])

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, filterSource, filterType, sortBy, showFavoritesOnly])

  // Stats
  const stats = useMemo(() => ({
    total: contacts.length,
    person: contacts.filter(c => !isAutoReplyEmail(c.email)).length,
    autoReply: contacts.filter(c => isAutoReplyEmail(c.email)).length,
    favorites: contacts.filter(c => c.is_favorite).length,
  }), [contacts])

  const handleAddContact = async (contactData) => {
    const { error } = await addContact(contactData)
    if (!error) setShowAddModal(false)
  }

  const handleEditContact = async (contactData) => {
    const { error } = await updateContact(editingContact.id, contactData)
    if (!error) setEditingContact(null)
  }

  const handleFavorite = async (contactId, isFavorite) => {
    const { error } = await updateContact(contactId, { is_favorite: isFavorite })
    if (!error) {
      toast.success(isFavorite ? 'Added to favorites!' : 'Removed from favorites')
    }
  }

  const handleDelete = async (contactId) => {
    if (window.confirm('Delete this contact?')) {
      await deleteContact(contactId)
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: stats.total, color: 'cyan' },
          { label: 'Person', value: stats.person, color: 'green' },
          { label: 'Auto-Reply', value: stats.autoReply, color: 'orange' },
          { label: 'Favorites', value: stats.favorites, color: 'yellow' },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`p-4 rounded-xl border ${
              isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
            }`}
          >
            <p className={`text-2xl font-bold ${
              stat.color === 'cyan' ? 'text-neon-cyan' :
              stat.color === 'green' ? 'text-green-500' :
              stat.color === 'orange' ? 'text-orange-500' : 'text-yellow-500'
            }`}>{stat.value}</p>
            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {Icons.search}
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search contacts..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
              isDark
                ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
            }`}
          />
        </div>

        {/* Favorites Toggle */}
        <button
          onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
            showFavoritesOnly
              ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-500'
              : isDark
                ? 'bg-white/5 border-white/10 text-gray-400 hover:text-yellow-400 hover:border-yellow-500/30'
                : 'bg-white border-gray-200 text-gray-500 hover:text-yellow-500 hover:border-yellow-500/30'
          }`}
          title={showFavoritesOnly ? 'Show all' : 'Show favorites only'}
        >
          {showFavoritesOnly ? Icons.starFilled : Icons.star}
          <span className="hidden sm:inline">Favorites</span>
        </button>

        {/* Sort Dropdown */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className={`px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
            isDark
              ? 'bg-white/5 border-white/10 text-white'
              : 'bg-white border-gray-200 text-gray-900'
          }`}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name">Name A-Z</option>
          <option value="company">Company</option>
        </select>

        {/* Type Filter */}
        <div className={`flex items-center gap-1 p-1 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
          {[
            { key: 'all', label: 'All' },
            { key: 'person', label: 'Person' },
            { key: 'auto-reply', label: 'Auto-Reply' },
          ].map(type => (
            <button
              key={type.key}
              onClick={() => setFilterType(type.key)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                filterType === type.key
                  ? isDark
                    ? 'bg-neon-cyan/10 text-neon-cyan'
                    : 'bg-white text-cyan-600 shadow-sm'
                  : isDark
                    ? 'text-gray-400 hover:text-white'
                    : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>

        {/* Source Filter */}
        <div className={`flex items-center gap-1 p-1 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
          {['all', 'email', 'manual'].map(source => (
            <button
              key={source}
              onClick={() => setFilterSource(source)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors capitalize ${
                filterSource === source
                  ? isDark
                    ? 'bg-neon-purple/10 text-neon-purple'
                    : 'bg-white text-purple-600 shadow-sm'
                  : isDark
                    ? 'text-gray-400 hover:text-white'
                    : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {source}
            </button>
          ))}
        </div>

        {/* Add Button */}
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-neon-cyan text-dark-900 rounded-xl text-sm font-medium hover:bg-neon-cyan/90 transition-colors"
        >
          {Icons.plus}
          <span className="hidden sm:inline">Add Contact</span>
        </button>
      </div>

      {/* Content */}
      {contactsLoading ? (
        <div className="grid md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`p-4 rounded-xl animate-pulse ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
                <div className="flex-1">
                  <div className={`h-4 w-32 rounded ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
                  <div className={`h-3 w-24 rounded mt-2 ${isDark ? 'bg-white/5' : 'bg-gray-100'}`} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredContacts.length > 0 ? (
        <>
          <div className="grid md:grid-cols-2 gap-3">
            {paginatedContacts.map(contact => (
              <ContactCard
                key={contact.id}
                contact={contact}
                onEdit={setEditingContact}
                onDelete={handleDelete}
                onFavorite={handleFavorite}
                onView={setViewingContact}
                isDark={isDark}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${
                  isDark
                    ? 'text-gray-400 hover:bg-white/5 disabled:hover:bg-transparent'
                    : 'text-gray-500 hover:bg-gray-100 disabled:hover:bg-transparent'
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6"/>
                </svg>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    // Show first, last, current, and adjacent pages
                    if (page === 1 || page === totalPages) return true
                    if (Math.abs(page - currentPage) <= 1) return true
                    return false
                  })
                  .map((page, idx, arr) => (
                    <div key={page} className="flex items-center">
                      {idx > 0 && arr[idx - 1] !== page - 1 && (
                        <span className={`px-1 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>...</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(page)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                          currentPage === page
                            ? 'bg-neon-cyan text-dark-900'
                            : isDark
                              ? 'text-gray-400 hover:bg-white/5'
                              : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {page}
                      </button>
                    </div>
                  ))}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${
                  isDark
                    ? 'text-gray-400 hover:bg-white/5 disabled:hover:bg-transparent'
                    : 'text-gray-500 hover:bg-gray-100 disabled:hover:bg-transparent'
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </button>

              <span className={`text-xs ml-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                {filteredContacts.length} contacts
              </span>
            </div>
          )}
        </>
      ) : (
        <div className={`text-center py-16 rounded-xl border ${
          isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center ${
            isDark ? 'bg-white/5 text-gray-600' : 'bg-gray-100 text-gray-400'
          }`}>
            {Icons.user}
          </div>
          <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {contacts.length === 0 ? 'No contacts yet' : 'No matching contacts'}
          </h3>
          <p className={`text-sm mb-6 max-w-md mx-auto ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            {contacts.length === 0
              ? isConnected
                ? 'Sync Gmail to extract contacts automatically'
                : 'Connect Gmail or add contacts manually'
              : 'Try different search terms'}
          </p>
          {contacts.length === 0 && (
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-neon-cyan text-dark-900 rounded-xl text-sm font-medium hover:bg-neon-cyan/90 transition-colors"
            >
              {Icons.plus}
              Add Contact
            </button>
          )}
        </div>
      )}

      {/* Add/Edit Modal */}
      {(showAddModal || editingContact) && (
        <AddContactModal
          isOpen={true}
          onClose={() => {
            setShowAddModal(false)
            setEditingContact(null)
          }}
          onSave={editingContact ? handleEditContact : handleAddContact}
          contact={editingContact}
        />
      )}

      {/* View Modal */}
      <AnimatePresence>
        {viewingContact && (
          <ContactDetailModal
            contact={viewingContact}
            isOpen={true}
            onClose={() => setViewingContact(null)}
            onEdit={setEditingContact}
            isDark={isDark}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

export default ContactsPage
