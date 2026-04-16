import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiSettings, FiUserPlus, FiArrowLeft, FiUsers, FiBriefcase, FiActivity, FiStar, FiGrid, FiList } from 'react-icons/fi'
import { HiOutlineBuildingOffice2 } from 'react-icons/hi2'
import { useOrganization } from '../context/OrganizationContext'
import {
  OrgStatsCards,
  OrgStatsBar,
  OrgMemberCard,
  OrgJobCard,
  OrgActivityFeed,
  InviteMemberModal,
  DeleteSharedJobModal
} from '../components/organization'
import { ORG_PLANS } from '../lib/payments'

const OrganizationDashboard = ({ setActiveTab: setAppTab }) => {
  const {
    currentOrg,
    members,
    sharedJobs,
    isOrgAdmin,
    isOrgOwner,
    removeMember,
    updateMemberRole,
    loading
  } = useOrganization()

  const [activeTab, setActiveTab] = useState('overview')
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [jobToDelete, setJobToDelete] = useState(null)
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'

  // Redirect to organizations list if no current org after loading
  useEffect(() => {
    if (!loading && !currentOrg) {
      setAppTab('organizations')
    }
  }, [loading, currentOrg, setAppTab])

  // Skeleton Loading
  if (loading || !currentOrg) {
    return (
      <div className="max-w-6xl mx-auto animate-pulse">
        {/* Header Skeleton */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-10 h-10 bg-gray-700 rounded-lg" />
          <div className="flex items-center gap-4 flex-1">
            <div className="w-12 h-12 bg-gray-700 rounded-xl" />
            <div>
              <div className="h-7 w-48 bg-gray-700 rounded mb-2" />
              <div className="h-4 w-32 bg-gray-700/50 rounded" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-10 w-24 bg-gray-700 rounded-lg" />
            <div className="h-10 w-10 bg-gray-700 rounded-lg" />
          </div>
        </div>

        {/* Stats Skeleton */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[1,2,3,4].map(i => (
            <div key={i} className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">
              <div className="h-4 w-20 bg-gray-700 rounded mb-2" />
              <div className="h-8 w-16 bg-gray-700 rounded" />
            </div>
          ))}
        </div>

        {/* Tabs Skeleton */}
        <div className="flex gap-4 mb-6 border-b border-gray-800 pb-2">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-8 w-24 bg-gray-700 rounded" />
          ))}
        </div>

        {/* Content Skeleton */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/50">
            <div className="h-6 w-32 bg-gray-700 rounded mb-4" />
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="h-16 bg-gray-700/50 rounded-xl" />
              ))}
            </div>
          </div>
          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/50">
            <div className="h-6 w-32 bg-gray-700 rounded mb-4" />
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="h-12 bg-gray-700/50 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const plan = ORG_PLANS[currentOrg.plan] || ORG_PLANS.free

  const tabs = [
    { id: 'overview', label: 'Overview', icon: FiGrid },
    { id: 'jobs', label: 'Team Jobs', icon: FiBriefcase, count: sharedJobs.length },
    { id: 'members', label: 'Members', icon: FiUsers, count: members.length },
    { id: 'activity', label: 'Activity', icon: FiActivity },
  ]

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => setAppTab('organizations')}
          className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
        >
          <FiArrowLeft className="w-5 h-5 text-gray-400" />
        </button>

        <div className="flex items-center gap-4 flex-1">
          {/* Logo */}
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
            {currentOrg.logo_url ? (
              <img src={currentOrg.logo_url} alt={currentOrg.name} className="w-full h-full rounded-xl object-cover" />
            ) : (
              <HiOutlineBuildingOffice2 className="w-6 h-6 text-white" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white">{currentOrg.name}</h1>
              <span className={`px-2 py-0.5 rounded text-xs ${
                currentOrg.plan === 'master' ? 'bg-purple-500/20 text-purple-400' :
                currentOrg.plan === 'pro' ? 'bg-blue-500/20 text-blue-400' :
                'bg-gray-500/20 text-gray-400'
              }`}>
                {plan.name}
              </span>
            </div>
            {currentOrg.description && (
              <p className="text-sm text-gray-400">{currentOrg.description}</p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {isOrgAdmin() && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors"
            >
              <FiUserPlus className="w-4 h-4" />
              Invite
            </button>
          )}

          {isOrgOwner() && (
            <button
              onClick={() => setAppTab('orgSettings')}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
            >
              <FiSettings className="w-5 h-5 text-gray-400" />
            </button>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      <OrgStatsBar />

      {/* Tabs */}
      <div className="flex items-center gap-1 mt-6 mb-6 border-b border-gray-800">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-gray-400 hover:text-gray-300'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {tab.count !== undefined && (
              <span className="px-1.5 py-0.5 bg-gray-800 rounded text-xs">{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <OrgStatsCards />

            <div className="grid md:grid-cols-2 gap-6">
              {/* Recent Jobs */}
              <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/50">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <FiBriefcase className="w-5 h-5 text-purple-400" />
                  Recent Team Jobs
                </h3>
                {sharedJobs.length > 0 ? (
                  <div className="space-y-3">
                    {sharedJobs.slice(0, 5).map(job => (
                      <OrgJobCard
                        key={job.id}
                        sharedJob={job}
                        onDelete={() => setJobToDelete(job)}
                      />
                    ))}
                    {sharedJobs.length > 5 && (
                      <button
                        onClick={() => setActiveTab('jobs')}
                        className="w-full py-2 text-sm text-blue-400 hover:text-blue-300"
                      >
                        View all {sharedJobs.length} jobs
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No jobs shared yet</p>
                )}
              </div>

              {/* Recent Activity */}
              <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/50">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <FiActivity className="w-5 h-5 text-blue-400" />
                  Recent Activity
                </h3>
                <OrgActivityFeed limit={5} showLoadMore={false} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'jobs' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-gray-400">{sharedJobs.length} jobs shared</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <FiGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <FiList className="w-4 h-4" />
                </button>
              </div>
            </div>

            {sharedJobs.length > 0 ? (
              <div className={viewMode === 'grid' ? 'grid md:grid-cols-2 gap-4' : 'space-y-3'}>
                {sharedJobs.map(job => (
                  <OrgJobCard
                    key={job.id}
                    sharedJob={job}
                    onDelete={() => setJobToDelete(job)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-gray-800/30 rounded-2xl">
                <FiBriefcase className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">No jobs shared yet</h3>
                <p className="text-gray-400">Share jobs from your saved list to collaborate with your team</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'members' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-gray-400">{members.length} of {currentOrg.max_members} members</p>
              {isOrgAdmin() && (
                <button
                  onClick={() => setShowInviteModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500/20 text-green-400 hover:bg-green-500/30 rounded-lg transition-colors"
                >
                  <FiUserPlus className="w-4 h-4" />
                  Invite Member
                </button>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {members.map(member => (
                <OrgMemberCard
                  key={member.id}
                  member={member}
                  onRemove={removeMember}
                  onChangeRole={updateMemberRole}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/50">
            <OrgActivityFeed limit={50} />
          </div>
        )}
      </div>

      {/* Modals */}
      <InviteMemberModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
      />

      <DeleteSharedJobModal
        isOpen={!!jobToDelete}
        onClose={() => setJobToDelete(null)}
        sharedJob={jobToDelete}
      />
    </div>
  )
}

export default OrganizationDashboard
