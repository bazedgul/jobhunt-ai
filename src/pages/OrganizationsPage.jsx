import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiPlus, FiUsers, FiBriefcase, FiSettings, FiChevronRight, FiMail, FiStar, FiShield } from 'react-icons/fi'
import { HiOutlineBuildingOffice2 } from 'react-icons/hi2'
import { useOrganization } from '../context/OrganizationContext'
import { CreateOrgModal } from '../components/organization'
import { ORG_PLANS } from '../lib/payments'

const OrganizationCard = ({ org, onClick }) => {
  const plan = ORG_PLANS[org.plan] || ORG_PLANS.free

  const getRoleIcon = () => {
    switch (org.myRole) {
      case 'owner':
        return <FiStar className="w-3 h-3 text-yellow-400" />
      case 'admin':
        return <FiShield className="w-3 h-3 text-blue-400" />
      default:
        return null
    }
  }

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700/50 hover:border-gray-600 cursor-pointer transition-colors group"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          {/* Logo or Icon */}
          <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
            {org.logo_url ? (
              <img src={org.logo_url} alt={org.name} className="w-full h-full rounded-xl object-cover" />
            ) : (
              <HiOutlineBuildingOffice2 className="w-7 h-7 text-white" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-white group-hover:text-blue-400 transition-colors">
                {org.name}
              </h3>
              {getRoleIcon()}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className={`px-2 py-0.5 rounded text-xs ${
                org.plan === 'master' ? 'bg-purple-500/20 text-purple-400' :
                org.plan === 'pro' ? 'bg-blue-500/20 text-blue-400' :
                'bg-gray-500/20 text-gray-400'
              }`}>
                {plan.name}
              </span>
              <span className="text-sm text-gray-500 capitalize">{org.myRole}</span>
            </div>
          </div>
        </div>

        <FiChevronRight className="w-5 h-5 text-gray-600 group-hover:text-gray-400 transition-colors" />
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-700/50">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <FiUsers className="w-4 h-4" />
          <span>{org.memberCount || 1} / {org.max_members}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <FiBriefcase className="w-4 h-4" />
          <span>{org.jobsCount || 0} jobs</span>
        </div>
        {org.myJobsShared > 0 && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>{org.myJobsShared} shared by you</span>
          </div>
        )}
      </div>
    </motion.div>
  )
}

const InviteCard = ({ invite, onAccept, onDecline, accepting, declining }) => (
  <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
          {invite.organization?.logo_url ? (
            <img src={invite.organization.logo_url} alt="" className="w-full h-full rounded-xl object-cover" />
          ) : (
            <HiOutlineBuildingOffice2 className="w-6 h-6 text-white" />
          )}
        </div>
        <div>
          <p className="font-medium text-white">
            {invite.organization?.name || 'Organization'}
          </p>
          <p className="text-sm text-gray-400">
            Invited as <span className="capitalize text-yellow-400">{invite.role}</span>
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onDecline(invite.token)}
          disabled={accepting || declining}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
        >
          {declining ? 'Declining...' : 'Decline'}
        </button>
        <button
          onClick={() => onAccept(invite.token)}
          disabled={accepting || declining}
          className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 text-black font-medium rounded-lg transition-colors flex items-center gap-2"
        >
          {accepting ? (
            <>
              <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              Joining...
            </>
          ) : (
            'Accept'
          )}
        </button>
      </div>
    </div>
  </div>
)

// Skeleton Loading Component
const OrgCardSkeleton = () => (
  <div className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700/50 animate-pulse">
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 bg-gray-700 rounded-xl" />
        <div>
          <div className="h-5 w-32 bg-gray-700 rounded mb-2" />
          <div className="flex items-center gap-2">
            <div className="h-4 w-16 bg-gray-700 rounded" />
            <div className="h-4 w-12 bg-gray-700 rounded" />
          </div>
        </div>
      </div>
      <div className="w-5 h-5 bg-gray-700 rounded" />
    </div>
    <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-700/50">
      <div className="h-4 w-20 bg-gray-700 rounded" />
      <div className="h-4 w-16 bg-gray-700 rounded" />
    </div>
  </div>
)

const OrganizationsPage = ({ setActiveTab }) => {
  const { organizations, myInvites, acceptInvite, declineInvite, loading, switchToOrganization } = useOrganization()

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [acceptingToken, setAcceptingToken] = useState(null)
  const [decliningToken, setDecliningToken] = useState(null)

  const handleOrgClick = async (org) => {
    await switchToOrganization(org)
    if (setActiveTab) setActiveTab('orgDashboard')
  }

  const handleAcceptInvite = async (token) => {
    setAcceptingToken(token)
    await acceptInvite(token)
    setAcceptingToken(null)
  }

  const handleDeclineInvite = async (token) => {
    setDecliningToken(token)
    await declineInvite(token)
    setDecliningToken(null)
  }

  // Skeleton Loading
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="h-8 w-48 bg-gray-700 rounded mb-2 animate-pulse" />
            <div className="h-4 w-64 bg-gray-700/50 rounded animate-pulse" />
          </div>
          <div className="h-10 w-44 bg-gray-700 rounded-xl animate-pulse" />
        </div>

        {/* Cards Skeleton */}
        <div className="space-y-4">
          <OrgCardSkeleton />
          <OrgCardSkeleton />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Organizations</h1>
          <p className="text-gray-400 mt-1">Collaborate with your team on job hunting</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors"
        >
          <FiPlus className="w-4 h-4" />
          Create Organization
        </button>
      </div>

      {/* Pending Invites */}
      {myInvites.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">Pending Invites</h2>
          <div className="space-y-3">
            {myInvites.map(invite => (
              <InviteCard
                key={invite.id}
                invite={invite}
                onAccept={handleAcceptInvite}
                onDecline={handleDeclineInvite}
                accepting={acceptingToken === invite.token}
                declining={decliningToken === invite.token}
              />
            ))}
          </div>
        </div>
      )}

      {/* Organizations List */}
      {organizations.length > 0 ? (
        <div className="space-y-4">
          {organizations.map(org => (
            <OrganizationCard
              key={org.id}
              org={org}
              onClick={() => handleOrgClick(org)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-gray-800/30 rounded-2xl border border-gray-700/50">
          <HiOutlineBuildingOffice2 className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No organizations yet</h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            Create an organization to collaborate with friends or colleagues on your job search
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors"
          >
            <FiPlus className="w-5 h-5" />
            Create Your First Organization
          </button>
        </div>
      )}

      {/* Create Modal */}
      <CreateOrgModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  )
}

export default OrganizationsPage
