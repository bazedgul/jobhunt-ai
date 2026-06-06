import { useState, useCallback, useEffect, Component } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useSubscription } from '../hooks/useSubscription.jsx'
import { ResumeBuilderProvider, useResumeBuilder } from '../context/ResumeBuilderContext'
import UpgradeModal from './UpgradeModal'
import ResumeEditor from './resumeBuilder/ResumeEditor'
import ResumePreview from './resumeBuilder/ResumePreview'
import StyleControls from './resumeBuilder/StyleControls'
import ATSScoreChecker from './resumeBuilder/ATSScoreChecker'
import ProgressIndicator from './resumeBuilder/ProgressIndicator'
import ResumeManager from './resumeBuilder/ResumeManager'
import JobOptimizer from './resumeBuilder/JobOptimizer'
import ProfileDataPicker from './resumeBuilder/ProfileDataPicker'
import AIResumeGenerator from './resumeBuilder/AIResumeGenerator'
import { downloadResumePDF, downloadResumeDocx } from './resumeBuilder/export'

// Error Boundary to prevent black screen on errors
class ResumeBuilderErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Resume Builder Error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Something went wrong
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              {this.state.error?.message || 'An error occurred while loading the Resume Builder.'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null })
                window.location.reload()
              }}
              className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

function ResumeBuilderContent({ jobs }) {
  const { isDark } = useTheme()
  const { shouldShowUpgrade } = useSubscription()
  const {
    getResumeData,
    layout,
    populateFromProfile,
    resetResume,
    personalInfo,
    isSaving,
    lastSaved,
    saveError,
    isDirty,
    currentResumeId,
    loadSavedResumes,
    colorTheme,
    fontFamily,
  } = useResumeBuilder()

  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [showStylePanel, setShowStylePanel] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportType, setExportType] = useState(null)
  const [showATSChecker, setShowATSChecker] = useState(false)
  const [showResumeManager, setShowResumeManager] = useState(false)
  const [showJobOptimizer, setShowJobOptimizer] = useState(false)
  const [showProfilePicker, setShowProfilePicker] = useState(false)
  const [showAIGenerator, setShowAIGenerator] = useState(false)

  // Load saved resumes on mount
  useEffect(() => {
    loadSavedResumes()
  }, [])

  // Format last saved time
  const formatLastSaved = (date) => {
    if (!date) return null
    const now = new Date()
    const saved = new Date(date)
    const diffMs = now - saved
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return 'Just now'
    if (diffMins === 1) return '1 min ago'
    if (diffMins < 60) return `${diffMins} mins ago`

    const diffHours = Math.floor(diffMins / 60)
    if (diffHours === 1) return '1 hour ago'
    if (diffHours < 24) return `${diffHours} hours ago`

    return saved.toLocaleDateString()
  }

  // Export handlers
  const handleExportPDF = async () => {
    if (!personalInfo.fullName) {
      alert('Please add your name before exporting')
      return
    }
    setIsExporting(true)
    setExportType('pdf')
    try {
      const data = getResumeData()
      console.log('Exporting PDF with data:', { ...data, colorTheme, fontFamily })
      await downloadResumePDF({
        ...data,
        colorTheme,
        fontFamily,
      }, layout)
      console.log('PDF export complete')
    } catch (error) {
      console.error('PDF export error:', error)
      alert('Failed to export PDF: ' + error.message)
    }
    setIsExporting(false)
    setExportType(null)
  }

  const handleExportDocx = async () => {
    if (!personalInfo.fullName) {
      alert('Please add your name before exporting')
      return
    }
    setIsExporting(true)
    setExportType('docx')
    try {
      const data = getResumeData()
      console.log('Exporting DOCX with data:', { ...data, colorTheme, fontFamily })
      await downloadResumeDocx({
        ...data,
        colorTheme,
        fontFamily,
      }, layout)
      console.log('DOCX export complete')
    } catch (error) {
      console.error('DOCX export error:', error)
      alert('Failed to export DOCX: ' + error.message)
    }
    setIsExporting(false)
    setExportType(null)
  }

  const handleShowUpgrade = useCallback(() => {
    setShowUpgradeModal(true)
  }, [])

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className={`flex-shrink-0 px-6 py-4 border-b ${
        isDark ? 'bg-gray-900/50 border-white/5' : 'bg-white border-gray-200'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <h1 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Resume Builder
              </h1>
              <div className="flex items-center gap-2">
                <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  Create a professional resume with live preview
                </p>
                {/* Save Status Indicator */}
                {currentResumeId && (
                  <span className={`text-xs flex items-center gap-1 ${
                    isDark ? 'text-gray-500' : 'text-gray-400'
                  }`}>
                    {isSaving ? (
                      <>
                        <div className="w-2 h-2 border border-current border-t-transparent rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : saveError ? (
                      <span className="text-red-500">Save failed</span>
                    ) : lastSaved ? (
                      <>
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                        {formatLastSaved(lastSaved)}
                      </>
                    ) : isDirty ? (
                      <span className={isDark ? 'text-neon-orange' : 'text-orange-500'}>Unsaved changes</span>
                    ) : null}
                  </span>
                )}
              </div>
            </div>

            {/* Progress Indicator (compact) */}
            <div className={`hidden lg:block pl-4 border-l ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
              <ProgressIndicator compact />
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Primary Actions Group */}
            <div className="flex items-center gap-1">
              {/* Import from Profile */}
              <button
                onClick={() => setShowProfilePicker(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20'
                    : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
                }`}
                title="Import from your parsed resume/profile"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <span className="hidden md:inline">Import</span>
              </button>

              {/* AI Resume Generator */}
              <button
                onClick={() => setShowAIGenerator(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-gradient-to-r from-neon-purple/20 to-neon-cyan/20 text-neon-purple hover:from-neon-purple/30 hover:to-neon-cyan/30'
                    : 'bg-gradient-to-r from-purple-50 to-cyan-50 text-purple-600 hover:from-purple-100 hover:to-cyan-100'
                }`}
                title="Generate job-matched resume with AI"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                  <path d="M2 17l10 5 10-5"/>
                  <path d="M2 12l10 5 10-5"/>
                </svg>
                <span className="hidden md:inline">AI Generate</span>
              </button>
            </div>

            {/* Separator */}
            <div className={`w-px h-6 mx-1 ${isDark ? 'bg-white/10' : 'bg-gray-300'}`} />

            {/* Management Group */}
            <div className="flex items-center gap-1">
              {/* Resume Manager */}
              <button
                onClick={() => setShowResumeManager(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                title="Manage saved resumes"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
                <span className="hidden lg:inline">Resumes</span>
              </button>

              {/* Job Optimizer */}
              <button
                onClick={() => setShowJobOptimizer(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-neon-purple/10 text-neon-purple hover:bg-neon-purple/20'
                    : 'bg-purple-50 text-purple-600 hover:bg-purple-100'
                }`}
                title="Optimize resume for a job"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                </svg>
                <span className="hidden lg:inline">Optimize</span>
              </button>

              {/* ATS Score Checker */}
              <button
                onClick={() => setShowATSChecker(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-neon-orange/10 text-neon-orange hover:bg-neon-orange/20'
                    : 'bg-orange-50 text-orange-600 hover:bg-orange-100'
                }`}
                title="Check ATS compatibility score"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <span className="hidden lg:inline">ATS</span>
              </button>
            </div>

            {/* Separator */}
            <div className={`w-px h-6 mx-1 ${isDark ? 'bg-white/10' : 'bg-gray-300'}`} />

            {/* Settings Group */}
            <div className="flex items-center gap-1">
              {/* Style Toggle */}
              <button
                onClick={() => setShowStylePanel(!showStylePanel)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  showStylePanel
                    ? isDark
                      ? 'bg-neon-cyan/10 text-neon-cyan'
                      : 'bg-cyan-50 text-cyan-600'
                    : isDark
                      ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                title="Style settings"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3"/>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                </svg>
                <span className="hidden lg:inline">Style</span>
              </button>

              {/* Re-populate from profile */}
              <button
                onClick={populateFromProfile}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-white/5 text-gray-400 hover:bg-white/10'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                title="Re-populate from your profile"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                </svg>
                <span className="hidden lg:inline">Refresh</span>
              </button>
            </div>

            {/* Separator */}
            <div className={`w-px h-6 mx-1 ${isDark ? 'bg-white/10' : 'bg-gray-300'}`} />

            {/* Export Dropdown */}
            <div className="relative group">
              <button
                disabled={isExporting || !personalInfo.fullName}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-neon-green/10 text-neon-green hover:bg-neon-green/20'
                    : 'bg-green-50 text-green-600 hover:bg-green-100'
                } disabled:opacity-50`}
              >
                {isExporting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="7 10 12 15 17 10"/>
                      <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Download
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </>
                )}
              </button>

              {/* Dropdown Menu */}
              <div className={`absolute right-0 mt-1 w-48 py-1 rounded-lg shadow-xl border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 ${
                isDark
                  ? 'bg-gray-900 border-white/10'
                  : 'bg-white border-gray-200'
              }`}>
                <button
                  onClick={handleExportPDF}
                  disabled={isExporting || !personalInfo.fullName}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                    isDark
                      ? 'text-gray-300 hover:bg-white/5'
                      : 'text-gray-700 hover:bg-gray-50'
                  } disabled:opacity-50`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-500">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                  </svg>
                  Download PDF
                  {exportType === 'pdf' && (
                    <div className="ml-auto w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  )}
                </button>
                <button
                  onClick={handleExportDocx}
                  disabled={isExporting || !personalInfo.fullName}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                    isDark
                      ? 'text-gray-300 hover:bg-white/5'
                      : 'text-gray-700 hover:bg-gray-50'
                  } disabled:opacity-50`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-500">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                  </svg>
                  Download DOCX
                  {exportType === 'docx' && (
                    <div className="ml-auto w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Editor Panel */}
        <div className={`w-[400px] flex-shrink-0 border-r overflow-hidden flex flex-col ${
          isDark ? 'bg-gray-900/30 border-white/5' : 'bg-gray-50 border-gray-200'
        }`}>
          {/* Style Controls (collapsible) */}
          <AnimatePresence>
            {showStylePanel && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`border-b overflow-hidden ${isDark ? 'border-white/5' : 'border-gray-200'}`}
              >
                <div className="p-4">
                  <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Style Settings
                  </h3>
                  <StyleControls />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Section Editor */}
          <div className="flex-1 overflow-hidden">
            <ResumeEditor onShowUpgrade={handleShowUpgrade} />
          </div>
        </div>

        {/* Preview Panel */}
        <div className={`flex-1 overflow-hidden ${
          isDark ? 'bg-gray-800/50' : 'bg-gray-100'
        }`}>
          <ResumePreview />
        </div>
      </div>

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        feature="aiAnalysis"
      />

      {/* ATS Score Checker Modal */}
      <ATSScoreChecker
        isOpen={showATSChecker}
        onClose={() => setShowATSChecker(false)}
      />

      {/* Resume Manager Modal */}
      <ResumeManager
        isOpen={showResumeManager}
        onClose={() => setShowResumeManager(false)}
      />

      {/* Job Optimizer Modal */}
      <JobOptimizer
        isOpen={showJobOptimizer}
        onClose={() => setShowJobOptimizer(false)}
        jobs={jobs}
      />

      {/* Profile Data Picker Modal */}
      <ProfileDataPicker
        isOpen={showProfilePicker}
        onClose={() => setShowProfilePicker(false)}
      />

      {/* AI Resume Generator Modal */}
      <AIResumeGenerator
        isOpen={showAIGenerator}
        onClose={() => setShowAIGenerator(false)}
        jobs={jobs}
      />
    </div>
  )
}

// Main wrapper component with provider and error boundary
function ResumeBuilderPage({ jobs = [] }) {
  return (
    <ResumeBuilderErrorBoundary>
      <ResumeBuilderProvider>
        <ResumeBuilderContent jobs={jobs} />
      </ResumeBuilderProvider>
    </ResumeBuilderErrorBoundary>
  )
}

export default ResumeBuilderPage
