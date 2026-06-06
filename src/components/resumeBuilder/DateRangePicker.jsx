import { useState, useRef, useEffect } from 'react'
import { useTheme } from '../../context/ThemeContext'

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
]

const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

// Generate years from current year back to 1970
const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: currentYear - 1969 }, (_, i) => currentYear - i)

function DateRangePicker({
  startDate,
  endDate,
  current = false,
  onStartDateChange,
  onEndDateChange,
  onCurrentChange,
  startLabel = 'Start Date',
  endLabel = 'End Date',
  showCurrent = true,
}) {
  const { isDark } = useTheme()
  const [showStartPicker, setShowStartPicker] = useState(false)
  const [showEndPicker, setShowEndPicker] = useState(false)
  const startRef = useRef(null)
  const endRef = useRef(null)

  // Parse date string to { month, year }
  const parseDate = (dateStr) => {
    if (!dateStr) return { month: '', year: '' }

    // Try to parse "Jan 2024" or "January 2024" format
    const parts = dateStr.split(' ')
    if (parts.length === 2) {
      const monthIndex = MONTHS.findIndex(m => parts[0].toLowerCase().startsWith(m.toLowerCase()))
      const fullMonthIndex = FULL_MONTHS.findIndex(m => parts[0].toLowerCase() === m.toLowerCase())
      const month = monthIndex >= 0 ? MONTHS[monthIndex] : (fullMonthIndex >= 0 ? MONTHS[fullMonthIndex] : '')
      const year = parts[1]
      return { month, year }
    }

    // Try to parse just year
    if (/^\d{4}$/.test(dateStr)) {
      return { month: '', year: dateStr }
    }

    return { month: '', year: '' }
  }

  const formatDate = (month, year) => {
    if (!month && !year) return ''
    if (!month) return year
    return `${month} ${year}`
  }

  const startParsed = parseDate(startDate)
  const endParsed = parseDate(endDate)

  // Close picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (startRef.current && !startRef.current.contains(e.target)) {
        setShowStartPicker(false)
      }
      if (endRef.current && !endRef.current.contains(e.target)) {
        setShowEndPicker(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectClass = `w-full px-2 py-1.5 rounded text-xs border transition-colors appearance-none cursor-pointer ${
    isDark
      ? 'bg-white/5 border-white/10 text-white focus:border-neon-cyan/50'
      : 'bg-gray-50 border-black/10 text-gray-900 focus:border-cyan-500'
  } focus:outline-none`

  const labelClass = `block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`

  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Start Date */}
      <div ref={startRef} className="relative">
        <label className={labelClass}>{startLabel}</label>
        <button
          type="button"
          onClick={() => {
            setShowStartPicker(!showStartPicker)
            setShowEndPicker(false)
          }}
          className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors text-left flex items-center justify-between ${
            isDark
              ? 'bg-white/5 border-white/10 text-white hover:border-white/20'
              : 'bg-gray-50 border-black/10 text-gray-900 hover:border-gray-300'
          }`}
        >
          <span className={!startDate ? (isDark ? 'text-gray-500' : 'text-gray-400') : ''}>
            {startDate || 'Select date'}
          </span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isDark ? 'text-gray-500' : 'text-gray-400'}>
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
        </button>

        {/* Start Date Picker */}
        {showStartPicker && (
          <div className={`absolute z-50 mt-1 p-3 rounded-lg shadow-xl border ${
            isDark ? 'bg-gray-900 border-white/10' : 'bg-white border-gray-200'
          }`}>
            <div className="flex gap-2">
              <div>
                <label className={`block text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Month</label>
                <select
                  value={startParsed.month}
                  onChange={(e) => {
                    const newDate = formatDate(e.target.value, startParsed.year || currentYear.toString())
                    onStartDateChange?.(newDate)
                  }}
                  className={selectClass}
                >
                  <option value="">--</option>
                  {MONTHS.map((month) => (
                    <option key={month} value={month}>{month}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Year</label>
                <select
                  value={startParsed.year}
                  onChange={(e) => {
                    const newDate = formatDate(startParsed.month, e.target.value)
                    onStartDateChange?.(newDate)
                  }}
                  className={selectClass}
                >
                  <option value="">--</option>
                  {YEARS.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={() => setShowStartPicker(false)}
              className={`mt-2 w-full py-1.5 rounded text-xs font-medium ${
                isDark
                  ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                  : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
              }`}
            >
              Done
            </button>
          </div>
        )}
      </div>

      {/* End Date */}
      <div ref={endRef} className="relative">
        <label className={labelClass}>{endLabel}</label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!current) {
                setShowEndPicker(!showEndPicker)
                setShowStartPicker(false)
              }
            }}
            disabled={current}
            className={`flex-1 px-3 py-2 rounded-lg text-sm border transition-colors text-left flex items-center justify-between ${
              current
                ? isDark
                  ? 'bg-white/[0.02] border-white/5 text-gray-500'
                  : 'bg-gray-100 border-gray-100 text-gray-400'
                : isDark
                  ? 'bg-white/5 border-white/10 text-white hover:border-white/20'
                  : 'bg-gray-50 border-black/10 text-gray-900 hover:border-gray-300'
            }`}
          >
            <span className={!endDate && !current ? (isDark ? 'text-gray-500' : 'text-gray-400') : ''}>
              {current ? 'Present' : (endDate || 'Select date')}
            </span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isDark ? 'text-gray-500' : 'text-gray-400'}>
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          </button>
        </div>

        {/* Current checkbox */}
        {showCurrent && (
          <label className="flex items-center gap-1.5 mt-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={current}
              onChange={(e) => onCurrentChange?.(e.target.checked)}
              className={`rounded border ${
                isDark ? 'border-white/20 bg-white/5' : 'border-gray-300'
              }`}
            />
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Currently here
            </span>
          </label>
        )}

        {/* End Date Picker */}
        {showEndPicker && !current && (
          <div className={`absolute z-50 mt-1 p-3 rounded-lg shadow-xl border ${
            isDark ? 'bg-gray-900 border-white/10' : 'bg-white border-gray-200'
          }`}>
            <div className="flex gap-2">
              <div>
                <label className={`block text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Month</label>
                <select
                  value={endParsed.month}
                  onChange={(e) => {
                    const newDate = formatDate(e.target.value, endParsed.year || currentYear.toString())
                    onEndDateChange?.(newDate)
                  }}
                  className={selectClass}
                >
                  <option value="">--</option>
                  {MONTHS.map((month) => (
                    <option key={month} value={month}>{month}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Year</label>
                <select
                  value={endParsed.year}
                  onChange={(e) => {
                    const newDate = formatDate(endParsed.month, e.target.value)
                    onEndDateChange?.(newDate)
                  }}
                  className={selectClass}
                >
                  <option value="">--</option>
                  {YEARS.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={() => setShowEndPicker(false)}
              className={`mt-2 w-full py-1.5 rounded text-xs font-medium ${
                isDark
                  ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                  : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
              }`}
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default DateRangePicker
