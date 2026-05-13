/**
 * Company Card
 * Displays company information with intent score
 */

import { useTheme } from '../../context/ThemeContext'
import { useIntentPrediction } from '../../context/IntentPredictionContext'

const Icons = {
  trendUp: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  trendDown: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>
    </svg>
  ),
  minus: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  building: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
    </svg>
  ),
  globe: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  users: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
    </svg>
  ),
  signal: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/>
    </svg>
  ),
  externalLink: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
}

function CompanyCard({ company, onClick, compact = false, selectable = false, selected = false, onSelect = null }) {
  const { isDark } = useTheme()
  const { getScoreCategory, SCORE_CATEGORIES } = useIntentPrediction()

  const handleCheckboxClick = (e) => {
    e.stopPropagation()
    if (onSelect) {
      onSelect(company.id, !selected)
    }
  }

  const scoreCategory = getScoreCategory(company.current_score)
  const scoreDiff = company.current_score - (company.previous_score || 0)

  // Score colors
  const getScoreColor = (score) => {
    if (score >= 70) return isDark ? 'text-red-400' : 'text-red-600'
    if (score >= 50) return isDark ? 'text-orange-400' : 'text-orange-600'
    if (score >= 30) return isDark ? 'text-yellow-400' : 'text-yellow-600'
    return isDark ? 'text-blue-400' : 'text-blue-600'
  }

  const getScoreBgColor = (score) => {
    if (score >= 70) return isDark ? 'bg-red-500/20' : 'bg-red-100'
    if (score >= 50) return isDark ? 'bg-orange-500/20' : 'bg-orange-100'
    if (score >= 30) return isDark ? 'bg-yellow-500/20' : 'bg-yellow-100'
    return isDark ? 'bg-blue-500/20' : 'bg-blue-100'
  }

  const getTrendIcon = () => {
    if (company.score_trend === 'rising') {
      return <span className="text-green-500">{Icons.trendUp}</span>
    }
    if (company.score_trend === 'falling') {
      return <span className="text-red-500">{Icons.trendDown}</span>
    }
    return <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{Icons.minus}</span>
  }

  if (compact) {
    return (
      <div
        onClick={onClick}
        className={`
          p-3 rounded-lg cursor-pointer transition-all
          ${isDark
            ? 'bg-gray-800 hover:bg-gray-750 border border-gray-700'
            : 'bg-white hover:bg-gray-50 border border-gray-200'
          }
          ${selected ? (isDark ? 'ring-2 ring-indigo-500 bg-indigo-500/10' : 'ring-2 ring-indigo-500 bg-indigo-50') : ''}
        `}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {selectable && (
              <input
                type="checkbox"
                checked={selected}
                onChange={handleCheckboxClick}
                onClick={handleCheckboxClick}
                className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
            )}
            <div className={`
              w-8 h-8 rounded-lg flex items-center justify-center
              ${getScoreBgColor(company.current_score)} ${getScoreColor(company.current_score)}
            `}>
              <span className="text-sm font-bold">{company.current_score}</span>
            </div>
            <div className="min-w-0">
              <h4 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {company.company_name}
              </h4>
              <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {company.industry || 'Unknown Industry'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {getTrendIcon()}
            {scoreDiff !== 0 && (
              <span className={`text-xs ${scoreDiff > 0 ? 'text-green-500' : 'text-red-500'}`}>
                {scoreDiff > 0 ? '+' : ''}{scoreDiff}
              </span>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      onClick={onClick}
      className={`
        p-4 rounded-xl cursor-pointer transition-all
        ${isDark
          ? 'bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-gray-600'
          : 'bg-white hover:bg-gray-50 border border-gray-200 hover:border-gray-300'
        }
        ${selected ? (isDark ? 'ring-2 ring-indigo-500 bg-indigo-500/10' : 'ring-2 ring-indigo-500 bg-indigo-50') : ''}
      `}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          {selectable && (
            <input
              type="checkbox"
              checked={selected}
              onChange={handleCheckboxClick}
              onClick={handleCheckboxClick}
              className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
          )}
          {/* Score Badge */}
          <div className={`
            w-12 h-12 rounded-xl flex flex-col items-center justify-center
            ${getScoreBgColor(company.current_score)}
          `}>
            <span className={`text-lg font-bold ${getScoreColor(company.current_score)}`}>
              {company.current_score}
            </span>
            <span className="text-[10px] opacity-70">{scoreCategory.icon}</span>
          </div>
          <div>
            <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {company.company_name}
            </h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {company.industry || 'Unknown Industry'}
            </p>
          </div>
        </div>

        {/* Trend */}
        <div className="flex items-center gap-1">
          {getTrendIcon()}
          {scoreDiff !== 0 && (
            <span className={`text-sm font-medium ${scoreDiff > 0 ? 'text-green-500' : 'text-red-500'}`}>
              {scoreDiff > 0 ? '+' : ''}{scoreDiff}
            </span>
          )}
        </div>
      </div>

      {/* Meta Info */}
      <div className="flex flex-wrap gap-3 mb-3">
        {company.headquarters_location && (
          <div className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {Icons.globe}
            <span>{company.headquarters_location}</span>
          </div>
        )}
        {company.company_size && (
          <div className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {Icons.users}
            <span>{company.company_size}</span>
          </div>
        )}
        {company.signals_count > 0 && (
          <div className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {Icons.signal}
            <span>{company.signals_count} signals</span>
          </div>
        )}
      </div>

      {/* Tech Stack */}
      {company.tech_stack && company.tech_stack.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {company.tech_stack.slice(0, 4).map(tech => (
            <span
              key={tech}
              className={`
                px-2 py-0.5 rounded text-xs
                ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}
              `}
            >
              {tech}
            </span>
          ))}
          {company.tech_stack.length > 4 && (
            <span className={`px-2 py-0.5 rounded text-xs ${isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
              +{company.tech_stack.length - 4}
            </span>
          )}
        </div>
      )}

      {/* Links */}
      <div className="flex items-center gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
        {company.website && (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={`
              flex items-center gap-1 text-xs px-2 py-1 rounded
              ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}
            `}
          >
            {Icons.externalLink}
            Website
          </a>
        )}
        {company.linkedin_url && (
          <a
            href={company.linkedin_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={`
              flex items-center gap-1 text-xs px-2 py-1 rounded
              ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}
            `}
          >
            {Icons.externalLink}
            LinkedIn
          </a>
        )}
      </div>
    </div>
  )
}

export default CompanyCard
