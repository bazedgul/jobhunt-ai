import { FiUsers, FiBriefcase, FiMail, FiTrendingUp, FiCheckCircle, FiClock, FiAward } from 'react-icons/fi'
import { useOrganization } from '../../context/OrganizationContext'

const StatCard = ({ icon: Icon, label, value, subValue, color = 'blue' }) => {
  const colors = {
    blue: 'bg-blue-500/20 text-blue-400',
    green: 'bg-green-500/20 text-green-400',
    purple: 'bg-purple-500/20 text-purple-400',
    yellow: 'bg-yellow-500/20 text-yellow-400',
    red: 'bg-red-500/20 text-red-400',
  }

  return (
    <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${colors[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-white">{value}</p>
          <p className="text-sm text-gray-400">{label}</p>
          {subValue && (
            <p className="text-xs text-gray-500 mt-0.5">{subValue}</p>
          )}
        </div>
      </div>
    </div>
  )
}

const OrgStatsCards = () => {
  const { currentOrg, members, sharedJobs, orgStats, pendingInvites } = useOrganization()

  if (!currentOrg) return null

  const memberCount = members.length
  const maxMembers = currentOrg.max_members
  const jobsCount = sharedJobs.length
  const pendingCount = pendingInvites.length

  // Job status counts
  const statusCounts = orgStats?.jobsByStatus || {
    saved: 0,
    applied: 0,
    interview: 0,
    offer: 0,
    rejected: 0
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {/* Members */}
      <StatCard
        icon={FiUsers}
        label="Team Members"
        value={memberCount}
        subValue={`of ${maxMembers} max`}
        color="blue"
      />

      {/* Jobs Shared */}
      <StatCard
        icon={FiBriefcase}
        label="Jobs Shared"
        value={jobsCount}
        color="purple"
      />

      {/* Pending Invites */}
      {pendingCount > 0 && (
        <StatCard
          icon={FiMail}
          label="Pending Invites"
          value={pendingCount}
          color="yellow"
        />
      )}

      {/* Applied */}
      <StatCard
        icon={FiTrendingUp}
        label="Applications"
        value={statusCounts.applied || 0}
        color="blue"
      />

      {/* Interviews */}
      <StatCard
        icon={FiClock}
        label="Interviews"
        value={statusCounts.interview || 0}
        color="purple"
      />

      {/* Offers */}
      <StatCard
        icon={FiAward}
        label="Offers"
        value={statusCounts.offer || 0}
        color="green"
      />
    </div>
  )
}

export const OrgStatsBar = () => {
  const { currentOrg, members, sharedJobs, orgStats } = useOrganization()

  if (!currentOrg) return null

  const memberCount = members.length
  const maxMembers = currentOrg.max_members
  const jobsCount = sharedJobs.length
  const statusCounts = orgStats?.jobsByStatus || {}

  return (
    <div className="flex flex-wrap items-center gap-4 px-4 py-3 bg-gray-800/30 rounded-xl">
      <div className="flex items-center gap-2">
        <FiUsers className="w-4 h-4 text-blue-400" />
        <span className="text-sm text-gray-300">{memberCount}/{maxMembers} members</span>
      </div>
      <div className="w-px h-4 bg-gray-700" />
      <div className="flex items-center gap-2">
        <FiBriefcase className="w-4 h-4 text-purple-400" />
        <span className="text-sm text-gray-300">{jobsCount} jobs</span>
      </div>
      {(statusCounts.offer || 0) > 0 && (
        <>
          <div className="w-px h-4 bg-gray-700" />
          <div className="flex items-center gap-2">
            <FiAward className="w-4 h-4 text-green-400" />
            <span className="text-sm text-green-400">{statusCounts.offer} offers!</span>
          </div>
        </>
      )}
    </div>
  )
}

export default OrgStatsCards
