import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useOrganization } from '../context/OrganizationContext'
import { FiChevronDown, FiUser, FiPlus } from 'react-icons/fi'
import { HiOutlineBuildingOffice2 } from 'react-icons/hi2'
import { ORG_PLANS } from '../lib/payments'

// Icons as SVG components
const Icons = {
  dashboard: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7" rx="1"/>
      <rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/>
      <rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
  ),
  jobs: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  allJobs: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="8" y1="6" x2="21" y2="6"/>
      <line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/>
      <line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  ),
  saved: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  applied: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 2L11 13"/>
      <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
    </svg>
  ),
  interview: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  offers: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
  analytics: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  insights: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  ),
  extension: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  admin: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      <path d="M9 12l2 2 4-4"/>
    </svg>
  ),
  logout: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
  sun: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
  ),
  moon: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  ),
  chevronDown: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="6 9 12 15 18 9"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
}

// Collapsible Menu Section
const MenuSection = ({ title, icon, children, isOpen, onToggle, activeTab, isDark, badge }) => {
  const hasActiveChild = children.some(child => child.id === activeTab)

  return (
    <div className="mb-1">
      <motion.button
        onClick={onToggle}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all ${
          hasActiveChild || isOpen
            ? isDark
              ? 'bg-white/5 text-white'
              : 'bg-black/5 text-gray-900'
            : isDark
              ? 'text-gray-400 hover:bg-white/[0.03] hover:text-gray-300'
              : 'text-gray-500 hover:bg-black/[0.03] hover:text-gray-700'
        }`}
        whileTap={{ scale: 0.98 }}
      >
        <div className="flex items-center gap-3">
          <span className={hasActiveChild ? 'text-neon-cyan' : isDark ? 'text-gray-500' : 'text-gray-400'}>
            {icon}
          </span>
          <span className="text-sm font-medium">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          {badge !== undefined && badge > 0 && (
            <span className={`text-xs px-1.5 py-0.5 rounded-md ${
              isDark ? 'bg-white/10 text-gray-400' : 'bg-black/5 text-gray-500'
            }`}>
              {badge}
            </span>
          )}
          <motion.span
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className={isDark ? 'text-gray-500' : 'text-gray-400'}
          >
            {Icons.chevronDown}
          </motion.span>
        </div>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pl-4 mt-1 space-y-0.5">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Sub Menu Item
const SubMenuItem = ({ id, label, icon, count, isActive, onClick, isDark }) => (
  <motion.button
    onClick={() => onClick(id)}
    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all ${
      isActive
        ? isDark
          ? 'bg-neon-cyan/10 text-neon-cyan'
          : 'bg-cyan-50 text-cyan-600'
        : isDark
          ? 'text-gray-500 hover:bg-white/[0.03] hover:text-gray-400'
          : 'text-gray-500 hover:bg-black/[0.03] hover:text-gray-600'
    }`}
    whileTap={{ scale: 0.98 }}
  >
    <div className="flex items-center gap-2.5">
      <span className={isActive ? 'text-neon-cyan' : isDark ? 'text-gray-600' : 'text-gray-400'}>
        {icon}
      </span>
      <span className="text-sm">{label}</span>
    </div>
    {count !== undefined && count > 0 && (
      <span className={`text-xs px-1.5 py-0.5 rounded-md ${
        isActive
          ? 'bg-neon-cyan/20 text-neon-cyan'
          : isDark ? 'bg-white/5 text-gray-600' : 'bg-black/5 text-gray-400'
      }`}>
        {count}
      </span>
    )}
  </motion.button>
)

// Simple Menu Item (no sub-items)
const MenuItem = ({ id, label, icon, isActive, onClick, isDark, color }) => (
  <motion.button
    onClick={() => onClick(id)}
    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
      isActive
        ? isDark
          ? 'bg-white/5 text-white'
          : 'bg-black/5 text-gray-900'
        : isDark
          ? 'text-gray-400 hover:bg-white/[0.03] hover:text-gray-300'
          : 'text-gray-500 hover:bg-black/[0.03] hover:text-gray-700'
    }`}
    whileTap={{ scale: 0.98 }}
  >
    <span className={isActive ? (color || 'text-neon-cyan') : isDark ? 'text-gray-500' : 'text-gray-400'}>
      {icon}
    </span>
    <span className="text-sm font-medium">{label}</span>
  </motion.button>
)

const Sidebar = ({ activeTab, setActiveTab, stats, isMobile = false, user, isSuperAdmin, onSignOut }) => {
  const { isDark, toggleTheme } = useTheme()
  const {
    activeMode,
    organizations,
    currentOrg,
    switchToOrganization,
    switchToPersonal,
    isOrgMode
  } = useOrganization()

  const [openSections, setOpenSections] = useState({
    jobs: true,
    dashboard: true,
    aiTools: false,
    learn: false,
    general: false,
    freelancing: false,
    intentPrediction: false,
    freelancePlatformAgent: false,
    mapDiscovery: false,
  })
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showModeMenu, setShowModeMenu] = useState(false)

  const toggleSection = (section) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  // Jobs sub-items
  const jobsItems = [
    { id: 'jobs', label: 'All Jobs', icon: Icons.allJobs, count: stats.total },
    { id: 'saved', label: 'Saved', icon: Icons.saved, count: stats.saved },
    { id: 'applied', label: 'Applied', icon: Icons.applied, count: stats.applied },
    { id: 'interview', label: 'Interviews', icon: Icons.interview, count: stats.interview },
    { id: 'offers', label: 'Offers', icon: Icons.offers, count: stats.offer },
    { id: 'applicationTracker', label: 'Application Tracker', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/>
        <path d="M12 6v6l4 2"/>
      </svg>
    )},
  ]

  // Dashboard sub-items
  const dashboardItems = [
    { id: 'dashboard', label: 'Overview', icon: Icons.dashboard },
    { id: 'analytics', label: 'Analytics', icon: Icons.analytics },
  ]

  // AI Tools sub-items
  const aiToolsItems = [
    { id: 'skillGap', label: 'Skill Gap', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/>
      </svg>
    )},
    { id: 'marketInsights', label: 'Market Insights', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>
      </svg>
    )},
    { id: 'resumeBuilder', label: 'Resume Builder', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
      </svg>
    )},
    { id: 'successPredictor', label: 'Success Predictor', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
        <polyline points="22 4 12 14.01 9 11.01"/>
      </svg>
    )},
    { id: 'salaryIntelligence', label: 'Salary Intelligence', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="12" y1="1" x2="12" y2="23"/>
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
      </svg>
    )},
  ]

  // Learn sub-items
  const learnItems = [
    { id: 'interviewPrep', label: 'Interview Prep', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>
      </svg>
    )},
    { id: 'learningPaths', label: 'Learning Paths', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
        <line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="11" x2="14" y2="11"/>
      </svg>
    )},
  ]

  // General sub-items (Contacts, Outreach & Referrals)
  const generalItems = [
    { id: 'contacts', label: 'Contacts', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M21 12h-6"/><path d="M18 9v6"/>
      </svg>
    )},
    { id: 'recruiterOutreach', label: 'Recruiter Outreach', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="22" y1="2" x2="11" y2="13"/>
        <polygon points="22 2 15 22 11 13 2 9 22 2"/>
      </svg>
    )},
    { id: 'referrals', label: 'Referrals', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    )},
  ]

  // Freelancing sub-items (Admin Only)
  const freelancingItems = [
    { id: 'freelancingClients', label: 'Clients', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
      </svg>
    )},
    { id: 'freelancingPipeline', label: 'Pipeline', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
        <line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>
      </svg>
    )},
    { id: 'freelancingTemplates', label: 'Templates', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
        <polyline points="22,6 12,13 2,6"/>
      </svg>
    )},
    { id: 'freelancingAnalytics', label: 'Analytics', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="18" y1="20" x2="18" y2="10"/>
        <line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6" y1="20" x2="6" y2="14"/>
      </svg>
    )},
  ]

  // Intent Prediction sub-items (Admin Only)
  const intentPredictionItems = [
    { id: 'intentPrediction', label: 'Dashboard', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2a10 10 0 1 0 10 10H12V2z"/>
        <path d="M12 2a10 10 0 0 1 10 10"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    )},
    { id: 'intentWatchlist', label: 'Watchlist', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10"/>
        <path d="M12 6v6l4 2"/>
      </svg>
    )},
    { id: 'aiOutreach', label: 'AI Outreach', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="11" width="18" height="10" rx="2"/>
        <circle cx="12" cy="5" r="2"/>
        <path d="M12 7v4"/>
        <line x1="8" y1="16" x2="8" y2="16"/>
        <line x1="16" y1="16" x2="16" y2="16"/>
      </svg>
    )},
  ]

  // Freelance Platform Agent sub-items (Admin Only)
  const freelancePlatformAgentItems = [
    { id: 'freelancePlatformAgent', label: 'Dashboard', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
        <path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>
      </svg>
    )},
  ]

  // Map Discovery sub-items (Admin Only)
  const mapDiscoveryItems = [
    { id: 'mapDiscovery', label: 'Business Discovery', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
        <circle cx="12" cy="10" r="3"/>
      </svg>
    )},
  ]

  const sidebarClasses = isMobile
    ? `w-64 h-full backdrop-blur-xl border-r flex flex-col overflow-y-auto transition-colors ${
        isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'
      }`
    : `w-64 h-screen backdrop-blur-xl border-r flex flex-col fixed left-0 top-0 z-40 transition-colors ${
        isDark ? 'bg-dark-800/50 border-white/5' : 'bg-white/80 border-black/5'
      }`

  return (
    <aside className={sidebarClasses}>
      {/* Logo & Mode Switcher */}
      <div className={`p-4 border-b ${isDark ? 'border-white/5' : 'border-black/5'}`}>
        <h1 className="text-xl font-semibold tracking-tight">
          <span className={isDark ? 'text-white' : 'text-gray-900'}>JobHunt</span>
          <span className="text-neon-cyan ml-0.5">AI</span>
        </h1>

        {/* Mode Switcher */}
        <div className="relative mt-3">
          <button
            onClick={() => setShowModeMenu(!showModeMenu)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
              isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'
            }`}
          >
            <div className="flex items-center gap-2">
              {isOrgMode ? (
                <>
                  <HiOutlineBuildingOffice2 className="w-4 h-4 text-purple-400" />
                  <span className={`text-sm font-medium truncate max-w-[120px] ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {currentOrg?.name || 'Organization'}
                  </span>
                </>
              ) : (
                <>
                  <FiUser className="w-4 h-4 text-blue-400" />
                  <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Personal</span>
                </>
              )}
            </div>
            <FiChevronDown className={`w-4 h-4 transition-transform ${showModeMenu ? 'rotate-180' : ''} ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
          </button>

          {/* Mode Dropdown */}
          <AnimatePresence>
            {showModeMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowModeMenu(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`absolute left-0 right-0 top-full mt-1 rounded-xl shadow-xl z-20 py-1 ${
                    isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'
                  }`}
                >
                  {/* Personal Mode */}
                  <button
                    onClick={() => {
                      switchToPersonal()
                      setShowModeMenu(false)
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                      !isOrgMode
                        ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                        : isDark ? 'hover:bg-white/5 text-gray-300' : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <FiUser className="w-4 h-4" />
                    <div className="flex-1">
                      <span className="text-sm font-medium">Personal</span>
                    </div>
                    {!isOrgMode && <span className="text-xs text-blue-400">Active</span>}
                  </button>

                  {/* Divider */}
                  {organizations.length > 0 && (
                    <div className={`my-1 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`} />
                  )}

                  {/* Organizations */}
                  {organizations.map(org => {
                    const isActive = isOrgMode && currentOrg?.id === org.id
                    const plan = ORG_PLANS[org.plan] || ORG_PLANS.free
                    return (
                      <button
                        key={org.id}
                        onClick={() => {
                          switchToOrganization(org)
                          setShowModeMenu(false)
                          setActiveTab('orgDashboard')
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                          isActive
                            ? isDark ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-50 text-purple-600'
                            : isDark ? 'hover:bg-white/5 text-gray-300' : 'hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        <HiOutlineBuildingOffice2 className="w-4 h-4" />
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium truncate block">{org.name}</span>
                          <span className={`text-xs ${
                            org.plan === 'master' ? 'text-purple-400' :
                            org.plan === 'pro' ? 'text-blue-400' : 'text-gray-500'
                          }`}>
                            {plan.name}
                          </span>
                        </div>
                        {isActive && <span className="text-xs text-purple-400">Active</span>}
                      </button>
                    )
                  })}

                  {/* Create Organization */}
                  <div className={`mt-1 pt-1 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                    <button
                      onClick={() => {
                        setShowModeMenu(false)
                        setActiveTab('organizations')
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                        isDark ? 'hover:bg-white/5 text-gray-400' : 'hover:bg-gray-50 text-gray-600'
                      }`}
                    >
                      <FiPlus className="w-4 h-4" />
                      <span className="text-sm">Create Organization</span>
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Main Menu */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {/* Dashboard Section */}
        <MenuSection
          title="Dashboard"
          icon={Icons.dashboard}
          isOpen={openSections.dashboard}
          onToggle={() => toggleSection('dashboard')}
          activeTab={activeTab}
          isDark={isDark}
        >
          {dashboardItems.map(item => (
            <SubMenuItem
              key={item.id}
              {...item}
              isActive={activeTab === item.id}
              onClick={setActiveTab}
              isDark={isDark}
            />
          ))}
        </MenuSection>

        {/* Jobs Section */}
        <MenuSection
          title="Jobs"
          icon={Icons.jobs}
          isOpen={openSections.jobs}
          onToggle={() => toggleSection('jobs')}
          activeTab={activeTab}
          isDark={isDark}
          badge={stats.total}
        >
          {jobsItems.map(item => (
            <SubMenuItem
              key={item.id}
              {...item}
              isActive={activeTab === item.id}
              onClick={setActiveTab}
              isDark={isDark}
            />
          ))}
        </MenuSection>

        {/* AI Job Finder - Main Menu Item */}
        <MenuItem
          id="aiJobFinder"
          label="AI Job Finder"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
              <path d="M11 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>
            </svg>
          }
          isActive={activeTab === 'aiJobFinder'}
          onClick={setActiveTab}
          isDark={isDark}
          color="text-neon-cyan"
        />

        {/* AI Tools Section */}
        <MenuSection
          title="AI Tools"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
              <circle cx="7.5" cy="14.5" r="1.5"/><circle cx="16.5" cy="14.5" r="1.5"/>
            </svg>
          }
          isOpen={openSections.aiTools}
          onToggle={() => toggleSection('aiTools')}
          activeTab={activeTab}
          isDark={isDark}
        >
          {aiToolsItems.map(item => (
            <SubMenuItem
              key={item.id}
              {...item}
              isActive={activeTab === item.id}
              onClick={setActiveTab}
              isDark={isDark}
            />
          ))}
        </MenuSection>

        {/* Learning Hub Section */}
        <MenuSection
          title="Learning Hub"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
            </svg>
          }
          isOpen={openSections.learn}
          onToggle={() => toggleSection('learn')}
          activeTab={activeTab}
          isDark={isDark}
        >
          {learnItems.map(item => (
            <SubMenuItem
              key={item.id}
              {...item}
              isActive={activeTab === item.id}
              onClick={setActiveTab}
              isDark={isDark}
            />
          ))}
        </MenuSection>

        {/* Calendar */}
        <MenuItem
          id="interviewCalendar"
          label="Calendar"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          }
          isActive={activeTab === 'interviewCalendar'}
          onClick={setActiveTab}
          isDark={isDark}
        />

        {/* General Section (Contacts & Referrals) */}
        <MenuSection
          title="General"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M8 14s1.5 2 4 2 4-2 4-2"/>
              <line x1="9" y1="9" x2="9.01" y2="9"/>
              <line x1="15" y1="9" x2="15.01" y2="9"/>
            </svg>
          }
          isOpen={openSections.general}
          onToggle={() => toggleSection('general')}
          activeTab={activeTab}
          isDark={isDark}
        >
          {generalItems.map(item => (
            <SubMenuItem
              key={item.id}
              {...item}
              isActive={activeTab === item.id}
              onClick={setActiveTab}
              isDark={isDark}
            />
          ))}
        </MenuSection>

        {/* Freelancing Section (Admin Only) */}
        {isSuperAdmin && (
          <MenuSection
            title="Freelancing"
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 6v6l4 2"/>
              </svg>
            }
            isOpen={openSections.freelancing}
            onToggle={() => toggleSection('freelancing')}
            activeTab={activeTab}
            isDark={isDark}
          >
            {freelancingItems.map(item => (
              <SubMenuItem
                key={item.id}
                {...item}
                isActive={activeTab === item.id}
                onClick={setActiveTab}
                isDark={isDark}
              />
            ))}
          </MenuSection>
        )}

        {/* Intent Prediction Section (Admin Only) */}
        {isSuperAdmin && (
          <MenuSection
            title="Intent Prediction"
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
                <line x1="12" y1="22.08" x2="12" y2="12"/>
              </svg>
            }
            isOpen={openSections.intentPrediction}
            onToggle={() => toggleSection('intentPrediction')}
            activeTab={activeTab}
            isDark={isDark}
          >
            {intentPredictionItems.map(item => (
              <SubMenuItem
                key={item.id}
                {...item}
                isActive={activeTab === item.id}
                onClick={setActiveTab}
                isDark={isDark}
              />
            ))}
          </MenuSection>
        )}

        {/* Freelance Platform Agent Section (Admin Only) */}
        {isSuperAdmin && (
          <MenuSection
            title="Platform Agent"
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
                <path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>
              </svg>
            }
            isOpen={openSections.freelancePlatformAgent}
            onToggle={() => toggleSection('freelancePlatformAgent')}
            activeTab={activeTab}
            isDark={isDark}
            badge="NEW"
          >
            {freelancePlatformAgentItems.map(item => (
              <SubMenuItem
                key={item.id}
                {...item}
                isActive={activeTab === item.id}
                onClick={setActiveTab}
                isDark={isDark}
              />
            ))}
          </MenuSection>
        )}

        {/* Map Discovery Section */}
        <MenuSection
          title="Map Discovery"
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
            }
            isOpen={openSections.mapDiscovery}
            onToggle={() => toggleSection('mapDiscovery')}
            activeTab={activeTab}
            isDark={isDark}
            badge="AI"
          >
            {mapDiscoveryItems.map(item => (
              <SubMenuItem
                key={item.id}
                {...item}
                isActive={activeTab === item.id}
                onClick={setActiveTab}
                isDark={isDark}
              />
            ))}
          </MenuSection>

        {/* Organizations */}
        <MenuItem
          id="organizations"
          label="Organizations"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 21h18"/>
              <path d="M5 21V7l8-4v18"/>
              <path d="M19 21V11l-6-4"/>
              <path d="M9 9v.01"/><path d="M9 12v.01"/><path d="M9 15v.01"/><path d="M9 18v.01"/>
            </svg>
          }
          isActive={activeTab === 'organizations' || activeTab === 'orgDashboard' || activeTab === 'orgSettings'}
          onClick={setActiveTab}
          isDark={isDark}
          color="text-purple-400"
        />

        {/* Admin Panel (if super admin) */}
        {isSuperAdmin && (
          <MenuItem
            id="admin"
            label="Admin Panel"
            icon={Icons.admin}
            isActive={activeTab === 'admin'}
            onClick={setActiveTab}
            isDark={isDark}
            color="text-neon-purple"
          />
        )}
      </nav>

      {/* Bottom Section */}
      <div className={`p-3 border-t space-y-1 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
        {/* Theme Toggle */}
        <motion.button
          onClick={toggleTheme}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all ${
            isDark
              ? 'bg-dark-700/50 hover:bg-dark-600/50'
              : 'bg-light-200/80 hover:bg-light-300/80'
          }`}
          whileTap={{ scale: 0.98 }}
        >
          <div className="flex items-center gap-3">
            <span className={isDark ? 'text-neon-cyan' : 'text-amber-500'}>
              {isDark ? Icons.moon : Icons.sun}
            </span>
            <span className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              {isDark ? 'Dark Mode' : 'Light Mode'}
            </span>
          </div>
          <div className={`w-10 h-5 rounded-full relative transition-colors ${
            isDark ? 'bg-dark-500' : 'bg-light-300'
          }`}>
            <motion.div
              className={`absolute top-0.5 w-4 h-4 rounded-full ${
                isDark ? 'bg-neon-cyan' : 'bg-amber-500'
              }`}
              animate={{ left: isDark ? '2px' : '22px' }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          </div>
        </motion.button>

        {/* Extension */}
        <MenuItem
          id="extension"
          label="Extension"
          icon={Icons.extension}
          isActive={activeTab === 'extension'}
          onClick={setActiveTab}
          isDark={isDark}
        />

        {/* Settings */}
        <MenuItem
          id="settings"
          label="Settings"
          icon={Icons.settings}
          isActive={activeTab === 'settings'}
          onClick={setActiveTab}
          isDark={isDark}
        />

        {/* User Profile Section */}
        <div className="pt-2">
          <motion.button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className={`w-full p-3 rounded-lg border transition-all ${
              showUserMenu
                ? isDark
                  ? 'bg-white/5 border-white/10'
                  : 'bg-black/5 border-black/10'
                : isDark
                  ? 'bg-white/[0.02] border-white/5 hover:bg-white/5'
                  : 'bg-black/[0.02] border-black/5 hover:bg-black/5'
            }`}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border flex items-center justify-center text-sm font-medium ${
                isDark ? 'border-white/10 text-white' : 'border-black/10 text-gray-900'
              }`}>
                {user?.email?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}
                </p>
                <p className={`text-[11px] truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  {isSuperAdmin ? 'Super Admin' : 'Free Plan'}
                </p>
              </div>
              <motion.span
                animate={{ rotate: showUserMenu ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className={isDark ? 'text-gray-500' : 'text-gray-400'}
              >
                {Icons.chevronDown}
              </motion.span>
            </div>
          </motion.button>

          {/* User Menu Dropdown */}
          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="pt-2 space-y-1">
                  {/* User Email */}
                  <div className={`px-3 py-2 rounded-lg text-xs truncate ${
                    isDark ? 'bg-white/5 text-gray-400' : 'bg-black/5 text-gray-500'
                  }`}>
                    {user?.email}
                  </div>

                  {/* Sign Out */}
                  <motion.button
                    onClick={onSignOut}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                      isDark
                        ? 'text-red-400 hover:bg-red-500/10'
                        : 'text-red-500 hover:bg-red-50'
                    }`}
                    whileTap={{ scale: 0.98 }}
                  >
                    <span className="text-red-400">
                      {Icons.logout}
                    </span>
                    <span className="text-sm font-medium">Sign Out</span>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
