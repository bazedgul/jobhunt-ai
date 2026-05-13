/**
 * Notification Service - In-app and browser notifications
 */

import { supabase } from './supabase'

// Request browser notification permission
export const requestNotificationPermission = async () => {
  if (!('Notification' in window)) {
    console.log('Browser does not support notifications')
    return false
  }

  if (Notification.permission === 'granted') {
    return true
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }

  return false
}

// Send browser notification
export const sendBrowserNotification = (title, options = {}) => {
  if (Notification.permission === 'granted') {
    const notification = new Notification(title, {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      ...options
    })

    notification.onclick = () => {
      window.focus()
      if (options.url) {
        window.location.href = options.url
      }
      notification.close()
    }

    return notification
  }
  return null
}

// Get all notifications for user
export const getNotifications = async (userId, limit = 50, unreadOnly = false) => {
  try {
    let query = supabase
      .from('freelancing_notifications')
      .select(`
        *,
        client:freelancing_clients(id, company_name)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (unreadOnly) {
      query = query.eq('is_read', false)
    }

    const { data, error } = await query

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error getting notifications:', error)
    return { data: [], error: error.message }
  }
}

// Get unread count
export const getUnreadCount = async (userId) => {
  try {
    const { count, error } = await supabase
      .from('freelancing_notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false)

    if (error) throw error
    return { count: count || 0, error: null }
  } catch (error) {
    console.error('Error getting unread count:', error)
    return { count: 0, error: error.message }
  }
}

// Create notification
export const createNotification = async (userId, { type, title, message, clientId = null, actionUrl = null }) => {
  try {
    const { data, error } = await supabase
      .from('freelancing_notifications')
      .insert({
        id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        user_id: userId,
        type,
        title,
        message,
        client_id: clientId,
        action_url: actionUrl
      })
      .select()
      .single()

    if (error) throw error

    // Also send browser notification if permitted
    sendBrowserNotification(title, {
      body: message,
      tag: data.id,
      url: actionUrl
    })

    return { data, error: null }
  } catch (error) {
    console.error('Error creating notification:', error)
    return { data: null, error: error.message }
  }
}

// Mark notification as read
export const markAsRead = async (notificationId) => {
  try {
    const { error } = await supabase
      .from('freelancing_notifications')
      .update({ is_read: true })
      .eq('id', notificationId)

    if (error) throw error
    return { error: null }
  } catch (error) {
    console.error('Error marking notification as read:', error)
    return { error: error.message }
  }
}

// Mark all as read
export const markAllAsRead = async (userId) => {
  try {
    const { error } = await supabase
      .from('freelancing_notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false)

    if (error) throw error
    return { error: null }
  } catch (error) {
    console.error('Error marking all as read:', error)
    return { error: error.message }
  }
}

// Delete notification
export const deleteNotification = async (notificationId) => {
  try {
    const { error } = await supabase
      .from('freelancing_notifications')
      .delete()
      .eq('id', notificationId)

    if (error) throw error
    return { error: null }
  } catch (error) {
    console.error('Error deleting notification:', error)
    return { error: error.message }
  }
}

// Clear all notifications
export const clearAllNotifications = async (userId) => {
  try {
    const { error } = await supabase
      .from('freelancing_notifications')
      .delete()
      .eq('user_id', userId)

    if (error) throw error
    return { error: null }
  } catch (error) {
    console.error('Error clearing notifications:', error)
    return { error: error.message }
  }
}

// Notification types with icons and colors
export const NOTIFICATION_TYPES = {
  follow_up_due: {
    label: 'Follow-up Due',
    color: 'orange',
    icon: 'bell'
  },
  client_replied: {
    label: 'Client Replied',
    color: 'green',
    icon: 'mail'
  },
  email_sent: {
    label: 'Email Sent',
    color: 'blue',
    icon: 'send'
  },
  reminder: {
    label: 'Reminder',
    color: 'purple',
    icon: 'clock'
  },
  deal_won: {
    label: 'Deal Won',
    color: 'green',
    icon: 'trophy'
  },
  deal_lost: {
    label: 'Deal Lost',
    color: 'red',
    icon: 'x'
  },
  system: {
    label: 'System',
    color: 'gray',
    icon: 'info'
  }
}
