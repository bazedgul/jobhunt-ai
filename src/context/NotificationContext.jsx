import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const NotificationContext = createContext()

export function useNotifications() {
  return useContext(NotificationContext)
}

export function NotificationProvider({ children }) {
  const [permission, setPermission] = useState('default')
  const [notifications, setNotifications] = useState([])
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('notification_settings')
    return saved ? JSON.parse(saved) : {
      enabled: true,
      interviewReminders: true,
      followUpReminders: true,
      deadlineReminders: true,
      dailyDigest: false,
      reminderHours: 24, // Hours before interview to remind
      deadlineReminderDays: 3 // Days before deadline to remind
    }
  })

  // Check notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission)
    }
  }, [])

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem('notification_settings', JSON.stringify(settings))
  }, [settings])

  // Request notification permission
  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      console.log('Notifications not supported')
      return false
    }

    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      return result === 'granted'
    } catch (error) {
      console.error('Error requesting permission:', error)
      return false
    }
  }, [])

  // Send browser notification
  const sendNotification = useCallback((title, options = {}) => {
    if (!settings.enabled || permission !== 'granted') {
      return null
    }

    const notification = new Notification(title, {
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      vibrate: [100, 50, 100],
      ...options
    })

    notification.onclick = () => {
      window.focus()
      notification.close()
      if (options.onClick) options.onClick()
    }

    return notification
  }, [permission, settings.enabled])

  // Add in-app notification
  const addNotification = useCallback((notification) => {
    const id = Date.now().toString()
    const newNotification = {
      id,
      timestamp: new Date().toISOString(),
      read: false,
      ...notification
    }

    setNotifications(prev => [newNotification, ...prev].slice(0, 50)) // Keep last 50

    // Send browser notification if enabled
    if (notification.sendBrowser !== false) {
      sendNotification(notification.title, {
        body: notification.body,
        tag: notification.type,
        data: notification.data
      })
    }

    return id
  }, [sendNotification])

  // Mark notification as read
  const markAsRead = useCallback((id) => {
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    )
  }, [])

  // Mark all as read
  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  // Clear all notifications
  const clearAll = useCallback(() => {
    setNotifications([])
  }, [])

  // Update settings
  const updateSettings = useCallback((updates) => {
    setSettings(prev => ({ ...prev, ...updates }))
  }, [])

  // Check for upcoming interviews and follow-ups
  const checkReminders = useCallback((jobs) => {
    if (!settings.enabled) return

    const now = new Date()
    const reminderThreshold = settings.reminderHours * 60 * 60 * 1000 // Convert to ms

    jobs.forEach(job => {
      // Interview reminders
      if (settings.interviewReminders && job.interview_date) {
        const interviewDate = new Date(job.interview_date)
        const timeUntil = interviewDate - now

        if (timeUntil > 0 && timeUntil <= reminderThreshold) {
          const hours = Math.round(timeUntil / (60 * 60 * 1000))
          const key = `interview_reminder_${job.id}`

          // Check if already reminded
          if (!localStorage.getItem(key)) {
            addNotification({
              type: 'interview',
              title: 'Interview Reminder',
              body: `Your interview with ${job.company} for ${job.title} is in ${hours} hours`,
              data: { jobId: job.id }
            })
            localStorage.setItem(key, 'true')
          }
        }
      }

      // Follow-up reminders
      if (settings.followUpReminders && job.follow_up_date) {
        const followUpDate = new Date(job.follow_up_date)
        const isToday = followUpDate.toDateString() === now.toDateString()
        const isPast = followUpDate < now

        if (isToday || isPast) {
          const key = `followup_reminder_${job.id}_${followUpDate.toDateString()}`

          if (!localStorage.getItem(key)) {
            addNotification({
              type: 'followup',
              title: 'Follow-up Reminder',
              body: `Time to follow up with ${job.company} about ${job.title}`,
              data: { jobId: job.id }
            })
            localStorage.setItem(key, 'true')
          }
        }
      }

      // Deadline reminders
      if (settings.deadlineReminders && job.deadline && job.status !== 'rejected' && job.status !== 'offer') {
        const deadlineDate = new Date(job.deadline)
        deadlineDate.setHours(0, 0, 0, 0)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const daysUntil = Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24))
        const reminderDays = settings.deadlineReminderDays || 3

        // Remind if deadline is today, tomorrow, or within reminder threshold
        if (daysUntil >= 0 && daysUntil <= reminderDays) {
          const key = `deadline_reminder_${job.id}_${deadlineDate.toDateString()}`

          if (!localStorage.getItem(key)) {
            let urgencyText = ''
            if (daysUntil === 0) {
              urgencyText = 'Due TODAY!'
            } else if (daysUntil === 1) {
              urgencyText = 'Due tomorrow!'
            } else {
              urgencyText = `Due in ${daysUntil} days`
            }

            addNotification({
              type: 'deadline',
              title: 'Application Deadline',
              body: `${urgencyText} - ${job.title} at ${job.company}`,
              data: { jobId: job.id }
            })
            localStorage.setItem(key, 'true')
          }
        }
      }
    })
  }, [settings, addNotification])

  const unreadCount = notifications.filter(n => !n.read).length

  const value = {
    permission,
    notifications,
    settings,
    unreadCount,
    requestPermission,
    sendNotification,
    addNotification,
    markAsRead,
    markAllAsRead,
    clearAll,
    updateSettings,
    checkReminders
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}

export default NotificationContext
