import { useResumeBuilder } from '../../../context/ResumeBuilderContext'
import { useTheme } from '../../../context/ThemeContext'
import DateRangePicker from '../DateRangePicker'

function EducationSection() {
  const { isDark } = useTheme()
  const { education, addEducation, updateEducation, removeEducation } = useResumeBuilder()

  const inputClass = `w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
    isDark
      ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-neon-cyan/50'
      : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400 focus:border-cyan-500'
  } focus:outline-none`

  const labelClass = `block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`

  return (
    <div className="space-y-4">
      {education.length === 0 ? (
        <div className={`text-center py-6 rounded-lg border-2 border-dashed ${
          isDark ? 'border-white/10 text-gray-500' : 'border-gray-200 text-gray-400'
        }`}>
          <p className="text-sm mb-2">No education added yet</p>
          <button
            onClick={addEducation}
            className={`text-xs font-medium ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}
          >
            + Add your education
          </button>
        </div>
      ) : (
        education.map((edu, eduIndex) => (
          <div
            key={edu.id}
            className={`p-4 rounded-lg border ${
              isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
            }`}
          >
            {/* Header with delete button */}
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Education {eduIndex + 1}
              </span>
              <button
                onClick={() => removeEducation(edu.id)}
                className={`p-1 rounded transition-colors ${
                  isDark ? 'hover:bg-white/10 text-gray-500 hover:text-red-400' : 'hover:bg-gray-100 text-gray-400 hover:text-red-500'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </div>

            {/* School */}
            <div className="mb-3">
              <label className={labelClass}>School/University *</label>
              <input
                type="text"
                value={edu.school}
                onChange={(e) => updateEducation(edu.id, 'school', e.target.value)}
                placeholder="Stanford University"
                className={inputClass}
              />
            </div>

            {/* Degree and Field */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className={labelClass}>Degree *</label>
                <input
                  type="text"
                  value={edu.degree}
                  onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                  placeholder="Bachelor of Science"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Field of Study *</label>
                <input
                  type="text"
                  value={edu.field}
                  onChange={(e) => updateEducation(edu.id, 'field', e.target.value)}
                  placeholder="Computer Science"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Dates - Using DateRangePicker */}
            <div className="mb-3">
              <DateRangePicker
                startDate={edu.startDate}
                endDate={edu.endDate}
                onStartDateChange={(date) => updateEducation(edu.id, 'startDate', date)}
                onEndDateChange={(date) => updateEducation(edu.id, 'endDate', date)}
                startLabel="Start Year"
                endLabel="End Year"
                showCurrent={false}
              />
            </div>

            {/* GPA and Honors */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>GPA (Optional)</label>
                <input
                  type="text"
                  value={edu.gpa || ''}
                  onChange={(e) => updateEducation(edu.id, 'gpa', e.target.value)}
                  placeholder="3.8/4.0"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Honors/Awards</label>
                <input
                  type="text"
                  value={edu.honors || ''}
                  onChange={(e) => updateEducation(edu.id, 'honors', e.target.value)}
                  placeholder="Magna Cum Laude"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        ))
      )}

      {/* Add Education Button */}
      {education.length > 0 && (
        <button
          onClick={addEducation}
          className={`w-full py-2.5 rounded-lg border-2 border-dashed text-sm font-medium transition-colors ${
            isDark
              ? 'border-white/10 text-gray-400 hover:border-neon-cyan/30 hover:text-neon-cyan'
              : 'border-gray-200 text-gray-500 hover:border-cyan-300 hover:text-cyan-600'
          }`}
        >
          + Add Another Education
        </button>
      )}
    </div>
  )
}

export default EducationSection
