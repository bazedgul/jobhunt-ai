/**
 * Platform Connect Modal
 * Connect/disconnect freelance platforms with credentials
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useFreelancePlatform } from '../../context/FreelancePlatformContext'
import toast from 'react-hot-toast'

// =====================================================
// ICONS
// =====================================================
const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  check: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  link: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
    </svg>
  ),
  unlink: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18.84 12.25l1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/>
      <path d="M5.17 11.75l-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/>
      <line x1="8" y1="2" x2="8" y2="5"/><line x1="2" y1="8" x2="5" y2="8"/>
      <line x1="16" y1="19" x2="16" y2="22"/><line x1="19" y1="16" x2="22" y2="16"/>
    </svg>
  ),
  key: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
    </svg>
  ),
  externalLink: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
}

// =====================================================
// PLATFORM CREDENTIAL CONFIGS
// =====================================================
const PLATFORM_CREDENTIALS = {
  upwork: {
    type: 'api',
    fields: [
      { name: 'api_key', label: 'API Key', type: 'password', required: true },
      { name: 'api_secret', label: 'API Secret', type: 'password', required: true },
      { name: 'profile_url', label: 'Profile URL', type: 'url', required: false, placeholder: 'https://www.upwork.com/freelancers/~...' },
    ],
    helpUrl: 'https://www.upwork.com/developer/keys/apply',
    helpText: 'Apply for API access at Upwork Developer Portal',
  },
  freelancer: {
    type: 'api',
    fields: [
      { name: 'oauth_token', label: 'OAuth Token', type: 'password', required: true },
      { name: 'profile_url', label: 'Profile URL', type: 'url', required: false },
    ],
    helpUrl: 'https://developers.freelancer.com/',
    helpText: 'Get your OAuth token from Freelancer Developer Portal',
  },
  remoteok: {
    type: 'api',
    fields: [],
    helpText: 'RemoteOK has a free public API - no credentials needed!',
  },
  fiverr: {
    type: 'cookies',
    fields: [
      { name: 'username', label: 'Fiverr Username', type: 'text', required: true },
      { name: 'cookies_json', label: 'Session Cookies (JSON)', type: 'textarea', required: true, placeholder: '{"session_id": "...", ...}' },
    ],
    helpText: 'Export cookies from browser after logging in. Use browser extension like "EditThisCookie".',
  },
  toptal: {
    type: 'cookies',
    fields: [
      { name: 'username', label: 'Toptal Username', type: 'text', required: true },
      { name: 'cookies_json', label: 'Session Cookies (JSON)', type: 'textarea', required: false },
    ],
    helpText: 'Toptal is invite-only. Enter your username for job matching.',
  },
  linkedin: {
    type: 'cookies',
    fields: [
      { name: 'li_at', label: 'LinkedIn li_at Cookie', type: 'password', required: true },
      { name: 'profile_url', label: 'Profile URL', type: 'url', required: false },
    ],
    helpUrl: 'https://www.linkedin.com/jobs/',
    helpText: 'Get the li_at cookie from browser developer tools after logging in.',
  },
  // Default for RSS/simple platforms
  default: {
    type: 'simple',
    fields: [
      { name: 'username', label: 'Username (Optional)', type: 'text', required: false },
      { name: 'profile_url', label: 'Profile URL (Optional)', type: 'url', required: false },
    ],
    helpText: 'This platform uses public RSS feeds or scraping. Credentials are optional.',
  },
}

// =====================================================
// PLATFORM CARD COMPONENT
// =====================================================
function PlatformCard({ platform, isConnected, credential, onConnect, onDisconnect, onEdit, isDark }) {
  const getMethodBadge = () => {
    if (platform.api_available) return { label: 'API', color: 'green' }
    if (platform.rss_available) return { label: 'RSS', color: 'blue' }
    return { label: 'Scraper', color: 'purple' }
  }

  const getTypeBadge = () => {
    if (platform.type === 'freelance') return { label: 'Freelance', color: 'amber', icon: '💼' }
    if (platform.type === 'job_board') return { label: 'Jobs', color: 'sky', icon: '🌐' }
    return null
  }

  const method = getMethodBadge()
  const typeBadge = getTypeBadge()

  return (
    <div
      className={`p-4 rounded-xl border transition-all ${
        isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
      } ${isConnected ? 'ring-2 ring-green-500/50' : 'hover:border-gray-500'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg"
            style={{ backgroundColor: platform.color || '#6b7280' }}
          >
            {platform.display_name?.[0] || 'P'}
          </div>
          <div>
            <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {platform.display_name}
            </h4>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {typeBadge && (
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                  typeBadge.color === 'amber'
                    ? 'bg-amber-500/20 text-amber-500'
                    : 'bg-sky-500/20 text-sky-500'
                }`}>
                  {typeBadge.icon} {typeBadge.label}
                </span>
              )}
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                method.color === 'green' ? 'bg-green-500/20 text-green-500' :
                method.color === 'blue' ? 'bg-blue-500/20 text-blue-500' :
                'bg-purple-500/20 text-purple-500'
              }`}>
                {method.label}
              </span>
              {isConnected && (
                <span className="flex items-center gap-1 text-xs text-green-500">
                  {Icons.check} Connected
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <button
                onClick={() => onEdit(platform)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isDark ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                Edit
              </button>
              <button
                onClick={() => onDisconnect(platform.id)}
                className="px-3 py-1.5 rounded-lg text-sm font-medium bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors"
              >
                Disconnect
              </button>
            </>
          ) : (
            <button
              onClick={() => onConnect(platform)}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors"
            >
              {Icons.link}
              Connect
            </button>
          )}
        </div>
      </div>

      {/* Last sync info */}
      {isConnected && credential?.last_sync_at && (
        <div className={`mt-3 pt-3 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            Last synced: {new Date(credential.last_sync_at).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  )
}

// =====================================================
// CREDENTIAL FORM COMPONENT
// =====================================================
function CredentialForm({ platform, existingCredential, onSave, onCancel, isDark }) {
  const config = PLATFORM_CREDENTIALS[platform.name] || PLATFORM_CREDENTIALS.default
  const [formData, setFormData] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  // Initialize form with existing data
  useEffect(() => {
    if (existingCredential) {
      setFormData({
        username: existingCredential.username || '',
        api_key: existingCredential.api_key || '',
        api_secret: existingCredential.api_secret || '',
        oauth_token: existingCredential.oauth_token || '',
        cookies_json: existingCredential.cookies_json || '',
        profile_url: existingCredential.profile_url || '',
        li_at: existingCredential.li_at || '',
      })
    }
  }, [existingCredential])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsSaving(true)

    try {
      // Validate required fields
      for (const field of config.fields) {
        if (field.required && !formData[field.name]?.trim()) {
          throw new Error(`${field.label} is required`)
        }
      }

      await onSave(platform.id, formData)
    } catch (err) {
      setError(err.message || 'Failed to save credentials')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Platform header */}
      <div className="flex items-center gap-3 pb-4 border-b border-gray-700">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
          style={{ backgroundColor: platform.color || '#6b7280' }}
        >
          {platform.display_name?.[0]}
        </div>
        <div>
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {existingCredential ? 'Edit' : 'Connect'} {platform.display_name}
          </h3>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {config.type === 'api' ? 'API credentials required' :
             config.type === 'cookies' ? 'Browser cookies required' :
             'Optional configuration'}
          </p>
        </div>
      </div>

      {/* Help text */}
      {config.helpText && (
        <div className={`p-3 rounded-lg flex items-start gap-2 ${
          isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
        }`}>
          <span className="mt-0.5">{Icons.info}</span>
          <div className="flex-1">
            <p className="text-sm">{config.helpText}</p>
            {config.helpUrl && (
              <a
                href={config.helpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium mt-1 hover:underline"
              >
                Get credentials {Icons.externalLink}
              </a>
            )}
          </div>
        </div>
      )}

      {/* Form fields */}
      {config.fields.length > 0 ? (
        config.fields.map(field => (
          <div key={field.name}>
            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              {field.label} {field.required && <span className="text-red-500">*</span>}
            </label>
            {field.type === 'textarea' ? (
              <textarea
                value={formData[field.name] || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, [field.name]: e.target.value }))}
                placeholder={field.placeholder}
                rows={4}
                className={`w-full px-3 py-2 rounded-lg border ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                    : 'bg-white border-gray-300 placeholder-gray-400'
                }`}
              />
            ) : (
              <input
                type={field.type}
                value={formData[field.name] || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, [field.name]: e.target.value }))}
                placeholder={field.placeholder}
                className={`w-full px-3 py-2 rounded-lg border ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                    : 'bg-white border-gray-300 placeholder-gray-400'
                }`}
              />
            )}
          </div>
        ))
      ) : (
        <div className={`p-4 rounded-lg text-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            No credentials required for this platform.
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className={`px-4 py-2 rounded-lg font-medium ${
            isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
          }`}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
            isSaving
              ? 'bg-gray-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700'
          } text-white`}
        >
          {isSaving ? (
            <>
              <span className="animate-spin">{Icons.refresh}</span>
              Saving...
            </>
          ) : (
            <>
              {Icons.check}
              {existingCredential ? 'Update' : 'Connect'}
            </>
          )}
        </button>
      </div>
    </form>
  )
}

// =====================================================
// MAIN MODAL COMPONENT
// =====================================================
function PlatformConnectModal({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const {
    platforms,
    connectedPlatforms,
    connectPlatform,
    disconnectPlatform,
  } = useFreelancePlatform()

  const [selectedPlatform, setSelectedPlatform] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [filter, setFilter] = useState('all') // all, freelance, job_board, connected

  // Get credential for a platform
  const getCredential = (platformId) => {
    return connectedPlatforms.find(cp => cp.platform_id === platformId)
  }

  // Handle connect click
  const handleConnect = (platform) => {
    setSelectedPlatform(platform)
    setIsEditing(false)
  }

  // Handle edit click
  const handleEdit = (platform) => {
    setSelectedPlatform(platform)
    setIsEditing(true)
  }

  // Handle save credentials
  const handleSaveCredentials = async (platformId, credentials) => {
    const result = await connectPlatform(platformId, credentials)
    if (result.success) {
      setSelectedPlatform(null)
      setIsEditing(false)
    }
    return result
  }

  // Handle disconnect
  const handleDisconnect = async (platformId) => {
    if (confirm('Are you sure you want to disconnect this platform?')) {
      await disconnectPlatform(platformId)
    }
  }

  // Categorize platforms
  const freelancePlatforms = platforms.filter(p => p.type === 'freelance')
  const jobBoardPlatforms = platforms.filter(p => p.type === 'job_board')

  // Filter platforms
  const filteredPlatforms = platforms.filter(p => {
    if (filter === 'freelance') return p.type === 'freelance'
    if (filter === 'job_board') return p.type === 'job_board'
    if (filter === 'connected') return connectedPlatforms.some(cp => cp.platform_id === p.id)
    return true
  })

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-4xl rounded-2xl overflow-hidden ${
            isDark ? 'bg-gray-900' : 'bg-white'
          } max-h-[90vh] flex flex-col`}
        >
          {/* Header */}
          <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
            <div>
              <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {Icons.link}
                Platform Connections
              </h2>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Connect your freelance platform accounts ({connectedPlatforms.length} connected)
              </p>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
              }`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {selectedPlatform ? (
              /* Credential Form */
              <div className="p-6">
                <CredentialForm
                  platform={selectedPlatform}
                  existingCredential={isEditing ? getCredential(selectedPlatform.id) : null}
                  onSave={handleSaveCredentials}
                  onCancel={() => {
                    setSelectedPlatform(null)
                    setIsEditing(false)
                  }}
                  isDark={isDark}
                />
              </div>
            ) : (
              /* Platform List */
              <div className="p-6 space-y-4">
                {/* Filter tabs */}
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { key: 'all', label: 'All', count: platforms.length, color: 'cyan' },
                    { key: 'freelance', label: 'Freelance', count: freelancePlatforms.length, color: 'green', icon: '💼' },
                    { key: 'job_board', label: 'Job Boards', count: jobBoardPlatforms.length, color: 'blue', icon: '🌐' },
                    { key: 'connected', label: 'Connected', count: connectedPlatforms.length, color: 'emerald' },
                  ].map(f => (
                    <button
                      key={f.key}
                      onClick={() => setFilter(f.key)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                        filter === f.key
                          ? f.color === 'green' ? 'bg-green-500/20 text-green-500' :
                            f.color === 'blue' ? 'bg-blue-500/20 text-blue-500' :
                            f.color === 'emerald' ? 'bg-emerald-500/20 text-emerald-500' :
                            'bg-cyan-500/20 text-cyan-500'
                          : isDark
                            ? 'hover:bg-gray-800 text-gray-400'
                            : 'hover:bg-gray-100 text-gray-500'
                      }`}
                    >
                      {f.icon && <span>{f.icon}</span>}
                      {f.label} ({f.count})
                    </button>
                  ))}
                </div>

                {/* Category description */}
                {filter === 'freelance' && (
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    💼 <strong>Freelance Marketplaces</strong> - Bid on projects, find clients (Upwork, Fiverr, Freelancer)
                  </p>
                )}
                {filter === 'job_board' && (
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    🌐 <strong>Job Boards</strong> - Remote job listings, no bidding required (WeWorkRemotely, RemoteOK)
                  </p>
                )}

                {/* Platform grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredPlatforms.map(platform => {
                    const credential = getCredential(platform.id)
                    return (
                      <PlatformCard
                        key={platform.id}
                        platform={platform}
                        isConnected={!!credential}
                        credential={credential}
                        onConnect={handleConnect}
                        onDisconnect={handleDisconnect}
                        onEdit={handleEdit}
                        isDark={isDark}
                      />
                    )
                  })}
                </div>

                {filteredPlatforms.length === 0 && (
                  <div className={`text-center py-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    <p>No platforms found</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          {!selectedPlatform && (
            <div className={`px-6 py-4 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
              <div className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                <p className="mb-1">
                  <strong>💼 Freelance Marketplaces:</strong> Bid on projects, find clients, generate proposals
                </p>
                <p>
                  <strong>🌐 Job Boards:</strong> Apply to remote jobs, track applications, no bidding needed
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default PlatformConnectModal
