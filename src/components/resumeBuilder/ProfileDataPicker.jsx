import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useUserProfile } from '../../context/UserProfileContext'
import { useResumeBuilder } from '../../context/ResumeBuilderContext'

function ProfileDataPicker({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const { profile } = useUserProfile()
  const {
    setPersonalInfo,
    setSummary,
    setExperience,
    setEducation,
    setProjects,
    setCertifications,
  } = useResumeBuilder()

  const [activeTab, setActiveTab] = useState('experience')
  const [selectedItems, setSelectedItems] = useState({
    personalInfo: {},
    summary: false,
    experience: [],
    education: [],
    projects: [],
    certifications: [],
  })
  const [importing, setImporting] = useState(false)

  // Tabs configuration (no skills - user adds manually)
  const tabs = [
    { id: 'personalInfo', label: 'Personal Info', icon: '👤' },
    { id: 'summary', label: 'Summary', icon: '📝' },
    { id: 'experience', label: 'Experience', icon: '💼' },
    { id: 'education', label: 'Education', icon: '🎓' },
    { id: 'projects', label: 'Projects', icon: '🚀' },
    { id: 'certifications', label: 'Certifications', icon: '📜' },
  ]

  // Debug log profile data
  useEffect(() => {
    if (isOpen) {
      console.log('ProfileDataPicker - Profile data:', {
        full_name: profile.full_name,
        parsed_summary: profile.parsed_summary,
        parsed_experience: profile.parsed_experience,
        parsed_education: profile.parsed_education,
        parsed_skills: profile.parsed_skills,
        parsed_projects: profile.parsed_projects,
        parsed_certifications: profile.parsed_certifications,
        all_skills: profile.all_skills,
      })
    }
  }, [isOpen, profile])

  // Get profile data for each section (no skills - user adds manually)
  const profileData = useMemo(() => ({
    personalInfo: {
      fullName: profile.full_name || '',
      email: user?.email || profile.email || '',
      phone: profile.phone || '',
      location: profile.location || '',
      linkedin: profile.linkedin_url || '',
      portfolio: profile.portfolio_url || '',
      headline: profile.headline || '',
    },
    summary: profile.parsed_summary || '',
    experience: Array.isArray(profile.parsed_experience) ? profile.parsed_experience : [],
    education: Array.isArray(profile.parsed_education) ? profile.parsed_education : [],
    projects: Array.isArray(profile.parsed_projects) ? profile.parsed_projects : [],
    certifications: Array.isArray(profile.parsed_certifications) ? profile.parsed_certifications : [],
  }), [profile, user])

  // Toggle selection
  const togglePersonalInfoField = (field) => {
    setSelectedItems(prev => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [field]: !prev.personalInfo[field]
      }
    }))
  }

  const toggleSummary = () => {
    setSelectedItems(prev => ({
      ...prev,
      summary: !prev.summary
    }))
  }

  const toggleArrayItem = (section, index) => {
    setSelectedItems(prev => ({
      ...prev,
      [section]: prev[section].includes(index)
        ? prev[section].filter(i => i !== index)
        : [...prev[section], index]
    }))
  }

  // Select all in a section
  const selectAllInSection = (section) => {
    if (section === 'personalInfo') {
      const fields = Object.keys(profileData.personalInfo).filter(k => profileData.personalInfo[k])
      setSelectedItems(prev => ({
        ...prev,
        personalInfo: Object.fromEntries(fields.map(f => [f, true]))
      }))
    } else if (section === 'summary') {
      setSelectedItems(prev => ({ ...prev, summary: true }))
    } else {
      const indices = profileData[section].map((_, i) => i)
      setSelectedItems(prev => ({ ...prev, [section]: indices }))
    }
  }

  const clearSection = (section) => {
    if (section === 'personalInfo') {
      setSelectedItems(prev => ({ ...prev, personalInfo: {} }))
    } else if (section === 'summary') {
      setSelectedItems(prev => ({ ...prev, summary: false }))
    } else {
      setSelectedItems(prev => ({ ...prev, [section]: [] }))
    }
  }

  // Import selected items
  const handleImport = () => {
    setImporting(true)

    try {
      // Import Personal Info
      if (Object.values(selectedItems.personalInfo).some(v => v)) {
        const updates = {}
        Object.entries(selectedItems.personalInfo).forEach(([key, selected]) => {
          if (selected && profileData.personalInfo[key]) {
            updates[key] = profileData.personalInfo[key]
          }
        })
        setPersonalInfo(prev => ({ ...prev, ...updates }))
      }

      // Import Summary
      if (selectedItems.summary && profileData.summary) {
        setSummary(profileData.summary)
      }

      // Import Experience
      if (selectedItems.experience.length > 0) {
        const newExperiences = selectedItems.experience.map(index => {
          const exp = profileData.experience[index]

          // Get bullets - check multiple possible field names
          let bullets = []
          if (Array.isArray(exp.bullets) && exp.bullets.length > 0) {
            bullets = exp.bullets
          } else if (Array.isArray(exp.achievements) && exp.achievements.length > 0) {
            bullets = exp.achievements
          } else if (Array.isArray(exp.responsibilities) && exp.responsibilities.length > 0) {
            bullets = exp.responsibilities
          } else if (Array.isArray(exp.description)) {
            bullets = exp.description
          } else if (typeof exp.description === 'string' && exp.description) {
            bullets = [exp.description]
          } else {
            bullets = ['']
          }

          return {
            id: Date.now() + Math.random() + index,
            company: exp.company || '',
            title: exp.title || exp.role || exp.position || '',
            startDate: exp.startDate || exp.start_date || '',
            endDate: exp.endDate || exp.end_date || '',
            current: exp.current || exp.endDate === 'Present' || exp.end_date === 'Present' || false,
            location: exp.location || '',
            bullets: bullets,
          }
        })
        setExperience(prev => [...prev.filter(e => e.company || e.title), ...newExperiences])
      }

      // Import Education
      if (selectedItems.education.length > 0) {
        const newEducation = selectedItems.education.map(index => {
          const edu = profileData.education[index]
          return {
            id: Date.now() + Math.random() + index,
            school: edu.school || edu.institution || '',
            degree: edu.degree || '',
            field: edu.field || edu.major || edu.area || '',
            startDate: edu.startDate || edu.start_date || '',
            endDate: edu.endDate || edu.end_date || edu.year || '',
            gpa: edu.gpa || '',
          }
        })
        setEducation(prev => [...prev.filter(e => e.school || e.degree), ...newEducation])
      }

      // Import Projects
      if (selectedItems.projects.length > 0) {
        const newProjects = selectedItems.projects.map(index => {
          const proj = profileData.projects[index]
          return {
            id: Date.now() + Math.random() + index,
            name: proj.name || proj.title || '',
            description: proj.description || '',
            technologies: Array.isArray(proj.technologies) ? proj.technologies :
                          typeof proj.technologies === 'string' ? proj.technologies.split(',').map(t => t.trim()) : [],
            link: proj.link || proj.url || proj.github || '',
            bullets: Array.isArray(proj.bullets) ? proj.bullets : [''],
          }
        })
        setProjects(prev => [...prev.filter(p => p.name), ...newProjects])
      }

      // Import Certifications
      if (selectedItems.certifications.length > 0) {
        const newCerts = selectedItems.certifications.map(index => {
          const cert = profileData.certifications[index]
          return {
            id: Date.now() + Math.random() + index,
            name: cert.name || cert.title || '',
            issuer: cert.issuer || cert.organization || cert.provider || '',
            date: cert.date || cert.issue_date || cert.year || '',
            link: cert.link || cert.url || cert.credential_url || '',
          }
        })
        setCertifications(prev => [...prev.filter(c => c.name), ...newCerts])
      }

      onClose()
    } finally {
      setImporting(false)
    }
  }

  // Count selected items
  const selectedCount = useMemo(() => {
    return (
      Object.values(selectedItems.personalInfo).filter(Boolean).length +
      (selectedItems.summary ? 1 : 0) +
      selectedItems.experience.length +
      selectedItems.education.length +
      selectedItems.projects.length +
      selectedItems.certifications.length
    )
  }, [selectedItems])

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className={`w-full max-w-4xl max-h-[85vh] rounded-xl overflow-hidden shadow-2xl ${
            isDark ? 'bg-gray-900' : 'bg-white'
          }`}
        >
          {/* Header */}
          <div className={`px-6 py-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Import from Profile
                </h2>
                <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Select items from your parsed resume to add to your new resume
                </p>
              </div>
              <button
                onClick={onClose}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 mt-4 overflow-x-auto pb-1">
              {tabs.map(tab => {
                const hasData = tab.id === 'personalInfo'
                  ? Object.values(profileData.personalInfo).some(v => v)
                  : tab.id === 'summary'
                    ? !!profileData.summary
                    : profileData[tab.id]?.length > 0

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                      activeTab === tab.id
                        ? isDark
                          ? 'bg-neon-cyan/10 text-neon-cyan'
                          : 'bg-cyan-50 text-cyan-600'
                        : isDark
                          ? 'text-gray-400 hover:bg-white/5'
                          : 'text-gray-600 hover:bg-gray-100'
                    } ${!hasData ? 'opacity-50' : ''}`}
                  >
                    <span>{tab.icon}</span>
                    {tab.label}
                    {hasData && (
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        isDark ? 'bg-white/10' : 'bg-gray-200'
                      }`}>
                        {tab.id === 'personalInfo'
                          ? Object.values(profileData.personalInfo).filter(v => v).length
                          : tab.id === 'summary' ? 1
                          : profileData[tab.id]?.length || 0}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[50vh]">
            {/* Section Actions */}
            <div className="flex items-center justify-between mb-4">
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {activeTab === 'personalInfo'
                    ? `${Object.values(selectedItems.personalInfo).filter(Boolean).length} fields selected`
                    : activeTab === 'summary'
                      ? selectedItems.summary ? '1 selected' : '0 selected'
                      : `${selectedItems[activeTab]?.length || 0} of ${profileData[activeTab]?.length || 0} selected`
                }
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => selectAllInSection(activeTab)}
                  className={`text-xs px-2 py-1 rounded transition-colors ${
                    isDark
                      ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Select All
                </button>
                <button
                  onClick={() => clearSection(activeTab)}
                  className={`text-xs px-2 py-1 rounded transition-colors ${
                    isDark
                      ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Personal Info Tab */}
            {activeTab === 'personalInfo' && (
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(profileData.personalInfo).map(([key, value]) => {
                  if (!value) return null
                  const labels = {
                    fullName: 'Full Name',
                    email: 'Email',
                    phone: 'Phone',
                    location: 'Location',
                    linkedin: 'LinkedIn',
                    portfolio: 'Portfolio',
                    headline: 'Headline',
                  }
                  return (
                    <label
                      key={key}
                      className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                        selectedItems.personalInfo[key]
                          ? isDark
                            ? 'bg-neon-cyan/10 border border-neon-cyan/30'
                            : 'bg-cyan-50 border border-cyan-200'
                          : isDark
                            ? 'bg-white/5 border border-transparent hover:bg-white/10'
                            : 'bg-gray-50 border border-transparent hover:bg-gray-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedItems.personalInfo[key] || false}
                        onChange={() => togglePersonalInfoField(key)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {labels[key]}
                        </p>
                        <p className={`text-sm truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {value}
                        </p>
                      </div>
                    </label>
                  )
                })}
              </div>
            )}

            {/* Summary Tab */}
            {activeTab === 'summary' && (
              <div>
                {profileData.summary ? (
                  <label
                    className={`block p-4 rounded-lg cursor-pointer transition-colors ${
                      selectedItems.summary
                        ? isDark
                          ? 'bg-neon-cyan/10 border border-neon-cyan/30'
                          : 'bg-cyan-50 border border-cyan-200'
                        : isDark
                          ? 'bg-white/5 border border-transparent hover:bg-white/10'
                          : 'bg-gray-50 border border-transparent hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedItems.summary}
                        onChange={toggleSummary}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {profileData.summary}
                        </p>
                      </div>
                    </div>
                  </label>
                ) : (
                  <div className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    <p className="mb-2">No summary found in your profile</p>
                    <p className="text-xs">Upload a resume in Profile settings to auto-parse your data</p>
                  </div>
                )}
              </div>
            )}

            {/* Experience Tab */}
            {activeTab === 'experience' && (
              <div className="space-y-3">
                {profileData.experience.length > 0 ? (
                  profileData.experience.map((exp, index) => (
                    <label
                      key={index}
                      className={`block p-4 rounded-lg cursor-pointer transition-colors ${
                        selectedItems.experience.includes(index)
                          ? isDark
                            ? 'bg-neon-cyan/10 border border-neon-cyan/30'
                            : 'bg-cyan-50 border border-cyan-200'
                          : isDark
                            ? 'bg-white/5 border border-transparent hover:bg-white/10'
                            : 'bg-gray-50 border border-transparent hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedItems.experience.includes(index)}
                          onChange={() => toggleArrayItem('experience', index)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {exp.title || exp.position || 'Position'}
                            </h4>
                            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                              {exp.startDate || exp.start_date} - {exp.current ? 'Present' : exp.endDate || exp.end_date}
                            </span>
                          </div>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {exp.company}
                          </p>
                          {(() => {
                            // Get all bullets from various possible fields
                            const bullets = Array.isArray(exp.bullets) && exp.bullets.length > 0 ? exp.bullets :
                                          Array.isArray(exp.achievements) && exp.achievements.length > 0 ? exp.achievements :
                                          Array.isArray(exp.responsibilities) && exp.responsibilities.length > 0 ? exp.responsibilities :
                                          Array.isArray(exp.description) ? exp.description :
                                          typeof exp.description === 'string' && exp.description ? [exp.description] : []

                            return bullets.length > 0 && (
                              <ul className={`mt-2 text-sm space-y-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                {bullets.map((bullet, i) => (
                                  <li key={i} className="flex items-start gap-2">
                                    <span>•</span>
                                    <span>{bullet}</span>
                                  </li>
                                ))}
                              </ul>
                            )
                          })()}
                        </div>
                      </div>
                    </label>
                  ))
                ) : (
                  <div className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    <p className="mb-2">No experience found in your profile</p>
                    <p className="text-xs">Upload a resume in Profile settings to auto-parse your work history</p>
                  </div>
                )}
              </div>
            )}

            {/* Education Tab */}
            {activeTab === 'education' && (
              <div className="space-y-3">
                {profileData.education.length > 0 ? (
                  profileData.education.map((edu, index) => (
                    <label
                      key={index}
                      className={`block p-4 rounded-lg cursor-pointer transition-colors ${
                        selectedItems.education.includes(index)
                          ? isDark
                            ? 'bg-neon-cyan/10 border border-neon-cyan/30'
                            : 'bg-cyan-50 border border-cyan-200'
                          : isDark
                            ? 'bg-white/5 border border-transparent hover:bg-white/10'
                            : 'bg-gray-50 border border-transparent hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedItems.education.includes(index)}
                          onChange={() => toggleArrayItem('education', index)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {edu.degree} {edu.field && `in ${edu.field}`}
                          </h4>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {edu.school || edu.institution}
                          </p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            {edu.startDate || edu.start_date} - {edu.endDate || edu.end_date}
                            {edu.gpa && ` • GPA: ${edu.gpa}`}
                          </p>
                        </div>
                      </div>
                    </label>
                  ))
                ) : (
                  <p className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    No education found in your profile. Upload a resume to auto-parse
                  </p>
                )}
              </div>
            )}

            {/* Projects Tab */}
            {activeTab === 'projects' && (
              <div className="space-y-3">
                {profileData.projects.length > 0 ? (
                  profileData.projects.map((proj, index) => (
                    <label
                      key={index}
                      className={`block p-4 rounded-lg cursor-pointer transition-colors ${
                        selectedItems.projects.includes(index)
                          ? isDark
                            ? 'bg-neon-cyan/10 border border-neon-cyan/30'
                            : 'bg-cyan-50 border border-cyan-200'
                          : isDark
                            ? 'bg-white/5 border border-transparent hover:bg-white/10'
                            : 'bg-gray-50 border border-transparent hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedItems.projects.includes(index)}
                          onChange={() => toggleArrayItem('projects', index)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {proj.name || proj.title}
                          </h4>
                          <p className={`text-sm line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {proj.description}
                          </p>
                          {proj.technologies && proj.technologies.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {proj.technologies.slice(0, 5).map((tech, i) => (
                                <span
                                  key={i}
                                  className={`text-xs px-2 py-0.5 rounded ${
                                    isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-200 text-gray-600'
                                  }`}
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </label>
                  ))
                ) : (
                  <p className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    No projects found. Upload a resume or connect GitHub in Profile
                  </p>
                )}
              </div>
            )}

            {/* Certifications Tab */}
            {activeTab === 'certifications' && (
              <div className="space-y-3">
                {profileData.certifications.length > 0 ? (
                  profileData.certifications.map((cert, index) => (
                    <label
                      key={index}
                      className={`block p-4 rounded-lg cursor-pointer transition-colors ${
                        selectedItems.certifications.includes(index)
                          ? isDark
                            ? 'bg-neon-cyan/10 border border-neon-cyan/30'
                            : 'bg-cyan-50 border border-cyan-200'
                          : isDark
                            ? 'bg-white/5 border border-transparent hover:bg-white/10'
                            : 'bg-gray-50 border border-transparent hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedItems.certifications.includes(index)}
                          onChange={() => toggleArrayItem('certifications', index)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {cert.name || cert.title}
                          </h4>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {cert.issuer || cert.organization}
                          </p>
                          {(cert.date || cert.issue_date) && (
                            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                              {cert.date || cert.issue_date}
                            </p>
                          )}
                        </div>
                      </div>
                    </label>
                  ))
                ) : (
                  <p className={`text-center py-8 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    No certifications found. Upload a resume to auto-parse
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className={`px-6 py-4 border-t flex items-center justify-between ${
            isDark ? 'border-white/10 bg-gray-900/50' : 'border-gray-200 bg-gray-50'
          }`}>
            <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {selectedCount} item{selectedCount !== 1 ? 's' : ''} selected
            </span>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isDark
                    ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={selectedCount === 0 || importing}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isDark
                    ? 'bg-neon-cyan text-gray-900 hover:bg-neon-cyan/90'
                    : 'bg-cyan-500 text-white hover:bg-cyan-600'
                } disabled:opacity-50`}
              >
                {importing ? 'Importing...' : `Import ${selectedCount} Item${selectedCount !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default ProfileDataPicker
