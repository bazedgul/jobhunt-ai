import { useState } from 'react'
import { FiMoreVertical, FiUser, FiShield, FiStar, FiTrash2, FiUserMinus } from 'react-icons/fi'
import { useOrganization } from '../../context/OrganizationContext'
import { useAuth } from '../../context/AuthContext'

const OrgMemberCard = ({ member, onRemove, onChangeRole }) => {
  const { currentOrg, isOrgOwner, isOrgAdmin } = useOrganization()
  const { user } = useAuth()

  const [showMenu, setShowMenu] = useState(false)

  const isMe = member.userId === user?.id
  const isOwner = member.role === 'owner'
  const canManage = (isOrgOwner() || isOrgAdmin()) && !isOwner && !isMe

  const getRoleIcon = () => {
    switch (member.role) {
      case 'owner':
        return <FiStar className="w-4 h-4 text-yellow-400" />
      case 'admin':
        return <FiShield className="w-4 h-4 text-blue-400" />
      default:
        return <FiUser className="w-4 h-4 text-gray-400" />
    }
  }

  const getRoleBadgeColor = () => {
    switch (member.role) {
      case 'owner':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      case 'admin':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    }
  }

  const jobsLimit = currentOrg?.jobs_per_member === -1 ? 'Unlimited' : currentOrg?.jobs_per_member
  const jobsUsed = member.jobsSharedThisMonth || 0
  const jobsPercent = currentOrg?.jobs_per_member === -1 ? 0 : Math.min(100, (jobsUsed / currentOrg?.jobs_per_member) * 100)

  return (
    <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
            {member.name?.[0]?.toUpperCase() || member.email?.[0]?.toUpperCase() || 'U'}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-white">
                {member.name || member.email?.split('@')[0]}
              </span>
              {isMe && (
                <span className="px-1.5 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded">
                  You
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">{member.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Role Badge */}
          <span className={`px-2 py-1 rounded-lg text-xs border flex items-center gap-1 ${getRoleBadgeColor()}`}>
            {getRoleIcon()}
            {member.role}
          </span>

          {/* Actions Menu */}
          {canManage && (
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <FiMoreVertical className="w-4 h-4 text-gray-400" />
              </button>

              {showMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowMenu(false)}
                  />
                  <div className="absolute right-0 top-full mt-1 w-48 bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-20 py-1">
                    {/* Change Role */}
                    {isOrgOwner() && member.role !== 'admin' && (
                      <button
                        onClick={() => {
                          onChangeRole(member.userId, 'admin')
                          setShowMenu(false)
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-2"
                      >
                        <FiShield className="w-4 h-4" />
                        Make Admin
                      </button>
                    )}

                    {isOrgOwner() && member.role === 'admin' && (
                      <button
                        onClick={() => {
                          onChangeRole(member.userId, 'member')
                          setShowMenu(false)
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-2"
                      >
                        <FiUser className="w-4 h-4" />
                        Make Member
                      </button>
                    )}

                    {/* Remove */}
                    <button
                      onClick={() => {
                        onRemove(member.userId)
                        setShowMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                    >
                      <FiUserMinus className="w-4 h-4" />
                      Remove Member
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Leave button for self (non-owner) */}
          {isMe && !isOwner && (
            <button
              onClick={() => onRemove(member.userId)}
              className="p-2 hover:bg-red-500/10 rounded-lg transition-colors"
              title="Leave organization"
            >
              <FiTrash2 className="w-4 h-4 text-red-400" />
            </button>
          )}
        </div>
      </div>

      {/* Jobs Progress */}
      <div className="mt-3 pt-3 border-t border-gray-700/50">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-gray-500">Jobs shared this month</span>
          <span className="text-gray-400">
            {jobsUsed} / {jobsLimit}
          </span>
        </div>
        <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              jobsPercent > 80 ? 'bg-red-500' : jobsPercent > 50 ? 'bg-yellow-500' : 'bg-green-500'
            }`}
            style={{ width: `${jobsPercent}%` }}
          />
        </div>
      </div>
    </div>
  )
}

export default OrgMemberCard
