/**
 * WhatsApp Settings Modal
 * Configure WhatsApp notifications for intent alerts
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useIntentPrediction, NOTIFICATION_TYPES } from '../../context/IntentPredictionContext'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  whatsapp: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  ),
  check: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  phone: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  bell: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  moon: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  ),
}

function WhatsAppSettingsModal({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const {
    whatsappSettings,
    saveWhatsAppSettings,
    sendVerificationCode,
    verifyWhatsAppCode,
    testWhatsAppConnection,
    generateDailyDigest,
    generateWeeklyReport,
  } = useIntentPrediction()

  const [step, setStep] = useState('setup') // setup, verify, settings
  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode, setCountryCode] = useState('+92')
  const [verificationCode, setVerificationCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const [settings, setSettings] = useState({
    alert_hot_lead: true,
    alert_new_discovery: true,
    alert_score_spike: true,
    alert_funding: true,
    alert_daily_digest: false,
    alert_weekly_report: false,
    hot_lead_threshold: 80,
    score_spike_threshold: 15,
    quiet_hours_enabled: true,
    quiet_hours_start: '22:00',
    quiet_hours_end: '08:00',
    max_daily_alerts: 10,
  })

  useEffect(() => {
    if (whatsappSettings) {
      if (whatsappSettings.is_verified) {
        setStep('settings')
      }
      // Extract phone number without country code if stored with it
      let phone = whatsappSettings.phone_number || ''
      let code = whatsappSettings.country_code || '+92'

      // If phone already starts with +, extract the parts
      if (phone.startsWith('+')) {
        // Find matching country code
        const codes = ['+92', '+1', '+44', '+91', '+971', '+49', '+966', '+61', '+33', '+86']
        for (const c of codes) {
          if (phone.startsWith(c)) {
            code = c
            phone = phone.slice(c.length)
            break
          }
        }
      }

      setPhoneNumber(phone)
      setCountryCode(code)
      setSettings({
        alert_hot_lead: whatsappSettings.alert_hot_lead ?? true,
        alert_new_discovery: whatsappSettings.alert_new_discovery ?? true,
        alert_score_spike: whatsappSettings.alert_score_spike ?? true,
        alert_funding: whatsappSettings.alert_funding ?? true,
        alert_daily_digest: whatsappSettings.alert_daily_digest ?? false,
        alert_weekly_report: whatsappSettings.alert_weekly_report ?? false,
        hot_lead_threshold: whatsappSettings.hot_lead_threshold ?? 80,
        score_spike_threshold: whatsappSettings.score_spike_threshold ?? 15,
        quiet_hours_enabled: whatsappSettings.quiet_hours_enabled ?? true,
        quiet_hours_start: whatsappSettings.quiet_hours_start || '22:00',
        quiet_hours_end: whatsappSettings.quiet_hours_end || '08:00',
        max_daily_alerts: whatsappSettings.max_daily_alerts ?? 10,
      })
    }
  }, [whatsappSettings])

  const handleSendCode = async () => {
    if (!phoneNumber.trim()) return

    setIsLoading(true)
    const fullNumber = countryCode + phoneNumber.replace(/^0+/, '')
    const { error } = await sendVerificationCode(fullNumber)
    setIsLoading(false)

    if (!error) {
      setStep('verify')
    }
  }

  const handleVerify = async () => {
    if (verificationCode.length !== 6) return

    setIsLoading(true)
    const { error } = await verifyWhatsAppCode(verificationCode)
    setIsLoading(false)

    if (!error) {
      setStep('settings')
    }
  }

  const handleSaveSettings = async () => {
    setIsLoading(true)
    await saveWhatsAppSettings({
      ...settings,
      phone_number: countryCode + phoneNumber.replace(/^0+/, ''),
      country_code: countryCode,
    })
    setIsLoading(false)
    onClose()
  }

  const handleDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect WhatsApp?')) return

    setIsLoading(true)
    await saveWhatsAppSettings({
      is_enabled: false,
      is_verified: false,
      phone_number: '',
      country_code: '+92',
      verification_code: null,
    })
    setPhoneNumber('')
    setCountryCode('+92')
    setVerificationCode('')
    setStep('setup')
    setIsLoading(false)
  }

  const inputClass = `
    w-full px-3 py-2 rounded-lg border transition-colors
    ${isDark
      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
    }
    focus:outline-none focus:ring-2 focus:ring-green-500
  `

  const renderSetupStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
          <span className="text-green-500">{Icons.whatsapp}</span>
        </div>
        <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Connect WhatsApp
        </h3>
        <p className={`text-sm mt-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Get instant alerts on WhatsApp when hot leads are detected
        </p>
      </div>

      <div>
        <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          WhatsApp Number
        </label>
        <div className="flex gap-2">
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className={`w-[85px] shrink-0 text-sm ${inputClass}`}
          >
            <option value="+92">+92</option>
            <option value="+1">+1</option>
            <option value="+44">+44</option>
            <option value="+91">+91</option>
            <option value="+971">+971</option>
            <option value="+49">+49</option>
            <option value="+966">+966</option>
            <option value="+61">+61</option>
            <option value="+33">+33</option>
            <option value="+86">+86</option>
          </select>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
            placeholder="300 1234567"
            className={`flex-1 ${inputClass}`}
          />
        </div>
      </div>

      <button
        onClick={handleSendCode}
        disabled={!phoneNumber.trim() || isLoading}
        className="w-full py-3 rounded-lg font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading ? 'Sending...' : 'Send Verification Code'}
      </button>

      {/* CallMeBot Setup Instructions (FREE) */}
      <div className={`p-3 rounded-lg text-xs ${isDark ? 'bg-green-900/30 text-green-300' : 'bg-green-50 text-green-700'}`}>
        <p className="font-medium mb-1">⭐ FREE Setup (CallMeBot):</p>
        <ol className="list-decimal list-inside space-y-1">
          <li>Send WhatsApp message to <span className="font-mono">+34 644 71 99 22</span></li>
          <li>Message: <span className="font-mono">I allow callmebot to send me messages</span></li>
          <li>You'll get API key in reply</li>
          <li>Add to .env: <span className="font-mono">VITE_CALLMEBOT_API_KEY</span> and <span className="font-mono">VITE_CALLMEBOT_PHONE</span></li>
        </ol>
      </div>

      {/* Alternative: Twilio */}
      <div className={`p-3 rounded-lg text-xs ${isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-50 text-gray-500'}`}>
        <p className="font-medium mb-1">Alternative (Twilio - more reliable):</p>
        <ol className="list-decimal list-inside space-y-1">
          <li>Create <a href="https://www.twilio.com/try-twilio" target="_blank" rel="noopener noreferrer" className="text-green-500 hover:underline">Twilio account</a> ($15 free)</li>
          <li>Enable WhatsApp Sandbox, send "join xxx" to +1 415 523 8886</li>
          <li>Add to .env: VITE_TWILIO_ACCOUNT_SID, VITE_TWILIO_AUTH_TOKEN</li>
        </ol>
      </div>
    </div>
  )

  const renderVerifyStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
          {Icons.phone}
        </div>
        <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Enter Verification Code
        </h3>
        <p className={`text-sm mt-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          We sent a 6-digit code to {countryCode}{phoneNumber}
        </p>
      </div>

      <div>
        <input
          type="text"
          value={verificationCode}
          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          maxLength={6}
          className={`${inputClass} text-center text-2xl tracking-[0.5em] font-mono`}
        />
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => setStep('setup')}
          className={`flex-1 py-3 rounded-lg font-medium transition-colors ${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        >
          Back
        </button>
        <button
          onClick={handleVerify}
          disabled={verificationCode.length !== 6 || isLoading}
          className="flex-1 py-3 rounded-lg font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Verifying...' : 'Verify'}
        </button>
      </div>
    </div>
  )

  const [isTesting, setIsTesting] = useState(false)

  const handleTestWhatsApp = async () => {
    setIsTesting(true)
    const result = await testWhatsAppConnection()
    setIsTesting(false)
    if (result.error) {
      // Error toast is shown by the function
    }
  }

  const renderSettingsStep = () => (
    <div className="space-y-6">
      {/* Connected Status */}
      <div className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-green-500/10' : 'bg-green-50'}`}>
        <div className="flex items-center gap-3">
          <span className="text-green-500">{Icons.check}</span>
          <div>
            <p className={`font-medium ${isDark ? 'text-green-400' : 'text-green-700'}`}>
              WhatsApp Connected
            </p>
            <p className={`text-sm ${isDark ? 'text-green-400/70' : 'text-green-600'}`}>
              {countryCode} {phoneNumber}
            </p>
          </div>
        </div>
        <button
          onClick={handleTestWhatsApp}
          disabled={isTesting}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-green-100 text-green-700 hover:bg-green-200'} disabled:opacity-50`}
        >
          {isTesting ? '📤 Sending...' : '📱 Test'}
        </button>
      </div>

      {/* Alert Types */}
      <div>
        <h4 className={`font-medium mb-3 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          {Icons.bell}
          Alert Types
        </h4>
        <div className="space-y-3">
          {[
            { key: 'alert_hot_lead', label: 'Hot Lead Alerts', desc: 'When a company scores 80+' },
            { key: 'alert_new_discovery', label: 'New Discoveries', desc: 'High-value ICP matches' },
            { key: 'alert_score_spike', label: 'Score Spikes', desc: 'When score jumps 15+ points' },
            { key: 'alert_funding', label: 'Funding Alerts', desc: 'Investment announcements' },
            { key: 'alert_daily_digest', label: 'Daily Digest', desc: 'Summary at 9:00 AM' },
            { key: 'alert_weekly_report', label: 'Weekly Report', desc: 'Monday summary' },
          ].map(item => (
            <label
              key={item.key}
              className={`flex items-center justify-between p-3 rounded-lg cursor-pointer ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}
            >
              <div>
                <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.label}</p>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) => setSettings(prev => ({ ...prev, [item.key]: e.target.checked }))}
                className="w-5 h-5 rounded text-green-500 focus:ring-green-500"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Quiet Hours */}
      <div>
        <h4 className={`font-medium mb-3 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          {Icons.moon}
          Quiet Hours
        </h4>
        <label className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
          <span className={isDark ? 'text-white' : 'text-gray-900'}>Enable Quiet Hours</span>
          <input
            type="checkbox"
            checked={settings.quiet_hours_enabled}
            onChange={(e) => setSettings(prev => ({ ...prev, quiet_hours_enabled: e.target.checked }))}
            className="w-5 h-5 rounded text-green-500 focus:ring-green-500"
          />
        </label>
        {settings.quiet_hours_enabled && (
          <div className="flex gap-4 mt-3">
            <div className="flex-1">
              <label className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>From</label>
              <input
                type="time"
                value={settings.quiet_hours_start}
                onChange={(e) => setSettings(prev => ({ ...prev, quiet_hours_start: e.target.value }))}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div className="flex-1">
              <label className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>To</label>
              <input
                type="time"
                value={settings.quiet_hours_end}
                onChange={(e) => setSettings(prev => ({ ...prev, quiet_hours_end: e.target.value }))}
                className={`mt-1 ${inputClass}`}
              />
            </div>
          </div>
        )}
      </div>

      {/* Daily Limit */}
      <div>
        <label className={`block font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Max Daily Alerts: {settings.max_daily_alerts}
        </label>
        <input
          type="range"
          min="5"
          max="30"
          value={settings.max_daily_alerts}
          onChange={(e) => setSettings(prev => ({ ...prev, max_daily_alerts: parseInt(e.target.value) }))}
          className="w-full accent-green-500"
        />
        <div className="flex justify-between text-xs mt-1">
          <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>5</span>
          <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>30</span>
        </div>
      </div>

      {/* Manual Digest Triggers */}
      <div>
        <h4 className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          📬 Send Digest Now
        </h4>
        <div className="flex gap-2">
          <button
            onClick={generateDailyDigest}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            📊 Daily Digest
          </button>
          <button
            onClick={generateWeeklyReport}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            📈 Weekly Report
          </button>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleDisconnect}
          disabled={isLoading}
          className={`flex-1 py-3 rounded-lg font-medium transition-colors ${
            isDark
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
              : 'bg-red-50 text-red-600 hover:bg-red-100'
          }`}
        >
          Disconnect
        </button>
        <button
          onClick={handleSaveSettings}
          disabled={isLoading}
          className="flex-1 py-3 rounded-lg font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 transition-colors"
        >
          {isLoading ? 'Saving...' : 'Save'}
        </button>
      </div>
    </div>
  )

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              className={`
                w-full max-w-md max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl
                ${isDark ? 'bg-gray-800' : 'bg-white'}
              `}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className={`
                flex items-center justify-between p-4 border-b
                ${isDark ? 'border-gray-700' : 'border-gray-200'}
              `}>
                <div className="flex items-center gap-3">
                  <span className="text-green-500">{Icons.whatsapp}</span>
                  <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    WhatsApp Alerts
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
              <div className="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
                {step === 'setup' && renderSetupStep()}
                {step === 'verify' && renderVerifyStep()}
                {step === 'settings' && renderSettingsStep()}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export default WhatsAppSettingsModal
