/**
 * ICP Setup Modal
 * Configure Ideal Client Profile for auto-discovery
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import {
  useIntentPrediction,
  TECHNOLOGIES,
  INDUSTRIES,
  COMPANY_SIZES,
  PROJECT_TYPES,
} from '../../context/IntentPredictionContext'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  target: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  code: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
    </svg>
  ),
  building: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
    </svg>
  ),
  users: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  globe: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  briefcase: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  ban: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
    </svg>
  ),
}

// Common locations for targeting
const LOCATIONS = [
  'USA', 'UK', 'Canada', 'Germany', 'France', 'Netherlands', 'Australia',
  'Singapore', 'UAE', 'Pakistan', 'India', 'Remote Only', 'Europe', 'Asia',
]

// Blacklist industries
const BLACKLIST_INDUSTRIES = [
  'Gambling', 'Adult Content', 'Cryptocurrency Scams', 'MLM', 'Tobacco',
  'Weapons', 'Payday Loans', 'Illegal Activities',
]

function ICPSetupModal({ isOpen, onClose }) {
  const { isDark } = useTheme()
  const { icpConfig, saveIcpConfig } = useIntentPrediction()

  const [formData, setFormData] = useState({
    technologies: [],
    industries: [],
    company_sizes: [],
    locations: [],
    budget_min: 2000,
    budget_max: 50000,
    budget_currency: 'USD',
    project_types: [],
    blacklist_industries: [],
    blacklist_keywords: '',
    auto_discovery_enabled: true,
    discovery_frequency: 'daily',
    max_discoveries_per_day: 20,
  })

  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const totalSteps = 5

  // Load existing config
  useEffect(() => {
    if (icpConfig) {
      setFormData({
        technologies: icpConfig.technologies || [],
        industries: icpConfig.industries || [],
        company_sizes: icpConfig.company_sizes || [],
        locations: icpConfig.locations || [],
        budget_min: icpConfig.budget_min || 2000,
        budget_max: icpConfig.budget_max || 50000,
        budget_currency: icpConfig.budget_currency || 'USD',
        project_types: icpConfig.project_types || [],
        blacklist_industries: icpConfig.blacklist_industries || [],
        blacklist_keywords: (icpConfig.blacklist_keywords || []).join(', '),
        auto_discovery_enabled: icpConfig.auto_discovery_enabled ?? true,
        discovery_frequency: icpConfig.discovery_frequency || 'daily',
        max_discoveries_per_day: icpConfig.max_discoveries_per_day || 20,
      })
    }
  }, [icpConfig])

  const toggleArrayItem = (field, item) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].includes(item)
        ? prev[field].filter(i => i !== item)
        : [...prev[field], item]
    }))
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)

    const configData = {
      ...formData,
      blacklist_keywords: formData.blacklist_keywords
        ? formData.blacklist_keywords.split(',').map(k => k.trim()).filter(Boolean)
        : [],
    }

    const { error } = await saveIcpConfig(configData)

    if (!error) {
      onClose()
    }

    setIsSubmitting(false)
  }

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1)
    } else {
      handleSubmit()
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1)
    }
  }

  // Chip component for multi-select
  const Chip = ({ label, selected, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className={`
        px-3 py-1.5 rounded-full text-sm font-medium transition-all
        ${selected
          ? isDark
            ? 'bg-indigo-600 text-white'
            : 'bg-indigo-500 text-white'
          : isDark
            ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
        }
      `}
    >
      {selected && <span className="mr-1">{Icons.check}</span>}
      {label}
    </button>
  )

  // Step indicator
  const StepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-6">
      {[...Array(totalSteps)].map((_, index) => (
        <div
          key={index}
          className={`
            w-2.5 h-2.5 rounded-full transition-all
            ${index + 1 === currentStep
              ? 'w-8 bg-indigo-500'
              : index + 1 < currentStep
                ? 'bg-green-500'
                : isDark ? 'bg-gray-600' : 'bg-gray-300'
            }
          `}
        />
      ))}
    </div>
  )

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-600'}`}>
                {Icons.code}
              </div>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Technologies You Work With
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Select technologies you can offer to clients
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto p-2">
              {TECHNOLOGIES.map(tech => (
                <Chip
                  key={tech}
                  label={tech}
                  selected={formData.technologies.includes(tech)}
                  onClick={() => toggleArrayItem('technologies', tech)}
                />
              ))}
            </div>

            <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Selected: {formData.technologies.length} technologies
            </p>
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                {Icons.building}
              </div>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Preferred Industries
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Which industries do you want to work with?
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2">
              {INDUSTRIES.map(industry => (
                <Chip
                  key={industry}
                  label={industry}
                  selected={formData.industries.includes(industry)}
                  onClick={() => toggleArrayItem('industries', industry)}
                />
              ))}
            </div>

            <div className="mt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-lg ${isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'}`}>
                  {Icons.users}
                </div>
                <div>
                  <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Company Size
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {COMPANY_SIZES.map(size => (
                  <Chip
                    key={size.id}
                    label={size.label}
                    selected={formData.company_sizes.includes(size.id)}
                    onClick={() => toggleArrayItem('company_sizes', size.id)}
                  />
                ))}
              </div>
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${isDark ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-100 text-cyan-600'}`}>
                {Icons.globe}
              </div>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Geographic Preferences
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Where do you want to find clients?
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {LOCATIONS.map(location => (
                <Chip
                  key={location}
                  label={location}
                  selected={formData.locations.includes(location)}
                  onClick={() => toggleArrayItem('locations', location)}
                />
              ))}
            </div>

            <div className="mt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-lg ${isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'}`}>
                  {Icons.dollar}
                </div>
                <div>
                  <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Budget Range
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Minimum Budget
                  </label>
                  <input
                    type="number"
                    value={formData.budget_min}
                    onChange={(e) => setFormData(prev => ({ ...prev, budget_min: parseInt(e.target.value) || 0 }))}
                    className={`
                      w-full px-3 py-2 rounded-lg border transition-colors
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-indigo-500
                    `}
                    placeholder="2000"
                  />
                </div>
                <div>
                  <label className={`block text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Maximum Budget
                  </label>
                  <input
                    type="number"
                    value={formData.budget_max}
                    onChange={(e) => setFormData(prev => ({ ...prev, budget_max: parseInt(e.target.value) || 0 }))}
                    className={`
                      w-full px-3 py-2 rounded-lg border transition-colors
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-indigo-500
                    `}
                    placeholder="50000"
                  />
                </div>
              </div>
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${isDark ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-600'}`}>
                {Icons.briefcase}
              </div>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Project Types
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  What types of projects do you handle?
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {PROJECT_TYPES.map(type => (
                <Chip
                  key={type.id}
                  label={type.label}
                  selected={formData.project_types.includes(type.id)}
                  onClick={() => toggleArrayItem('project_types', type.id)}
                />
              ))}
            </div>

            <div className="mt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-lg ${isDark ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-600'}`}>
                  {Icons.ban}
                </div>
                <div>
                  <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Blacklist Industries
                  </h3>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Industries to exclude from discovery
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {BLACKLIST_INDUSTRIES.map(industry => (
                  <Chip
                    key={industry}
                    label={industry}
                    selected={formData.blacklist_industries.includes(industry)}
                    onClick={() => toggleArrayItem('blacklist_industries', industry)}
                  />
                ))}
              </div>
            </div>
          </div>
        )

      case 5:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                {Icons.target}
              </div>
              <div>
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Discovery Settings
                </h3>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Configure auto-discovery behavior
                </p>
              </div>
            </div>

            <div className={`p-4 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.auto_discovery_enabled}
                  onChange={(e) => setFormData(prev => ({ ...prev, auto_discovery_enabled: e.target.checked }))}
                  className="w-5 h-5 rounded text-indigo-500 focus:ring-indigo-500"
                />
                <div>
                  <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Enable Auto-Discovery
                  </span>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Automatically find companies matching your ICP
                  </p>
                </div>
              </label>
            </div>

            {formData.auto_discovery_enabled && (
              <>
                <div>
                  <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Discovery Frequency
                  </label>
                  <select
                    value={formData.discovery_frequency}
                    onChange={(e) => setFormData(prev => ({ ...prev, discovery_frequency: e.target.value }))}
                    className={`
                      w-full px-3 py-2 rounded-lg border transition-colors
                      ${isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                      }
                      focus:outline-none focus:ring-2 focus:ring-indigo-500
                    `}
                  >
                    <option value="realtime">Real-time</option>
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Max Discoveries Per Day: {formData.max_discoveries_per_day}
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={formData.max_discoveries_per_day}
                    onChange={(e) => setFormData(prev => ({ ...prev, max_discoveries_per_day: parseInt(e.target.value) }))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs mt-1">
                    <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>5</span>
                    <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>50</span>
                  </div>
                </div>
              </>
            )}

            {/* Summary */}
            <div className={`mt-6 p-4 rounded-lg border ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-white'}`}>
              <h4 className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                ICP Summary
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Technologies:</span>
                  <span className={isDark ? 'text-gray-200' : 'text-gray-700'}>{formData.technologies.length} selected</span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Industries:</span>
                  <span className={isDark ? 'text-gray-200' : 'text-gray-700'}>{formData.industries.length} selected</span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Locations:</span>
                  <span className={isDark ? 'text-gray-200' : 'text-gray-700'}>{formData.locations.length} selected</span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Budget:</span>
                  <span className={isDark ? 'text-gray-200' : 'text-gray-700'}>
                    ${formData.budget_min.toLocaleString()} - ${formData.budget_max.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Project Types:</span>
                  <span className={isDark ? 'text-gray-200' : 'text-gray-700'}>{formData.project_types.length} selected</span>
                </div>
              </div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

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
                w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl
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
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                    {Icons.target}
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Configure Ideal Client Profile
                    </h2>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Step {currentStep} of {totalSteps}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
                >
                  {Icons.x}
                </button>
              </div>

              {/* Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
                <StepIndicator />
                {renderStep()}
              </div>

              {/* Footer */}
              <div className={`
                flex items-center justify-between p-4 border-t
                ${isDark ? 'border-gray-700' : 'border-gray-200'}
              `}>
                <button
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className={`
                    px-4 py-2 rounded-lg font-medium transition-colors
                    ${currentStep === 1
                      ? isDark ? 'text-gray-600 cursor-not-allowed' : 'text-gray-300 cursor-not-allowed'
                      : isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'
                    }
                  `}
                >
                  Back
                </button>

                <button
                  onClick={nextStep}
                  disabled={isSubmitting}
                  className={`
                    px-6 py-2 rounded-lg font-medium transition-colors
                    bg-indigo-500 text-white hover:bg-indigo-600
                    disabled:opacity-50 disabled:cursor-not-allowed
                  `}
                >
                  {isSubmitting
                    ? 'Saving...'
                    : currentStep === totalSteps
                      ? 'Save Configuration'
                      : 'Next'
                  }
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export default ICPSetupModal
