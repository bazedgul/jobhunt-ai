import { useState, useRef, useEffect } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { searchSkills, getSuggestedSkills } from '../../lib/resumeBuilder/skillsDatabase'

function SkillsAutocomplete({
  value,
  onChange,
  onAdd,
  placeholder = 'Type to search skills...',
  existingSkills = [],
  category = null,
}) {
  const { isDark } = useTheme()
  const [inputValue, setInputValue] = useState(value || '')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [showRecommended, setShowRecommended] = useState(false)
  const inputRef = useRef(null)
  const suggestionsRef = useRef(null)

  // Update suggestions when input changes
  useEffect(() => {
    if (inputValue.length >= 2) {
      const results = searchSkills(inputValue, 8)
      // Filter out already added skills
      const existingLower = new Set(existingSkills.map(s => s.toLowerCase()))
      const filtered = results.filter(s => !existingLower.has(s.toLowerCase()))
      setSuggestions(filtered)
      setShowSuggestions(filtered.length > 0)
      setSelectedIndex(-1)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }, [inputValue, existingSkills])

  // Get recommended skills based on existing ones
  const recommendedSkills = getSuggestedSkills(existingSkills, 6)
    .filter(s => !existingSkills.map(e => e.toLowerCase()).includes(s.toLowerCase()))

  const handleInputChange = (e) => {
    const val = e.target.value
    setInputValue(val)
    onChange?.(val)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(prev => Math.min(prev + 1, suggestions.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(prev => Math.max(prev - 1, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (selectedIndex >= 0 && suggestions[selectedIndex]) {
        handleSelect(suggestions[selectedIndex])
      } else if (inputValue.trim()) {
        handleSelect(inputValue.trim())
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
      setSelectedIndex(-1)
    } else if (e.key === ',' && inputValue.trim()) {
      e.preventDefault()
      handleSelect(inputValue.trim())
    }
  }

  const handleSelect = (skill) => {
    onAdd?.(skill)
    setInputValue('')
    setSuggestions([])
    setShowSuggestions(false)
    setSelectedIndex(-1)
    inputRef.current?.focus()
  }

  const handleBlur = () => {
    // Delay to allow click on suggestion
    setTimeout(() => {
      setShowSuggestions(false)
      setShowRecommended(false)
    }, 200)
  }

  const handleFocus = () => {
    if (inputValue.length >= 2 && suggestions.length > 0) {
      setShowSuggestions(true)
    }
    if (recommendedSkills.length > 0 && existingSkills.length < 10) {
      setShowRecommended(true)
    }
  }

  return (
    <div className="relative">
      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={`w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
          isDark
            ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-neon-cyan/50'
            : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400 focus:border-cyan-500'
        } focus:outline-none`}
      />

      {/* Autocomplete Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className={`absolute z-50 w-full mt-1 py-1 rounded-lg shadow-xl border max-h-48 overflow-y-auto ${
            isDark
              ? 'bg-gray-900 border-white/10'
              : 'bg-white border-gray-200'
          }`}
        >
          {suggestions.map((skill, index) => (
            <button
              key={skill}
              onClick={() => handleSelect(skill)}
              className={`w-full px-3 py-2 text-left text-sm transition-colors ${
                index === selectedIndex
                  ? isDark
                    ? 'bg-neon-cyan/10 text-neon-cyan'
                    : 'bg-cyan-50 text-cyan-700'
                  : isDark
                    ? 'text-gray-300 hover:bg-white/5'
                    : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <HighlightMatch text={skill} query={inputValue} isDark={isDark} />
            </button>
          ))}
        </div>
      )}

      {/* Recommended Skills */}
      {showRecommended && recommendedSkills.length > 0 && !showSuggestions && (
        <div className="mt-2">
          <p className={`text-xs mb-1.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Suggested skills:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {recommendedSkills.map((skill) => (
              <button
                key={skill}
                onClick={() => handleSelect(skill)}
                className={`px-2 py-1 rounded text-xs transition-colors ${
                  isDark
                    ? 'bg-white/5 text-gray-400 hover:bg-neon-cyan/10 hover:text-neon-cyan'
                    : 'bg-gray-100 text-gray-600 hover:bg-cyan-50 hover:text-cyan-700'
                }`}
              >
                + {skill}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Helper text */}
      <p className={`mt-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
        Type to search or press Enter/comma to add
      </p>
    </div>
  )
}

// Highlight matching text
function HighlightMatch({ text, query, isDark }) {
  if (!query) return text

  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const index = lowerText.indexOf(lowerQuery)

  if (index === -1) return text

  const before = text.slice(0, index)
  const match = text.slice(index, index + query.length)
  const after = text.slice(index + query.length)

  return (
    <>
      {before}
      <span className={`font-semibold ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}>
        {match}
      </span>
      {after}
    </>
  )
}

export default SkillsAutocomplete
