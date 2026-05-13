/**
 * Recruiter Card Component
 * Display recruiter/HR contact with lead score and quick actions
 */

import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import LeadScoreBadge from './LeadScoreBadge'

// Icons
const Icons = {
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
  briefcase: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  users: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  send: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/>
      <polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  clock: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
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
}

const RecruiterCard = ({
  recruiter,
  onStartOutreach,
  onViewDetails,
  onToggleFavorite,
  isDark: propIsDark,
}) => {
  const { isDark: themeIsDark } = useTheme()
  const isDark = propIsDark !== undefined ? propIsDark : themeIsDark

  const getInitials = (name, email) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    }
    return email?.charAt(0).toUpperCase() || '?'
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never'
    const date = new Date(dateStr)
    const now = new Date()
    const diff = Math.floor((now - date) / (1000 * 60 * 60 * 24))

    if (diff === 0) return 'Today'
    if (diff === 1) return 'Yesterday'
    if (diff < 7) return `${diff}d ago`
    if (diff < 30) return `${Math.floor(diff / 7)}w ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const getSeniorityLabel = (level) => {
    const labels = {
      recruiter: 'Recruiter',
      senior_recruiter: 'Sr. Recruiter',
      hr_manager: 'HR Manager',
      talent_head: 'Head of Talent',
      unknown: 'Contact',
    }
    return labels[level] || 'Recruiter'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className={`p-4 rounded-xl border transition-all group cursor-pointer ${
        isDark
          ? 'bg-white/[0.02] border-white/10 hover:bg-white/[0.04] hover:border-white/20'
          : 'bg-white border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-md'
      }`}
      onClick={() => onViewDetails?.(recruiter)}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="relative">
          {recruiter.profile_image_url ? (
            <img
              src={recruiter.profile_image_url}
              alt={recruiter.name}
              className="w-12 h-12 rounded-xl object-cover"
            />
          ) : (
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-semibold ${
              isDark
                ? 'bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 text-neon-cyan border border-white/10'
                : 'bg-gradient-to-br from-cyan-50 to-purple-50 text-cyan-600 border border-gray-200'
            }`}>
              {getInitials(recruiter.name, recruiter.email)}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className={`font-medium text-sm truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {recruiter.name || 'Unknown'}
              </h3>
              <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {recruiter.linkedin_headline || recruiter.job_title || getSeniorityLabel(recruiter.seniority_level)}
              </p>
            </div>

            {/* Favorite Star & Lead Score */}
            <div className="flex items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleFavorite?.(recruiter.id)
                }}
                className={`p-1 rounded-lg transition-all ${
                  recruiter.is_favorite
                    ? 'text-yellow-400 hover:text-yellow-500'
                    : isDark
                      ? 'text-gray-600 hover:text-yellow-400'
                      : 'text-gray-300 hover:text-yellow-400'
                }`}
                title={recruiter.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                {recruiter.is_favorite ? Icons.starFilled : Icons.star}
              </button>
              <LeadScoreBadge score={recruiter.lead_score || 50} size="sm" showLabel={false} />
            </div>
          </div>

          {/* Company */}
          {recruiter.company && (
            <div className="flex items-center gap-1 mt-1">
              <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{Icons.briefcase}</span>
              <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                {recruiter.company}
              </span>
            </div>
          )}

          {/* Mutual Connections */}
          {recruiter.mutual_connections?.length > 0 && (
            <div className="flex items-center gap-1 mt-0.5">
              <span className={isDark ? 'text-purple-400' : 'text-purple-500'}>{Icons.users}</span>
              <span className={`text-xs ${isDark ? 'text-purple-400' : 'text-purple-500'}`}>
                {recruiter.mutual_connections[0]}
              </span>
            </div>
          )}

          {/* Contact Methods */}
          <div className="flex items-center gap-3 mt-2">
            {recruiter.email && (
              <a
                href={`mailto:${recruiter.email}`}
                onClick={(e) => e.stopPropagation()}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  isDark ? 'text-neon-cyan hover:text-neon-cyan/80' : 'text-cyan-600 hover:text-cyan-700'
                }`}
                title={recruiter.email}
              >
                {Icons.mail}
              </a>
            )}

            {recruiter.phone && (
              <a
                href={`tel:${recruiter.phone}`}
                onClick={(e) => e.stopPropagation()}
                className={`flex items-center gap-1 text-xs ${
                  isDark ? 'text-green-400 hover:text-green-300' : 'text-green-600 hover:text-green-700'
                }`}
                title={recruiter.phone}
              >
                {Icons.phone}
              </a>
            )}

            {recruiter.linkedin_url && (
              <a
                href={recruiter.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-blue-500 hover:text-blue-400"
                title="View LinkedIn"
              >
                {Icons.linkedin}
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className={`flex items-center justify-between mt-3 pt-3 border-t ${
        isDark ? 'border-white/5' : 'border-gray-100'
      }`}>
        {/* Last Contacted */}
        <div className="flex items-center gap-1">
          <span className={isDark ? 'text-gray-600' : 'text-gray-400'}>{Icons.clock}</span>
          <span className={`text-[10px] ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
            {formatDate(recruiter.last_contacted_at)}
          </span>
        </div>

        {/* Start Outreach Button */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onStartOutreach?.(recruiter)
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all opacity-0 group-hover:opacity-100 ${
            isDark
              ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
              : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
          }`}
        >
          {Icons.send}
          Outreach
        </button>
      </div>
    </motion.div>
  )
}

export default RecruiterCard
