import { motion } from 'framer-motion'
import { statusConfig } from '../lib/mockData'
import { useTheme } from '../context/ThemeContext'

// SVG Icons
const Icons = {
  location: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  remote: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  hybrid: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <rect x="14" y="3" width="7" height="7" rx="1"/>
    </svg>
  ),
  onsite: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="4" width="16" height="16" rx="2"/>
      <path d="M9 9h6v6H9z"/>
    </svg>
  ),
  salary: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/>
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  link: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/>
      <line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  send: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 2L11 13"/>
      <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  sparkles: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
      <path d="M5 19l1 3 1-3 3-1-3-1-1-3-1 3-3 1 3 1z"/>
    </svg>
  ),
  document: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  ),
  linkedin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  indeed: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm-1.5 18h-3v-9h3v9zm-1.5-10.5c-.828 0-1.5-.672-1.5-1.5s.672-1.5 1.5-1.5 1.5.672 1.5 1.5-.672 1.5-1.5 1.5zm10.5 10.5h-3v-4.5c0-1.5-1.5-1.5-1.5 0v4.5h-3v-9h3v1.5c.5-1 1.5-1.5 2.5-1.5 2 0 2 2 2 3v6z"/>
    </svg>
  ),
  glassdoor: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <rect x="4" y="2" width="16" height="20" rx="2" fill="none" stroke="currentColor" strokeWidth="2"/>
      <path d="M8 7h8M8 11h8M8 15h5"/>
    </svg>
  ),
  manual: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 19l7-7 3 3-7 7-3-3z"/>
      <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>
    </svg>
  ),
  ai: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
    </svg>
  ),
  share: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="18" cy="5" r="3"/>
      <circle cx="6" cy="12" r="3"/>
      <circle cx="18" cy="19" r="3"/>
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
    </svg>
  ),
}

// Source configuration with icons and colors
const getSourceConfig = (source) => {
  const sourceLower = (source || '').toLowerCase()

  if (sourceLower.includes('linkedin')) {
    return { icon: Icons.linkedin, label: 'LI', fullLabel: 'LinkedIn', color: 'bg-blue-500/10 text-blue-400 border-blue-500/30', type: 'extension' }
  }
  if (sourceLower.includes('indeed')) {
    return { icon: Icons.indeed, label: 'IN', fullLabel: 'Indeed', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30', type: 'extension' }
  }
  if (sourceLower.includes('glassdoor')) {
    return { icon: Icons.glassdoor, label: 'GD', fullLabel: 'Glassdoor', color: 'bg-green-500/10 text-green-400 border-green-500/30', type: 'extension' }
  }
  if (sourceLower.includes('ai') || sourceLower.includes('remoteok') || sourceLower.includes('remotive') || sourceLower.includes('jobicy') || sourceLower.includes('arbeitnow')) {
    // Extract the actual source from "AI (RemoteOK)" format
    const match = source?.match(/\(([^)]+)\)/)
    const aiSource = match ? match[1] : ''
    const shortSource = aiSource ? aiSource.slice(0, 3).toUpperCase() : 'AI'
    return { icon: Icons.ai, label: shortSource, fullLabel: `AI - ${aiSource || 'Search'}`, color: 'bg-purple-500/10 text-purple-400 border-purple-500/30', type: 'ai' }
  }
  if (sourceLower.includes('extension')) {
    return { icon: Icons.manual, label: 'EXT', fullLabel: 'Extension', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30', type: 'extension' }
  }
  return { icon: Icons.manual, label: 'MAN', fullLabel: 'Manual', color: 'bg-gray-500/10 text-gray-400 border-gray-500/30', type: 'manual' }
}

const sourceIcons = {
  linkedin: Icons.linkedin,
  indeed: Icons.indeed,
  glassdoor: Icons.glassdoor,
  manual: Icons.manual,
  ai: Icons.ai,
}

const jobTypeIcons = {
  remote: Icons.remote,
  hybrid: Icons.hybrid,
  onsite: Icons.onsite,
}

const JobCard = ({ job, applicationFit, onStatusChange, onDelete, onView, onAIAnalysis, onCoverLetter, onResumeMatcher, onCompanyResearch, onToggleComparison, isSelectedForComparison, onShareJob, hasOrganizations }) => {
  const { isDark } = useTheme()
  const status = statusConfig[job.status] || statusConfig.saved

  const formatSalary = (min, max) => {
    if (!min && !max) return null
    const formatK = (n) => n >= 1000 ? `$${(n/1000).toFixed(0)}k` : `$${n}`
    if (min && max) return `${formatK(min)} - ${formatK(max)}`
    if (min) return `${formatK(min)}+`
    return `Up to ${formatK(max)}`
  }

  const getMatchColor = (score) => {
    if (score >= 90) return 'text-neon-green'
    if (score >= 75) return 'text-neon-cyan'
    if (score >= 60) return 'text-neon-orange'
    return 'text-gray-400'
  }

  // Get deadline status
  const getDeadlineInfo = () => {
    if (!job.deadline) return null
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const deadlineDate = new Date(job.deadline)
    deadlineDate.setHours(0, 0, 0, 0)
    const diffDays = Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return { text: 'Expired', color: 'bg-red-500/20 text-red-400 border-red-500/30', urgent: false }
    if (diffDays === 0) return { text: 'Due Today!', color: 'bg-red-500/20 text-red-400 border-red-500/30', urgent: true }
    if (diffDays <= 3) return { text: `${diffDays}d left`, color: 'bg-orange-500/20 text-orange-400 border-orange-500/30', urgent: true }
    if (diffDays <= 7) return { text: `${diffDays}d left`, color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', urgent: false }
    return { text: `${diffDays}d left`, color: 'bg-green-500/20 text-green-400 border-green-500/30', urgent: false }
  }

  const deadlineInfo = getDeadlineInfo()
  const salary = formatSalary(job.salary_min, job.salary_max)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -2 }}
      className={`rounded-xl p-4 border transition-all cursor-pointer group relative ${
        isSelectedForComparison
          ? isDark
            ? 'bg-neon-purple/5 border-neon-purple/30 ring-1 ring-neon-purple/20'
            : 'bg-purple-50 border-purple-300 ring-1 ring-purple-200'
          : isDark
            ? 'bg-white/[0.02] border-white/5 hover:border-white/10'
            : 'bg-white border-black/5 hover:border-black/10 shadow-sm'
      }`}
      onClick={() => onView?.(job)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Company Logo */}
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-medium flex-shrink-0 ${
            isDark
              ? 'bg-white/5 text-gray-400'
              : 'bg-gray-100 text-gray-500'
          }`}>
            {job.company?.charAt(0) || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className={`font-medium text-sm group-hover:text-neon-cyan transition-colors truncate ${
              isDark ? 'text-white' : 'text-gray-900'
            }`}>
              {job.title}
            </h3>
            <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{job.company}</p>
          </div>
        </div>

        {/* Match Score */}
        {job.match_score && (
          <div className={`text-right flex-shrink-0 ml-2 ${getMatchColor(job.match_score)}`}>
            <div className="text-sm font-semibold">{job.match_score}%</div>
            <div className="text-[10px] opacity-60">match</div>
          </div>
        )}
        {applicationFit?.recommendation && (
          <div className="text-right flex-shrink-0 ml-2">
            <div className={`text-sm font-semibold ${applicationFit.fit_score == null ? 'text-amber-400' : applicationFit.fit_score >= 65 ? 'text-emerald-400' : applicationFit.fit_score >= 40 ? 'text-amber-400' : 'text-rose-400'}`}>
              {applicationFit.fit_score == null ? 'Review' : `${applicationFit.fit_score}%`}
            </div>
            <div className="text-[10px] text-slate-400">Estimated fit</div>
          </div>
        )}
      </div>

      {/* Info Tags */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {/* Location */}
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] ${
          isDark
            ? 'bg-white/5 text-gray-400'
            : 'bg-gray-100 text-gray-500'
        }`}>
          {Icons.location}
          <span className="truncate max-w-[100px]">{job.location || 'N/A'}</span>
        </span>

        {/* Job Type */}
        {job.job_type && (
          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] ${
            isDark
              ? 'bg-white/5 text-gray-400'
              : 'bg-gray-100 text-gray-500'
          }`}>
            {jobTypeIcons[job.job_type]}
            <span className="capitalize">{job.job_type}</span>
          </span>
        )}

        {/* Salary */}
        {salary && (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-neon-green/5 rounded-md text-[11px] text-neon-green">
            {Icons.salary}
            {salary}
          </span>
        )}

        {/* Custom Tags */}
        {job.tags && job.tags.length > 0 && job.tags.slice(0, 2).map((tag) => (
          <span
            key={tag}
            className={`px-2 py-1 rounded-md text-[11px] ${
              tag === 'Priority' ? 'bg-red-500/10 text-red-400' :
              tag === 'Remote' ? 'bg-green-500/10 text-green-400' :
              tag === 'Referral' ? 'bg-purple-500/10 text-purple-400' :
              tag === 'Dream Job' ? 'bg-yellow-500/10 text-yellow-400' :
              tag === 'Easy Apply' ? 'bg-blue-500/10 text-blue-400' :
              tag === 'Follow Up' ? 'bg-orange-500/10 text-orange-400' :
              isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
            }`}
          >
            {tag}
          </span>
        ))}
        {job.tags && job.tags.length > 2 && (
          <span className={`px-2 py-1 rounded-md text-[11px] ${
            isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
          }`}>
            +{job.tags.length - 2}
          </span>
        )}

        {/* Deadline Badge */}
        {deadlineInfo && (
          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border ${deadlineInfo.color}`}>
            {deadlineInfo.urgent && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
            )}
            {deadlineInfo.text}
          </span>
        )}
      </div>

      {/* Footer */}
      <div className={`flex items-center justify-between gap-2 pt-3 border-t overflow-hidden ${
        isDark ? 'border-white/5' : 'border-black/5'
      }`}>
        {/* Source & Status */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Source Badge */}
          {(() => {
            const sourceConfig = getSourceConfig(job.source)
            return (
              <span
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium border ${sourceConfig.color}`}
                title={sourceConfig.fullLabel}
              >
                {sourceConfig.icon}
                {sourceConfig.label}
              </span>
            )
          })()}
          {/* Status Badge */}
          <span className={`px-2 py-1 rounded-lg text-[10px] font-medium border status-${job.status}`}>
            {status.label}
          </span>
        </div>

        {/* Actions - Scrollable on mobile */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity overflow-x-auto scrollbar-hide max-w-[60%] sm:max-w-none">
          {/* AI Analysis Button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation()
              onAIAnalysis?.(job)
            }}
            className="p-1.5 rounded-lg bg-gradient-to-r from-purple-500/10 to-cyan-500/10 text-purple-400 hover:from-purple-500/20 hover:to-cyan-500/20"
            title="AI Analysis"
          >
            {Icons.sparkles}
          </motion.button>
          {/* Cover Letter Button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation()
              onCoverLetter?.(job)
            }}
            className="p-1.5 rounded-lg bg-neon-green/10 text-neon-green hover:bg-neon-green/20"
            title="Cover Letter"
          >
            {Icons.document}
          </motion.button>
          {/* Resume Matcher Button */}
          {onResumeMatcher && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                onResumeMatcher?.(job)
              }}
              className="p-1.5 rounded-lg bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20"
              title="Resume Matcher"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <path d="M9 15l2 2 4-4"/>
              </svg>
            </motion.button>
          )}
          {/* Company Research Button */}
          {onCompanyResearch && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                onCompanyResearch?.(job)
              }}
              className="p-1.5 rounded-lg bg-neon-purple/10 text-neon-purple hover:bg-neon-purple/20"
              title="Company Research"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
                <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
                <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
                <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
              </svg>
            </motion.button>
          )}
          {/* Share to Organization Button */}
          {onShareJob && hasOrganizations && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                onShareJob?.(job)
              }}
              className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20"
              title="Share to Team"
            >
              {Icons.share}
            </motion.button>
          )}
          {job.status === 'saved' && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                onStatusChange?.(job.id, 'applied')
              }}
              className="p-1.5 rounded-lg bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20"
              title="Mark Applied"
            >
              {Icons.send}
            </motion.button>
          )}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation()
              window.open(job.url, '_blank')
            }}
            className={`p-1.5 rounded-lg ${
              isDark
                ? 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                : 'bg-black/5 text-gray-500 hover:bg-black/10 hover:text-gray-900'
            }`}
            title="Open Link"
          >
            {Icons.link}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation()
              onDelete?.(job.id)
            }}
            className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
            title="Delete"
          >
            {Icons.trash}
          </motion.button>
          {/* Compare Button */}
          {onToggleComparison && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                onToggleComparison(job)
              }}
              className={`p-1.5 rounded-lg transition-all ${
                isSelectedForComparison
                  ? 'bg-neon-purple text-white'
                  : isDark
                    ? 'bg-white/5 text-gray-400 hover:bg-neon-purple/20 hover:text-neon-purple'
                    : 'bg-gray-100 text-gray-500 hover:bg-purple-100 hover:text-purple-600'
              }`}
              title={isSelectedForComparison ? 'Remove' : 'Compare'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/>
                <rect x="14" y="14" width="7" height="7" rx="1"/>
              </svg>
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default JobCard
