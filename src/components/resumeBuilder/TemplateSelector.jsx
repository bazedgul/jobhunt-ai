import { useTheme } from '../../context/ThemeContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'
import { TEMPLATES } from '../../lib/resumeBuilder/templates'

function TemplateSelector({ onClose }) {
  const { isDark } = useTheme()
  const { template, updateTemplate } = useResumeBuilder()

  const templates = Object.values(TEMPLATES)

  return (
    <div className={`p-4 ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Choose Template
        </h3>
        {onClose && (
          <button
            onClick={onClose}
            className={`p-1 rounded transition-colors ${
              isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {templates.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              updateTemplate(t.id)
              onClose?.()
            }}
            className={`p-3 rounded-lg border-2 transition-all text-left ${
              template === t.id
                ? isDark
                  ? 'border-neon-cyan bg-neon-cyan/10'
                  : 'border-cyan-500 bg-cyan-50'
                : isDark
                  ? 'border-white/10 hover:border-white/20 bg-white/[0.02]'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
            }`}
          >
            {/* Template Preview Thumbnail */}
            <div className={`aspect-[8.5/11] rounded border mb-2 overflow-hidden ${
              isDark ? 'border-white/10 bg-white' : 'border-gray-200 bg-white'
            }`}>
              <TemplatePreviewIcon templateId={t.id} />
            </div>

            <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {t.name}
            </p>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
              {t.description}
            </p>

            {template === t.id && (
              <div className={`mt-2 flex items-center gap-1 text-xs font-medium ${
                isDark ? 'text-neon-cyan' : 'text-cyan-600'
              }`}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                Selected
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

// Simple template preview icons
function TemplatePreviewIcon({ templateId }) {
  const colors = {
    modern: '#0ea5e9',
    classic: '#64748b',
    minimal: '#a855f7',
    ats: '#22c55e',
  }

  const color = colors[templateId] || '#0ea5e9'

  if (templateId === 'modern') {
    return (
      <div className="h-full flex">
        {/* Left sidebar */}
        <div className="w-1/3 p-2" style={{ backgroundColor: `${color}15` }}>
          <div className="w-full h-2 rounded mb-2" style={{ backgroundColor: color }} />
          <div className="space-y-1.5">
            <div className="w-full h-1 rounded bg-gray-200" />
            <div className="w-3/4 h-1 rounded bg-gray-200" />
            <div className="w-1/2 h-1 rounded bg-gray-200" />
          </div>
        </div>
        {/* Right content */}
        <div className="w-2/3 p-2">
          <div className="w-full h-3 rounded mb-2" style={{ backgroundColor: color }} />
          <div className="space-y-1">
            <div className="w-full h-1 rounded bg-gray-200" />
            <div className="w-full h-1 rounded bg-gray-200" />
            <div className="w-3/4 h-1 rounded bg-gray-200" />
          </div>
        </div>
      </div>
    )
  }

  if (templateId === 'classic') {
    return (
      <div className="h-full p-2">
        {/* Centered header */}
        <div className="text-center mb-2">
          <div className="w-1/2 h-3 rounded mx-auto mb-1" style={{ backgroundColor: color }} />
          <div className="w-1/3 h-1 rounded mx-auto bg-gray-300" />
        </div>
        <div className="w-full h-px my-2" style={{ backgroundColor: color }} />
        {/* Content */}
        <div className="space-y-2">
          <div>
            <div className="w-1/4 h-1.5 rounded mb-1" style={{ backgroundColor: color }} />
            <div className="space-y-0.5">
              <div className="w-full h-1 rounded bg-gray-200" />
              <div className="w-3/4 h-1 rounded bg-gray-200" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (templateId === 'minimal') {
    return (
      <div className="h-full p-3">
        {/* Simple header */}
        <div className="mb-3">
          <div className="w-1/2 h-2 rounded mb-1" style={{ backgroundColor: color }} />
          <div className="w-1/3 h-1 rounded bg-gray-300" />
        </div>
        {/* Content with lots of space */}
        <div className="space-y-3">
          <div>
            <div className="w-full h-1 rounded bg-gray-200" />
          </div>
          <div>
            <div className="w-3/4 h-1 rounded bg-gray-200" />
          </div>
        </div>
      </div>
    )
  }

  // ATS template
  return (
    <div className="h-full p-2">
      {/* Simple header */}
      <div className="mb-2">
        <div className="w-2/3 h-2.5 rounded mb-1" style={{ backgroundColor: color }} />
        <div className="flex gap-2">
          <div className="w-1/4 h-1 rounded bg-gray-300" />
          <div className="w-1/4 h-1 rounded bg-gray-300" />
        </div>
      </div>
      <div className="w-full h-px my-1.5 bg-gray-300" />
      {/* Simple content blocks */}
      <div className="space-y-2">
        <div>
          <div className="w-1/3 h-1.5 rounded mb-1" style={{ backgroundColor: color }} />
          <div className="w-full h-1 rounded bg-gray-200" />
          <div className="w-full h-1 rounded bg-gray-200 mt-0.5" />
        </div>
      </div>
    </div>
  )
}

export default TemplateSelector
