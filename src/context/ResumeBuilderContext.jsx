import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react'
import { useUserProfile } from './UserProfileContext'
import { autoSaveResume, getResumeById, createResume, getUserResumes } from '../services/resumeService'

const ResumeBuilderContext = createContext(null)

// Default resume state
const DEFAULT_RESUME_DATA = {
  personalInfo: {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    portfolio: '',
    headline: '',
  },
  summary: '',
  experience: [],
  education: [],
  skills: {
    technical: [],
    soft: [],
    languages: [],
    tools: [],
  },
  projects: [],
  certifications: [],
}

const DEFAULT_STYLE = {
  template: 'modern',
  colorTheme: 'blue',
  fontFamily: 'inter',
  layout: 'two-column',
}

// Generate unique IDs
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

// Auto-save debounce delay (2 seconds)
const AUTOSAVE_DELAY = 2000

// LocalStorage key for backup
const LOCALSTORAGE_KEY = 'resume-builder-backup'

// Save to localStorage
const saveToLocalStorage = (data) => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY, JSON.stringify({
      ...data,
      savedAt: new Date().toISOString()
    }))
  } catch (e) {
    console.warn('Failed to save to localStorage:', e)
  }
}

// Load from localStorage
const loadFromLocalStorage = () => {
  try {
    const saved = localStorage.getItem(LOCALSTORAGE_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  } catch (e) {
    console.warn('Failed to load from localStorage:', e)
  }
  return null
}

export function ResumeBuilderProvider({ children }) {
  const { profile, getAllSkills } = useUserProfile()

  // Try to restore from localStorage first
  const savedData = loadFromLocalStorage()

  // Resume content state - restore from localStorage if available
  const [personalInfo, setPersonalInfo] = useState(savedData?.personalInfo || DEFAULT_RESUME_DATA.personalInfo)
  const [summary, setSummary] = useState(savedData?.summary || '')
  const [experience, setExperience] = useState(savedData?.experience || [])
  const [education, setEducation] = useState(savedData?.education || [])
  const [skills, setSkills] = useState(savedData?.skills || DEFAULT_RESUME_DATA.skills)
  const [projects, setProjects] = useState(savedData?.projects || [])
  const [certifications, setCertifications] = useState(savedData?.certifications || [])

  // Style state - restore from localStorage if available
  const [template, setTemplate] = useState(savedData?.template || DEFAULT_STYLE.template)
  const [colorTheme, setColorTheme] = useState(savedData?.colorTheme || DEFAULT_STYLE.colorTheme)
  const [fontFamily, setFontFamily] = useState(savedData?.fontFamily || DEFAULT_STYLE.fontFamily)
  const [layout, setLayout] = useState(savedData?.layout || DEFAULT_STYLE.layout)

  // UI state
  const [activeSection, setActiveSection] = useState('personalInfo')
  const [isDirty, setIsDirty] = useState(false)
  const [isAutoPopulated, setIsAutoPopulated] = useState(false)

  // Database state
  const [currentResumeId, setCurrentResumeId] = useState(null)
  const [resumeName, setResumeName] = useState('Untitled Resume')
  const [savedResumes, setSavedResumes] = useState([])
  const [isSaving, setIsSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState(null)
  const [saveError, setSaveError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  // Refs for auto-save
  const autoSaveTimeoutRef = useRef(null)
  const lastSaveDataRef = useRef(null)

  // Auto-backup to localStorage on every change
  useEffect(() => {
    // Don't save if it's just default data
    if (!personalInfo.fullName && !summary && experience.length === 0) return

    const dataToSave = {
      personalInfo,
      summary,
      experience,
      education,
      skills,
      projects,
      certifications,
      template,
      colorTheme,
      fontFamily,
      layout,
    }
    saveToLocalStorage(dataToSave)
  }, [personalInfo, summary, experience, education, skills, projects, certifications, template, colorTheme, fontFamily, layout])

  // Auto-populate from profile on first load (only if no saved data)
  useEffect(() => {
    if (profile && !isAutoPopulated && !savedData?.personalInfo?.fullName) {
      try {
        populateFromProfile()
        setIsAutoPopulated(true)
      } catch (error) {
        console.warn('Auto-populate failed:', error.message)
        setIsAutoPopulated(true) // Mark as done to prevent retries
      }
    } else if (savedData?.personalInfo?.fullName) {
      // Already have data from localStorage, don't auto-populate
      setIsAutoPopulated(true)
    }
  }, [profile])

  // Auto-save effect
  useEffect(() => {
    if (!isDirty || !currentResumeId) return

    // Clear existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }

    // Set new timeout for auto-save
    autoSaveTimeoutRef.current = setTimeout(() => {
      performAutoSave()
    }, AUTOSAVE_DELAY)

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [isDirty, personalInfo, summary, experience, education, skills, projects, certifications, template, colorTheme, fontFamily, layout, currentResumeId])

  // Perform auto-save
  const performAutoSave = async () => {
    if (!currentResumeId) return

    const currentData = getResumeData()

    // Check if data has actually changed
    if (JSON.stringify(currentData) === JSON.stringify(lastSaveDataRef.current)) {
      return
    }

    setIsSaving(true)
    setSaveError(null)

    try {
      const { error } = await autoSaveResume(currentResumeId, currentData, {
        template,
        colorTheme,
        fontFamily,
        layout,
      })

      if (error) {
        setSaveError(error.message)
      } else {
        lastSaveDataRef.current = currentData
        setLastSaved(new Date())
        setIsDirty(false)
      }
    } catch (error) {
      setSaveError(error.message)
    }

    setIsSaving(false)
  }

  // Load saved resumes list
  const loadSavedResumes = useCallback(async () => {
    const { data, error } = await getUserResumes()
    if (data && !error) {
      setSavedResumes(data)
    }
    return { data, error }
  }, [])

  // Load a specific resume
  const loadResume = useCallback(async (resumeId) => {
    setIsLoading(true)
    const { data, error } = await getResumeById(resumeId)

    if (data && !error) {
      setCurrentResumeId(data.id)
      setResumeName(data.name)

      // Load content
      const content = data.content || {}
      if (content.personalInfo) setPersonalInfo(content.personalInfo)
      if (content.summary !== undefined) setSummary(content.summary)
      if (content.experience) setExperience(content.experience)
      if (content.education) setEducation(content.education)
      if (content.skills) setSkills(content.skills)
      if (content.projects) setProjects(content.projects)
      if (content.certifications) setCertifications(content.certifications)

      // Load style
      setTemplate(data.template || DEFAULT_STYLE.template)
      setColorTheme(data.color_theme || DEFAULT_STYLE.colorTheme)
      setFontFamily(data.font_family || DEFAULT_STYLE.fontFamily)
      setLayout(data.layout || DEFAULT_STYLE.layout)

      lastSaveDataRef.current = content
      setIsDirty(false)
      setLastSaved(new Date(data.updated_at))
    }

    setIsLoading(false)
    return { data, error }
  }, [])

  // Create new resume and save to database
  const createNewResume = useCallback(async (name = 'Untitled Resume') => {
    setIsLoading(true)

    const content = getResumeData()
    const { data, error } = await createResume({
      name,
      template,
      colorTheme,
      fontFamily,
      layout,
      content,
    })

    if (data && !error) {
      setCurrentResumeId(data.id)
      setResumeName(data.name)
      lastSaveDataRef.current = content
      setLastSaved(new Date())
      setIsDirty(false)
      await loadSavedResumes()
    }

    setIsLoading(false)
    return { data, error }
  }, [template, colorTheme, fontFamily, layout, loadSavedResumes])

  // Manual save
  const saveResume = useCallback(async () => {
    if (currentResumeId) {
      await performAutoSave()
    } else {
      await createNewResume()
    }
  }, [currentResumeId, createNewResume])

  // Populate resume data from user profile
  const populateFromProfile = useCallback(() => {
    if (!profile) return

    try {
      // Personal Info
      setPersonalInfo({
        fullName: profile.full_name || '',
        email: profile.email || '',
        phone: profile.phone || '',
        location: profile.location || '',
        linkedin: profile.linkedin_url || '',
        portfolio: profile.portfolio_url || '',
        headline: profile.headline || '',
      })

    // Summary
    if (profile.parsed_summary) {
      setSummary(profile.parsed_summary)
    }

    // Experience
    if (profile.parsed_experience?.length > 0) {
      const mappedExperience = profile.parsed_experience.map(exp => ({
        id: generateId(),
        company: exp.company || '',
        title: exp.role || exp.title || '',
        startDate: exp.start_date || exp.startDate || '',
        endDate: exp.end_date || exp.endDate || '',
        current: exp.current || !exp.end_date,
        location: exp.location || '',
        bullets: exp.bullets || exp.description?.split('\n').filter(Boolean) || [],
      }))
      setExperience(mappedExperience)
    }

    // Education
    if (profile.parsed_education?.length > 0) {
      const mappedEducation = profile.parsed_education.map(edu => ({
        id: generateId(),
        school: edu.school || edu.institution || '',
        degree: edu.degree || '',
        field: edu.field || edu.major || '',
        startDate: edu.start_date || edu.startDate || '',
        endDate: edu.end_date || edu.endDate || '',
        gpa: edu.gpa || '',
        honors: edu.honors || '',
      }))
      setEducation(mappedEducation)
    }

    // Skills - combine from profile
    const allSkills = getAllSkills ? getAllSkills() : []
    if (allSkills.length > 0 || profile.parsed_skills?.length > 0) {
      const skillNames = allSkills.map(s => s.name)
      const parsedSkillNames = profile.parsed_skills?.map(s => s.name) || []
      const combinedSkills = [...new Set([...skillNames, ...parsedSkillNames])]

      const technical = []
      const tools = []
      const languages = []
      const soft = []

      const techKeywords = ['javascript', 'python', 'react', 'node', 'typescript', 'java', 'c++', 'c#', 'ruby', 'go', 'rust', 'php', 'swift', 'kotlin', 'sql', 'html', 'css', 'angular', 'vue', 'django', 'flask', 'spring', 'express', '.net', 'api', 'rest', 'graphql']
      const toolKeywords = ['git', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'jenkins', 'jira', 'figma', 'vscode', 'vim', 'linux', 'bash', 'webpack', 'npm', 'yarn', 'ci/cd', 'terraform', 'ansible']
      const langKeywords = ['english', 'spanish', 'french', 'german', 'chinese', 'japanese', 'hindi', 'arabic', 'portuguese', 'russian']
      const softKeywords = ['leadership', 'communication', 'teamwork', 'problem-solving', 'critical thinking', 'time management', 'adaptability', 'creativity', 'collaboration', 'mentoring']

      combinedSkills.forEach(skill => {
        const lower = skill.toLowerCase()
        if (langKeywords.some(k => lower.includes(k))) {
          languages.push(skill)
        } else if (softKeywords.some(k => lower.includes(k))) {
          soft.push(skill)
        } else if (toolKeywords.some(k => lower.includes(k))) {
          tools.push(skill)
        } else if (techKeywords.some(k => lower.includes(k))) {
          technical.push(skill)
        } else {
          technical.push(skill)
        }
      })

      setSkills({ technical, soft, languages, tools })
    }

    // Projects
    if (profile.parsed_projects?.length > 0) {
      const mappedProjects = profile.parsed_projects.map(proj => ({
        id: generateId(),
        name: proj.name || '',
        description: proj.description || '',
        technologies: proj.technologies || proj.tech || [],
        link: proj.link || proj.url || '',
        bullets: proj.bullets || [],
      }))
      setProjects(mappedProjects)
    }

    // Certifications
    if (profile.parsed_certifications?.length > 0) {
      const mappedCerts = profile.parsed_certifications.map(cert => ({
        id: generateId(),
        name: cert.name || '',
        issuer: cert.issuer || cert.organization || '',
        date: cert.date || cert.issued_date || '',
        link: cert.link || cert.url || '',
        expiryDate: cert.expiry_date || '',
      }))
      setCertifications(mappedCerts)
    }

    setIsDirty(true) // Mark dirty so it can be saved
    } catch (error) {
      console.warn('Error populating from profile:', error.message)
    }
  }, [profile, getAllSkills])

  // Update functions that mark as dirty
  const updatePersonalInfo = useCallback((field, value) => {
    setPersonalInfo(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
  }, [])

  const updateSummary = useCallback((value) => {
    setSummary(value)
    setIsDirty(true)
  }, [])

  // Experience CRUD
  const addExperience = useCallback(() => {
    const newExp = {
      id: generateId(),
      company: '',
      title: '',
      startDate: '',
      endDate: '',
      current: false,
      location: '',
      bullets: [''],
    }
    setExperience(prev => [...prev, newExp])
    setIsDirty(true)
    return newExp.id
  }, [])

  const updateExperience = useCallback((id, field, value) => {
    setExperience(prev => prev.map(exp =>
      exp.id === id ? { ...exp, [field]: value } : exp
    ))
    setIsDirty(true)
  }, [])

  const removeExperience = useCallback((id) => {
    setExperience(prev => prev.filter(exp => exp.id !== id))
    setIsDirty(true)
  }, [])

  const reorderExperience = useCallback((fromIndex, toIndex) => {
    setExperience(prev => {
      const result = [...prev]
      const [removed] = result.splice(fromIndex, 1)
      result.splice(toIndex, 0, removed)
      return result
    })
    setIsDirty(true)
  }, [])

  // Education CRUD
  const addEducation = useCallback(() => {
    const newEdu = {
      id: generateId(),
      school: '',
      degree: '',
      field: '',
      startDate: '',
      endDate: '',
      gpa: '',
      honors: '',
    }
    setEducation(prev => [...prev, newEdu])
    setIsDirty(true)
    return newEdu.id
  }, [])

  const updateEducation = useCallback((id, field, value) => {
    setEducation(prev => prev.map(edu =>
      edu.id === id ? { ...edu, [field]: value } : edu
    ))
    setIsDirty(true)
  }, [])

  const removeEducation = useCallback((id) => {
    setEducation(prev => prev.filter(edu => edu.id !== id))
    setIsDirty(true)
  }, [])

  // Skills
  const updateSkills = useCallback((category, newSkills) => {
    setSkills(prev => ({ ...prev, [category]: newSkills }))
    setIsDirty(true)
  }, [])

  const addSkill = useCallback((category, skill) => {
    setSkills(prev => ({
      ...prev,
      [category]: [...prev[category], skill],
    }))
    setIsDirty(true)
  }, [])

  const removeSkill = useCallback((category, skillIndex) => {
    setSkills(prev => ({
      ...prev,
      [category]: prev[category].filter((_, i) => i !== skillIndex),
    }))
    setIsDirty(true)
  }, [])

  // Projects CRUD
  const addProject = useCallback(() => {
    const newProj = {
      id: generateId(),
      name: '',
      description: '',
      technologies: [],
      link: '',
      bullets: [''],
    }
    setProjects(prev => [...prev, newProj])
    setIsDirty(true)
    return newProj.id
  }, [])

  const updateProject = useCallback((id, field, value) => {
    setProjects(prev => prev.map(proj =>
      proj.id === id ? { ...proj, [field]: value } : proj
    ))
    setIsDirty(true)
  }, [])

  const removeProject = useCallback((id) => {
    setProjects(prev => prev.filter(proj => proj.id !== id))
    setIsDirty(true)
  }, [])

  // Certifications CRUD
  const addCertification = useCallback(() => {
    const newCert = {
      id: generateId(),
      name: '',
      issuer: '',
      date: '',
      link: '',
      expiryDate: '',
    }
    setCertifications(prev => [...prev, newCert])
    setIsDirty(true)
    return newCert.id
  }, [])

  const updateCertification = useCallback((id, field, value) => {
    setCertifications(prev => prev.map(cert =>
      cert.id === id ? { ...cert, [field]: value } : cert
    ))
    setIsDirty(true)
  }, [])

  const removeCertification = useCallback((id) => {
    setCertifications(prev => prev.filter(cert => cert.id !== id))
    setIsDirty(true)
  }, [])

  // Style setters
  const updateTemplate = useCallback((value) => {
    setTemplate(value)
    if (value === 'ats' || value === 'classic') {
      setLayout('one-column')
    } else if (value === 'modern') {
      setLayout('two-column')
    }
    setIsDirty(true)
  }, [])

  const updateColorTheme = useCallback((value) => {
    setColorTheme(value)
    setIsDirty(true)
  }, [])

  const updateFontFamily = useCallback((value) => {
    setFontFamily(value)
    setIsDirty(true)
  }, [])

  const updateLayout = useCallback((value) => {
    setLayout(value)
    setIsDirty(true)
  }, [])

  // Reset to defaults
  const resetResume = useCallback((clearLocalStorage = true) => {
    setPersonalInfo(DEFAULT_RESUME_DATA.personalInfo)
    setSummary('')
    setExperience([])
    setEducation([])
    setSkills(DEFAULT_RESUME_DATA.skills)
    setProjects([])
    setCertifications([])
    setTemplate(DEFAULT_STYLE.template)
    setColorTheme(DEFAULT_STYLE.colorTheme)
    setFontFamily(DEFAULT_STYLE.fontFamily)
    setLayout(DEFAULT_STYLE.layout)
    setCurrentResumeId(null)
    setResumeName('Untitled Resume')
    setIsDirty(false)
    setIsAutoPopulated(false)
    setLastSaved(null)
    // Clear localStorage backup if requested
    if (clearLocalStorage) {
      try {
        localStorage.removeItem(LOCALSTORAGE_KEY)
      } catch (e) {
        console.warn('Failed to clear localStorage:', e)
      }
    }
  }, [])

  // Get full resume data object (for content field)
  const getResumeData = useCallback(() => ({
    personalInfo,
    summary,
    experience,
    education,
    skills,
    projects,
    certifications,
  }), [personalInfo, summary, experience, education, skills, projects, certifications])

  // Get full resume with style (for export)
  const getFullResumeData = useCallback(() => ({
    ...getResumeData(),
    style: {
      template,
      colorTheme,
      fontFamily,
      layout,
    },
  }), [getResumeData, template, colorTheme, fontFamily, layout])

  // Calculate completion percentage
  const getCompletionPercentage = useCallback(() => {
    let score = 0
    let total = 0

    // Personal Info (25 points)
    total += 25
    if (personalInfo.fullName) score += 10
    if (personalInfo.email) score += 8
    if (personalInfo.phone) score += 4
    if (personalInfo.location) score += 3

    // Summary (15 points)
    total += 15
    if (summary && summary.length >= 50) score += 15
    else if (summary) score += 5

    // Experience (25 points)
    total += 25
    if (experience.length > 0) {
      const expWithBullets = experience.filter(e => e.title && e.bullets.some(b => b.trim()))
      score += Math.min(25, expWithBullets.length * 10)
    }

    // Education (15 points)
    total += 15
    if (education.length > 0) {
      const completeEdu = education.filter(e => e.school && e.degree)
      score += Math.min(15, completeEdu.length * 8)
    }

    // Skills (15 points)
    total += 15
    const allSkillsCount = Object.values(skills).flat().length
    if (allSkillsCount >= 10) score += 15
    else if (allSkillsCount >= 5) score += 10
    else if (allSkillsCount > 0) score += 5

    // Projects/Certs (5 points bonus)
    total += 5
    if (projects.length > 0 || certifications.length > 0) score += 5

    return Math.round((score / total) * 100)
  }, [personalInfo, summary, experience, education, skills, projects, certifications])

  // Import resume data
  const importResumeData = useCallback((data) => {
    if (data.personalInfo) setPersonalInfo(data.personalInfo)
    if (data.summary !== undefined) setSummary(data.summary)
    if (data.experience) setExperience(data.experience)
    if (data.education) setEducation(data.education)
    if (data.skills) setSkills(data.skills)
    if (data.projects) setProjects(data.projects)
    if (data.certifications) setCertifications(data.certifications)
    if (data.style) {
      if (data.style.template) setTemplate(data.style.template)
      if (data.style.colorTheme) setColorTheme(data.style.colorTheme)
      if (data.style.fontFamily) setFontFamily(data.style.fontFamily)
      if (data.style.layout) setLayout(data.style.layout)
    }
    setIsDirty(true)
  }, [])

  const value = {
    // Content
    personalInfo,
    summary,
    experience,
    education,
    skills,
    projects,
    certifications,

    // Style
    template,
    colorTheme,
    fontFamily,
    layout,

    // UI state
    activeSection,
    isDirty,

    // Database state
    currentResumeId,
    resumeName,
    savedResumes,
    isSaving,
    lastSaved,
    saveError,
    isLoading,

    // Raw setters (for bulk import)
    setPersonalInfo: (val) => { setPersonalInfo(val); setIsDirty(true) },
    setSummary: (val) => { setSummary(val); setIsDirty(true) },
    setExperience: (val) => { setExperience(val); setIsDirty(true) },
    setEducation: (val) => { setEducation(val); setIsDirty(true) },
    setSkills: (val) => { setSkills(val); setIsDirty(true) },
    setProjects: (val) => { setProjects(val); setIsDirty(true) },
    setCertifications: (val) => { setCertifications(val); setIsDirty(true) },

    // Content updates
    updatePersonalInfo,
    updateSummary,

    // Experience
    addExperience,
    updateExperience,
    removeExperience,
    reorderExperience,

    // Education
    addEducation,
    updateEducation,
    removeEducation,

    // Skills
    updateSkills,
    addSkill,
    removeSkill,

    // Projects
    addProject,
    updateProject,
    removeProject,

    // Certifications
    addCertification,
    updateCertification,
    removeCertification,

    // Style updates
    updateTemplate,
    updateColorTheme,
    updateFontFamily,
    updateLayout,

    // UI updates
    setActiveSection,

    // Database operations
    loadSavedResumes,
    loadResume,
    createNewResume,
    saveResume,
    setResumeName,

    // Actions
    populateFromProfile,
    resetResume,
    getResumeData,
    getFullResumeData,
    importResumeData,
    getCompletionPercentage,
  }

  return (
    <ResumeBuilderContext.Provider value={value}>
      {children}
    </ResumeBuilderContext.Provider>
  )
}

export function useResumeBuilder() {
  const context = useContext(ResumeBuilderContext)
  if (!context) {
    throw new Error('useResumeBuilder must be used within ResumeBuilderProvider')
  }
  return context
}

export default ResumeBuilderContext
