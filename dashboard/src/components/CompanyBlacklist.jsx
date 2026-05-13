import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const STORAGE_KEY = 'jobhunt_blacklist'

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  trash: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  ban: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
    </svg>
  ),
}

const CompanyBlacklistModal = ({ isOpen, onClose, onUpdate }) => {
  const { isDark } = useTheme()
  const [blacklist, setBlacklist] = useState([])
  const [newCompany, setNewCompany] = useState('')
  const [reason, setReason] = useState('')

  useEffect(() => {
    // Load blacklist from localStorage
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      setBlacklist(JSON.parse(saved))
    }
  }, [isOpen])

  const saveBlacklist = (newList) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newList))
    setBlacklist(newList)
    onUpdate?.(newList)
  }

  const addCompany = () => {
    if (!newCompany.trim()) return

    const exists = blacklist.some(
      c => c.name.toLowerCase() === newCompany.trim().toLowerCase()
    )

    if (exists) {
      alert('Company already in blacklist')
      return
    }

    const newEntry = {
      id: Date.now().toString(),
      name: newCompany.trim(),
      reason: reason.trim() || 'No reason specified',
      addedAt: new Date().toISOString()
    }

    saveBlacklist([newEntry, ...blacklist])
    setNewCompany('')
    setReason('')
  }

  const removeCompany = (id) => {
    saveBlacklist(blacklist.filter(c => c.id !== id))
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col rounded-xl border shadow-2xl pointer-events-auto ${
                isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between p-5 border-b shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/10'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-red-500/10' : 'bg-red-50'}`}>
                    <span className="text-red-400">{Icons.ban}</span>
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Company Blacklist
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      {blacklist.length} companies blocked
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${
                    isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/10 text-gray-500'
                  }`}
                >
                  {Icons.close}
                </button>
              </div>

              {/* Add Company Form */}
              <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    placeholder="Company name..."
                    className={`flex-1 px-3 py-2 rounded-lg text-sm border focus:outline-none ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-red-500/50'
                        : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-red-500'
                    }`}
                    onKeyPress={(e) => e.key === 'Enter' && addCompany()}
                  />
                  <button
                    onClick={addCompany}
                    disabled={!newCompany.trim()}
                    className="px-4 py-2 bg-red-500/10 text-red-400 rounded-lg text-sm font-medium hover:bg-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                  >
                    {Icons.plus}
                    Block
                  </button>
                </div>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason (optional)... e.g., Bad reviews, Low salary"
                  className={`w-full px-3 py-2 rounded-lg text-sm border focus:outline-none ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-white/20'
                      : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-gray-300'
                  }`}
                />
              </div>

              {/* Blacklist */}
              <div className="flex-1 overflow-y-auto p-4">
                {blacklist.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-3xl mb-2">🏢</div>
                    <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      No companies blocked yet
                    </p>
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                      Add companies you don't want to see
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {blacklist.map((company) => (
                      <motion.div
                        key={company.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className={`flex items-center justify-between p-3 rounded-lg ${
                          isDark ? 'bg-white/5' : 'bg-gray-50'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${
                            isDark ? 'text-white' : 'text-gray-900'
                          }`}>
                            {company.name}
                          </p>
                          <p className={`text-xs truncate ${
                            isDark ? 'text-gray-500' : 'text-gray-500'
                          }`}>
                            {company.reason}
                          </p>
                        </div>
                        <button
                          onClick={() => removeCompany(company.id)}
                          className={`p-2 rounded-lg transition-colors shrink-0 ml-2 ${
                            isDark
                              ? 'hover:bg-white/10 text-gray-500 hover:text-red-400'
                              : 'hover:bg-gray-200 text-gray-400 hover:text-red-500'
                          }`}
                          title="Remove from blacklist"
                        >
                          {Icons.trash}
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className={`p-4 border-t ${isDark ? 'border-white/10' : 'border-black/10'}`}>
                <p className={`text-xs text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Jobs from blacklisted companies will be hidden from your job list
                </p>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

// Hook to use blacklist
export const useBlacklist = () => {
  const [blacklist, setBlacklist] = useState([])

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      setBlacklist(JSON.parse(saved))
    }

    // Listen for changes
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setBlacklist(JSON.parse(e.newValue || '[]'))
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const isBlacklisted = (companyName) => {
    if (!companyName) return false
    return blacklist.some(
      c => companyName.toLowerCase().includes(c.name.toLowerCase())
    )
  }

  const updateBlacklist = (newList) => {
    setBlacklist(newList)
  }

  return { blacklist, isBlacklisted, updateBlacklist }
}

export default CompanyBlacklistModal
