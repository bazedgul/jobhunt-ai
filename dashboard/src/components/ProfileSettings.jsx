import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useUserProfile } from '../context/UserProfileContext'
import { useToast } from './Toast'
import { getFullGitHubProfile } from '../lib/github'
import { parseResumeWithAI, analyzeResumeQuality, extractTextFromFile, isParserConfigured } from '../lib/resumeParser'
import { validators } from '../lib/utils/fetchWithTimeout'

const Icons = {
  user: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  extension: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  ),
  eye: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  eyeOff: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  ),
  briefcase: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  file: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
  ),
  github: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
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
  target: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  upload: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  refresh: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/>
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
    </svg>
  ),
  link: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
    </svg>
  ),
  sparkles: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
    </svg>
  ),
}

// Job roles suggestions (user can also add custom)
const SUGGESTED_ROLES = [
  'Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'Data Scientist', 'Data Analyst', 'Product Manager', 'UX Designer', 'UI Designer',
  'DevOps Engineer', 'Cloud Engineer', 'Mobile Developer', 'ML Engineer', 'QA Engineer',
  'Project Manager', 'Business Analyst', 'Marketing Manager', 'Sales Manager',
  'Data Engineer', 'Security Engineer', 'Site Reliability Engineer', 'Tech Lead',
]

// Locations suggestions (user can also add custom)
const SUGGESTED_LOCATIONS = [
  'Remote', 'Hybrid', 'United States', 'United Kingdom', 'Canada', 'Germany',
  'Australia', 'India', 'Singapore', 'Netherlands', 'France', 'New York',
  'San Francisco', 'London', 'Berlin', 'Toronto', 'Dubai', 'Pakistan',
]

const EXPERIENCE_LEVELS = [
  { id: 'entry', label: 'Entry Level (0-2 years)' },
  { id: 'mid', label: 'Mid Level (2-5 years)' },
  { id: 'senior', label: 'Senior (5-10 years)' },
  { id: 'lead', label: 'Lead/Principal (10+ years)' },
]

const WORK_TYPES = [
  { id: 'remote', label: 'Remote Only' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'onsite', label: 'On-site' },
  { id: 'any', label: 'Any' },
]

function SectionCard({ title, icon, children, isDark }) {
  return (
    <div className={`rounded-xl border p-5 ${
      isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-gray-200'
    }`}>
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
          {icon}
        </div>
        <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
          {title}
        </h3>
      </div>
      {children}
    </div>
  )
}

// Error display component
function FieldError({ error }) {
  if (!error) return null
  return (
    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      {error}
    </p>
  )
}

function ProfileSettings() {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const toast = useToast()
  const {
    profile,
    loading,
    saving,
    savingFields,
    updateProfile,
    uploadResume,
    deleteResume,
    clearProfileData,
    getProfileCompletion,
    ensureProfileExists,
  } = useUserProfile()

  // Local form state
  const [formData, setFormData] = useState({})
  const [formErrors, setFormErrors] = useState({})
  const [resumeFile, setResumeFile] = useState(null)
  const [uploadedResume, setUploadedResume] = useState(null) // Track just uploaded resume
  const [parsingResume, setParsingResume] = useState(false)
  const [connectingGitHub, setConnectingGitHub] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [customRole, setCustomRole] = useState('')
  const [customLocation, setCustomLocation] = useState('')
  const [saveProgress, setSaveProgress] = useState(0)

  // Required fields configuration
  const REQUIRED_FIELDS = {
    full_name: 'Full Name',
    headline: 'Job Position/Headline',
    target_roles: 'Target Roles',
    experience_level: 'Experience Level',
  }

  // Form validation
  const validateField = useCallback((field, value, checkRequired = false) => {
    // Check required first
    if (checkRequired && REQUIRED_FIELDS[field]) {
      if (Array.isArray(value)) {
        if (!value || value.length === 0) {
          return `${REQUIRED_FIELDS[field]} is required`
        }
      } else if (!value || (typeof value === 'string' && !value.trim())) {
        return `${REQUIRED_FIELDS[field]} is required`
      }
    }

    // Then check format
    switch (field) {
      case 'full_name':
        if (value && value.trim().length < 2) return 'Name must be at least 2 characters'
        return validators.maxLength(value, 100, 'Name')
      case 'headline':
        if (value && value.trim().length < 3) return 'Job position must be at least 3 characters'
        return validators.maxLength(value, 150, 'Job position')
      case 'phone':
        return validators.phone(value)
      case 'linkedin_url':
        return validators.linkedinUrl(value)
      case 'portfolio_url':
        return validators.url(value, 'Portfolio URL')
      case 'github_username':
        return validators.githubUsername(value)
      case 'salary_min':
        return validators.salary(value, 'Minimum salary')
      case 'salary_max':
        return validators.salary(value, 'Maximum salary')
      case 'career_goals':
        return validators.maxLength(value, 1000, 'Career goals')
      default:
        return null
    }
  }, [])

  const validateForm = useCallback(() => {
    const errors = {}

    // Check required fields
    Object.keys(REQUIRED_FIELDS).forEach(field => {
      const error = validateField(field, formData[field], true)
      if (error) errors[field] = error
    })

    // Check resume uploaded
    const hasResume = profile?.resume_url || profile?.parsed_skills?.length > 0 || uploadedResume
    if (!hasResume) {
      errors.resume = 'Please upload your resume'
    }

    // Validate optional fields format
    const optionalFields = ['phone', 'linkedin_url', 'portfolio_url', 'salary_min', 'salary_max', 'career_goals']
    optionalFields.forEach(field => {
      const error = validateField(field, formData[field], false)
      if (error) errors[field] = error
    })

    // Validate salary range
    if (formData.salary_min && formData.salary_max) {
      const rangeError = validators.salaryRange(formData.salary_min, formData.salary_max)
      if (rangeError) errors.salary_range = rangeError
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }, [formData, validateField, profile, uploadedResume])

  // Initialize form data from profile
  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        headline: profile.headline || '',
        phone: profile.phone || '',
        location: profile.location || '',
        linkedin_url: profile.linkedin_url || '',
        portfolio_url: profile.portfolio_url || '',
        target_roles: profile.target_roles || [],
        target_locations: profile.target_locations || [],
        experience_level: profile.experience_level || '',
        work_type: profile.work_type || 'any',
        salary_min: profile.salary_min || '',
        salary_max: profile.salary_max || '',
        career_goals: profile.career_goals || '',
        github_username: profile.github_username || '',
      })
    }
  }, [profile])

  // Handle input change with validation
  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))

    // Clear error when user starts typing
    if (formErrors[field]) {
      setFormErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }

    // For required fields, validate immediately if empty
    if (REQUIRED_FIELDS[field]) {
      const isEmpty = Array.isArray(value) ? value.length === 0 : !value || !value.trim()
      if (isEmpty) {
        setFormErrors(prev => ({ ...prev, [field]: `${REQUIRED_FIELDS[field]} is required` }))
        return
      }
    }

    // Validate format after a short delay
    const error = validateField(field, value, false)
    if (error) {
      setTimeout(() => {
        setFormErrors(prev => ({ ...prev, [field]: error }))
      }, 500)
    }
  }

  // Toggle array item (for multi-select)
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
    if (role && !formData.target_roles?.includes(role) && (formData.target_roles?.length || 0) < 5) {
      setFormData(prev => ({
        ...prev,
        target_roles: [...(prev.target_roles || []), role]
      }))
      setCustomRole('')
    }
  }

  // Add custom location
  const addCustomLocation = () => {
    const loc = customLocation.trim()
    if (loc && !formData.target_locations?.includes(loc) && (formData.target_locations?.length || 0) < 5) {
      setFormData(prev => ({
        ...prev,
        target_locations: [...(prev.target_locations || []), loc]
      }))
      setCustomLocation('')
    }
  }

  // Save profile with progress and validation
  const handleSave = async () => {
    // Validate form first
    if (!validateForm()) {
      // Collect missing required fields for better error message
      const missingFields = []
      if (!formData.full_name?.trim()) missingFields.push('Full Name')
      if (!formData.headline?.trim()) missingFields.push('Job Position')
      if (!formData.target_roles?.length) missingFields.push('Target Roles')
      if (!formData.experience_level) missingFields.push('Experience Level')

      const hasResume = profile?.resume_url || profile?.parsed_skills?.length > 0 || uploadedResume
      if (!hasResume) missingFields.push('Resume')

      if (missingFields.length > 0) {
        toast.error(
          'Required Fields Missing',
          `Please fill: ${missingFields.join(', ')}`
        )
      } else {
        toast.error('Validation Error', 'Please fix the errors in the form.')
      }
      return
    }

    setSaveProgress(10)

    // Simulate progress
    const progressInterval = setInterval(() => {
      setSaveProgress(prev => Math.min(prev + 20, 90))
    }, 200)

    const { error } = await updateProfile(formData, 'profile')

    clearInterval(progressInterval)
    setSaveProgress(100)

    setTimeout(() => setSaveProgress(0), 500)

    if (error) {
      toast.error('Failed to save', error.message)
    } else {
      toast.success('Profile saved', 'Your changes have been saved.')
    }
  }

  // Handle resume upload
  const handleResumeUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large', 'Resume must be less than 5MB')
      return
    }

    // Check if AI parser is configured
    if (!isParserConfigured()) {
      toast.error('AI not configured', 'Groq API key is missing. Add VITE_GROQ_API_KEY to .env file.')
      return
    }

    setResumeFile(file)
    setParsingResume(true)

    try {
      // Ensure profile exists first
      if (ensureProfileExists) {
        await ensureProfileExists()
      }

      // Upload file to storage
      const { url, error: uploadError } = await uploadResume(file)

      if (uploadError) {
        console.warn('Upload error:', uploadError)
        toast.warning('Storage error', 'Resume parsing will continue, but file may not be saved.')
      }

      // Extract text from file (handles PDF, DOC, TXT)
      let text
      try {
        text = await extractTextFromFile(file)
      } catch (extractError) {
        console.error('Extract error:', extractError)
        toast.error('Extract failed', extractError.message || 'Could not read file. Try a different format.')
        setParsingResume(false)
        return
      }

      // Check if we got meaningful text
      if (!text || text.length < 50) {
        toast.error('No content', 'Could not extract text from file. Try uploading a .txt file or paste your resume content.')
        setParsingResume(false)
        return
      }

      // Parse with AI
      try {
        const parsed = await parseResumeWithAI(text)

        // Update profile with parsed data
        await updateProfile({
          parsed_skills: parsed.skills || [],
          parsed_experience: parsed.experience || [],
          parsed_education: parsed.education || [],
          parsed_certifications: parsed.certifications || [],
          parsed_projects: parsed.projects || [],
          parsed_summary: parsed.summary,
          full_name: parsed.full_name || formData.full_name,
          headline: parsed.headline || formData.headline,
          last_resume_parse: new Date().toISOString(),
        }, 'resume')

        // Update local form with parsed name/headline
        if (parsed.full_name) {
          setFormData(prev => ({ ...prev, full_name: parsed.full_name }))
        }
        if (parsed.headline) {
          setFormData(prev => ({ ...prev, headline: parsed.headline }))
        }

        // Try to analyze quality (non-blocking)
        try {
          const quality = await analyzeResumeQuality(parsed)
          await updateProfile({
            resume_score: quality.score,
          }, 'resume_score')
        } catch (qualityError) {
          console.warn('Quality analysis skipped:', qualityError)
        }

        // Set uploaded resume for immediate UI update
        setUploadedResume({
          name: file.name,
          skills_count: parsed.skills?.length || 0,
          uploaded_at: new Date().toISOString(),
        })

        toast.success('Resume parsed!', `Found ${parsed.skills?.length || 0} skills`)
      } catch (parseError) {
        console.error('AI Parse error:', parseError)
        const errorMsg = parseError.message || 'Unknown error'
        if (errorMsg.includes('API key')) {
          toast.error('API Key Error', 'Invalid Groq API key. Check your .env file.')
        } else {
          // Still set uploaded resume even if parsing failed
          setUploadedResume({
            name: file.name,
            skills_count: 0,
            uploaded_at: new Date().toISOString(),
          })
          toast.warning('Parse failed', `AI parsing failed: ${errorMsg}. Resume saved, add skills manually.`)
        }
      }
    } catch (error) {
      console.error('Upload error:', error)
      toast.error('Upload failed', error.message)
    } finally {
      setParsingResume(false)
    }
  }

  // Handle resume delete
  const handleDeleteResume = async () => {
    const { error } = await deleteResume()

    if (error) {
      toast.error('Failed to delete', error.message)
    } else {
      toast.success('Resume deleted', 'Your resume has been removed.')
      setResumeFile(null)
      setUploadedResume(null) // Clear local state
    }
  }

  // Connect GitHub
  const handleConnectGitHub = async () => {
    const username = formData.github_username?.trim()

    if (!username) {
      toast.error('Enter username', 'Please enter your GitHub username')
      return
    }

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
        github_connected_at: new Date().toISOString(),
        last_github_sync: new Date().toISOString(),
      })

      toast.success('GitHub connected!', `Found ${Object.keys(data.skills || {}).length} skills from ${data.totalRepos} repos`)
    } catch (error) {
      toast.error('Connection failed', error.message)
    } finally {
      setConnectingGitHub(false)
    }
  }

  // Disconnect GitHub
  const handleDisconnectGitHub = async () => {
    await updateProfile({
      github_username: null,
      github_data: {},
      github_skills: {},
      github_connected_at: null,
    })

    setFormData(prev => ({ ...prev, github_username: '' }))
    toast.success('GitHub disconnected')
  }

  // Clear all data
  const handleClearAllData = async () => {
    const { error } = await clearProfileData()

    if (error) {
      toast.error('Failed to clear data', error.message)
    } else {
      toast.success('Data cleared', 'All your profile data has been deleted.')
      setShowDeleteConfirm(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const profileCompletion = getProfileCompletion()

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Profile Completion & Save Progress */}
      <div className={`rounded-xl border p-5 ${
        saveProgress > 0
          ? isDark ? 'bg-gradient-to-r from-neon-cyan/10 to-neon-purple/10 border-neon-cyan/30' : 'bg-gradient-to-r from-cyan-100 to-purple-100 border-cyan-300'
          : isDark ? 'bg-gradient-to-r from-neon-cyan/5 to-neon-purple/5 border-white/10' : 'bg-gradient-to-r from-cyan-50 to-purple-50 border-gray-200'
      }`}>
        <div className="flex items-center justify-between mb-3">
          <h3 className={`font-semibold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {saveProgress > 0 ? (
              <>
                <div className="w-4 h-4 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
                {saveProgress < 100 ? 'Saving Profile...' : 'Saved!'}
              </>
            ) : (
              'Profile Completion'
            )}
          </h3>
          <span className={`text-2xl font-bold ${
            saveProgress > 0
              ? saveProgress === 100 ? 'text-green-500' : 'text-neon-cyan'
              : profileCompletion >= 80 ? 'text-green-500' :
                profileCompletion >= 50 ? 'text-yellow-500' : 'text-red-500'
          }`}>
            {saveProgress > 0 ? `${saveProgress}%` : `${profileCompletion}%`}
          </span>
        </div>
        <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${saveProgress > 0 ? saveProgress : profileCompletion}%` }}
            transition={{ duration: 0.2 }}
            className={`h-full rounded-full ${
              saveProgress > 0
                ? saveProgress === 100 ? 'bg-green-500' : 'bg-neon-cyan'
                : profileCompletion >= 80 ? 'bg-green-500' :
                  profileCompletion >= 50 ? 'bg-yellow-500' : 'bg-red-500'
            }`}
          />
        </div>
        <p className={`text-sm mt-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          {saveProgress > 0
            ? saveProgress === 100
              ? '✓ Your changes have been saved successfully!'
              : 'Updating your profile data...'
            : 'Complete your profile to get better job matches and AI recommendations.'
          }
        </p>
      </div>

      {/* Basic Info */}
      <SectionCard title="Basic Information" icon={Icons.user} isDark={isDark}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={`block text-sm mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.full_name || ''}
              onChange={(e) => handleChange('full_name', e.target.value)}
              placeholder="John Doe"
              maxLength={100}
              className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                formErrors.full_name ? 'border-red-500' : ''
              } ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
            <FieldError error={formErrors.full_name} />
          </div>

          <div>
            <label className={`block text-sm mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Job Position / Headline <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.headline || ''}
              onChange={(e) => handleChange('headline', e.target.value)}
              placeholder="Senior Software Engineer"
              maxLength={150}
              className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                formErrors.headline ? 'border-red-500' : ''
              } ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
            <FieldError error={formErrors.headline} />
          </div>

          <div>
            <label className={`block text-sm mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Phone
            </label>
            <input
              type="tel"
              value={formData.phone || ''}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+1 234 567 8900"
              className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                formErrors.phone ? 'border-red-500' : ''
              } ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
            <FieldError error={formErrors.phone} />
          </div>

          <div>
            <label className={`block text-sm mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Location
            </label>
            <input
              type="text"
              value={formData.location || ''}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="San Francisco, CA"
              className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
          </div>

          <div>
            <label className={`block text-sm mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              LinkedIn URL
            </label>
            <input
              type="url"
              value={formData.linkedin_url || ''}
              onChange={(e) => handleChange('linkedin_url', e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                formErrors.linkedin_url ? 'border-red-500' : ''
              } ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
            <FieldError error={formErrors.linkedin_url} />
          </div>

          <div>
            <label className={`block text-sm mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Portfolio URL
            </label>
            <input
              type="url"
              value={formData.portfolio_url || ''}
              onChange={(e) => handleChange('portfolio_url', e.target.value)}
              placeholder="https://yourportfolio.com"
              className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                formErrors.portfolio_url ? 'border-red-500' : ''
              } ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
            <FieldError error={formErrors.portfolio_url} />
          </div>
        </div>
      </SectionCard>

      {/* Resume */}
      <SectionCard title={<>Resume <span className="text-red-500">*</span></>} icon={Icons.file} isDark={isDark}>
        {formErrors.resume && (
          <div className="mb-3">
            <FieldError error={formErrors.resume} />
          </div>
        )}
        {/* Show parsing state */}
        {parsingResume && (
          <div className={`flex items-center gap-3 p-4 rounded-lg mb-3 ${
            isDark ? 'bg-neon-cyan/10 border border-neon-cyan/20' : 'bg-cyan-50 border border-cyan-200'
          }`}>
            <div className="w-5 h-5 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
            <div>
              <p className={`font-medium text-sm ${isDark ? 'text-neon-cyan' : 'text-cyan-700'}`}>
                Parsing resume with AI...
              </p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Extracting skills, experience, and education
              </p>
            </div>
          </div>
        )}

        {/* Show resume if uploaded (local state) or exists in profile */}
        {(uploadedResume || profile.resume_url) && !parsingResume ? (
          <div className={`flex items-center justify-between p-4 rounded-lg ${
            isDark ? 'bg-white/5' : 'bg-gray-50'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-neon-cyan/10 flex items-center justify-center text-neon-cyan">
                {Icons.file}
              </div>
              <div>
                <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {uploadedResume?.name || profile.resume_file_name || 'Resume'}
                </p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {uploadedResume?.skills_count || profile.parsed_skills?.length || 0} skills extracted
                  {profile.resume_score && ` • Score: ${profile.resume_score}/100`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {profile.resume_url && (
                <a
                  href={profile.resume_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-200 text-gray-500'
                  }`}
                  title="Download Resume"
                >
                  {Icons.link}
                </a>
              )}
              <label className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-200 text-gray-500'
              }`} title="Replace Resume">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleResumeUpload}
                  className="hidden"
                  disabled={parsingResume}
                />
                {Icons.refresh}
              </label>
              <button
                onClick={handleDeleteResume}
                className="p-2 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
                title="Delete Resume"
              >
                {Icons.trash}
              </button>
            </div>
          </div>
        ) : !parsingResume && (
          <label className={`block p-8 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${
            isDark ? 'border-white/10 hover:border-white/20' : 'border-gray-200 hover:border-gray-300'
          }`}>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleResumeUpload}
              className="hidden"
            />
            <div className="flex flex-col items-center">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'
              }`}>
                {Icons.upload}
              </div>
              <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Upload your resume
              </p>
              <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                PDF, DOC, or TXT • AI will extract skills automatically
              </p>
            </div>
          </label>
        )}
      </SectionCard>

      {/* GitHub */}
      <SectionCard title="GitHub Integration" icon={Icons.github} isDark={isDark}>
        {profile.github_username ? (
          <div className={`flex items-center justify-between p-4 rounded-lg ${
            isDark ? 'bg-white/5' : 'bg-gray-50'
          }`}>
            <div className="flex items-center gap-3">
              <img
                src={profile.github_data?.avatar_url || `https://github.com/${profile.github_username}.png`}
                alt="GitHub"
                className="w-10 h-10 rounded-full"
              />
              <div>
                <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  @{profile.github_username}
                </p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {profile.github_data?.totalRepos || 0} repos •{' '}
                  {Object.keys(profile.github_skills || {}).length} skills detected
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleConnectGitHub}
                disabled={connectingGitHub}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-200 text-gray-500'
                }`}
              >
                {connectingGitHub ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  Icons.refresh
                )}
              </button>
              <button
                onClick={handleDisconnectGitHub}
                className="p-2 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
              >
                {Icons.x}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={formData.github_username || ''}
              onChange={(e) => handleChange('github_username', e.target.value)}
              placeholder="Enter GitHub username"
              className={`flex-1 px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
            <button
              onClick={handleConnectGitHub}
              disabled={connectingGitHub || !formData.github_username}
              className="px-4 py-2 bg-neon-cyan text-dark-900 rounded-lg font-medium disabled:opacity-50 flex items-center gap-2"
            >
              {connectingGitHub ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                Icons.github
              )}
              Connect
            </button>
          </div>
        )}
        <p className={`text-xs mt-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          Connect GitHub to automatically detect your programming skills from your repositories.
        </p>
      </SectionCard>

      {/* Job Preferences */}
      <SectionCard title={<>Job Preferences <span className="text-red-500">*</span></>} icon={Icons.briefcase} isDark={isDark}>
        <div className="space-y-4">
          {/* Target Roles */}
          <div>
            <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Target Roles <span className="text-red-500">*</span> (up to 5) - {formData.target_roles?.length || 0}/5
            </label>
            <FieldError error={formErrors.target_roles} />

            {/* Selected Roles */}
            {formData.target_roles?.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {formData.target_roles.map(role => (
                  <span
                    key={role}
                    className="px-3 py-1.5 rounded-full text-sm bg-neon-cyan text-dark-900 font-medium flex items-center gap-1"
                  >
                    {role}
                    <button
                      onClick={() => toggleArrayItem('target_roles', role)}
                      className="ml-1 hover:bg-black/10 rounded-full p-0.5"
                    >
                      {Icons.x}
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
                placeholder="Add custom role..."
                disabled={(formData.target_roles?.length || 0) >= 5}
                className={`flex-1 px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 text-sm ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                } disabled:opacity-50`}
              />
              <button
                onClick={addCustomRole}
                disabled={(formData.target_roles?.length || 0) >= 5 || !customRole.trim()}
                className="px-4 py-2 bg-neon-cyan text-dark-900 rounded-lg text-sm font-medium disabled:opacity-50"
              >
                Add
              </button>
            </div>

            {/* Suggestions */}
            <p className={`text-xs mb-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Or choose from suggestions:
            </p>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
              {SUGGESTED_ROLES.filter(role => !formData.target_roles?.includes(role)).map(role => (
                <button
                  key={role}
                  onClick={() => toggleArrayItem('target_roles', role)}
                  disabled={(formData.target_roles?.length || 0) >= 5}
                  className={`px-3 py-1.5 rounded-full text-sm transition-all disabled:opacity-50 ${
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

          {/* Target Locations */}
          <div>
            <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Preferred Locations (up to 5) - {formData.target_locations?.length || 0}/5
            </label>

            {/* Selected Locations */}
            {formData.target_locations?.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {formData.target_locations.map(loc => (
                  <span
                    key={loc}
                    className="px-3 py-1.5 rounded-full text-sm bg-neon-purple text-white font-medium flex items-center gap-1"
                  >
                    {loc}
                    <button
                      onClick={() => toggleArrayItem('target_locations', loc)}
                      className="ml-1 hover:bg-white/20 rounded-full p-0.5"
                    >
                      {Icons.x}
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
                placeholder="Add custom location..."
                disabled={(formData.target_locations?.length || 0) >= 5}
                className={`flex-1 px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 text-sm ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                } disabled:opacity-50`}
              />
              <button
                onClick={addCustomLocation}
                disabled={(formData.target_locations?.length || 0) >= 5 || !customLocation.trim()}
                className="px-4 py-2 bg-neon-purple text-white rounded-lg text-sm font-medium disabled:opacity-50"
              >
                Add
              </button>
            </div>

            {/* Suggestions */}
            <p className={`text-xs mb-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Or choose from suggestions:
            </p>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
              {SUGGESTED_LOCATIONS.filter(loc => !formData.target_locations?.includes(loc)).map(loc => (
                <button
                  key={loc}
                  onClick={() => toggleArrayItem('target_locations', loc)}
                  disabled={(formData.target_locations?.length || 0) >= 5}
                  className={`px-3 py-1.5 rounded-full text-sm transition-all disabled:opacity-50 ${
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

          {/* Experience & Work Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Experience Level <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.experience_level || ''}
                onChange={(e) => handleChange('experience_level', e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                  formErrors.experience_level ? 'border-red-500' : ''
                } ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white'
                    : 'bg-gray-50 border-gray-200 text-gray-900'
                }`}
              >
                <option value="">Select level</option>
                {EXPERIENCE_LEVELS.map(level => (
                  <option key={level.id} value={level.id}>{level.label}</option>
                ))}
              </select>
              <FieldError error={formErrors.experience_level} />
            </div>

            <div>
              <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Work Type
              </label>
              <select
                value={formData.work_type || 'any'}
                onChange={(e) => handleChange('work_type', e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white'
                    : 'bg-gray-50 border-gray-200 text-gray-900'
                }`}
              >
                {WORK_TYPES.map(type => (
                  <option key={type.id} value={type.id}>{type.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Salary Range */}
          <div>
            <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Expected Salary Range (USD/year)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                value={formData.salary_min || ''}
                onChange={(e) => handleChange('salary_min', e.target.value ? parseInt(e.target.value) : '')}
                placeholder="Min (e.g., 80000)"
                min="0"
                max="10000000"
                className={`flex-1 px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                  formErrors.salary_min || formErrors.salary_range ? 'border-red-500' : ''
                } ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                }`}
              />
              <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>to</span>
              <input
                type="number"
                value={formData.salary_max || ''}
                onChange={(e) => handleChange('salary_max', e.target.value ? parseInt(e.target.value) : '')}
                placeholder="Max (e.g., 150000)"
                min="0"
                max="10000000"
                className={`flex-1 px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 ${
                  formErrors.salary_max || formErrors.salary_range ? 'border-red-500' : ''
                } ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                }`}
              />
            </div>
            <FieldError error={formErrors.salary_min || formErrors.salary_max || formErrors.salary_range} />
          </div>

          {/* Career Goals */}
          <div>
            <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Career Goals
              <span className={`ml-2 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                ({(formData.career_goals || '').length}/1000)
              </span>
            </label>
            <textarea
              value={formData.career_goals || ''}
              onChange={(e) => handleChange('career_goals', e.target.value)}
              placeholder="What are your career aspirations? Where do you see yourself in 5 years?"
              rows={3}
              maxLength={1000}
              className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 resize-none ${
                formErrors.career_goals ? 'border-red-500' : ''
              } ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-gray-500'
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
            <FieldError error={formErrors.career_goals} />
          </div>
        </div>
      </SectionCard>

      {/* Actions */}
      <div className="flex items-center justify-between">
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="px-4 py-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors text-sm"
          >
            Clear All Data
          </button>

          <button
            onClick={handleSave}
            disabled={saving || saveProgress > 0}
            className="px-6 py-2 bg-neon-cyan text-dark-900 rounded-lg font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {saving || saveProgress > 0 ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              Icons.check
            )}
            {saveProgress > 0 && saveProgress < 100 ? 'Saving...' : saveProgress === 100 ? 'Saved!' : 'Save Changes'}
          </button>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md p-6 rounded-2xl ${
                isDark ? 'bg-dark-800' : 'bg-white'
              }`}
            >
              <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Clear All Profile Data?
              </h3>
              <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                This will delete your resume, skills, preferences, and all AI-generated data.
                This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className={`px-4 py-2 rounded-lg ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleClearAllData}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg"
                >
                  Delete Everything
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default ProfileSettings
