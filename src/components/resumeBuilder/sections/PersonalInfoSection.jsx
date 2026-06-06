import { useResumeBuilder } from '../../../context/ResumeBuilderContext'
import { useTheme } from '../../../context/ThemeContext'

function PersonalInfoSection() {
  const { isDark } = useTheme()
  const { personalInfo, updatePersonalInfo } = useResumeBuilder()

  const inputClass = `w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
    isDark
      ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-neon-cyan/50'
      : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400 focus:border-cyan-500'
  } focus:outline-none`

  const labelClass = `block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`

  return (
    <div className="space-y-4">
      {/* Full Name */}
      <div>
        <label className={labelClass}>
          Full Name <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          value={personalInfo.fullName}
          onChange={(e) => updatePersonalInfo('fullName', e.target.value)}
          placeholder="John Doe"
          className={inputClass}
        />
      </div>

      {/* Headline/Title */}
      <div>
        <label className={labelClass}>Professional Title</label>
        <input
          type="text"
          value={personalInfo.headline}
          onChange={(e) => updatePersonalInfo('headline', e.target.value)}
          placeholder="Senior Software Engineer"
          className={inputClass}
        />
      </div>

      {/* Email and Phone - Row */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>
            Email <span className="text-red-400">*</span>
          </label>
          <input
            type="email"
            value={personalInfo.email}
            onChange={(e) => updatePersonalInfo('email', e.target.value)}
            placeholder="john@example.com"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Phone</label>
          <input
            type="tel"
            value={personalInfo.phone}
            onChange={(e) => updatePersonalInfo('phone', e.target.value)}
            placeholder="+1 (555) 123-4567"
            className={inputClass}
          />
        </div>
      </div>

      {/* Location */}
      <div>
        <label className={labelClass}>Location</label>
        <input
          type="text"
          value={personalInfo.location}
          onChange={(e) => updatePersonalInfo('location', e.target.value)}
          placeholder="San Francisco, CA"
          className={inputClass}
        />
      </div>

      {/* LinkedIn and Portfolio - Row */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>LinkedIn</label>
          <input
            type="url"
            value={personalInfo.linkedin}
            onChange={(e) => updatePersonalInfo('linkedin', e.target.value)}
            placeholder="linkedin.com/in/johndoe"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Portfolio/Website</label>
          <input
            type="url"
            value={personalInfo.portfolio}
            onChange={(e) => updatePersonalInfo('portfolio', e.target.value)}
            placeholder="johndoe.dev"
            className={inputClass}
          />
        </div>
      </div>
    </div>
  )
}

export default PersonalInfoSection
