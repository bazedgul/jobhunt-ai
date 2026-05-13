import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiCheck, FiX, FiUsers, FiAlertCircle, FiLoader } from 'react-icons/fi'
import { HiOutlineBuildingOffice2 } from 'react-icons/hi2'
import { useAuth } from '../context/AuthContext'
import { useOrganization } from '../context/OrganizationContext'
import { orgInvitesApi } from '../lib/organizationApi'
import { ORG_PLANS } from '../lib/payments'

const AcceptInvitePage = ({ token, setActiveTab, onClearInviteToken }) => {
  const { user, loading: authLoading } = useAuth()
  const { acceptInvite } = useOrganization()

  const [invite, setInvite] = useState(null)
  const [loading, setLoading] = useState(true)
  const [accepting, setAccepting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Load invite details
  useEffect(() => {
    const loadInvite = async () => {
      setLoading(true)
      const { data, error } = await orgInvitesApi.getByToken(token)

      if (error || !data) {
        setError('Invalid or expired invite link')
        setLoading(false)
        return
      }

      if (data.status !== 'pending') {
        setError('This invite has already been used')
        setLoading(false)
        return
      }

      if (new Date(data.expires_at) < new Date()) {
        setError('This invite has expired')
        setLoading(false)
        return
      }

      setInvite(data)
      setLoading(false)
    }

    loadInvite()
  }, [token])

  const handleAccept = async () => {
    if (!user) {
      // User needs to login first - this should be handled by auth flow
      setError('Please sign in to accept this invite')
      return
    }

    setAccepting(true)
    setError('')

    const { data, error: acceptError } = await acceptInvite(token)

    setAccepting(false)

    if (acceptError) {
      setError(typeof acceptError === 'string' ? acceptError : acceptError.message || 'Failed to accept invite')
      return
    }

    setSuccess(true)

    // Clear the invite token and redirect to org dashboard after success
    setTimeout(() => {
      if (onClearInviteToken) onClearInviteToken()
      setActiveTab('orgDashboard')
    }, 2000)
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (error && !invite) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gray-900 rounded-2xl p-8 max-w-md w-full text-center"
        >
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FiAlertCircle className="w-8 h-8 text-red-400" />
          </div>
          <h1 className="text-xl font-semibold text-white mb-2">Invalid Invite</h1>
          <p className="text-gray-400 mb-6">{error}</p>
          <button
            onClick={() => {
              if (onClearInviteToken) onClearInviteToken()
              setActiveTab('organizations')
            }}
            className="px-6 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
          >
            Go to Organizations
          </button>
        </motion.div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gray-900 rounded-2xl p-8 max-w-md w-full text-center"
        >
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FiCheck className="w-8 h-8 text-green-400" />
          </div>
          <h1 className="text-xl font-semibold text-white mb-2">Welcome to the team!</h1>
          <p className="text-gray-400 mb-4">
            You've joined <strong className="text-white">{invite?.organization?.name}</strong>
          </p>
          <p className="text-sm text-gray-500">Redirecting to dashboard...</p>
        </motion.div>
      </div>
    )
  }

  const org = invite?.organization
  const plan = org ? (ORG_PLANS[org.plan] || ORG_PLANS.free) : null

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-gray-900 rounded-2xl p-8 max-w-md w-full"
      >
        {/* Organization Info */}
        <div className="text-center mb-6">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            {org?.logo_url ? (
              <img src={org.logo_url} alt={org.name} className="w-full h-full rounded-2xl object-cover" />
            ) : (
              <HiOutlineBuildingOffice2 className="w-10 h-10 text-white" />
            )}
          </div>

          <h1 className="text-2xl font-bold text-white mb-2">
            Join {org?.name}
          </h1>
          <p className="text-gray-400">
            You've been invited to join as <strong className="text-white capitalize">{invite?.role}</strong>
          </p>
        </div>

        {/* Plan Badge */}
        {plan && (
          <div className={`p-4 rounded-xl mb-6 ${
            org.plan === 'master' ? 'bg-purple-500/10 border border-purple-500/30' :
            org.plan === 'pro' ? 'bg-blue-500/10 border border-blue-500/30' :
            'bg-gray-800/50 border border-gray-700/50'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`font-medium ${
                  org.plan === 'master' ? 'text-purple-400' :
                  org.plan === 'pro' ? 'text-blue-400' :
                  'text-gray-400'
                }`}>
                  {plan.name}
                </p>
                <p className="text-sm text-gray-500">Organization Plan</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400">
                  {plan.jobsPerMember === -1 ? 'Unlimited' : plan.jobsPerMember} jobs/month
                </p>
                {plan.limits?.aiAnalysis && (
                  <p className="text-xs text-gray-500">AI features included</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Features */}
        <div className="space-y-2 mb-6">
          <p className="text-sm text-gray-500 mb-2">As a team member you can:</p>
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <FiCheck className="w-4 h-4 text-green-400" />
            Share and collaborate on job opportunities
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <FiCheck className="w-4 h-4 text-green-400" />
            Access team analytics and insights
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <FiCheck className="w-4 h-4 text-green-400" />
            Use {plan?.name || 'team'} features
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm mb-4 p-3 bg-red-500/10 rounded-lg">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            {typeof error === 'string' ? error : error.message || 'Something went wrong'}
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={handleAccept}
            disabled={accepting}
            className="w-full py-3 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
          >
            {accepting ? (
              <>
                <FiLoader className="w-4 h-4 animate-spin" />
                Joining...
              </>
            ) : !user ? (
              <>
                <FiUsers className="w-4 h-4" />
                Sign in to Join
              </>
            ) : (
              <>
                <FiCheck className="w-4 h-4" />
                Accept Invite
              </>
            )}
          </button>

          <button
            onClick={() => {
              if (onClearInviteToken) onClearInviteToken()
              setActiveTab('dashboard')
            }}
            className="w-full py-3 text-gray-400 hover:text-white transition-colors"
          >
            Decline
          </button>
        </div>

        {/* Login hint */}
        {!user && (
          <p className="text-center text-sm text-gray-500 mt-4">
            You need to sign in or create an account to accept this invite.
          </p>
        )}
      </motion.div>
    </div>
  )
}

export default AcceptInvitePage
