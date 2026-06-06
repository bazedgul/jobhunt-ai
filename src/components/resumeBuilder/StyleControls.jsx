import { useState } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'
import { COLOR_THEMES, FONT_FAMILIES, TEMPLATES } from '../../lib/resumeBuilder/templates'
import TemplateSelector from './TemplateSelector'

function StyleControls() {
  const { isDark } = useTheme()
  const {
    template,
    colorTheme,
    fontFamily,
    layout,
    updateTemplate,
    updateColorTheme,
    updateFontFamily,
    updateLayout,
  } = useResumeBuilder()

  const [showTemplateModal, setShowTemplateModal] = useState(false)

  const colors = Object.values(COLOR_THEMES)
  const fonts = Object.values(FONT_FAMILIES)
  const currentTemplate = TEMPLATES[template]

  return (
    <div className="space-y-4">
      {/* Template Selection */}
      <div>
        <label className={`block text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Template
        </label>
        <button
          onClick={() => setShowTemplateModal(true)}
          className={`w-full flex items-center justify-between p-3 rounded-lg border transition-colors ${
            isDark
              ? 'bg-white/5 border-white/10 hover:border-white/20'
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center gap-3">
            {/* Mini template icon */}
            <div className={`w-8 h-10 rounded border ${isDark ? 'border-white/20 bg-white' : 'border-gray-300 bg-white'}`}>
              <div className="h-full p-0.5">
                <div className="w-full h-1 rounded-sm mb-0.5" style={{ backgroundColor: COLOR_THEMES[colorTheme].primary }} />
                <div className="w-full h-0.5 rounded-sm bg-gray-200" />
              </div>
            </div>
            <div className="text-left">
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {currentTemplate?.name}
              </p>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                {currentTemplate?.layout === 'two-column' ? '2 Column' : '1 Column'}
              </p>
            </div>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isDark ? 'text-gray-500' : 'text-gray-400'}>
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
      </div>

      {/* Layout Toggle (for templates that support it) */}
      {(template === 'modern' || template === 'minimal') && (
        <div>
          <label className={`block text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Layout
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => updateLayout('two-column')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                layout === 'two-column'
                  ? isDark
                    ? 'bg-neon-cyan/10 border-neon-cyan text-neon-cyan'
                    : 'bg-cyan-50 border-cyan-500 text-cyan-700'
                  : isDark
                    ? 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="18" rx="1"/>
                <rect x="14" y="3" width="7" height="18" rx="1"/>
              </svg>
              2 Column
            </button>
            <button
              onClick={() => updateLayout('one-column')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                layout === 'one-column'
                  ? isDark
                    ? 'bg-neon-cyan/10 border-neon-cyan text-neon-cyan'
                    : 'bg-cyan-50 border-cyan-500 text-cyan-700'
                  : isDark
                    ? 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="1"/>
              </svg>
              1 Column
            </button>
          </div>
        </div>
      )}

      {/* Color Theme */}
      <div>
        <label className={`block text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Color Theme
        </label>
        <div className="flex gap-2">
          {colors.map((color) => (
            <button
              key={color.id}
              onClick={() => updateColorTheme(color.id)}
              className={`relative w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                colorTheme === color.id ? 'ring-2 ring-offset-2' : ''
              }`}
              style={{
                backgroundColor: color.primary,
                ringColor: color.primary,
                ringOffsetColor: isDark ? '#111827' : '#ffffff',
              }}
              title={color.name}
            >
              {colorTheme === color.id && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" className="absolute inset-0 m-auto">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              )}
            </button>
          ))}
        </div>
        <p className={`text-xs mt-1.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {COLOR_THEMES[colorTheme].name}
        </p>
      </div>

      {/* Font Family */}
      <div>
        <label className={`block text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Font
        </label>
        <div className="grid grid-cols-3 gap-2">
          {fonts.map((font) => (
            <button
              key={font.id}
              onClick={() => updateFontFamily(font.id)}
              className={`py-2 px-3 rounded-lg border text-xs transition-colors ${
                fontFamily === font.id
                  ? isDark
                    ? 'bg-neon-cyan/10 border-neon-cyan text-neon-cyan'
                    : 'bg-cyan-50 border-cyan-500 text-cyan-700'
                  : isDark
                    ? 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
              style={{ fontFamily: font.family }}
            >
              {font.name}
            </button>
          ))}
        </div>
      </div>

      {/* Template Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowTemplateModal(false)}
          />
          <div className={`relative w-full max-w-lg rounded-xl shadow-2xl ${
            isDark ? 'bg-gray-900' : 'bg-white'
          }`}>
            <TemplateSelector onClose={() => setShowTemplateModal(false)} />
          </div>
        </div>
      )}
    </div>
  )
}

export default StyleControls
