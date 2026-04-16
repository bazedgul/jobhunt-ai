import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { supabase } from '../lib/supabase'

const Icons = {
  google: (
    <svg width="20" height="20" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  ),
  mail: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  eye: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  eyeOff: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  upload: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  file: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
  ),
  briefcase: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  mapPin: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/>
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  arrowLeft: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="19" y1="12" x2="5" y2="12"/>
      <polyline points="12 19 5 12 12 5"/>
    </svg>
  ),
  arrowRight: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="5" y1="12" x2="19" y2="12"/>
      <polyline points="12 5 19 12 12 19"/>
    </svg>
  ),
}

// Job role suggestions
const JOB_ROLES = [
  'Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'Data Scientist', 'Data Analyst', 'Product Manager', 'UX Designer', 'UI Designer',
  'DevOps Engineer', 'Cloud Engineer', 'Mobile Developer', 'ML Engineer', 'QA Engineer',
  'Project Manager', 'Business Analyst', 'Marketing Manager', 'Sales Manager',
]

// Location suggestions
const LOCATIONS = [
  'Remote', 'United States', 'United Kingdom', 'Canada', 'Germany', 'Australia',
  'India', 'Singapore', 'Netherlands', 'France', 'New York', 'San Francisco',
  'London', 'Berlin', 'Toronto', 'Dubai', 'Hybrid',
]

// Experience levels
const EXPERIENCE_LEVELS = [
  { id: 'entry', label: 'Entry Level (0-2 years)' },
  { id: 'mid', label: 'Mid Level (2-5 years)' },
  { id: 'senior', label: 'Senior (5-10 years)' },
  { id: 'lead', label: 'Lead/Principal (10+ years)' },
]

function AuthPage({ onForgotPassword, onBack }) {
  const { isDark, toggleTheme } = useTheme()
  const { signIn, signUp } = useAuth()

  // Auth state
  const [mode, setMode] = useState('login') // 'login', 'signup', 'onboarding'
  const [step, setStep] = useState(1) // For onboarding steps

  // Form state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Onboarding state
  const [resume, setResume] = useState(null)
  const [selectedRoles, setSelectedRoles] = useState([])
  const [selectedLocations, setSelectedLocations] = useState([])
  const [experienceLevel, setExperienceLevel] = useState('')
  const [salaryMin, setSalaryMin] = useState('')
  const [salaryMax, setSalaryMax] = useState('')

  // UI state
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Handle Google Sign In
  const handleGoogleSignIn = async () => {
    setError('')
    setIsLoading(true)

    try {
      // Use current origin for redirect (localhost or production)
      const redirectUrl = `${window.location.origin}/`
      console.log('OAuth redirectTo:', redirectUrl) // Debug log

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            prompt: 'select_account'
          }
        }
      })

      if (error) throw error
    } catch (err) {
      setError(err.message || 'Failed to sign in with Google')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle Email Sign In
  const handleSignIn = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    if (!email || !password) {
      setError('Please fill in all fields')
      setIsLoading(false)
      return
    }

    const { error: signInError } = await signIn(email, password)

    if (signInError) {
      setError(signInError.message || 'Invalid email or password')
    }

    setIsLoading(false)
  }

  // Handle Email Sign Up
  const handleSignUp = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    if (!email || !password || !fullName) {
      setError('Please fill in all fields')
      setIsLoading(false)
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      setIsLoading(false)
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      setIsLoading(false)
      return
    }

    const { data, error: signUpError } = await signUp(email, password, fullName)

    if (signUpError) {
      setError(signUpError.message || 'Failed to create account')
      setIsLoading(false)
      return
    }

    // Check if email confirmation is required
    if (data?.user && !data?.session) {
      setSuccess('Check your email to confirm your account!')
      setIsLoading(false)
      return
    }

    // Move to onboarding
    setMode('onboarding')
    setStep(1)
    setIsLoading(false)
  }

  // Handle resume upload
  const handleResumeUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB')
        return
      }
      setResume(file)
      setError('')
    }
  }

  // Toggle job role selection
  const toggleRole = (role) => {
    setSelectedRoles(prev =>
      prev.includes(role)
        ? prev.filter(r => r !== role)
        : prev.length < 5 ? [...prev, role] : prev
    )
  }

  // Toggle location selection
  const toggleLocation = (location) => {
    setSelectedLocations(prev =>
      prev.includes(location)
        ? prev.filter(l => l !== location)
        : prev.length < 5 ? [...prev, location] : prev
    )
  }

  // Complete onboarding
  const completeOnboarding = async () => {
    setIsLoading(true)

    try {
      // Save user preferences to Supabase
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        // Update user metadata
        await supabase.auth.updateUser({
          data: {
            onboarding_complete: true,
            job_preferences: {
              roles: selectedRoles,
              locations: selectedLocations,
              experience_level: experienceLevel,
              salary_range: { min: salaryMin, max: salaryMax },
            }
          }
        })

        // Upload resume if provided
        if (resume) {
          const fileExt = resume.name.split('.').pop()
          const fileName = `${user.id}/resume.${fileExt}`

          await supabase.storage
            .from('resumes')
            .upload(fileName, resume, { upsert: true })
        }
      }

      // Reload to show dashboard
      window.location.reload()
    } catch (err) {
      setError('Failed to save preferences. You can update them later in settings.')
      setTimeout(() => window.location.reload(), 2000)
    }

    setIsLoading(false)
  }

  // Password strength indicator
  const getPasswordStrength = () => {
    if (!password) return { level: 0, text: '', color: '' }
    if (password.length < 6) return { level: 1, text: 'Weak', color: 'bg-red-500' }
    if (password.length < 8) return { level: 2, text: 'Fair', color: 'bg-yellow-500' }
    if (password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password)) {
      return { level: 4, text: 'Strong', color: 'bg-green-500' }
    }
    return { level: 3, text: 'Good', color: 'bg-cyan-500' }
  }

  const passwordStrength = getPasswordStrength()

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 transition-colors ${
      isDark ? 'bg-dark-900' : 'bg-light-100'
    }`}>
      {/* Theme Toggle */}
      <button
        onClick={toggleTheme}
        className={`fixed top-4 right-4 p-2 rounded-lg transition-colors z-10 ${
          isDark
            ? 'text-gray-400 hover:text-white hover:bg-white/10'
            : 'text-gray-500 hover:text-gray-900 hover:bg-black/10'
        }`}
      >
        {isDark ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/>
            <line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/>
            <line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        )}
      </button>

      <AnimatePresence mode="wait">
        {/* LOGIN / SIGNUP MODE */}
        {mode !== 'onboarding' && (
          <motion.div
            key="auth"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md"
          >
            {/* Back Button */}
            {onBack && (
              <button
                onClick={onBack}
                className={`mb-6 flex items-center gap-2 text-sm transition-colors ${
                  isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {Icons.arrowLeft}
                Back to Home
              </button>
            )}

            {/* Logo */}
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold">
                <span className={isDark ? 'text-white' : 'text-gray-900'}>JobHunt</span>
                <span className="text-neon-cyan">AI</span>
              </h1>
              <p className="text-gray-500 text-sm mt-2">AI-Powered Job Tracking</p>
            </div>

            {/* Auth Card */}
            <div className={`rounded-2xl p-8 border backdrop-blur-xl transition-colors ${
              isDark
                ? 'bg-white/[0.02] border-white/5'
                : 'bg-white border-black/5 shadow-lg'
            }`}>
              {/* Tabs */}
              <div className="flex mb-6 p-1 rounded-lg bg-white/5">
                <button
                  onClick={() => { setMode('login'); setError(''); setSuccess('') }}
                  className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                    mode === 'login'
                      ? isDark ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-900'
                      : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => { setMode('signup'); setError(''); setSuccess('') }}
                  className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                    mode === 'signup'
                      ? isDark ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-900'
                      : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              {/* Google Sign In */}
              <button
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className={`w-full py-3 px-4 border rounded-lg font-medium flex items-center justify-center gap-3 transition-colors mb-4 ${
                  isDark
                    ? 'border-white/10 hover:bg-white/5 text-white'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                }`}
              >
                {Icons.google}
                Continue with Google
              </button>

              {/* Divider */}
              <div className="flex items-center gap-4 mb-4">
                <div className={`flex-1 h-px ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
                <span className="text-gray-500 text-xs">or</span>
                <div className={`flex-1 h-px ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />
              </div>

              {/* Form */}
              <form onSubmit={mode === 'login' ? handleSignIn : handleSignUp} className="space-y-4">
                {/* Full Name (Sign Up only) */}
                {mode === 'signup' && (
                  <div>
                    <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="John Doe"
                      className={`w-full px-4 py-3 border rounded-lg placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none focus:ring-1 focus:ring-neon-cyan/50 transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white'
                          : 'bg-gray-50 border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                )}

                {/* Email */}
                <div>
                  <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`w-full px-4 py-3 border rounded-lg placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none focus:ring-1 focus:ring-neon-cyan/50 transition-colors ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white'
                        : 'bg-gray-50 border-gray-200 text-gray-900'
                    }`}
                  />
                </div>

                {/* Password */}
                <div>
                  <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`w-full px-4 py-3 pr-12 border rounded-lg placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none focus:ring-1 focus:ring-neon-cyan/50 transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white'
                          : 'bg-gray-50 border-gray-200 text-gray-900'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 ${
                        isDark ? 'text-gray-500 hover:text-white' : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      {showPassword ? Icons.eyeOff : Icons.eye}
                    </button>
                  </div>

                  {/* Password Strength (Sign Up only) */}
                  {mode === 'signup' && password && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {[1, 2, 3, 4].map(level => (
                          <div
                            key={level}
                            className={`h-1 flex-1 rounded-full transition-colors ${
                              level <= passwordStrength.level
                                ? passwordStrength.color
                                : isDark ? 'bg-white/10' : 'bg-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {passwordStrength.text}
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirm Password (Sign Up only) */}
                {mode === 'signup' && (
                  <div>
                    <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your password"
                      className={`w-full px-4 py-3 border rounded-lg placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none focus:ring-1 focus:ring-neon-cyan/50 transition-colors ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white'
                          : 'bg-gray-50 border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                )}

                {/* Error Message */}
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm"
                  >
                    {error}
                  </motion.div>
                )}

                {/* Success Message */}
                {success && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm"
                  >
                    {success}
                  </motion.div>
                )}

                {/* Forgot Password (Login only) */}
                {mode === 'login' && (
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={onForgotPassword}
                      className="text-sm text-neon-cyan hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {/* Submit Button */}
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className={`w-full py-3 font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                    isDark
                      ? 'bg-white text-dark-900 hover:bg-gray-100'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                    </>
                  ) : (
                    mode === 'login' ? 'Sign In' : 'Create Account'
                  )}
                </motion.button>
              </form>

              {/* Terms (Sign Up only) */}
              {mode === 'signup' && (
                <p className={`text-center text-xs mt-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  By signing up, you agree to our{' '}
                  <a href="#" className="text-neon-cyan hover:underline">Terms</a>
                  {' '}and{' '}
                  <a href="#" className="text-neon-cyan hover:underline">Privacy Policy</a>
                </p>
              )}
            </div>
          </motion.div>
        )}

        {/* ONBOARDING MODE */}
        {mode === 'onboarding' && (
          <motion.div
            key="onboarding"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-xl"
          >
            {/* Progress */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Step {step} of 3
                </span>
                <button
                  onClick={() => window.location.reload()}
                  className={`text-sm ${isDark ? 'text-gray-500 hover:text-white' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  Skip for now
                </button>
              </div>
              <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple"
                  initial={{ width: 0 }}
                  animate={{ width: `${(step / 3) * 100}%` }}
                />
              </div>
            </div>

            {/* Card */}
            <div className={`rounded-2xl p-8 border backdrop-blur-xl transition-colors ${
              isDark
                ? 'bg-white/[0.02] border-white/5'
                : 'bg-white border-black/5 shadow-lg'
            }`}>
              {/* Step 1: Resume Upload */}
              {step === 1 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Upload Your Resume
                  </h2>
                  <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    We'll analyze it to provide personalized job insights and skill gap analysis.
                  </p>

                  <label className={`block p-8 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${
                    resume
                      ? 'border-neon-cyan/50 bg-neon-cyan/5'
                      : isDark
                        ? 'border-white/10 hover:border-white/20'
                        : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleResumeUpload}
                      className="hidden"
                    />
                    {resume ? (
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 rounded-full bg-neon-cyan/10 flex items-center justify-center text-neon-cyan mb-3">
                          {Icons.file}
                        </div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {resume.name}
                        </p>
                        <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          Click to change
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                          isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {Icons.upload}
                        </div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Drop your resume here
                        </p>
                        <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          PDF, DOC, DOCX (max 5MB)
                        </p>
                      </div>
                    )}
                  </label>
                </motion.div>
              )}

              {/* Step 2: Job Preferences */}
              {step === 2 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    What roles are you looking for?
                  </h2>
                  <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Select up to 5 roles. We'll use this to find relevant jobs.
                  </p>

                  <div className="flex flex-wrap gap-2 mb-6">
                    {JOB_ROLES.map(role => (
                      <button
                        key={role}
                        onClick={() => toggleRole(role)}
                        className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                          selectedRoles.includes(role)
                            ? 'bg-neon-cyan text-dark-900 font-medium'
                            : isDark
                              ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {selectedRoles.includes(role) && (
                          <span className="mr-1">{Icons.check}</span>
                        )}
                        {role}
                      </button>
                    ))}
                  </div>

                  <h3 className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Preferred Locations
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {LOCATIONS.map(location => (
                      <button
                        key={location}
                        onClick={() => toggleLocation(location)}
                        className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                          selectedLocations.includes(location)
                            ? 'bg-neon-purple text-white font-medium'
                            : isDark
                              ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {selectedLocations.includes(location) && (
                          <span className="mr-1">{Icons.check}</span>
                        )}
                        {location}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Step 3: Experience & Salary */}
              {step === 3 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Almost done!
                  </h2>
                  <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Tell us about your experience and salary expectations.
                  </p>

                  {/* Experience Level */}
                  <div className="mb-6">
                    <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Experience Level
                    </label>
                    <div className="space-y-2">
                      {EXPERIENCE_LEVELS.map(level => (
                        <button
                          key={level.id}
                          onClick={() => setExperienceLevel(level.id)}
                          className={`w-full p-3 rounded-lg border text-left transition-all ${
                            experienceLevel === level.id
                              ? 'border-neon-cyan bg-neon-cyan/10'
                              : isDark
                                ? 'border-white/10 hover:border-white/20'
                                : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <span className={isDark ? 'text-white' : 'text-gray-900'}>
                            {level.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Salary Range */}
                  <div>
                    <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Expected Salary Range (USD/year)
                    </label>
                    <div className="flex gap-3">
                      <div className="flex-1">
                        <input
                          type="number"
                          value={salaryMin}
                          onChange={(e) => setSalaryMin(e.target.value)}
                          placeholder="Min (e.g., 50000)"
                          className={`w-full px-4 py-3 border rounded-lg placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-white'
                              : 'bg-gray-50 border-gray-200 text-gray-900'
                          }`}
                        />
                      </div>
                      <div className="flex-1">
                        <input
                          type="number"
                          value={salaryMax}
                          onChange={(e) => setSalaryMax(e.target.value)}
                          placeholder="Max (e.g., 100000)"
                          className={`w-full px-4 py-3 border rounded-lg placeholder-gray-500 focus:border-neon-cyan/50 focus:outline-none ${
                            isDark
                              ? 'bg-white/5 border-white/10 text-white'
                              : 'bg-gray-50 border-gray-200 text-gray-900'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Error */}
              {error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm"
                >
                  {error}
                </motion.div>
              )}

              {/* Navigation */}
              <div className="flex gap-3 mt-6">
                {step > 1 && (
                  <button
                    onClick={() => setStep(step - 1)}
                    className={`flex-1 py-3 font-medium rounded-lg border transition-colors ${
                      isDark
                        ? 'border-white/10 text-white hover:bg-white/5'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Back
                  </button>
                )}
                <button
                  onClick={() => step < 3 ? setStep(step + 1) : completeOnboarding()}
                  disabled={isLoading}
                  className={`flex-1 py-3 font-medium rounded-lg transition-colors flex items-center justify-center gap-2 ${
                    isDark
                      ? 'bg-white text-dark-900 hover:bg-gray-100'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : step < 3 ? (
                    <>
                      Continue
                      {Icons.arrowRight}
                    </>
                  ) : (
                    'Get Started'
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <p className="fixed bottom-4 text-center text-gray-500 text-xs w-full">
        JobHunt AI - AI-Powered Job Tracking
      </p>
    </div>
  )
}

export default AuthPage
