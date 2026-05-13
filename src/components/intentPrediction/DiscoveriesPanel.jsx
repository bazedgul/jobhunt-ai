/**
 * Discoveries Panel
 * Shows auto-discovered companies matching ICP
 */

import { useTheme } from '../../context/ThemeContext'
import { useIntentPrediction } from '../../context/IntentPredictionContext'

const Icons = {
  sparkles: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
      <path d="M5 19l.5 1.5L7 21l-1.5.5L5 23l-.5-1.5L3 21l1.5-.5L5 19z"/>
      <path d="M19 5l.5 1.5L21 7l-1.5.5L19 9l-.5-1.5L17 7l1.5-.5L19 5z"/>
    </svg>
  ),
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  eye: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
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
}

function DiscoveriesPanel({ compact = false }) {
  const { isDark } = useTheme()
  const {
    discoveries,
    isLoadingDiscoveries,
    addDiscoveryToWatchlist,
    dismissDiscovery,
    snoozeDiscovery,
    runAutoDiscovery,
    isRunningDiscovery,
  } = useIntentPrediction()

  const newDiscoveries = discoveries.filter(d => d.status === 'new')

  // Only show skeleton if loading AND already have some discoveries (refresh scenario)
  // Don't show skeleton if no discoveries - show the button instead
  if (isLoadingDiscoveries && discoveries.length > 0) {
    return (
      <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
          <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded" />
          <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded" />
        </div>
      </div>
    )
  }

  if (newDiscoveries.length === 0) {
    return (
      <div className={`
        p-6 rounded-xl text-center
        ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
      `}>
        <div className={`w-12 h-12 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'} flex items-center justify-center mx-auto mb-3`}>
          {Icons.sparkles}
        </div>
        <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
          No New Discoveries
        </h3>
        <p className={`text-sm mt-1 mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Find companies matching your ICP from job boards
        </p>
        <button
          onClick={runAutoDiscovery}
          disabled={isRunningDiscovery}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 transition-colors"
        >
          {isRunningDiscovery ? (
            <>
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Discovering...
            </>
          ) : (
            '🔍 Run Auto-Discovery'
          )}
        </button>
      </div>
    )
  }

  if (compact) {
    return (
      <div className="space-y-2">
        {newDiscoveries.slice(0, 3).map(discovery => (
          <div
            key={discovery.id}
            className={`
              p-3 rounded-lg
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className={`
                  w-10 h-10 rounded-lg flex flex-col items-center justify-center
                  ${isDark ? 'bg-green-500/20' : 'bg-green-100'}
                `}>
                  <span className="text-xs text-green-500 font-medium">{discovery.combined_score}</span>
                </div>
                <div className="min-w-0">
                  <h4 className={`font-medium text-sm truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {discovery.company_name}
                  </h4>
                  <p className={`text-xs truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    ICP: {discovery.icp_match_score}% | Intent: {discovery.intent_score}
                  </p>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => addDiscoveryToWatchlist(discovery.id)}
                  className="p-1.5 rounded-lg text-green-500 hover:bg-green-500/10 transition-colors"
                  title="Add to Watchlist"
                >
                  {Icons.plus}
                </button>
                <button
                  onClick={() => dismissDiscovery(discovery.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-500/10 transition-colors"
                  title="Dismiss"
                >
                  {Icons.x}
                </button>
              </div>
            </div>
          </div>
        ))}
        {newDiscoveries.length > 3 && (
          <p className={`text-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            +{newDiscoveries.length - 3} more discoveries
          </p>
        )}
      </div>
    )
  }

  return (
    <div className={`
      rounded-xl overflow-hidden
      ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
    `}>
      {/* Header */}
      <div className={`
        flex items-center justify-between p-4 border-b
        ${isDark ? 'border-gray-700' : 'border-gray-200'}
      `}>
        <div className="flex items-center gap-2">
          <span className="text-green-500">{Icons.sparkles}</span>
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            New Discoveries
          </h3>
          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'}`}>
            {newDiscoveries.length}
          </span>
        </div>
        <button
          onClick={runAutoDiscovery}
          disabled={isRunningDiscovery}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'} disabled:opacity-50`}
        >
          {isRunningDiscovery ? '⏳ Searching...' : '🔍 Find More'}
        </button>
      </div>

      {/* List */}
      <div className="divide-y divide-gray-100 dark:divide-gray-700 max-h-[400px] overflow-y-auto">
        {newDiscoveries.map(discovery => (
          <div
            key={discovery.id}
            className={`p-4 ${isDark ? 'hover:bg-gray-750' : 'hover:bg-gray-50'} transition-colors`}
          >
            <div className="flex items-start gap-3">
              {/* Score Badge */}
              <div className={`
                w-14 h-14 rounded-xl flex flex-col items-center justify-center flex-shrink-0
                ${isDark ? 'bg-green-500/20' : 'bg-green-100'}
              `}>
                <span className="text-lg font-bold text-green-500">{discovery.combined_score}</span>
                <span className="text-[10px] text-green-500/70">score</span>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {discovery.company_name}
                    </h4>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {discovery.industry || 'Unknown'}
                      </span>
                      {discovery.location && (
                        <span className={`flex items-center gap-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {Icons.globe}
                          {discovery.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Scores */}
                <div className="flex gap-4 mt-2">
                  <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    ICP Match: <span className="font-medium text-green-500">{discovery.icp_match_score}%</span>
                  </div>
                  <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Intent: <span className="font-medium text-orange-500">{discovery.intent_score}</span>
                  </div>
                </div>

                {/* Tech Stack */}
                {discovery.tech_stack && discovery.tech_stack.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {discovery.tech_stack.slice(0, 3).map(tech => (
                      <span
                        key={tech}
                        className={`px-2 py-0.5 rounded text-xs ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}
                      >
                        {tech}
                      </span>
                    ))}
                    {discovery.tech_stack.length > 3 && (
                      <span className={`px-2 py-0.5 rounded text-xs ${isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
                        +{discovery.tech_stack.length - 3}
                      </span>
                    )}
                  </div>
                )}

                {/* Discovery Reason */}
                {discovery.discovery_reason && (
                  <p className={`text-sm mt-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {discovery.discovery_reason}
                  </p>
                )}

                {/* Actions */}
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => addDiscoveryToWatchlist(discovery.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-green-500 text-white hover:bg-green-600 transition-colors"
                  >
                    {Icons.plus}
                    Add to Watchlist
                  </button>
                  <button
                    onClick={() => snoozeDiscovery(discovery.id, 7)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
                  >
                    {Icons.clock}
                    Snooze
                  </button>
                  <button
                    onClick={() => dismissDiscovery(discovery.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
                  >
                    {Icons.x}
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default DiscoveriesPanel
