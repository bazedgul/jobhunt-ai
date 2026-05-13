import { FiActivity, FiUserPlus, FiBriefcase, FiTrash2, FiSettings, FiUserMinus, FiShield } from 'react-icons/fi'
import { formatDistanceToNow } from 'date-fns'
import { useOrganization } from '../../context/OrganizationContext'

const getActivityIcon = (action) => {
  switch (action) {
    case 'org_created':
      return <FiActivity className="w-4 h-4 text-blue-400" />
    case 'member_joined':
      return <FiUserPlus className="w-4 h-4 text-green-400" />
    case 'member_invited':
      return <FiUserPlus className="w-4 h-4 text-yellow-400" />
    case 'member_removed':
      return <FiUserMinus className="w-4 h-4 text-red-400" />
    case 'role_changed':
      return <FiShield className="w-4 h-4 text-purple-400" />
    case 'job_shared':
      return <FiBriefcase className="w-4 h-4 text-purple-400" />
    case 'job_deleted':
      return <FiTrash2 className="w-4 h-4 text-red-400" />
    case 'job_assigned':
      return <FiBriefcase className="w-4 h-4 text-blue-400" />
    case 'settings_changed':
      return <FiSettings className="w-4 h-4 text-gray-400" />
    default:
      return <FiActivity className="w-4 h-4 text-gray-400" />
  }
}

const getActivityMessage = (activity) => {
  const userName = activity.user?.name || activity.user?.email?.split('@')[0] || 'Someone'
  const details = activity.details || {}

  switch (activity.action) {
    case 'org_created':
      return <><strong className="text-white">{userName}</strong> created the organization</>
    case 'member_joined':
      return <><strong className="text-white">{userName}</strong> joined as {details.role || 'member'}</>
    case 'member_invited':
      return <><strong className="text-white">{userName}</strong> invited {details.email}</>
    case 'member_removed':
      return <><strong className="text-white">{userName}</strong> removed {details.email || 'a member'}</>
    case 'role_changed':
      return <><strong className="text-white">{userName}</strong> role changed to {details.newRole}</>
    case 'job_shared':
      return <><strong className="text-white">{userName}</strong> shared <span className="text-blue-400">{details.title || 'a job'}</span></>
    case 'job_deleted':
      return <><strong className="text-white">{userName}</strong> deleted <span className="text-red-400">{details.title || 'a job'}</span></>
    case 'job_assigned':
      return <><strong className="text-white">{userName}</strong> assigned <span className="text-blue-400">{details.title || 'a job'}</span></>
    case 'settings_changed':
      return <><strong className="text-white">{userName}</strong> updated settings</>
    default:
      return <><strong className="text-white">{userName}</strong> performed an action</>
  }
}

const ActivityItem = ({ activity }) => (
  <div className="flex items-start gap-3 py-3">
    <div className="p-2 bg-gray-800 rounded-lg flex-shrink-0">
      {getActivityIcon(activity.action)}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm text-gray-300">
        {getActivityMessage(activity)}
      </p>
      <p className="text-xs text-gray-500 mt-0.5">
        {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
      </p>
    </div>
  </div>
)

const OrgActivityFeed = ({ limit = 10, showLoadMore = true }) => {
  const { activity, loadMoreActivity } = useOrganization()

  const displayedActivity = limit ? activity.slice(0, limit) : activity

  if (displayedActivity.length === 0) {
    return (
      <div className="text-center py-8">
        <FiActivity className="w-8 h-8 text-gray-600 mx-auto mb-2" />
        <p className="text-gray-500">No activity yet</p>
        <p className="text-xs text-gray-600">Actions will appear here as your team works together</p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <div className="divide-y divide-gray-800">
        {displayedActivity.map(item => (
          <ActivityItem key={item.id} activity={item} />
        ))}
      </div>

      {showLoadMore && activity.length >= limit && (
        <button
          onClick={loadMoreActivity}
          className="w-full py-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
        >
          Load more activity
        </button>
      )}
    </div>
  )
}

export default OrgActivityFeed
