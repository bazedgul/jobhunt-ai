import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const ApplicationStreak = ({ jobs }) => {
  const { isDark } = useTheme()

  const streakData = useMemo(() => {
    // Get all application dates
    const applicationDates = jobs
      .filter(j => j.status !== 'saved' && (j.applied_date || j.created_at))
      .map(j => {
        const date = new Date(j.applied_date || j.created_at)
        return date.toISOString().split('T')[0]
      })

    // Get unique dates
    const uniqueDates = [...new Set(applicationDates)].sort()

    // Calculate current streak
    let currentStreak = 0
    let maxStreak = 0
    let tempStreak = 0

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Check if applied today
    const todayStr = today.toISOString().split('T')[0]
    const appliedToday = uniqueDates.includes(todayStr)

    // Calculate streak going backwards from today/yesterday
    let checkDate = new Date(today)
    if (!appliedToday) {
      checkDate.setDate(checkDate.getDate() - 1)
    }

    while (true) {
      const checkDateStr = checkDate.toISOString().split('T')[0]
      if (uniqueDates.includes(checkDateStr)) {
        currentStreak++
        checkDate.setDate(checkDate.getDate() - 1)
      } else {
        break
      }
    }

    // Calculate max streak
    for (let i = 0; i < uniqueDates.length; i++) {
      if (i === 0) {
        tempStreak = 1
      } else {
        const prevDate = new Date(uniqueDates[i - 1])
        const currDate = new Date(uniqueDates[i])
        const diffDays = Math.floor((currDate - prevDate) / (1000 * 60 * 60 * 24))

        if (diffDays === 1) {
          tempStreak++
        } else {
          tempStreak = 1
        }
      }
      maxStreak = Math.max(maxStreak, tempStreak)
    }

    // Get last 7 days activity
    const last7Days = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      const count = applicationDates.filter(d => d === dateStr).length
      last7Days.push({
        date: dateStr,
        day: date.toLocaleDateString('en', { weekday: 'short' }),
        count,
        isToday: i === 0
      })
    }

    // Total applications this week
    const weekStart = new Date(today)
    weekStart.setDate(weekStart.getDate() - 6)
    const thisWeekCount = applicationDates.filter(d => new Date(d) >= weekStart).length

    // Total applications this month
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    const thisMonthCount = applicationDates.filter(d => new Date(d) >= monthStart).length

    return {
      currentStreak,
      maxStreak,
      appliedToday,
      last7Days,
      thisWeekCount,
      thisMonthCount,
      totalApplications: applicationDates.length
    }
  }, [jobs])

  const getStreakEmoji = (streak) => {
    if (streak >= 30) return '👑'
    if (streak >= 14) return '🔥'
    if (streak >= 7) return '⚡'
    if (streak >= 3) return '✨'
    return '🎯'
  }

  const getStreakMessage = (streak, appliedToday) => {
    if (!appliedToday && streak === 0) return "Start your streak today!"
    if (!appliedToday && streak > 0) return "Apply today to keep your streak!"
    if (streak >= 30) return "Legendary! 30+ day streak!"
    if (streak >= 14) return "On fire! 2 week streak!"
    if (streak >= 7) return "Awesome! 1 week streak!"
    if (streak >= 3) return "Great momentum!"
    return "Keep it going!"
  }

  return (
    <div className={`rounded-xl border overflow-hidden ${
      isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-black/5 shadow-sm'
    }`}>
      {/* Header */}
      <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getStreakEmoji(streakData.currentStreak)}</span>
            <div>
              <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Application Streak
              </h3>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                {getStreakMessage(streakData.currentStreak, streakData.appliedToday)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold ${
              streakData.currentStreak > 0 ? 'text-neon-orange' : isDark ? 'text-gray-600' : 'text-gray-400'
            }`}>
              {streakData.currentStreak}
            </div>
            <div className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
              day{streakData.currentStreak !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Last 7 Days */}
      <div className="p-4">
        <div className="flex justify-between mb-3">
          {streakData.last7Days.map((day, i) => (
            <div key={day.date} className="flex flex-col items-center gap-1">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium ${
                  day.count > 0
                    ? 'bg-neon-green/20 text-neon-green'
                    : day.isToday
                      ? isDark
                        ? 'bg-white/10 text-gray-400 border-2 border-dashed border-white/20'
                        : 'bg-gray-100 text-gray-400 border-2 border-dashed border-gray-300'
                      : isDark
                        ? 'bg-white/5 text-gray-600'
                        : 'bg-gray-100 text-gray-400'
                }`}
              >
                {day.count > 0 ? day.count : day.isToday ? '?' : '-'}
              </motion.div>
              <span className={`text-[10px] ${
                day.isToday
                  ? 'text-neon-cyan font-medium'
                  : isDark ? 'text-gray-600' : 'text-gray-400'
              }`}>
                {day.isToday ? 'Today' : day.day}
              </span>
            </div>
          ))}
        </div>

        {/* Stats Row */}
        <div className={`grid grid-cols-3 gap-2 pt-3 border-t ${
          isDark ? 'border-white/5' : 'border-black/5'
        }`}>
          <div className="text-center">
            <div className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {streakData.thisWeekCount}
            </div>
            <div className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>This Week</div>
          </div>
          <div className="text-center">
            <div className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {streakData.thisMonthCount}
            </div>
            <div className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>This Month</div>
          </div>
          <div className="text-center">
            <div className={`text-lg font-semibold text-neon-purple`}>
              {streakData.maxStreak}
            </div>
            <div className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Best Streak</div>
          </div>
        </div>
      </div>

      {/* Motivation Banner */}
      {!streakData.appliedToday && streakData.currentStreak > 0 && (
        <div className={`px-4 py-2 text-center text-xs ${
          isDark ? 'bg-orange-500/10 text-orange-400' : 'bg-orange-50 text-orange-600'
        }`}>
          ⚠️ Apply today to maintain your {streakData.currentStreak}-day streak!
        </div>
      )}

      {streakData.appliedToday && streakData.currentStreak >= 3 && (
        <div className={`px-4 py-2 text-center text-xs ${
          isDark ? 'bg-green-500/10 text-green-400' : 'bg-green-50 text-green-600'
        }`}>
          🎉 You're on a {streakData.currentStreak}-day streak! Keep it up!
        </div>
      )}
    </div>
  )
}

export default ApplicationStreak
