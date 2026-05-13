/**
 * Freelancing Clients Page
 * Main page for managing clients - list view with filters
 */

import { useState, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useFreelancing, PIPELINE_STAGES, INDUSTRIES, LEAD_SOURCES } from '../context/FreelancingContext'
import AddClientModal from '../components/freelancing/AddClientModal'
import ClientDetailModal from '../components/freelancing/ClientDetailModal'
import ClientAnalysisModal from '../components/freelancing/ClientAnalysisModal'
import SenderProfileSettings from '../components/freelancing/SenderProfileSettings'
import AutomationPanel from '../components/freelancing/AutomationPanel'
import AnalyticsDashboard from '../components/freelancing/AnalyticsDashboard'
import EmailTemplatesModal from '../components/freelancing/EmailTemplatesModal'
import NotificationsPanel from '../components/freelancing/NotificationsPanel'

const ITEMS_PER_PAGE = 10

const Icons = {
  plus: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
  ),
  filter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  building: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
    </svg>
  ),
  user: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  phone: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  globe: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  dollar: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  eye: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  linkedin: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  map: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  chevronLeft: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  upload: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  download: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  brain: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/>
      <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>
    </svg>
  ),
  settings: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  zap: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  panelRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="15" y1="3" x2="15" y2="21"/>
    </svg>
  ),
  chart: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  template: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>
    </svg>
  ),
  checkSquare: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  ),
  square: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
    </svg>
  ),
  send: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
}

const statusColors = {
  lead: 'bg-gray-500',
  contacted: 'bg-blue-500',
  replied: 'bg-cyan-500',
  meeting: 'bg-purple-500',
  proposal: 'bg-orange-500',
  won: 'bg-green-500',
  lost: 'bg-red-500',
}

const sourceIcons = {
  linkedin: Icons.linkedin,
  google_maps: Icons.map,
  referral: Icons.user,
  website: Icons.globe,
  cold_outreach: Icons.mail,
  manual: Icons.building,
}

function FreelancingClientsPage() {
  const { isDark } = useTheme()
  const {
    clients,
    stats,
    isLoading,
    filters,
    setFilters,
    getFilteredClients,
    deleteClient,
    exportClientsCSV,
    importClientsCSV,
    bulkUpdateStatus,
  } = useFreelancing()

  const fileInputRef = useRef(null)

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (file) {
      await importClientsCSV(file)
      e.target.value = '' // Reset input
    }
  }

  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedClient, setSelectedClient] = useState(null)
  const [analysisClient, setAnalysisClient] = useState(null)
  const [showFilters, setShowFilters] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [showProfileSettings, setShowProfileSettings] = useState(false)
  const [showAutomationPanel, setShowAutomationPanel] = useState(true)
  const [activeView, setActiveView] = useState('clients') // 'clients' | 'analytics'
  const [showTemplatesModal, setShowTemplatesModal] = useState(false)
  const [selectedClients, setSelectedClients] = useState([]) // For bulk operations
  const [bulkMode, setBulkMode] = useState(false)

  const filteredClients = getFilteredClients()

  // Pagination logic
  const totalPages = Math.ceil(filteredClients.length / ITEMS_PER_PAGE)
  const paginatedClients = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredClients.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredClients, currentPage])

  // Reset page when filters change
  const handleFilterChange = (newFilters) => {
    setCurrentPage(1)
    setFilters(newFilters)
  }

  const handleSearch = (e) => {
    setCurrentPage(1)
    setFilters(prev => ({ ...prev, search: e.target.value }))
  }

  const handleDelete = async (clientId, e) => {
    e.stopPropagation()
    if (window.confirm('Are you sure you want to delete this client?')) {
      await deleteClient(clientId)
    }
  }

  // Bulk operations
  const toggleClientSelection = (clientId, e) => {
    e.stopPropagation()
    setSelectedClients(prev =>
      prev.includes(clientId)
        ? prev.filter(id => id !== clientId)
        : [...prev, clientId]
    )
  }

  const selectAllOnPage = () => {
    const pageClientIds = paginatedClients.map(c => c.id)
    const allSelected = pageClientIds.every(id => selectedClients.includes(id))
    if (allSelected) {
      setSelectedClients(prev => prev.filter(id => !pageClientIds.includes(id)))
    } else {
      setSelectedClients(prev => [...new Set([...prev, ...pageClientIds])])
    }
  }

  const handleBulkDelete = async () => {
    if (selectedClients.length === 0) return
    if (window.confirm(`Delete ${selectedClients.length} selected clients?`)) {
      for (const clientId of selectedClients) {
        await deleteClient(clientId)
      }
      setSelectedClients([])
      setBulkMode(false)
    }
  }

  const handleBulkStatusUpdate = async (newStatus) => {
    if (selectedClients.length === 0) return
    await bulkUpdateStatus(selectedClients, newStatus)
    setSelectedClients([])
    setBulkMode(false)
  }

  const exitBulkMode = () => {
    setBulkMode(false)
    setSelectedClients([])
  }

  return (
    <div className="flex gap-6">
      {/* Main Content */}
      <div className={`flex-1 space-y-6 ${showAutomationPanel ? 'lg:mr-80' : ''}`}>
        {/* Loading Overlay */}
        {isLoading && (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!isLoading && (
          <>
            {/* View Toggle & Notifications */}
            <div className="flex items-center justify-between">
              <div className={`inline-flex rounded-xl p-1 ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
                <button
                  onClick={() => setActiveView('clients')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeView === 'clients'
                      ? 'bg-cyan-500 text-white'
                      : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Clients
                </button>
                <button
                  onClick={() => setActiveView('analytics')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
                    activeView === 'analytics'
                      ? 'bg-cyan-500 text-white'
                      : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {Icons.chart}
                  Analytics
                </button>
              </div>
              <NotificationsPanel />
            </div>

            {activeView === 'analytics' ? (
              <AnalyticsDashboard />
            ) : (
            <>
            {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {PIPELINE_STAGES.map(stage => (
          <div
            key={stage.id}
            className={`p-4 rounded-xl border transition-colors cursor-pointer ${
              filters.status === stage.id
                ? 'border-neon-cyan bg-neon-cyan/10'
                : isDark
                  ? 'border-white/10 bg-white/5 hover:bg-white/10'
                  : 'border-black/10 bg-white hover:bg-gray-50'
            }`}
            onClick={() => {
              setCurrentPage(1)
              setFilters(prev => ({
                ...prev,
                status: prev.status === stage.id ? 'all' : stage.id
              }))
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span className={`w-2 h-2 rounded-full ${statusColors[stage.id]}`} />
              <span className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {stats[stage.id] || 0}
              </span>
            </div>
            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {stage.label}
            </p>
          </div>
        ))}
      </div>

      {/* Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="flex-1 relative">
          <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {Icons.search}
          </span>
          <input
            type="text"
            placeholder="Search clients..."
            value={filters.search}
            onChange={handleSearch}
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border transition-colors ${
              isDark
                ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-neon-cyan'
                : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-cyan-500'
            } outline-none`}
          />
        </div>

        {/* Filter Button */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 transition-colors ${
            showFilters
              ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
              : isDark
                ? 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          {Icons.filter}
          <span className="text-sm">Filters</span>
        </button>

        {/* Profile Settings Button */}
        <button
          onClick={() => setShowProfileSettings(true)}
          className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 transition-colors ${
            isDark
              ? 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
              : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
          }`}
          title="Your Business Profile - Used in outreach emails"
        >
          {Icons.settings}
          <span className="text-sm hidden md:inline">My Profile</span>
        </button>

        {/* Templates Button */}
        <button
          onClick={() => setShowTemplatesModal(true)}
          className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 transition-colors ${
            isDark
              ? 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
              : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
          }`}
          title="Email Templates"
        >
          {Icons.template}
          <span className="text-sm hidden md:inline">Templates</span>
        </button>

        {/* Bulk Mode Toggle */}
        <button
          onClick={() => bulkMode ? exitBulkMode() : setBulkMode(true)}
          className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 transition-colors ${
            bulkMode
              ? 'border-orange-500/50 bg-orange-500/10 text-orange-400'
              : isDark
                ? 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
          }`}
          title="Bulk Operations"
        >
          {bulkMode ? Icons.x : Icons.checkSquare}
          <span className="text-sm hidden md:inline">{bulkMode ? 'Cancel' : 'Bulk'}</span>
        </button>

        {/* Automation Panel Toggle */}
        <button
          onClick={() => setShowAutomationPanel(!showAutomationPanel)}
          className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 transition-colors ${
            showAutomationPanel
              ? 'border-purple-500/50 bg-purple-500/10 text-purple-400'
              : isDark
                ? 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
          }`}
          title="Automation Panel - Follow-ups, Scheduled Emails"
        >
          {Icons.zap}
          <span className="text-sm hidden md:inline">Automation</span>
        </button>

        {/* Import/Export Buttons */}
        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={handleImportClick}
            className={`px-3 py-2.5 rounded-xl border flex items-center gap-2 transition-colors ${
              isDark
                ? 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
            title="Import CSV"
          >
            {Icons.upload}
            <span className="text-sm hidden sm:inline">Import</span>
          </button>
          <button
            onClick={exportClientsCSV}
            className={`px-3 py-2.5 rounded-xl border flex items-center gap-2 transition-colors ${
              isDark
                ? 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
            title="Export CSV"
          >
            {Icons.download}
            <span className="text-sm hidden sm:inline">Export</span>
          </button>
        </div>

        {/* Add Client Button */}
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-neon-cyan text-black font-medium flex items-center gap-2 hover:bg-neon-cyan/90 transition-colors"
        >
          {Icons.plus}
          <span className="text-sm">Add Client</span>
        </button>
      </div>

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'}`}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Industry Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Industry
                  </label>
                  <select
                    value={filters.industry}
                    onChange={(e) => {
                      setCurrentPage(1)
                      setFilters(prev => ({ ...prev, industry: e.target.value }))
                    }}
                    className={`w-full px-3 py-2 rounded-lg border text-sm ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  >
                    <option value="all">All Industries</option>
                    {INDUSTRIES.map(ind => (
                      <option key={ind} value={ind}>{ind}</option>
                    ))}
                  </select>
                </div>

                {/* Source Filter */}
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Source
                  </label>
                  <select
                    value={filters.source}
                    onChange={(e) => {
                      setCurrentPage(1)
                      setFilters(prev => ({ ...prev, source: e.target.value }))
                    }}
                    className={`w-full px-3 py-2 rounded-lg border text-sm ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  >
                    <option value="all">All Sources</option>
                    {LEAD_SOURCES.map(src => (
                      <option key={src.id} value={src.id}>{src.label}</option>
                    ))}
                  </select>
                </div>

                {/* Clear Filters */}
                <div className="flex items-end">
                  <button
                    onClick={() => {
                      setCurrentPage(1)
                      setFilters({ status: 'all', industry: 'all', source: 'all', search: '' })
                    }}
                    className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                      isDark
                        ? 'bg-white/10 text-gray-300 hover:bg-white/20'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Actions Bar */}
      {bulkMode && (
        <div className={`p-3 rounded-xl border flex items-center justify-between ${
          isDark ? 'bg-orange-500/10 border-orange-500/30' : 'bg-orange-50 border-orange-200'
        }`}>
          <div className="flex items-center gap-3">
            <button
              onClick={selectAllOnPage}
              className={`p-2 rounded-lg transition-colors ${
                isDark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-white text-gray-600'
              }`}
              title="Select all on page"
            >
              {paginatedClients.every(c => selectedClients.includes(c.id)) ? Icons.checkSquare : Icons.square}
            </button>
            <span className={`text-sm font-medium ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
              {selectedClients.length} selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <select
              onChange={(e) => e.target.value && handleBulkStatusUpdate(e.target.value)}
              className={`px-3 py-1.5 rounded-lg border text-sm ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white'
                  : 'bg-white border-gray-200 text-gray-900'
              }`}
              defaultValue=""
            >
              <option value="" disabled>Change Status</option>
              {PIPELINE_STAGES.map(stage => (
                <option key={stage.id} value={stage.id}>{stage.label}</option>
              ))}
            </select>
            <button
              onClick={handleBulkDelete}
              disabled={selectedClients.length === 0}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                selectedClients.length === 0
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-red-500 text-white hover:bg-red-600'
              }`}
            >
              {Icons.trash}
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
        Showing {paginatedClients.length} of {filteredClients.length} clients
        {totalPages > 1 && ` (Page ${currentPage} of ${totalPages})`}
      </div>

      {/* Clients List */}
      <div className="space-y-3">
        {filteredClients.length === 0 ? (
          <div className={`text-center py-12 rounded-xl border ${isDark ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-white'}`}>
            <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}>
              {Icons.building}
            </div>
            <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              No clients found
            </h3>
            <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {clients.length === 0
                ? 'Start by adding your first client'
                : 'Try adjusting your filters'
              }
            </p>
            {clients.length === 0 && (
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 rounded-lg bg-neon-cyan text-black font-medium text-sm"
              >
                Add First Client
              </button>
            )}
          </div>
        ) : (
          paginatedClients.map(client => (
            <motion.div
              key={client.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                isDark
                  ? 'border-white/10 bg-white/5 hover:bg-white/10'
                  : 'border-gray-200 bg-white hover:shadow-md'
              }`}
              onClick={() => setSelectedClient(client)}
            >
              <div className="flex items-start justify-between gap-4">
                {/* Bulk Select Checkbox */}
                {bulkMode && (
                  <button
                    onClick={(e) => toggleClientSelection(client.id, e)}
                    className={`p-1 rounded transition-colors flex-shrink-0 mt-1 ${
                      selectedClients.includes(client.id)
                        ? 'text-cyan-500'
                        : isDark ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    {selectedClients.includes(client.id) ? Icons.checkSquare : Icons.square}
                  </button>
                )}

                {/* Left: Main Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    {/* Status Badge */}
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium text-white ${statusColors[client.status]}`}>
                      {PIPELINE_STAGES.find(s => s.id === client.status)?.label || client.status}
                    </span>

                    {/* Source Icon */}
                    {client.source && sourceIcons[client.source] && (
                      <span className={`${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {sourceIcons[client.source]}
                      </span>
                    )}

                    {/* Industry Tag */}
                    {client.industry && (
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {client.industry}
                      </span>
                    )}
                  </div>

                  {/* Company Name */}
                  <h3 className={`text-lg font-medium mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {client.company_name}
                  </h3>

                  {/* Contact Info - Clickable Cards */}
                  <div className="flex flex-wrap items-center gap-2 text-xs mt-1">
                    {client.owner_name && (
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-gray-400'
                          : 'bg-gray-50 border-gray-200 text-gray-600'
                      }`}>
                        {Icons.user}
                        <span className="max-w-[100px] truncate">{client.owner_name}</span>
                      </span>
                    )}
                    {client.email && (
                      <a
                        href={`mailto:${client.email}`}
                        onClick={(e) => e.stopPropagation()}
                        title={client.email}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border transition-all ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-500/30'
                            : 'bg-gray-50 border-gray-200 text-cyan-600 hover:bg-cyan-50 hover:border-cyan-300'
                        }`}
                      >
                        {Icons.mail}
                        <span className="max-w-[140px] truncate">{client.email}</span>
                      </a>
                    )}
                    {client.phone && (
                      <a
                        href={`tel:${client.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        title={client.phone}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border transition-all ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/30'
                            : 'bg-gray-50 border-gray-200 text-emerald-600 hover:bg-emerald-50 hover:border-emerald-300'
                        }`}
                      >
                        {Icons.phone}
                        <span className="max-w-[100px] truncate">{client.phone}</span>
                      </a>
                    )}
                    {client.website && (
                      <a
                        href={client.website.startsWith('http') ? client.website : `https://${client.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title={client.website}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border transition-all ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-violet-400 hover:bg-violet-500/10 hover:border-violet-500/30'
                            : 'bg-gray-50 border-gray-200 text-violet-600 hover:bg-violet-50 hover:border-violet-300'
                        }`}
                      >
                        {Icons.globe}
                        <span className="max-w-[120px] truncate">{client.website.replace(/^https?:\/\/(www\.)?/, '')}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Right: Value & Actions */}
                <div className="flex flex-col items-end gap-2">
                  {client.estimated_value && (
                    <div className={`flex items-center gap-1 text-lg font-semibold ${
                      isDark ? 'text-green-400' : 'text-green-600'
                    }`}>
                      {Icons.dollar}
                      ${parseFloat(client.estimated_value).toLocaleString()}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setAnalysisClient(client)
                      }}
                      className={`p-2 rounded-lg transition-colors ${
                        client.ai_analysis
                          ? 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30'
                          : isDark ? 'hover:bg-cyan-500/20 text-gray-400 hover:text-cyan-400' : 'hover:bg-cyan-50 text-gray-500 hover:text-cyan-600'
                      }`}
                      title={client.ai_analysis ? 'View Analysis' : 'AI Analyze'}
                    >
                      {Icons.brain}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedClient(client)
                      }}
                      className={`p-2 rounded-lg transition-colors ${
                        isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                      }`}
                      title="View Details"
                    >
                      {Icons.eye}
                    </button>
                    <button
                      onClick={(e) => handleDelete(client.id, e)}
                      className={`p-2 rounded-lg transition-colors ${
                        isDark ? 'hover:bg-red-500/20 text-gray-400 hover:text-red-400' : 'hover:bg-red-50 text-gray-500 hover:text-red-500'
                      }`}
                      title="Delete"
                    >
                      {Icons.trash}
                    </button>
                  </div>
                </div>
              </div>

            </motion.div>
          ))
        )}
      </div>

      {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            {/* Previous Button */}
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`p-2 rounded-lg transition-colors ${
                currentPage === 1
                  ? isDark ? 'text-gray-600 cursor-not-allowed' : 'text-gray-300 cursor-not-allowed'
                  : isDark ? 'text-gray-400 hover:bg-white/10 hover:text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              {Icons.chevronLeft}
            </button>

            {/* Page Numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum
                if (totalPages <= 5) {
                  pageNum = i + 1
                } else if (currentPage <= 3) {
                  pageNum = i + 1
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i
                } else {
                  pageNum = currentPage - 2 + i
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                      currentPage === pageNum
                        ? 'bg-neon-cyan text-dark-900'
                        : isDark
                          ? 'text-gray-400 hover:bg-white/10 hover:text-white'
                          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              })}
            </div>

            {/* Next Button */}
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`p-2 rounded-lg transition-colors ${
                currentPage === totalPages
                  ? isDark ? 'text-gray-600 cursor-not-allowed' : 'text-gray-300 cursor-not-allowed'
                  : isDark ? 'text-gray-400 hover:bg-white/10 hover:text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              {Icons.chevronRight}
            </button>
          </div>
        )}
      </>
      )}
      </>
      )}
      </div>

      {/* Automation Panel Sidebar */}
      <AnimatePresence>
        {showAutomationPanel && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className={`fixed right-0 top-0 bottom-0 w-80 p-4 overflow-y-auto border-l z-40 ${
              isDark ? 'bg-dark-900 border-white/10' : 'bg-gray-50 border-gray-200'
            }`}
            style={{ paddingTop: '100px' }} // Account for header
          >
            <AutomationPanel
              onClientClick={(client) => setSelectedClient(client)}
              onClose={() => setShowAutomationPanel(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals - Always rendered to preserve state */}
      <AddClientModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
      />

      <ClientDetailModal
        client={selectedClient}
        isOpen={!!selectedClient}
        onClose={() => setSelectedClient(null)}
      />

      <ClientAnalysisModal
        client={analysisClient}
        isOpen={!!analysisClient}
        onClose={() => setAnalysisClient(null)}
      />

      <SenderProfileSettings
        isOpen={showProfileSettings}
        onClose={() => setShowProfileSettings(false)}
      />

      <EmailTemplatesModal
        isOpen={showTemplatesModal}
        onClose={() => setShowTemplatesModal(false)}
      />
    </div>
  )
}

export default FreelancingClientsPage
