/**
 * Intent Notifications Panel
 * Displays notifications for intent alerts
 */

import { useTheme } from '../../context/ThemeContext'
import { useIntentPrediction, NOTIFICATION_TYPES } from '../../context/IntentPredictionContext'

const Icons = {
  bell: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  fire: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2c.5 5-2 8-5 10 1 3 3.5 5 6 5s5-2 6-5c-3-2-5.5-5-5-10z"/>
    </svg>
  ),
  trendUp: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  dollar: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  sparkles: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
      <path d="M5 19l.5 1.5L7 21l-1.5.5L5 23l-.5-1.5L3 21l1.5-.5L5 19z"/>
      <path d="M19 5l.5 1.5L21 7l-1.5.5L19 9l-.5-1.5L17 7l1.5-.5L19 5z"/>
    </svg>
  ),
  clock: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
}

const getNotificationIcon = (type) => {
  switch (type) {
    case 'hot_lead':
      return <span className="text-red-500">{Icons.fire}</span>
    case 'discovery':
      return <span className="text-green-500">{Icons.sparkles}</span>
    case 'score_spike':
      return <span className="text-orange-500">{Icons.trendUp}</span>
    case 'funding':
      return <span className="text-emerald-500">{Icons.dollar}</span>
    default:
      return <span className="text-blue-500">{Icons.bell}</span>
  }
}

const formatTime = (date) => {
  if (!date) return ''
  const diff = Date.now() - new Date(date).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function IntentNotificationsPanel({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useIntentPrediction()

  if (!isOpen) return null

  return (
    <div
      className={`
        absolute right-0 top-full mt-2 w-96 max-h-[500px] overflow-hidden
        rounded-xl shadow-2xl border z-50
        ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
      `}
    >
      {/* Header */}
      <div className={`
        flex items-center justify-between p-4 border-b
        ${isDark ? 'border-gray-700' : 'border-gray-200'}
      `}>
        <div className="flex items-center gap-2">
          {Icons.bell}
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Notifications
          </h3>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 text-xs font-medium bg-red-500 text-white rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllNotificationsRead}
            className={`text-sm ${isDark ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'}`}
          >
            Mark all read
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="overflow-y-auto max-h-[400px]">
        {notifications.length > 0 ? (
          notifications.map(notification => (
            <div
              key={notification.id}
              onClick={() => !notification.read_at && markNotificationRead(notification.id)}
              className={`
                p-4 border-b cursor-pointer transition-colors
                ${isDark ? 'border-gray-700' : 'border-gray-100'}
                ${!notification.read_at
                  ? isDark ? 'bg-gray-750' : 'bg-indigo-50/50'
                  : ''
                }
                hover:${isDark ? 'bg-gray-700' : 'bg-gray-50'}
              `}
            >
              <div className="flex gap-3">
                <div className={`
                  flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                  ${isDark ? 'bg-gray-700' : 'bg-gray-100'}
                `}>
                  {getNotificationIcon(notification.notification_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {notification.title}
                    </h4>
                    {!notification.read_at && (
                      <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0 ml-2" />
                    )}
                  </div>
                  <p className={`text-sm mt-0.5 line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {notification.message}
                  </p>
                  <div className={`flex items-center gap-1 mt-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    {Icons.clock}
                    {formatTime(notification.created_at)}
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className={`p-8 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-3">
              {Icons.bell}
            </div>
            <p>No notifications yet</p>
            <p className="text-sm mt-1">You'll see alerts here when signals are detected</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className={`
          p-3 border-t text-center
          ${isDark ? 'border-gray-700' : 'border-gray-200'}
        `}>
          <button
            onClick={onClose}
            className={`text-sm ${isDark ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'}`}
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
  )
}

export default IntentNotificationsPanel
