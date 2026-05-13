import { useState, useEffect } from 'react'
import { FiArrowLeft, FiTrash2, FiSave, FiAlertTriangle, FiUpload, FiCreditCard, FiUsers } from 'react-icons/fi'
import { HiOutlineBuildingOffice2 } from 'react-icons/hi2'
import { useOrganization } from '../context/OrganizationContext'
import { ORG_PLANS, openOrgCheckout } from '../lib/payments'
import { useSubscription } from '../hooks/useSubscription.jsx'
import toast from 'react-hot-toast'

const OrganizationSettings = ({ setActiveTab }) => {
  const { currentOrg, updateOrganization, deleteOrganization, members, isOrgOwner } = useOrganization()
  const { subscription } = useSubscription()

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
  })
  const [loading, setLoading] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  // Load form data from currentOrg
  useEffect(() => {
    if (currentOrg) {
      setFormData({
        name: currentOrg.name,
        slug: currentOrg.slug,
        description: currentOrg.description || '',
      })
    }
  }, [currentOrg])

  // Redirect if no org or not owner
  useEffect(() => {
    if (!currentOrg) {
      setActiveTab('organizations')
    } else if (!isOrgOwner()) {
      setActiveTab('orgDashboard')
    }
  }, [currentOrg, isOrgOwner, setActiveTab])

  if (!currentOrg || !isOrgOwner()) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400">Redirecting...</p>
      </div>
    )
  }

  const plan = ORG_PLANS[currentOrg.plan] || ORG_PLANS.free

  const handleSave = async () => {
    setLoading(true)
    const { error } = await updateOrganization(currentOrg.id, formData)
    setLoading(false)

    if (error) {
      toast.error(error.message || 'Failed to update')
    } else {
      toast.success('Settings saved!')
    }
  }

  const handleDelete = async () => {
    if (deleteConfirmText !== currentOrg.name) {
      toast.error('Please type the organization name to confirm')
      return
    }

    setLoading(true)
    const { error } = await deleteOrganization(currentOrg.id)
    setLoading(false)

    if (error) {
      toast.error(error.message || 'Failed to delete')
    } else {
      toast.success('Organization deleted')
      setActiveTab('organizations')
    }
  }

  const handleUpgrade = (newPlan) => {
    const memberCount = members.length
    openOrgCheckout(newPlan, memberCount, {
      email: currentOrg.owner_email,
      orgId: currentOrg.id,
      orgName: currentOrg.name,
      yearly: false
    })
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => setActiveTab('orgDashboard')}
          className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
        >
          <FiArrowLeft className="w-5 h-5 text-gray-400" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">Organization Settings</h1>
          <p className="text-gray-400">{currentOrg.name}</p>
        </div>
      </div>

      {/* General Settings */}
      <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/50 mb-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <HiOutlineBuildingOffice2 className="w-5 h-5" />
          General
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Organization Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              URL Slug
            </label>
            <div className="flex items-center gap-2">
              <span className="text-gray-500">jobhuntai.com/org/</span>
              <input
                type="text"
                value={formData.slug}
                onChange={e => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            <FiSave className="w-4 h-4" />
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Plan & Billing */}
      <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/50 mb-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <FiCreditCard className="w-5 h-5" />
          Plan & Billing
        </h2>

        <div className="p-4 bg-gray-800/50 rounded-xl mb-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">{plan.name}</p>
              <p className="text-sm text-gray-400">
                {plan.pricePerSeat > 0 ? `$${plan.pricePerSeat}/seat/month` : 'Free plan'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">
                <FiUsers className="w-4 h-4 inline mr-1" />
                {members.length} / {currentOrg.max_members} seats
              </p>
              <p className="text-sm text-gray-400">
                {currentOrg.jobs_per_member === -1 ? 'Unlimited' : currentOrg.jobs_per_member} jobs/member
              </p>
            </div>
          </div>
        </div>

        {currentOrg.plan !== 'master' && (
          <div className="grid grid-cols-2 gap-4">
            {currentOrg.plan === 'free' && (
              <button
                onClick={() => handleUpgrade('pro')}
                className="p-4 border border-blue-500/30 bg-blue-500/10 rounded-xl hover:bg-blue-500/20 transition-colors text-left"
              >
                <p className="font-medium text-blue-400">Upgrade to Pro</p>
                <p className="text-sm text-gray-400">$7/seat/month</p>
                <p className="text-xs text-gray-500 mt-1">100 jobs/member, team analytics</p>
              </button>
            )}
            <button
              onClick={() => handleUpgrade('master')}
              className="p-4 border border-purple-500/30 bg-purple-500/10 rounded-xl hover:bg-purple-500/20 transition-colors text-left"
            >
              <p className="font-medium text-purple-400">Upgrade to Master</p>
              <p className="text-sm text-gray-400">$15/seat/month</p>
              <p className="text-xs text-gray-500 mt-1">Unlimited jobs, premium AI</p>
            </button>
          </div>
        )}
      </div>

      {/* Danger Zone */}
      <div className="bg-red-500/10 rounded-2xl p-6 border border-red-500/30">
        <h2 className="text-lg font-semibold text-red-400 mb-4 flex items-center gap-2">
          <FiAlertTriangle className="w-5 h-5" />
          Danger Zone
        </h2>

        {!showDeleteConfirm ? (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center gap-2 px-4 py-2 border border-red-500 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors"
          >
            <FiTrash2 className="w-4 h-4" />
            Delete Organization
          </button>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
              <p className="text-red-400 font-medium mb-2">Are you sure?</p>
              <ul className="text-sm text-gray-300 space-y-1">
                <li>- All {members.length} members will be removed</li>
                <li>- All shared jobs will be permanently deleted</li>
                <li>- All team activity history will be lost</li>
                <li>- This action cannot be undone</li>
              </ul>
            </div>
            <p className="text-gray-400 text-sm">
              Type <strong className="text-white">{currentOrg.name}</strong> to confirm:
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              placeholder={currentOrg.name}
              className="w-full px-4 py-3 bg-gray-800 border border-red-500/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false)
                  setDeleteConfirmText('')
                }}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={loading || deleteConfirmText !== currentOrg.name}
                className="flex items-center gap-2 px-6 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-lg transition-colors"
              >
                <FiTrash2 className="w-4 h-4" />
                {loading ? 'Deleting...' : 'Delete Organization'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default OrganizationSettings
