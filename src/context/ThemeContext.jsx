import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const ThemeContext = createContext()

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export const ThemeProvider = ({ children }) => {
  // Theme schedule settings
  const [scheduleSettings, setScheduleSettings] = useState(() => {
    const saved = localStorage.getItem('theme_schedule')
    return saved ? JSON.parse(saved) : {
      enabled: false,
      lightStart: '06:00', // 6 AM
      darkStart: '18:00'   // 6 PM
    }
  })

  // Check if current time is in light mode period
  const isLightModePeriod = useCallback(() => {
    if (!scheduleSettings.enabled) return null

    const now = new Date()
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    const [lightHour, lightMin] = scheduleSettings.lightStart.split(':').map(Number)
    const [darkHour, darkMin] = scheduleSettings.darkStart.split(':').map(Number)

    const lightStartMinutes = lightHour * 60 + lightMin
    const darkStartMinutes = darkHour * 60 + darkMin

    // Handle overnight schedule (e.g., dark from 22:00 to 06:00)
    if (lightStartMinutes < darkStartMinutes) {
      return currentMinutes >= lightStartMinutes && currentMinutes < darkStartMinutes
    } else {
      return currentMinutes >= lightStartMinutes || currentMinutes < darkStartMinutes
    }
  }, [scheduleSettings])

  // Determine initial theme
  const [isDark, setIsDark] = useState(() => {
    const savedTheme = localStorage.getItem('jobhunt_theme')
    const savedSchedule = localStorage.getItem('theme_schedule')
    const schedule = savedSchedule ? JSON.parse(savedSchedule) : { enabled: false }

    if (schedule.enabled) {
      const now = new Date()
      const currentMinutes = now.getHours() * 60 + now.getMinutes()
      const [lightHour, lightMin] = (schedule.lightStart || '06:00').split(':').map(Number)
      const [darkHour, darkMin] = (schedule.darkStart || '18:00').split(':').map(Number)
      const lightStartMinutes = lightHour * 60 + lightMin
      const darkStartMinutes = darkHour * 60 + darkMin

      if (lightStartMinutes < darkStartMinutes) {
        return !(currentMinutes >= lightStartMinutes && currentMinutes < darkStartMinutes)
      } else {
        return !(currentMinutes >= lightStartMinutes || currentMinutes < darkStartMinutes)
      }
    }

    return savedTheme ? savedTheme === 'dark' : true
  })

  // Save schedule settings
  useEffect(() => {
    localStorage.setItem('theme_schedule', JSON.stringify(scheduleSettings))
  }, [scheduleSettings])

  // Auto theme scheduling
  useEffect(() => {
    if (!scheduleSettings.enabled) return

    const checkAndUpdateTheme = () => {
      const shouldBeLight = isLightModePeriod()
      if (shouldBeLight !== null) {
        setIsDark(!shouldBeLight)
      }
    }

    // Check immediately
    checkAndUpdateTheme()

    // Check every minute
    const interval = setInterval(checkAndUpdateTheme, 60000)

    return () => clearInterval(interval)
  }, [scheduleSettings, isLightModePeriod])

  // Apply theme class to document
  useEffect(() => {
    const root = document.documentElement
    if (isDark) {
      root.classList.add('dark')
      root.classList.remove('light')
    } else {
      root.classList.add('light')
      root.classList.remove('dark')
    }
    // Save preference to localStorage (only if not using schedule)
    if (!scheduleSettings.enabled) {
      localStorage.setItem('jobhunt_theme', isDark ? 'dark' : 'light')
    }
  }, [isDark, scheduleSettings.enabled])

  const toggleTheme = () => {
    // Disable schedule when manually toggling
    if (scheduleSettings.enabled) {
      setScheduleSettings(prev => ({ ...prev, enabled: false }))
    }
    setIsDark(prev => !prev)
  }

  const setTheme = (dark) => {
    if (scheduleSettings.enabled) {
      setScheduleSettings(prev => ({ ...prev, enabled: false }))
    }
    setIsDark(dark)
  }

  const updateSchedule = (updates) => {
    setScheduleSettings(prev => ({ ...prev, ...updates }))
  }

  const value = {
    isDark,
    toggleTheme,
    setTheme,
    theme: isDark ? 'dark' : 'light',
    scheduleSettings,
    updateSchedule
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export default ThemeContext
