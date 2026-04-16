/**
 * Freelancing Pipeline Page
 * Kanban board + List view for client pipeline
 */

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useFreelancing, PIPELINE_STAGES } from '../context/FreelancingContext'
import ClientDetailModal from '../components/freelancing/ClientDetailModal'
import AddClientModal from '../components/freelancing/AddClientModal'

const Icons = {
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  dollar: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  user: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  building: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
    </svg>
  ),
  dragHandle: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="9" cy="5" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="9" cy="19" r="2"/>
      <circle cx="15" cy="5" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="15" cy="19" r="2"/>
    </svg>
  ),
  kanban: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
      <line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>
    </svg>
  ),
  list: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="8" y1="6" x2="21" y2="6"/>
      <line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/>
      <line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  mail: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  phone: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
}

const stageColors = {
  lead: { bg: 'bg-gray-500/20', border: 'border-gray-500/30', text: 'text-gray-400', dot: 'bg-gray-500' },
  contacted: { bg: 'bg-blue-500/20', border: 'border-blue-500/30', text: 'text-blue-400', dot: 'bg-blue-500' },
  replied: { bg: 'bg-cyan-500/20', border: 'border-cyan-500/30', text: 'text-cyan-400', dot: 'bg-cyan-500' },
  meeting: { bg: 'bg-purple-500/20', border: 'border-purple-500/30', text: 'text-purple-400', dot: 'bg-purple-500' },
  proposal: { bg: 'bg-orange-500/20', border: 'border-orange-500/30', text: 'text-orange-400', dot: 'bg-orange-500' },
  won: { bg: 'bg-green-500/20', border: 'border-green-500/30', text: 'text-green-400', dot: 'bg-green-500' },
  lost: { bg: 'bg-red-500/20', border: 'border-red-500/30', text: 'text-red-400', dot: 'bg-red-500' },
}

// ============================================
// Kanban Card Component
// ============================================
function ClientCard({ client, onClick, onDragStart, isDark }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      draggable
      onDragStart={(e) => onDragStart(e, client)}
      onClick={() => onClick(client)}
      className={`p-3 rounded-xl border cursor-pointer transition-all hover:scale-[1.02] ${
        isDark
          ? 'bg-dark-700 border-white/10 hover:border-white/20'
          : 'bg-white border-gray-200 hover:shadow-md'
      }`}
    >
      <div className={`flex items-center justify-between mb-2`}>
        <span className={`${isDark ? 'text-gray-600' : 'text-gray-300'} cursor-grab`}>
          {Icons.dragHandle}
        </span>
        {client.estimated_value && (
          <span className={`flex items-center gap-1 text-xs font-medium ${
            isDark ? 'text-green-400' : 'text-green-600'
          }`}>
            {Icons.dollar}
            ${parseFloat(client.estimated_value).toLocaleString()}
          </span>
        )}
      </div>

      <h4 className={`font-medium text-sm mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        {client.company_name}
      </h4>

      {client.owner_name && (
        <p className={`flex items-center gap-1.5 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {Icons.user}
          {client.owner_name}
        </p>
      )}

      {client.industry && (
        <div className="mt-2">
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-100 text-gray-500'
          }`}>
            {client.industry}
          </span>
        </div>
      )}
    </motion.div>
  )
}

// ============================================
// Kanban Column Component
// ============================================
function PipelineColumn({ stage, clients, onClientClick, onDrop, onAddClick, isDark, totalValue }) {
  const [isDragOver, setIsDragOver] = useState(false)
  const colors = stageColors[stage.id]

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragOver(false)
    const clientId = e.dataTransfer.getData('clientId')
    if (clientId) {
      onDrop(clientId, stage.id)
    }
  }

  return (
    <div
      className={`flex-shrink-0 w-72 flex flex-col rounded-2xl border transition-all ${
        isDragOver
          ? `${colors.bg} ${colors.border}`
          : isDark
            ? 'bg-white/[0.02] border-white/5'
            : 'bg-gray-50 border-gray-200'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${colors.dot}`} />
            <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {stage.label}
            </h3>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
            isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-200 text-gray-600'
          }`}>
            {clients.length}
          </span>
        </div>
        {totalValue > 0 && (
          <p className={`text-xs ${colors.text}`}>
            ${totalValue.toLocaleString()} potential
          </p>
        )}
      </div>

      <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[calc(100vh-300px)]">
        {clients.map(client => (
          <ClientCard
            key={client.id}
            client={client}
            onClick={onClientClick}
            onDragStart={(e, c) => {
              e.dataTransfer.setData('clientId', c.id)
            }}
            isDark={isDark}
          />
        ))}

        <button
          onClick={() => onAddClick(stage.id)}
          className={`w-full p-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 transition-colors ${
            isDark
              ? 'border-white/10 text-gray-500 hover:border-white/20 hover:text-gray-400'
              : 'border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-500'
          }`}
        >
          {Icons.plus}
          <span className="text-sm">Add Client</span>
        </button>
      </div>
    </div>
  )
}

// ============================================
// List View Row Component
// ============================================
function ListViewRow({ client, onClick, onStatusChange, isDark }) {
  const colors = stageColors[client.status]
  const stage = PIPELINE_STAGES.find(s => s.id === client.status)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      onClick={() => onClick(client)}
      className={`p-4 rounded-xl border cursor-pointer transition-all ${
        isDark
          ? 'bg-white/[0.02] border-white/5 hover:bg-white/[0.05]'
          : 'bg-white border-gray-200 hover:shadow-md'
      }`}
    >
      <div className="flex items-center gap-4">
        {/* Status Badge */}
        <div className={`w-24 flex-shrink-0`}>
          <select
            value={client.status}
            onChange={(e) => {
              e.stopPropagation()
              onStatusChange(client.id, e.target.value)
            }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full text-xs px-2 py-1.5 rounded-lg border-0 cursor-pointer ${colors.bg} ${colors.text}`}
          >
            {PIPELINE_STAGES.map(s => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Company Info */}
        <div className="flex-1 min-w-0">
          <h4 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {client.company_name}
          </h4>
          <div className="flex items-center gap-3 mt-1">
            {client.owner_name && (
              <span className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                {Icons.user}
                {client.owner_name}
              </span>
            )}
            {client.email && (
              <span className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                {Icons.mail}
                {client.email}
              </span>
            )}
            {client.phone && (
              <span className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                {Icons.phone}
                {client.phone}
              </span>
            )}
          </div>
        </div>

        {/* Industry */}
        <div className="hidden md:block w-28">
          {client.industry && (
            <span className={`text-xs px-2 py-1 rounded-full ${
              isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-100 text-gray-500'
            }`}>
              {client.industry}
            </span>
          )}
        </div>

        {/* Value */}
        <div className="w-24 text-right">
          {client.estimated_value ? (
            <span className={`flex items-center justify-end gap-1 font-medium ${
              isDark ? 'text-green-400' : 'text-green-600'
            }`}>
              {Icons.dollar}
              ${parseFloat(client.estimated_value).toLocaleString()}
            </span>
          ) : (
            <span className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>-</span>
          )}
        </div>

        {/* Arrow */}
        <span className={isDark ? 'text-gray-600' : 'text-gray-300'}>
          {Icons.chevronRight}
        </span>
      </div>
    </motion.div>
  )
}

// ============================================
// List View Component
// ============================================
function ListView({ clients, onClientClick, onStatusChange, onAddClick, isDark }) {
  // Group clients by status
  const groupedClients = PIPELINE_STAGES.map(stage => ({
    stage,
    clients: clients.filter(c => c.status === stage.id)
  }))

  return (
    <div className="space-y-6">
      {groupedClients.map(({ stage, clients: stageClients }) => {
        if (stageClients.length === 0) return null
        const colors = stageColors[stage.id]
        const totalValue = stageClients.reduce((sum, c) => sum + (parseFloat(c.estimated_value) || 0), 0)

        return (
          <div key={stage.id}>
            {/* Stage Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${colors.dot}`} />
                <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {stage.label}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  isDark ? 'bg-white/10 text-gray-400' : 'bg-gray-200 text-gray-600'
                }`}>
                  {stageClients.length}
                </span>
              </div>
              {totalValue > 0 && (
                <span className={`text-sm ${colors.text}`}>
                  ${totalValue.toLocaleString()}
                </span>
              )}
            </div>

            {/* Clients */}
            <div className="space-y-2">
              {stageClients.map(client => (
                <ListViewRow
                  key={client.id}
                  client={client}
                  onClick={onClientClick}
                  onStatusChange={onStatusChange}
                  isDark={isDark}
                />
              ))}
            </div>
          </div>
        )
      })}

      {/* Add Button */}
      <button
        onClick={() => onAddClick('lead')}
        className={`w-full p-4 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 transition-colors ${
          isDark
            ? 'border-white/10 text-gray-500 hover:border-white/20 hover:text-gray-400'
            : 'border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-500'
        }`}
      >
        {Icons.plus}
        <span>Add New Client</span>
      </button>
    </div>
  )
}

// ============================================
// Main Page Component
// ============================================
function FreelancingPipelinePage() {
  const { isDark } = useTheme()
  const { clients, stats, updateClientStatus, getClientsByStatus } = useFreelancing()

  const [selectedClient, setSelectedClient] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [defaultStatus, setDefaultStatus] = useState('lead')
  const [viewMode, setViewMode] = useState('kanban') // 'kanban' or 'list'

  const handleDrop = useCallback(async (clientId, newStatus) => {
    await updateClientStatus(clientId, newStatus)
  }, [updateClientStatus])

  const handleAddClick = (status) => {
    setDefaultStatus(status)
    setShowAddModal(true)
  }

  const getStageValue = (status) => {
    return getClientsByStatus(status).reduce((sum, c) => sum + (parseFloat(c.estimated_value) || 0), 0)
  }

  return (
    <div className="h-full">
      {/* Stats Summary */}
      <div className={`mb-6 p-4 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Pipeline Overview
            </h2>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {viewMode === 'kanban' ? 'Drag and drop clients between stages' : 'Click status to change stage'}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* View Toggle */}
            <div className={`flex items-center p-1 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
              <button
                onClick={() => setViewMode('kanban')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-neon-cyan text-dark-900 font-medium'
                    : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {Icons.kanban}
                <span className="hidden sm:inline">Kanban</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
                  viewMode === 'list'
                    ? 'bg-neon-cyan text-dark-900 font-medium'
                    : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {Icons.list}
                <span className="hidden sm:inline">List</span>
              </button>
            </div>

            {/* Stats */}
            <div className="hidden sm:flex items-center gap-6">
              <div className="text-center">
                <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {stats.total}
                </p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Total</p>
              </div>
              <div className="text-center">
                <p className={`text-2xl font-bold text-green-400`}>
                  ${stats.totalValue.toLocaleString()}
                </p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Value</p>
              </div>
              <div className="text-center">
                <p className={`text-2xl font-bold text-neon-cyan`}>
                  {stats.won}
                </p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Won</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* View Content */}
      <AnimatePresence mode="wait">
        {viewMode === 'kanban' ? (
          <motion.div
            key="kanban"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="overflow-x-auto pb-4"
          >
            <div className="flex gap-4 min-w-max">
              {PIPELINE_STAGES.map(stage => (
                <PipelineColumn
                  key={stage.id}
                  stage={stage}
                  clients={getClientsByStatus(stage.id)}
                  onClientClick={setSelectedClient}
                  onDrop={handleDrop}
                  onAddClick={handleAddClick}
                  isDark={isDark}
                  totalValue={getStageValue(stage.id)}
                />
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <ListView
              clients={clients}
              onClientClick={setSelectedClient}
              onStatusChange={updateClientStatus}
              onAddClick={handleAddClick}
              isDark={isDark}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <ClientDetailModal
        client={selectedClient}
        isOpen={!!selectedClient}
        onClose={() => setSelectedClient(null)}
      />

      <AddClientModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        defaultStatus={defaultStatus}
      />
    </div>
  )
}

export default FreelancingPipelinePage
