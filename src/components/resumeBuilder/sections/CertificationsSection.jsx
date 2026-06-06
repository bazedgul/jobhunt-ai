import { useResumeBuilder } from '../../../context/ResumeBuilderContext'
import { useTheme } from '../../../context/ThemeContext'

function CertificationsSection() {
  const { isDark } = useTheme()
  const { certifications, addCertification, updateCertification, removeCertification } = useResumeBuilder()

  const inputClass = `w-full px-3 py-2 rounded-lg text-sm border transition-colors ${
    isDark
      ? 'bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-neon-cyan/50'
      : 'bg-gray-50 border-black/10 text-gray-900 placeholder:text-gray-400 focus:border-cyan-500'
  } focus:outline-none`

  const labelClass = `block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`

  return (
    <div className="space-y-4">
      {certifications.length === 0 ? (
        <div className={`text-center py-6 rounded-lg border-2 border-dashed ${
          isDark ? 'border-white/10 text-gray-500' : 'border-gray-200 text-gray-400'
        }`}>
          <p className="text-sm mb-2">No certifications added yet</p>
          <button
            onClick={addCertification}
            className={`text-xs font-medium ${isDark ? 'text-neon-cyan' : 'text-cyan-600'}`}
          >
            + Add your first certification
          </button>
        </div>
      ) : (
        certifications.map((cert, certIndex) => (
          <div
            key={cert.id}
            className={`p-4 rounded-lg border ${
              isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
            }`}
          >
            {/* Header with delete button */}
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Certification {certIndex + 1}
              </span>
              <button
                onClick={() => removeCertification(cert.id)}
                className={`p-1 rounded transition-colors ${
                  isDark ? 'hover:bg-white/10 text-gray-500 hover:text-red-400' : 'hover:bg-gray-100 text-gray-400 hover:text-red-500'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </div>

            {/* Certification Name */}
            <div className="mb-3">
              <label className={labelClass}>Certification Name *</label>
              <input
                type="text"
                value={cert.name}
                onChange={(e) => updateCertification(cert.id, 'name', e.target.value)}
                placeholder="AWS Solutions Architect"
                className={inputClass}
              />
            </div>

            {/* Issuing Organization */}
            <div className="mb-3">
              <label className={labelClass}>Issuing Organization *</label>
              <input
                type="text"
                value={cert.issuer}
                onChange={(e) => updateCertification(cert.id, 'issuer', e.target.value)}
                placeholder="Amazon Web Services"
                className={inputClass}
              />
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className={labelClass}>Issue Date</label>
                <input
                  type="text"
                  value={cert.date}
                  onChange={(e) => updateCertification(cert.id, 'date', e.target.value)}
                  placeholder="Jan 2024"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Expiry Date (Optional)</label>
                <input
                  type="text"
                  value={cert.expiryDate || ''}
                  onChange={(e) => updateCertification(cert.id, 'expiryDate', e.target.value)}
                  placeholder="Jan 2027"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Credential Link */}
            <div>
              <label className={labelClass}>Credential Link (Optional)</label>
              <input
                type="url"
                value={cert.link || ''}
                onChange={(e) => updateCertification(cert.id, 'link', e.target.value)}
                placeholder="https://www.credly.com/badges/..."
                className={inputClass}
              />
            </div>
          </div>
        ))
      )}

      {/* Add Certification Button */}
      {certifications.length > 0 && (
        <button
          onClick={addCertification}
          className={`w-full py-2.5 rounded-lg border-2 border-dashed text-sm font-medium transition-colors ${
            isDark
              ? 'border-white/10 text-gray-400 hover:border-neon-cyan/30 hover:text-neon-cyan'
              : 'border-gray-200 text-gray-500 hover:border-cyan-300 hover:text-cyan-600'
          }`}
        >
          + Add Another Certification
        </button>
      )}

      {/* Tip */}
      <div className={`p-3 rounded-lg ${isDark ? 'bg-neon-purple/5 border border-neon-purple/20' : 'bg-purple-50 border border-purple-100'}`}>
        <p className={`text-xs ${isDark ? 'text-neon-purple' : 'text-purple-700'}`}>
          <strong>Tip:</strong> Include relevant certifications that demonstrate expertise in your target field. Industry-recognized certifications add credibility.
        </p>
      </div>
    </div>
  )
}

export default CertificationsSection
