import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiX, FiMail, FiUserPlus, FiAlertCircle, FiCopy, FiCheck } from 'react-icons/fi'
import { useOrganization } from '../../context/OrganizationContext'
import toast from 'react-hot-toast'

const InviteMemberModal = ({ isOpen, onClose }) => {
  const { currentOrg, inviteMember, pendingInvites, getRemainingSeats } = useOrganization()

  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(null)

  const remainingSeats = getRemainingSeats()

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!email.trim()) {
      setError('Email is required')
      return
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email')
      return
    }

    if (remainingSeats <= 0) {
      setError('No seats available. Upgrade your plan to add more members.')
      return
    }

    setLoading(true)
    setError('')

    const { error: inviteError } = await inviteMember(email.trim(), role)

    setLoading(false)

    if (inviteError) {
      setError(inviteError.message || 'Failed to send invite')
      return
    }

    setEmail('')
    setRole('member')
  }

  const copyInviteLink = (invite) => {
    const link = `${window.location.origin}/invite/${invite.token}`
    navigator.clipboard.writeText(link)
    setCopied(invite.id)
    toast.success('Invite link copied!')
    setTimeout(() => setCopied(null), 2000)
  }

  if (!isOpen) return null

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
          className="bg-gray-900 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <FiUserPlus className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-white">Invite Members</h2>
                <p className="text-sm text-gray-400">
                  {remainingSeats} seat{remainingSeats !== 1 ? 's' : ''} available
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
          <div className="p-6 overflow-y-auto max-h-[60vh]">
            {/* Invite Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Role
                </label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('member')}
                    className={`flex-1 py-3 rounded-xl border-2 transition-all ${
                      role === 'member'
                        ? 'border-green-500 bg-green-500/10 text-green-400'
                        : 'border-gray-700 text-gray-400 hover:border-gray-600'
                    }`}
                  >
                    <p className="font-medium">Member</p>
                    <p className="text-xs opacity-70">Can view & share jobs</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`flex-1 py-3 rounded-xl border-2 transition-all ${
                      role === 'admin'
                        ? 'border-green-500 bg-green-500/10 text-green-400'
                        : 'border-gray-700 text-gray-400 hover:border-gray-600'
                    }`}
                  >
                    <p className="font-medium">Admin</p>
                    <p className="text-xs opacity-70">Can manage members</p>
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-400 text-sm">
                  <FiAlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || remainingSeats <= 0}
                className="w-full py-3 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <FiUserPlus className="w-4 h-4" />
                    Send Invite
                  </>
                )}
              </button>
            </form>

            {/* Pending Invites */}
            {pendingInvites.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-medium text-gray-300 mb-3">
                  Pending Invites ({pendingInvites.length})
                </h3>
                <div className="space-y-2">
                  {pendingInvites.map(invite => (
                    <div
                      key={invite.id}
                      className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
                    >
                      <div>
                        <p className="text-white text-sm">{invite.email}</p>
                        <p className="text-xs text-gray-500">
                          {invite.role} • Expires {new Date(invite.expires_at).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={() => copyInviteLink(invite)}
                        className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                        title="Copy invite link"
                      >
                        {copied === invite.id ? (
                          <FiCheck className="w-4 h-4 text-green-400" />
                        ) : (
                          <FiCopy className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-800 bg-gray-900/50">
            <p className="text-xs text-gray-500 text-center">
              Invites expire after 7 days. Members will get full access to team features.
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default InviteMemberModal
