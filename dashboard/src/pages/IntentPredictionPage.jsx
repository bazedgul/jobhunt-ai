/**
 * Intent Prediction Page
 * Main dashboard for Client Intent Prediction feature
 * ADMIN ONLY - Freelancing Section
 */

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import {
  useIntentPrediction,
  SCORE_CATEGORIES,
} from '../context/IntentPredictionContext'
import {
  ICPSetupModal,
  AddCompanyModal,
  CompanyCard,
  CompanyDetailModal,
  DiscoveriesPanel,
  WhatsAppSettingsModal,
} from '../components/intentPrediction'

const Icons = {
  target: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  fire: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2c.5 5-2 8-5 10 1 3 3.5 5 6 5s5-2 6-5c-3-2-5.5-5-5-10z"/>
    </svg>
  ),
  trendUp: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  sparkles: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/>
    </svg>
  ),
  thermometer: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/>
    </svg>
  ),
  snowflake: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="2" x2="12" y2="22"/><path d="M20 12l-8 8-8-8"/>
      <path d="M4 12l8-8 8 8"/>
    </svg>
  ),
  plus: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  whatsapp: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  ),
  list: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
}

function IntentPredictionPage({ setActiveTab }) {
  const { isDark } = useTheme()
  const { isSuperAdmin } = useAuth()

  const {
    stats,
    companies,
    discoveries,
    isLoading,
    isRefreshing,
    isIcpConfigured,
    getHotLeads,
    getRisingCompanies,
    refreshData,
  } = useIntentPrediction()

  // Modals
  const [showICPSetup, setShowICPSetup] = useState(false)
  const [showAddCompany, setShowAddCompany] = useState(false)
  const [showWhatsAppSettings, setShowWhatsAppSettings] = useState(false)
  const [selectedCompany, setSelectedCompany] = useState(null)

  // Redirect non-admin users
  useEffect(() => {
    if (!isSuperAdmin && setActiveTab) {
      setActiveTab('dashboard')
    }
  }, [isSuperAdmin, setActiveTab])

  // Show ICP setup if not configured
  useEffect(() => {
    if (!isLoading && !isIcpConfigured) {
      setShowICPSetup(true)
    }
  }, [isLoading, isIcpConfigured])

  const hotLeads = getHotLeads()
  const risingCompanies = getRisingCompanies()
  const newDiscoveries = discoveries.filter(d => d.status === 'new')

  if (isLoading) {
    return (
      <>
        <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
          <div className="max-w-7xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
              <div className="grid grid-cols-5 gap-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-xl" />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
                <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
              </div>
            </div>
          </div>
        </div>
        {/* Modals - always render to preserve form state */}
        <AddCompanyModal isOpen={showAddCompany} onClose={() => setShowAddCompany(false)} />
        <ICPSetupModal isOpen={showICPSetup} onClose={() => setShowICPSetup(false)} />
      </>
    )
  }

  return (
    <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
              {Icons.target}
            </div>
            <div>
              <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Client Intent Prediction
              </h1>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                AI-powered lead prediction based on buying signals
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={refreshData}
              disabled={isRefreshing}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'} ${isRefreshing ? 'opacity-50' : ''}`}
              title="Refresh data"
            >
              <span className={isRefreshing ? 'animate-spin inline-block' : ''}>
                {Icons.refresh}
              </span>
            </button>
            <button
              onClick={() => setShowWhatsAppSettings(true)}
              className={`p-2 rounded-lg transition-colors text-green-500 ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
              title="WhatsApp Settings"
            >
              {Icons.whatsapp}
            </button>
            <button
              onClick={() => setShowICPSetup(true)}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
              title="ICP Settings"
            >
              {Icons.settings}
            </button>
            <button
              onClick={() => setActiveTab('intentWatchlist')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              {Icons.list}
              Watchlist
            </button>
            <button
              onClick={() => setShowAddCompany(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium bg-indigo-500 text-white hover:bg-indigo-600 transition-colors"
            >
              {Icons.plus}
              Add Company
            </button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`
              p-4 rounded-xl
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-red-500">{Icons.fire}</span>
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Hot Leads</span>
            </div>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.hot}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className={`
              p-4 rounded-xl
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-yellow-500">{Icons.thermometer}</span>
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Warm</span>
            </div>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.warm}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className={`
              p-4 rounded-xl
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-blue-500">{Icons.snowflake}</span>
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Cold</span>
            </div>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.cold}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className={`
              p-4 rounded-xl
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-green-500">{Icons.trendUp}</span>
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Rising</span>
            </div>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.rising}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className={`
              p-4 rounded-xl
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-purple-500">{Icons.sparkles}</span>
              <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Discoveries</span>
            </div>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.newDiscoveries}</p>
          </motion.div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Hot Leads Section */}
          <div className="lg:col-span-2">
            <div className={`
              rounded-xl overflow-hidden
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}>
              <div className={`
                flex items-center justify-between p-4 border-b
                ${isDark ? 'border-gray-700' : 'border-gray-200'}
              `}>
                <div className="flex items-center gap-2">
                  <span className="text-red-500">{Icons.fire}</span>
                  <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Hot Leads - Action Required
                  </h2>
                  <span className={`
                    px-2 py-0.5 text-xs font-medium rounded-full
                    ${isDark ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-700'}
                  `}>
                    Score 70+
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('intentWatchlist')}
                  className={`text-sm ${isDark ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'}`}
                >
                  View All
                </button>
              </div>

              <div className="p-4 space-y-3 max-h-[400px] overflow-y-auto">
                {hotLeads.length > 0 ? (
                  hotLeads.slice(0, 5).map(company => (
                    <CompanyCard
                      key={company.id}
                      company={company}
                      onClick={() => setSelectedCompany(company)}
                    />
                  ))
                ) : (
                  <div className={`text-center py-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    <span className="text-4xl">🎯</span>
                    <p className="mt-2">No hot leads yet</p>
                    <p className="text-sm mt-1">Add companies to your watchlist to track intent signals</p>
                  </div>
                )}
              </div>
            </div>

            {/* Rising Companies */}
            <div className={`
              rounded-xl overflow-hidden mt-6
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}>
              <div className={`
                flex items-center justify-between p-4 border-b
                ${isDark ? 'border-gray-700' : 'border-gray-200'}
              `}>
                <div className="flex items-center gap-2">
                  <span className="text-green-500">{Icons.trendUp}</span>
                  <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Rising Intent
                  </h2>
                  <span className={`
                    px-2 py-0.5 text-xs font-medium rounded-full
                    ${isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'}
                  `}>
                    This Week
                  </span>
                </div>
              </div>

              <div className="p-4">
                {risingCompanies.length > 0 ? (
                  <div className="space-y-2">
                    {risingCompanies.slice(0, 5).map(company => (
                      <CompanyCard
                        key={company.id}
                        company={company}
                        compact
                        onClick={() => setSelectedCompany(company)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className={`text-center py-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    <p>No rising companies this week</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Discoveries */}
          <div className="space-y-6">
            <DiscoveriesPanel />

            {/* Quick Actions */}
            <div className={`
              p-4 rounded-xl
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}>
              <h3 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Quick Actions
              </h3>
              <div className="space-y-2">
                <button
                  onClick={() => setShowAddCompany(true)}
                  className={`
                    w-full flex items-center gap-2 p-3 rounded-lg text-left transition-colors
                    ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}
                  `}
                >
                  {Icons.plus}
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>Add Company Manually</span>
                </button>
                <button
                  onClick={() => setShowICPSetup(true)}
                  className={`
                    w-full flex items-center gap-2 p-3 rounded-lg text-left transition-colors
                    ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}
                  `}
                >
                  {Icons.target}
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>Configure ICP</span>
                </button>
                <button
                  onClick={() => setShowWhatsAppSettings(true)}
                  className={`
                    w-full flex items-center gap-2 p-3 rounded-lg text-left transition-colors
                    ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}
                  `}
                >
                  <span className="text-green-500">{Icons.whatsapp}</span>
                  <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>WhatsApp Alerts</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ICPSetupModal isOpen={showICPSetup} onClose={() => setShowICPSetup(false)} />
      <AddCompanyModal isOpen={showAddCompany} onClose={() => setShowAddCompany(false)} />
      <WhatsAppSettingsModal isOpen={showWhatsAppSettings} onClose={() => setShowWhatsAppSettings(false)} />
      <CompanyDetailModal
        isOpen={!!selectedCompany}
        onClose={() => setSelectedCompany(null)}
        company={selectedCompany}
      />
    </div>
  )
}

export default IntentPredictionPage
