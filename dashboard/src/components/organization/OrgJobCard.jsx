import { useState } from 'react'
import { FiMapPin, FiDollarSign, FiClock, FiUser, FiMoreVertical, FiTrash2, FiExternalLink, FiMessageSquare } from 'react-icons/fi'
import { formatDistanceToNow } from 'date-fns'
import { useOrganization } from '../../context/OrganizationContext'
import { useAuth } from '../../context/AuthContext'

const OrgJobCard = ({ sharedJob, onDelete, onAssign, onClick }) => {
  const { isOrgAdmin } = useOrganization()
  const { user } = useAuth()

  const [showMenu, setShowMenu] = useState(false)

  const { job, sharedBy, assignedTo, teamNotes, createdAt } = sharedJob

  const isMyShare = sharedBy?.id === user?.id
  const canManage = isOrgAdmin() || isMyShare

  const getStatusColor = (status) => {
    switch (status) {
      case 'saved':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
      case 'applied':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'interview':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
      case 'offer':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'rejected':
        return 'bg-red-500/20 text-red-400 border-red-500/30'
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    }
  }

  const formatSalary = (min, max) => {
    if (!min && !max) return null
    const format = (n) => {
      if (n >= 1000) return `$${(n / 1000).toFixed(0)}k`
      return `$${n}`
    }
    if (min && max) return `${format(min)} - ${format(max)}`
    if (min) return `${format(min)}+`
    return `Up to ${format(max)}`
  }

  return (
    <div
      className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer group"
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          {/* Title & Company */}
          <h3 className="font-semibold text-white truncate group-hover:text-blue-400 transition-colors">
            {job?.title || 'Untitled Job'}
          </h3>
          <p className="text-sm text-gray-400">{job?.company || 'Unknown Company'}</p>

          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-500">
            {job?.location && (
              <span className="flex items-center gap-1">
                <FiMapPin className="w-3 h-3" />
                {job.location}
              </span>
            )}
            {(job?.salary_min || job?.salary_max) && (
              <span className="flex items-center gap-1">
                <FiDollarSign className="w-3 h-3" />
                {formatSalary(job.salary_min, job.salary_max)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <FiClock className="w-3 h-3" />
              {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
          {/* Status Badge */}
          <span className={`px-2 py-1 rounded-lg text-xs border capitalize ${getStatusColor(job?.status)}`}>
            {job?.status || 'saved'}
          </span>

          {/* Actions Menu */}
          {canManage && (
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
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
                    {job?.url && (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-2"
                      >
                        <FiExternalLink className="w-4 h-4" />
                        Open Original
                      </a>
                    )}

                    <button
                      onClick={() => {
                        onDelete(sharedJob.id)
                        setShowMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                    >
                      <FiTrash2 className="w-4 h-4" />
                      Delete from Team
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Team Notes */}
      {teamNotes && (
        <div className="mt-3 p-2 bg-gray-700/30 rounded-lg flex items-start gap-2">
          <FiMessageSquare className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-gray-400 line-clamp-2">{teamNotes}</p>
        </div>
      )}

      {/* Footer - Shared By & Assigned To */}
      <div className="mt-3 pt-3 border-t border-gray-700/50 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <FiUser className="w-3 h-3" />
          Shared by {sharedBy?.name || sharedBy?.email?.split('@')[0]}
        </div>

        {assignedTo && (
          <div className="flex items-center gap-1 px-2 py-1 bg-blue-500/10 rounded text-xs text-blue-400">
            Assigned to {assignedTo?.name || assignedTo?.email?.split('@')[0]}
          </div>
        )}
      </div>
    </div>
  )
}

export default OrgJobCard
