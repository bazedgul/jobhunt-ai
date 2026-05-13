/**
 * Outreach Settings Modal
 * Configure AI outreach agent settings
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../../context/ThemeContext'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  settings: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  save: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
      <polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
    </svg>
  ),
}

const defaultSettings = {
  is_paused: false,
  daily_limit: 20,
  min_delay_minutes: 30,
  max_delay_minutes: 120,
  send_window_start: 9,
  send_window_end: 17,
  auto_respond: false,
  require_approval: true,
  hunter_api_key: '',
  signature: '',
  working_days: [1, 2, 3, 4, 5], // Mon-Fri
  followup_day_3: true,
  followup_day_7: true,
  followup_day_14: true,
}

function OutreachSettingsModal({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const [settings, setSettings] = useState(defaultSettings)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  useEffect(() => {
    if (isOpen && user) {
      loadSettings()
    }
  }, [isOpen, user])

  const loadSettings = async () => {
    const { data } = await supabase
      .from('intent_outreach_settings')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (data) {
      setSettings({ ...defaultSettings, ...data })
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    setSaveMessage('')

    try {
      const { error } = await supabase
        .from('intent_outreach_settings')
        .upsert({
          user_id: user.id,
          ...settings,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

      if (error) throw error

      setSaveMessage('Settings saved!')
      setTimeout(() => setSaveMessage(''), 2000)
    } catch (error) {
      console.error('Error saving settings:', error)
      setSaveMessage('Failed to save')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className={`
            relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl
            ${isDark ? 'bg-gray-800' : 'bg-white'}
          `}
        >
          {/* Header */}
          <div className={`
            sticky top-0 flex items-center justify-between p-4 border-b
            ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
          `}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                {Icons.settings}
              </div>
              <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Outreach Settings
              </h2>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Sending Limits */}
            <div>
              <h3 className={`font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Sending Limits
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Daily Email Limit
                  </label>
                  <input
                    type="number"
                    value={settings.daily_limit}
                    onChange={(e) => setSettings({ ...settings, daily_limit: parseInt(e.target.value) || 0 })}
                    className={`
                      w-full px-3 py-2 rounded-lg border
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                      }
                    `}
                  />
                  <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    Max emails per day (warmup period starts at 5)
                  </p>
                </div>
                <div>
                  <label className={`block text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Delay Between Emails (min)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={settings.min_delay_minutes}
                      onChange={(e) => setSettings({ ...settings, min_delay_minutes: parseInt(e.target.value) || 0 })}
                      placeholder="Min"
                      className={`
                        w-full px-3 py-2 rounded-lg border
                        ${isDark
                          ? 'bg-gray-700 border-gray-600 text-white'
                          : 'bg-white border-gray-200 text-gray-900'
                        }
                      `}
                    />
                    <span className={`self-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>-</span>
                    <input
                      type="number"
                      value={settings.max_delay_minutes}
                      onChange={(e) => setSettings({ ...settings, max_delay_minutes: parseInt(e.target.value) || 0 })}
                      placeholder="Max"
                      className={`
                        w-full px-3 py-2 rounded-lg border
                        ${isDark
                          ? 'bg-gray-700 border-gray-600 text-white'
                          : 'bg-white border-gray-200 text-gray-900'
                        }
                      `}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Send Window */}
            <div>
              <h3 className={`font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Send Window
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Start Hour (24h)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={settings.send_window_start}
                    onChange={(e) => setSettings({ ...settings, send_window_start: parseInt(e.target.value) || 0 })}
                    className={`
                      w-full px-3 py-2 rounded-lg border
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                      }
                    `}
                  />
                </div>
                <div>
                  <label className={`block text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    End Hour (24h)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={settings.send_window_end}
                    onChange={(e) => setSettings({ ...settings, send_window_end: parseInt(e.target.value) || 0 })}
                    className={`
                      w-full px-3 py-2 rounded-lg border
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                      }
                    `}
                  />
                </div>
              </div>
            </div>

            {/* Follow-up Settings */}
            <div>
              <h3 className={`font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Follow-up Sequence
              </h3>
              <div className="space-y-3">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.followup_day_3}
                    onChange={(e) => setSettings({ ...settings, followup_day_3: e.target.checked })}
                    className="rounded"
                  />
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                    Day 3: Gentle follow-up
                  </span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.followup_day_7}
                    onChange={(e) => setSettings({ ...settings, followup_day_7: e.target.checked })}
                    className="rounded"
                  />
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                    Day 7: Value-add follow-up
                  </span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.followup_day_14}
                    onChange={(e) => setSettings({ ...settings, followup_day_14: e.target.checked })}
                    className="rounded"
                  />
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                    Day 14: Final follow-up
                  </span>
                </label>
              </div>
            </div>

            {/* AI Response Settings */}
            <div>
              <h3 className={`font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                AI Response Settings
              </h3>
              <div className="space-y-3">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.require_approval}
                    onChange={(e) => setSettings({ ...settings, require_approval: e.target.checked })}
                    className="rounded"
                  />
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                    Require approval before sending AI responses
                  </span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.auto_respond}
                    onChange={(e) => setSettings({ ...settings, auto_respond: e.target.checked })}
                    className="rounded"
                  />
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                    Auto-respond to positive replies (careful!)
                  </span>
                </label>
              </div>
            </div>

            {/* Hunter API Key */}
            <div>
              <h3 className={`font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Hunter.io API Key
              </h3>
              <input
                type="password"
                value={settings.hunter_api_key}
                onChange={(e) => setSettings({ ...settings, hunter_api_key: e.target.value })}
                placeholder="Enter your Hunter.io API key"
                className={`
                  w-full px-3 py-2 rounded-lg border
                  ${isDark
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-200 text-gray-900'
                  }
                `}
              />
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                Used for finding contact emails. Get one at hunter.io
              </p>
            </div>

            {/* Email Signature */}
            <div>
              <h3 className={`font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Email Signature
              </h3>
              <textarea
                value={settings.signature}
                onChange={(e) => setSettings({ ...settings, signature: e.target.value })}
                rows={4}
                placeholder="Your email signature..."
                className={`
                  w-full px-3 py-2 rounded-lg border resize-none
                  ${isDark
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-200 text-gray-900'
                  }
                `}
              />
            </div>
          </div>

          {/* Footer */}
          <div className={`
            sticky bottom-0 flex items-center justify-between p-4 border-t
            ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
          `}>
            {saveMessage && (
              <span className={saveMessage === 'Settings saved!' ? 'text-green-500' : 'text-red-500'}>
                {saveMessage}
              </span>
            )}
            <div className="flex items-center gap-3 ml-auto">
              <button
                onClick={onClose}
                className={`px-4 py-2 rounded-lg ${isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {Icons.save}
                {isSaving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export default OutreachSettingsModal
