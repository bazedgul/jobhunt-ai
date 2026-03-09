import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { supabase } from '../lib/supabase'

const Icons = {
  shield: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  check: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  copy: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  smartphone: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
      <line x1="12" y1="18" x2="12.01" y2="18"/>
    </svg>
  ),
}

function TwoFactorSetup({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const [step, setStep] = useState(1) // 1: intro, 2: qr code, 3: verify, 4: success
  const [qrCode, setQrCode] = useState('')
  const [secret, setSecret] = useState('')
  const [verifyCode, setVerifyCode] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [factorId, setFactorId] = useState('')
  const [is2FAEnabled, setIs2FAEnabled] = useState(false)

  // Check if 2FA is already enabled
  useEffect(() => {
    if (isOpen) {
      checkExisting2FA()
    }
  }, [isOpen])

  const checkExisting2FA = async () => {
    try {
      const { data, error } = await supabase.auth.mfa.listFactors()
      if (data?.totp && data.totp.length > 0) {
        setIs2FAEnabled(true)
      }
    } catch (err) {
      console.error('Error checking 2FA:', err)
    }
  }

  // Start 2FA enrollment
  const startEnrollment = async () => {
    setIsLoading(true)
    setError('')

    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Google Authenticator'
      })

      if (error) throw error

      setQrCode(data.totp.qr_code)
      setSecret(data.totp.secret)
      setFactorId(data.id)
      setStep(2)
    } catch (err) {
      setError(err.message || 'Failed to start 2FA setup')
    } finally {
      setIsLoading(false)
    }
  }

  // Verify and enable 2FA
  const verifyAndEnable = async () => {
    if (verifyCode.length !== 6) {
      setError('Please enter a 6-digit code')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const { data, error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: factorId,
        code: verifyCode
      })

      if (error) throw error

      setStep(4) // Success
      setIs2FAEnabled(true)
    } catch (err) {
      setError(err.message || 'Invalid code. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Disable 2FA
  const disable2FA = async () => {
    setIsLoading(true)
    setError('')

    try {
      const { data } = await supabase.auth.mfa.listFactors()

      if (data?.totp && data.totp.length > 0) {
        for (const factor of data.totp) {
          await supabase.auth.mfa.unenroll({ factorId: factor.id })
        }
      }

      setIs2FAEnabled(false)
      setStep(1)
    } catch (err) {
      setError(err.message || 'Failed to disable 2FA')
    } finally {
      setIsLoading(false)
    }
  }

  // Copy secret to clipboard
  const copySecret = () => {
    navigator.clipboard.writeText(secret)
  }

  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`relative w-full max-w-md rounded-2xl border overflow-hidden ${
          isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between p-5 border-b ${
          isDark ? 'border-white/10' : 'border-black/10'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white">
              {Icons.shield}
            </div>
            <div>
              <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Two-Factor Authentication
              </h2>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                {is2FAEnabled ? 'Enabled' : 'Add extra security'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors ${
              isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/5 text-gray-500'
            }`}
          >
            {Icons.x}
          </button>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Already Enabled */}
          {is2FAEnabled && step === 1 && (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4 text-green-500">
                {Icons.check}
              </div>
              <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                2FA is Enabled
              </h3>
              <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Your account is protected with two-factor authentication.
              </p>
              <button
                onClick={disable2FA}
                disabled={isLoading}
                className="px-4 py-2 bg-red-500/10 text-red-500 rounded-lg text-sm hover:bg-red-500/20 transition-colors"
              >
                {isLoading ? 'Disabling...' : 'Disable 2FA'}
              </button>
            </div>
          )}

          {/* Step 1: Intro */}
          {!is2FAEnabled && step === 1 && (
            <div className="text-center py-4">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
              }`}>
                {Icons.smartphone}
              </div>
              <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Secure Your Account
              </h3>
              <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Add an extra layer of security using Google Authenticator or any TOTP app.
              </p>

              <div className={`text-left p-4 rounded-lg mb-6 ${
                isDark ? 'bg-white/5' : 'bg-gray-50'
              }`}>
                <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  You'll need:
                </h4>
                <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  <li>• Google Authenticator app</li>
                  <li>• Or any TOTP authenticator (Authy, 1Password, etc.)</li>
                </ul>
              </div>

              <button
                onClick={startEnrollment}
                disabled={isLoading}
                className={`w-full py-3 font-medium rounded-lg transition-colors ${
                  isDark
                    ? 'bg-white text-dark-900 hover:bg-gray-100'
                    : 'bg-gray-900 text-white hover:bg-gray-800'
                }`}
              >
                {isLoading ? 'Setting up...' : 'Set Up 2FA'}
              </button>
            </div>
          )}

          {/* Step 2: QR Code */}
          {step === 2 && (
            <div className="text-center py-4">
              <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Scan QR Code
              </h3>
              <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Open your authenticator app and scan this QR code.
              </p>

              {/* QR Code */}
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-white rounded-lg">
                  <img src={qrCode} alt="QR Code" className="w-48 h-48" />
                </div>
              </div>

              {/* Manual Entry */}
              <div className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Or enter this code manually:
                </p>
                <div className="flex items-center justify-center gap-2">
                  <code className={`text-sm font-mono ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {secret}
                  </code>
                  <button
                    onClick={copySecret}
                    className={`p-1 rounded ${isDark ? 'hover:bg-white/10' : 'hover:bg-gray-200'}`}
                  >
                    {Icons.copy}
                  </button>
                </div>
              </div>

              <button
                onClick={() => setStep(3)}
                className={`w-full py-3 font-medium rounded-lg transition-colors ${
                  isDark
                    ? 'bg-white text-dark-900 hover:bg-gray-100'
                    : 'bg-gray-900 text-white hover:bg-gray-800'
                }`}
              >
                Continue
              </button>
            </div>
          )}

          {/* Step 3: Verify */}
          {step === 3 && (
            <div className="py-4">
              <h3 className={`text-lg font-semibold mb-2 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Verify Code
              </h3>
              <p className={`text-sm mb-6 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Enter the 6-digit code from your authenticator app.
              </p>

              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                maxLength={6}
                className={`w-full px-4 py-4 text-center text-2xl font-mono tracking-[0.5em] border rounded-lg placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none mb-4 ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white'
                    : 'bg-gray-50 border-gray-200 text-gray-900'
                }`}
              />

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm mb-4">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className={`flex-1 py-3 font-medium rounded-lg border transition-colors ${
                    isDark
                      ? 'border-white/10 text-white hover:bg-white/5'
                      : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Back
                </button>
                <button
                  onClick={verifyAndEnable}
                  disabled={isLoading || verifyCode.length !== 6}
                  className={`flex-1 py-3 font-medium rounded-lg transition-colors disabled:opacity-50 ${
                    isDark
                      ? 'bg-white text-dark-900 hover:bg-gray-100'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {isLoading ? 'Verifying...' : 'Verify & Enable'}
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Success */}
          {step === 4 && (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4 text-green-500">
                {Icons.check}
              </div>
              <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                2FA Enabled!
              </h3>
              <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Your account is now protected with two-factor authentication.
              </p>
              <button
                onClick={onClose}
                className={`w-full py-3 font-medium rounded-lg transition-colors ${
                  isDark
                    ? 'bg-white text-dark-900 hover:bg-gray-100'
                    : 'bg-gray-900 text-white hover:bg-gray-800'
                }`}
              >
                Done
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

export default TwoFactorSetup
