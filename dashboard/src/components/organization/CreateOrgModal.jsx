import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiX, FiUsers, FiCheck, FiAlertCircle } from 'react-icons/fi'
import { HiOutlineBuildingOffice2 } from 'react-icons/hi2'
import { useOrganization } from '../../context/OrganizationContext'
import { ORG_PLANS, calculateOrgPrice } from '../../lib/payments'
import { useSubscription } from '../../hooks/useSubscription.jsx'

const CreateOrgModal = ({ isOpen, onClose }) => {
  const { createOrganization } = useOrganization()
  const { subscription } = useSubscription()

  const [step, setStep] = useState(1) // 1: Info, 2: Plan
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    plan: 'free'
  })

  const handleNameChange = (e) => {
    const name = e.target.value
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    setFormData(prev => ({ ...prev, name, slug }))
  }

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      setError('Organization name is required')
      return
    }

    setLoading(true)
    setError('')

    const { data, error: createError } = await createOrganization(formData)

    setLoading(false)

    if (createError) {
      setError(createError.message || 'Failed to create organization')
      return
    }

    // Success - close modal
    onClose()
    setFormData({ name: '', slug: '', description: '', plan: 'free' })
    setStep(1)
  }

  const plans = [
    {
      id: 'free',
      name: 'Free Team',
      price: 0,
      members: '1-3',
      jobs: '20/member',
      features: ['Basic workspace', 'Share jobs', '7-day history']
    },
    {
      id: 'pro',
      name: 'Pro Team',
      price: 7,
      members: '3-10',
      jobs: '100/member',
      features: ['All Pro features', 'Team analytics', 'Real-time sync', '30-day history'],
      popular: true
    },
    {
      id: 'master',
      name: 'Master Team',
      price: 15,
      members: '5-30',
      jobs: 'Unlimited',
      features: ['All Master features', 'Premium AI', 'Custom branding', 'API access']
    }
  ]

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
          className="bg-gray-900 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <HiOutlineBuildingOffice2 className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-white">Create Organization</h2>
                <p className="text-sm text-gray-400">Step {step} of 2</p>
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
            {step === 1 && (
              <div className="space-y-4">
                {/* Organization Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Organization Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={handleNameChange}
                    placeholder="e.g., TechTeam, Job Hunters Club"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Slug */}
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
                      placeholder="my-team"
                      className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Description (optional)
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="What's this team about?"
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-red-400 text-sm">
                    <FiAlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <p className="text-gray-400 text-sm mb-4">
                  Choose a plan for your team. You can upgrade anytime.
                </p>

                <div className="grid gap-4">
                  {plans.map(plan => {
                    const isSelected = formData.plan === plan.id
                    const priceInfo = plan.price > 0
                      ? calculateOrgPrice(plan.id, 5, subscription?.plan)
                      : null

                    return (
                      <div
                        key={plan.id}
                        onClick={() => setFormData(prev => ({ ...prev, plan: plan.id }))}
                        className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                          isSelected
                            ? 'border-blue-500 bg-blue-500/10'
                            : 'border-gray-700 hover:border-gray-600 bg-gray-800/50'
                        }`}
                      >
                        {plan.popular && (
                          <span className="absolute -top-2 right-4 px-2 py-0.5 bg-blue-500 text-white text-xs rounded-full">
                            Popular
                          </span>
                        )}

                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-semibold text-white">{plan.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <FiUsers className="w-4 h-4 text-gray-400" />
                              <span className="text-sm text-gray-400">{plan.members} members</span>
                              <span className="text-gray-600">|</span>
                              <span className="text-sm text-gray-400">{plan.jobs} jobs</span>
                            </div>
                          </div>

                          <div className="text-right">
                            {plan.price === 0 ? (
                              <span className="text-2xl font-bold text-white">Free</span>
                            ) : (
                              <>
                                <span className="text-2xl font-bold text-white">${plan.price}</span>
                                <span className="text-gray-400 text-sm">/seat/mo</span>
                                {priceInfo?.discount > 0 && (
                                  <p className="text-xs text-green-400">
                                    {priceInfo.discount}% subscriber discount
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {plan.features.map((feature, i) => (
                            <span
                              key={i}
                              className="px-2 py-1 bg-gray-700/50 rounded text-xs text-gray-300"
                            >
                              {feature}
                            </span>
                          ))}
                        </div>

                        {isSelected && (
                          <div className="absolute top-4 right-4">
                            <FiCheck className="w-5 h-5 text-blue-400" />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-gray-800 bg-gray-900/50">
            {step === 1 ? (
              <>
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!formData.name.trim()) {
                      setError('Organization name is required')
                      return
                    }
                    setError('')
                    setStep(2)
                  }}
                  className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                >
                  Next: Choose Plan
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="px-6 py-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Creating...
                    </>
                  ) : formData.plan === 'free' ? (
                    'Create Organization'
                  ) : (
                    'Create & Setup Billing'
                  )}
                </button>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default CreateOrgModal
