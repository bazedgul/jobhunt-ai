import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiX, FiShare2, FiUsers, FiAlertCircle, FiCheck } from 'react-icons/fi'
import { useOrganization } from '../../context/OrganizationContext'

const ShareJobModal = ({ isOpen, onClose, job }) => {
  const { organizations, shareJob, getMyJobsRemaining, currentOrg, selectOrganization } = useOrganization()

  const [selectedOrg, setSelectedOrg] = useState(currentOrg?.id || null)
  const [teamNotes, setTeamNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleShare = async () => {
    if (!selectedOrg) {
      setError('Please select an organization')
      return
    }

    // Select the org first if different
    if (selectedOrg !== currentOrg?.id) {
      const org = organizations.find(o => o.id === selectedOrg)
      if (org) {
        await selectOrganization(org)
      }
    }

    setLoading(true)
    setError('')

    const { error: shareError } = await shareJob(job.id, teamNotes.trim() || null)

    setLoading(false)

    if (shareError) {
      setError(shareError.message || shareError || 'Failed to share job')
      return
    }

    setSuccess(true)
    setTimeout(() => {
      onClose()
      setSuccess(false)
      setTeamNotes('')
    }, 1500)
  }

  if (!isOpen || !job) return null

  const selectedOrgData = organizations.find(o => o.id === selectedOrg)
  const remainingJobs = selectedOrgData
    ? (selectedOrgData.jobs_per_member === -1 ? Infinity : selectedOrgData.jobs_per_member - (selectedOrgData.myJobsShared || 0))
    : 0

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-gray-900 rounded-2xl w-full max-w-md overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <FiShare2 className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-white">Share with Team</h2>
                <p className="text-sm text-gray-400 truncate max-w-[200px]">
                  {job.title}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
            >
              <FiX className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            {success ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiCheck className="w-8 h-8 text-green-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Job Shared!</h3>
                <p className="text-gray-400 text-sm">Your team can now see this job.</p>
              </div>
            ) : (
              <>
                {/* Organization Select */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Select Organization
                  </label>
                  {organizations.length === 0 ? (
                    <div className="p-4 bg-gray-800/50 rounded-xl text-center">
                      <FiUsers className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                      <p className="text-gray-400 text-sm">No organizations yet</p>
                      <p className="text-gray-500 text-xs">Create one to start sharing jobs</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {organizations.map(org => (
                        <button
                          key={org.id}
                          onClick={() => setSelectedOrg(org.id)}
                          className={`w-full p-3 rounded-xl border-2 text-left transition-all ${
                            selectedOrg === org.id
                              ? 'border-purple-500 bg-purple-500/10'
                              : 'border-gray-700 hover:border-gray-600'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-white">{org.name}</p>
                              <p className="text-xs text-gray-400">
                                {org.plan.toUpperCase()} • {org.myRole}
                              </p>
                            </div>
                            {selectedOrg === org.id && (
                              <FiCheck className="w-5 h-5 text-purple-400" />
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Remaining Jobs Info */}
                {selectedOrg && (
                  <div className={`p-3 rounded-lg ${
                    remainingJobs === Infinity
                      ? 'bg-green-500/10 border border-green-500/30'
                      : remainingJobs > 10
                        ? 'bg-blue-500/10 border border-blue-500/30'
                        : remainingJobs > 0
                          ? 'bg-yellow-500/10 border border-yellow-500/30'
                          : 'bg-red-500/10 border border-red-500/30'
                  }`}>
                    <p className="text-sm">
                      {remainingJobs === Infinity ? (
                        <span className="text-green-400">Unlimited jobs remaining this month</span>
                      ) : remainingJobs > 0 ? (
                        <span className={remainingJobs > 10 ? 'text-blue-400' : 'text-yellow-400'}>
                          {remainingJobs} jobs remaining this month
                        </span>
                      ) : (
                        <span className="text-red-400">No jobs remaining this month</span>
                      )}
                    </p>
                  </div>
                )}

                {/* Team Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Team Notes (optional)
                  </label>
                  <textarea
                    value={teamNotes}
                    onChange={e => setTeamNotes(e.target.value)}
                    placeholder="Add context for your team..."
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-red-400 text-sm">
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          {!success && (
            <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-800">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleShare}
                disabled={loading || !selectedOrg || organizations.length === 0 || remainingJobs <= 0}
                className="px-6 py-2 bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Sharing...
                  </>
                ) : (
                  <>
                    <FiShare2 className="w-4 h-4" />
                    Share Job
                  </>
                )}
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default ShareJobModal
