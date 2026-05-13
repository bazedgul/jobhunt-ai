/**
 * Discovery Settings Modal
 * Configure auto-discovery settings
 */

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useMapDiscovery } from '../../context/MapDiscoveryContext'
import {
  HiOutlineX,
  HiOutlineCog,
  HiOutlineLocationMarker,
  HiOutlineCollection,
  HiOutlineFilter,
  HiOutlineCurrencyDollar,
  HiOutlineMail,
  HiOutlineClock,
  HiOutlineLightningBolt,
  HiOutlineKey,
} from 'react-icons/hi'
import toast from 'react-hot-toast'

export default function DiscoverySettings({ isOpen, onClose, isDark = false }) {
  const { settings, updateSettings, BUSINESS_CATEGORIES, getApiStatus } = useMapDiscovery()

  const [localSettings, setLocalSettings] = useState(settings)
  const [apiStatus, setApiStatus] = useState(null)

  useEffect(() => {
    setLocalSettings(settings)
    setApiStatus(getApiStatus())
  }, [settings])

  const handleSave = () => {
    updateSettings(localSettings)
    toast.success('Settings saved')
    onClose()
  }

  const updateLocal = (key, value) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }))
  }

  const toggleCategory = (categoryId) => {
    const current = localSettings.categories || []
    const newCategories = current.includes(categoryId)
      ? current.filter(c => c !== categoryId)
      : [...current, categoryId]
    updateLocal('categories', newCategories)
  }

  const toggleDay = (day) => {
    const current = localSettings.sendDays || []
    const newDays = current.includes(day)
      ? current.filter(d => d !== day)
      : [...current, day]
    updateLocal('sendDays', newDays)
  }

  if (!isOpen) return null

  return (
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
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl ${
          isDark ? 'bg-gray-800' : 'bg-white'
        } shadow-2xl`}
      >
        {/* Header */}
        <div className={`sticky top-0 z-10 flex items-center justify-between p-6 border-b ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center gap-3">
            <HiOutlineCog className={`w-6 h-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
            <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Discovery Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
          >
            <HiOutlineX className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8">
          {/* Location */}
          <SettingsSection
            icon={HiOutlineLocationMarker}
            title="Target Location"
            description="Default location for business search"
            isDark={isDark}
          >
            <input
              type="text"
              value={localSettings.locationString || ''}
              onChange={(e) => updateLocal('locationString', e.target.value)}
              placeholder="e.g., Lahore, Pakistan"
              className={`w-full px-4 py-2 rounded-lg border ${
                isDark
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            />
            <div className="mt-2">
              <label className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Search Radius: {localSettings.radiusKm || 10} km
              </label>
              <input
                type="range"
                min="1"
                max="50"
                value={localSettings.radiusKm || 10}
                onChange={(e) => updateLocal('radiusKm', parseInt(e.target.value))}
                className="w-full mt-1"
              />
            </div>
          </SettingsSection>

          {/* Categories */}
          <SettingsSection
            icon={HiOutlineCollection}
            title="Business Categories"
            description="Select categories to search for"
            isDark={isDark}
          >
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {BUSINESS_CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-sm ${
                    (localSettings.categories || []).includes(cat.id)
                      ? isDark
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-blue-100 border-blue-300 text-blue-700'
                      : isDark
                        ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </SettingsSection>

          {/* Filters */}
          <SettingsSection
            icon={HiOutlineFilter}
            title="Targeting Filters"
            description="Filter businesses by score and requirements"
            isDark={isDark}
          >
            <div className="space-y-4">
              <div>
                <label className={`block text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Minimum Opportunity Score: {localSettings.minOpportunityScore || 70}
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={localSettings.minOpportunityScore || 70}
                  onChange={(e) => updateLocal('minOpportunityScore', parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Min Rating
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.5"
                    value={localSettings.minRating || 3.5}
                    onChange={(e) => updateLocal('minRating', parseFloat(e.target.value))}
                    className={`w-full px-3 py-2 rounded-lg border ${
                      isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Min Reviews
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={localSettings.minReviews || 10}
                    onChange={(e) => updateLocal('minReviews', parseInt(e.target.value))}
                    className={`w-full px-3 py-2 rounded-lg border ${
                      isDark
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  />
                </div>
              </div>
            </div>
          </SettingsSection>

          {/* Budget */}
          <SettingsSection
            icon={HiOutlineCurrencyDollar}
            title="Budget Range"
            description="Target project value range"
            isDark={isDark}
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Min Budget ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={localSettings.minBudget || 200}
                  onChange={(e) => updateLocal('minBudget', parseInt(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                />
              </div>
              <div>
                <label className={`block text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Max Budget ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={localSettings.maxBudget || 2000}
                  onChange={(e) => updateLocal('maxBudget', parseInt(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                />
              </div>
            </div>
            <label className={`flex items-center gap-2 mt-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <input
                type="checkbox"
                checked={localSettings.autoBudget !== false}
                onChange={(e) => updateLocal('autoBudget', e.target.checked)}
                className="rounded"
              />
              <span className="text-sm">Let AI calculate budget per business</span>
            </label>
          </SettingsSection>

          {/* Outreach */}
          <SettingsSection
            icon={HiOutlineMail}
            title="Outreach Settings"
            description="Email sending limits and schedule"
            isDark={isDark}
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Daily Limit
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={localSettings.dailyLimit || 20}
                  onChange={(e) => updateLocal('dailyLimit', parseInt(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                />
              </div>
              <div>
                <label className={`block text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Hourly Limit
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={localSettings.hourlyLimit || 5}
                  onChange={(e) => updateLocal('hourlyLimit', parseInt(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                />
              </div>
            </div>

            <div className="mt-4">
              <label className={`block text-sm mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Send Days
              </label>
              <div className="flex flex-wrap gap-2">
                {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => (
                  <button
                    key={day}
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1 rounded-lg text-sm capitalize ${
                      (localSettings.sendDays || []).includes(day)
                        ? isDark
                          ? 'bg-blue-600 text-white'
                          : 'bg-blue-100 text-blue-700'
                        : isDark
                          ? 'bg-gray-700 text-gray-400'
                          : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          </SettingsSection>

          {/* AI Settings */}
          <SettingsSection
            icon={HiOutlineLightningBolt}
            title="AI Automation"
            description="Configure AI behavior"
            isDark={isDark}
          >
            <div className="space-y-3">
              <label className={`flex items-center gap-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                <input
                  type="checkbox"
                  checked={localSettings.autoGeneratePitch !== false}
                  onChange={(e) => updateLocal('autoGeneratePitch', e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">Auto-generate pitch emails</span>
              </label>
              <label className={`flex items-center gap-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                <input
                  type="checkbox"
                  checked={localSettings.autoRespond !== false}
                  onChange={(e) => updateLocal('autoRespond', e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">Auto-respond to replies</span>
              </label>
              <label className={`flex items-center gap-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                <input
                  type="checkbox"
                  checked={localSettings.autoSendCalendar !== false}
                  onChange={(e) => updateLocal('autoSendCalendar', e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">Auto-send calendar link when interested</span>
              </label>
              <label className={`flex items-center gap-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                <input
                  type="checkbox"
                  checked={localSettings.requireApproval === true}
                  onChange={(e) => updateLocal('requireApproval', e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">Require approval before sending emails</span>
              </label>
            </div>
          </SettingsSection>

          {/* API Status */}
          {apiStatus && (
            <SettingsSection
              icon={HiOutlineKey}
              title="API Status"
              description="Connected map APIs"
              isDark={isDark}
            >
              <div className="space-y-2">
                {Object.entries(apiStatus).map(([api, status]) => (
                  <div
                    key={api}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      isDark ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        status.configured ? 'bg-green-500' : 'bg-gray-400'
                      }`} />
                      <span className={`font-medium capitalize ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {api}
                      </span>
                    </div>
                    <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {status.freeLimit}
                    </span>
                  </div>
                ))}
              </div>
            </SettingsSection>
          )}
        </div>

        {/* Footer */}
        <div className={`sticky bottom-0 flex items-center justify-end gap-3 p-6 border-t ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}>
          <button
            onClick={onClose}
            className={`px-4 py-2 rounded-lg ${
              isDark
                ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className={`px-4 py-2 rounded-lg font-medium ${
              isDark
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-blue-500 hover:bg-blue-600 text-white'
            }`}
          >
            Save Settings
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Settings Section Component
function SettingsSection({ icon: Icon, title, description, children, isDark }) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <Icon className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
        <div>
          <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{description}</p>
        </div>
      </div>
      <div className={`pl-8`}>{children}</div>
    </div>
  )
}
