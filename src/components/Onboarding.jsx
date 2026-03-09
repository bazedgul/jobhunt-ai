import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useUserProfile } from '../context/UserProfileContext'
import { useToast } from './Toast'
import { getFullGitHubProfile } from '../lib/github'
import { parseResumeWithAI, extractTextFromFile, isParserConfigured } from '../lib/resumeParser'

// Suggested options
const SUGGESTED_ROLES = [
  'Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'Data Scientist', 'Data Analyst', 'Product Manager', 'UX Designer', 'UI Designer',
  'DevOps Engineer', 'Cloud Engineer', 'Mobile Developer', 'ML Engineer', 'QA Engineer',
]

const SUGGESTED_LOCATIONS = [
  'Remote', 'Hybrid', 'United States', 'United Kingdom', 'Canada', 'Germany',
  'India', 'Pakistan', 'Singapore', 'Dubai', 'Australia', 'New York', 'San Francisco',
]

const EXPERIENCE_LEVELS = [
  { id: 'entry', label: 'Entry Level', desc: '0-2 years' },
  { id: 'mid', label: 'Mid Level', desc: '2-5 years' },
  { id: 'senior', label: 'Senior', desc: '5-10 years' },
  { id: 'lead', label: 'Lead/Principal', desc: '10+ years' },
]

const Icons = {
  user: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  briefcase: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  file: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
  ),
  github: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
    </svg>
  ),
  check: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  arrow: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 12h14m-7-7 7 7-7 7"/>
    </svg>
  ),
  sparkle: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
      <path d="M5 19l.5 1.5L7 21l-1.5.5L5 23l-.5-1.5L3 21l1.5-.5L5 19z"/>
      <path d="M19 5l.5 1.5L21 7l-1.5.5L19 9l-.5-1.5L17 7l1.5-.5L19 5z"/>
    </svg>
  ),
}

const steps = [
  { id: 1, title: 'Basic Info', icon: Icons.user, description: 'Tell us about yourself' },
  { id: 2, title: 'Job Goals', icon: Icons.briefcase, description: 'What are you looking for?' },
  { id: 3, title: 'Skills', icon: Icons.file, description: 'Upload resume or connect GitHub' },
]

function Onboarding({ onComplete }) {
  const { isDark } = useTheme()
  const toast = useToast()
  const { updateProfile, uploadResume } = useUserProfile()

  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form data
  const [formData, setFormData] = useState({
    full_name: '',
    headline: '',
    target_roles: [],
    target_locations: [],
    experience_level: '',
    work_type: 'any',
    github_username: '',
  })

  // Custom inputs
  const [customRole, setCustomRole] = useState('')
  const [customLocation, setCustomLocation] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [parsingResume, setParsingResume] = useState(false)
  const [connectingGitHub, setConnectingGitHub] = useState(false)

  // Handle input change
  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // Toggle array item
  const toggleArrayItem = (field, item) => {
    setFormData(prev => {
      const current = prev[field] || []
      if (current.includes(item)) {
        return { ...prev, [field]: current.filter(i => i !== item) }
      }
      if (current.length < 5) {
        return { ...prev, [field]: [...current, item] }
      }
      return prev
    })
  }

  // Add custom role
  const addCustomRole = () => {
    const role = customRole.trim()
    if (role && !formData.target_roles?.includes(role) && formData.target_roles.length < 5) {
      setFormData(prev => ({ ...prev, target_roles: [...prev.target_roles, role] }))
      setCustomRole('')
    }
  }

  // Add custom location
  const addCustomLocation = () => {
    const loc = customLocation.trim()
    if (loc && !formData.target_locations?.includes(loc) && formData.target_locations.length < 5) {
      setFormData(prev => ({ ...prev, target_locations: [...prev.target_locations, loc] }))
      setCustomLocation('')
    }
  }

  // Handle resume upload
  const handleResumeUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Check if AI is configured
    if (!isParserConfigured()) {
      toast.error('AI not configured', 'Groq API key missing. You can skip and add skills manually.')
      return
    }

    setResumeFile(file)
    setParsingResume(true)

    try {
      // Upload file
      const { url, error: uploadError } = await uploadResume(file)

      if (uploadError) {
        console.warn('Upload error:', uploadError)
      }

      // Extract text from file (handles PDF, DOC, TXT)
      let text
      try {
        text = await extractTextFromFile(file)
      } catch (extractError) {
        console.error('Extract error:', extractError)
        toast.error('Extract failed', extractError.message || 'Try a different file format.')
        setParsingResume(false)
        return
      }

      if (!text || text.length < 50) {
        toast.error('No content', 'Could not extract text. Try a .txt file.')
        setParsingResume(false)
        return
      }

      // Parse with AI
      try {
        const parsed = await parseResumeWithAI(text)

        // Update with parsed data
        await updateProfile({
          parsed_skills: parsed.skills || [],
          parsed_experience: parsed.experience || [],
          parsed_education: parsed.education || [],
          full_name: parsed.full_name || formData.full_name,
          headline: parsed.headline || formData.headline,
        })

        // Update local form
        if (parsed.full_name) handleChange('full_name', parsed.full_name)
        if (parsed.headline) handleChange('headline', parsed.headline)

        toast.success('Resume parsed!', `Found ${parsed.skills?.length || 0} skills`)
      } catch (parseError) {
        console.error('AI Parse error:', parseError)
        const msg = parseError.message || 'Unknown error'
        if (msg.includes('API key')) {
          toast.error('API Error', 'Invalid API key. Skip and add skills manually.')
        } else {
          toast.warning('Parse failed', 'AI parsing failed. You can add skills manually.')
        }
      }
    } catch (error) {
      toast.error('Upload failed', error.message)
    } finally {
      setParsingResume(false)
    }
  }

  // Connect GitHub
  const handleConnectGitHub = async () => {
    const username = formData.github_username?.trim()
    if (!username) return

    setConnectingGitHub(true)

    try {
      const data = await getFullGitHubProfile(username)

      if (!data) {
        throw new Error('GitHub user not found')
      }

      await updateProfile({
        github_username: username,
        github_data: data,
        github_skills: data.skills,
      })

      toast.success('GitHub connected!', `Found ${Object.keys(data.skills || {}).length} skills`)
    } catch (error) {
      toast.error('Connection failed', error.message)
    } finally {
      setConnectingGitHub(false)
    }
  }

  // Go to next step
  const nextStep = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1)
    }
  }

  // Go to previous step
  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  // Complete onboarding
  const handleComplete = async () => {
    setIsSubmitting(true)

    try {
      await updateProfile({
        ...formData,
        onboarding_complete: true,
        onboarding_step: 3,
      })

      toast.success('Profile created!', 'Welcome to JobHunt AI')
      onComplete()
    } catch (error) {
      toast.error('Error', error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Skip onboarding
  const handleSkip = async () => {
    await updateProfile({ onboarding_complete: true })
    onComplete()
  }

  // Check if can proceed
  const canProceed = () => {
    if (currentStep === 1) {
      return formData.full_name.trim().length > 0
    }
    if (currentStep === 2) {
      return formData.target_roles.length > 0 && formData.experience_level
    }
    return true
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${
      isDark ? 'bg-dark-900' : 'bg-light-100'
    }`}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`w-full max-w-2xl rounded-2xl border overflow-hidden ${
          isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-gray-200 shadow-xl'
        }`}
      >
        {/* Header */}
        <div className={`p-6 border-b ${isDark ? 'border-white/10' : 'border-gray-100'}`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center text-white">
              {Icons.sparkle}
            </div>
            <div>
              <h1 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Welcome to JobHunt AI
              </h1>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Let's set up your profile for better job matches
              </p>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center gap-2">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className={`flex items-center gap-2 ${
                  currentStep >= step.id ? 'text-neon-cyan' : isDark ? 'text-gray-600' : 'text-gray-400'
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    currentStep > step.id
                      ? 'bg-neon-cyan text-dark-900'
                      : currentStep === step.id
                        ? 'bg-neon-cyan/20 text-neon-cyan border-2 border-neon-cyan'
                        : isDark
                          ? 'bg-white/5 text-gray-500'
                          : 'bg-gray-100 text-gray-400'
                  }`}>
                    {currentStep > step.id ? Icons.check : step.id}
                  </div>
                  <span className={`text-xs hidden sm:block ${
                    currentStep >= step.id ? '' : 'opacity-50'
                  }`}>
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 ${
                    currentStep > step.id
                      ? 'bg-neon-cyan'
                      : isDark ? 'bg-white/10' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            {/* Step 1: Basic Info */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={formData.full_name}
                    onChange={(e) => handleChange('full_name', e.target.value)}
                    placeholder="John Doe"
                    className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Professional Headline
                  </label>
                  <input
                    type="text"
                    value={formData.headline}
                    onChange={(e) => handleChange('headline', e.target.value)}
                    placeholder="Senior Software Engineer"
                    className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                        : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                  />
                </div>
              </motion.div>
            )}

            {/* Step 2: Job Goals */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                {/* Target Roles */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    What roles are you looking for? * ({formData.target_roles.length}/5)
                  </label>

                  {/* Selected */}
                  {formData.target_roles.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {formData.target_roles.map(role => (
                        <span
                          key={role}
                          className="px-3 py-1.5 rounded-full text-sm bg-neon-cyan text-dark-900 font-medium flex items-center gap-1"
                        >
                          {role}
                          <button onClick={() => toggleArrayItem('target_roles', role)} className="ml-1">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                            </svg>
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Custom Input */}
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      value={customRole}
                      onChange={(e) => setCustomRole(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addCustomRole()}
                      placeholder="Type custom role..."
                      disabled={formData.target_roles.length >= 5}
                      className={`flex-1 px-3 py-2 rounded-lg border text-sm ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                          : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                      } disabled:opacity-50`}
                    />
                    <button
                      onClick={addCustomRole}
                      disabled={formData.target_roles.length >= 5 || !customRole.trim()}
                      className="px-4 py-2 bg-neon-cyan text-dark-900 rounded-lg text-sm font-medium disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>

                  {/* Suggestions */}
                  <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                    {SUGGESTED_ROLES.filter(r => !formData.target_roles.includes(r)).slice(0, 10).map(role => (
                      <button
                        key={role}
                        onClick={() => toggleArrayItem('target_roles', role)}
                        disabled={formData.target_roles.length >= 5}
                        className={`px-3 py-1.5 rounded-full text-xs transition-all disabled:opacity-50 ${
                          isDark
                            ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        + {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Locations */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Preferred locations ({formData.target_locations.length}/5)
                  </label>

                  {/* Selected */}
                  {formData.target_locations.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {formData.target_locations.map(loc => (
                        <span
                          key={loc}
                          className="px-3 py-1.5 rounded-full text-sm bg-neon-purple text-white font-medium flex items-center gap-1"
                        >
                          {loc}
                          <button onClick={() => toggleArrayItem('target_locations', loc)} className="ml-1">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                            </svg>
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Custom Input */}
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addCustomLocation()}
                      placeholder="Type custom location..."
                      disabled={formData.target_locations.length >= 5}
                      className={`flex-1 px-3 py-2 rounded-lg border text-sm ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                          : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                      } disabled:opacity-50`}
                    />
                    <button
                      onClick={addCustomLocation}
                      disabled={formData.target_locations.length >= 5 || !customLocation.trim()}
                      className="px-4 py-2 bg-neon-purple text-white rounded-lg text-sm font-medium disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>

                  {/* Suggestions */}
                  <div className="flex flex-wrap gap-2 max-h-20 overflow-y-auto">
                    {SUGGESTED_LOCATIONS.filter(l => !formData.target_locations.includes(l)).slice(0, 10).map(loc => (
                      <button
                        key={loc}
                        onClick={() => toggleArrayItem('target_locations', loc)}
                        disabled={formData.target_locations.length >= 5}
                        className={`px-3 py-1.5 rounded-full text-xs transition-all disabled:opacity-50 ${
                          isDark
                            ? 'bg-white/5 text-gray-300 hover:bg-white/10'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        + {loc}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Experience Level */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Experience Level *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {EXPERIENCE_LEVELS.map(level => (
                      <button
                        key={level.id}
                        onClick={() => handleChange('experience_level', level.id)}
                        className={`p-3 rounded-xl text-left border transition-all ${
                          formData.experience_level === level.id
                            ? 'bg-neon-cyan/10 border-neon-cyan text-neon-cyan'
                            : isDark
                              ? 'bg-white/5 border-white/10 hover:border-white/20'
                              : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`font-medium text-sm ${
                          formData.experience_level === level.id
                            ? 'text-neon-cyan'
                            : isDark ? 'text-white' : 'text-gray-900'
                        }`}>
                          {level.label}
                        </div>
                        <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          {level.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Skills */}
            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Help us understand your skills better. Upload your resume or connect GitHub for automatic skill detection.
                </p>

                {/* Resume Upload */}
                <div className={`p-5 rounded-xl border-2 border-dashed ${
                  isDark ? 'border-white/10' : 'border-gray-200'
                }`}>
                  <div className="text-center">
                    <div className={`w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center ${
                      isDark ? 'bg-white/5 text-neon-cyan' : 'bg-cyan-50 text-cyan-600'
                    }`}>
                      {parsingResume ? (
                        <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      ) : (
                        Icons.file
                      )}
                    </div>
                    <h3 className={`font-medium mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {parsingResume ? 'Parsing with AI...' : resumeFile ? resumeFile.name : 'Upload Resume'}
                    </h3>
                    <p className={`text-xs mb-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      AI will extract skills, experience, and education
                    </p>
                    <label className="inline-block">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.txt"
                        onChange={handleResumeUpload}
                        disabled={parsingResume}
                        className="hidden"
                      />
                      <span className="px-4 py-2 bg-neon-cyan/10 text-neon-cyan rounded-lg text-sm font-medium cursor-pointer hover:bg-neon-cyan/20">
                        {resumeFile ? 'Change File' : 'Choose File'}
                      </span>
                    </label>
                  </div>
                </div>

                {/* GitHub */}
                <div className={`p-5 rounded-xl border ${
                  isDark ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
                }`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className={isDark ? 'text-white' : 'text-gray-700'}>
                      {Icons.github}
                    </div>
                    <div>
                      <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Connect GitHub
                      </h3>
                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        Auto-detect skills from your repositories
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formData.github_username}
                      onChange={(e) => handleChange('github_username', e.target.value)}
                      placeholder="Enter GitHub username"
                      className={`flex-1 px-3 py-2 rounded-lg border text-sm ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      }`}
                    />
                    <button
                      onClick={handleConnectGitHub}
                      disabled={connectingGitHub || !formData.github_username}
                      className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium disabled:opacity-50 flex items-center gap-2"
                    >
                      {connectingGitHub ? (
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      ) : (
                        'Connect'
                      )}
                    </button>
                  </div>
                </div>

                {/* Skip note */}
                <p className={`text-xs text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  You can skip this step and add skills later from Settings
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className={`p-6 border-t flex items-center justify-between ${
          isDark ? 'border-white/10' : 'border-gray-100'
        }`}>
          <div>
            {currentStep > 1 ? (
              <button
                onClick={prevStep}
                className={`px-4 py-2 rounded-lg text-sm ${
                  isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Back
              </button>
            ) : (
              <button
                onClick={handleSkip}
                className={`px-4 py-2 rounded-lg text-sm ${
                  isDark ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                Skip for now
              </button>
            )}
          </div>

          <button
            onClick={currentStep === 3 ? handleComplete : nextStep}
            disabled={!canProceed() || isSubmitting}
            className="px-6 py-2.5 bg-gradient-to-r from-neon-cyan to-neon-purple text-white rounded-xl text-sm font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : currentStep === 3 ? (
              <>Complete Setup {Icons.check}</>
            ) : (
              <>Continue {Icons.arrow}</>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export default Onboarding
