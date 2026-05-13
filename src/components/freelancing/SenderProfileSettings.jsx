/**
 * Sender Profile Settings
 * Configure your business info for outreach emails
 */

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { getSenderProfile, saveSenderProfile, SENDER_PROFILE } from '../../lib/businessAnalyzerAI'
import toast from 'react-hot-toast'

// Inline SVG Icons
const Icons = {
  user: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  briefcase: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  save: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
      <polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  plus: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  x: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  refresh: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/>
      <path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>
    </svg>
  ),
}

export default function SenderProfileSettings({ isOpen, onClose }) {
  const [profile, setProfile] = useState(SENDER_PROFILE)
  const [newService, setNewService] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setProfile(getSenderProfile())
    }
  }, [isOpen])

  const handleSave = () => {
    saveSenderProfile(profile)
    setSaved(true)
    toast.success('Profile saved!')
    setTimeout(() => setSaved(false), 2000)
  }

  const handleReset = () => {
    setProfile(SENDER_PROFILE)
    toast('Reset to defaults')
  }

  const addService = () => {
    if (newService.trim() && !profile.services.includes(newService.trim())) {
      setProfile(prev => ({
        ...prev,
        services: [...prev.services, newService.trim()]
      }))
      setNewService('')
    }
  }

  const removeService = (index) => {
    setProfile(prev => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== index)
    }))
  }

  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border border-white/10 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-purple-400">
              {Icons.user}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Your Business Profile</h2>
              <p className="text-sm text-gray-400">This info is used in your outreach emails</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors text-gray-400"
          >
            {Icons.x}
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)] space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Your Name *</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                placeholder="John Doe"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Business Name</label>
              <input
                type="text"
                value={profile.business_name}
                onChange={(e) => setProfile(prev => ({ ...prev, business_name: e.target.value }))}
                placeholder="Digital Solutions"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Your Role/Title</label>
              <input
                type="text"
                value={profile.role}
                onChange={(e) => setProfile(prev => ({ ...prev, role: e.target.value }))}
                placeholder="Digital Consultant"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Phone (Optional)</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+1 234 567 8900"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Your Website (Optional)</label>
            <input
              type="url"
              value={profile.website}
              onChange={(e) => setProfile(prev => ({ ...prev, website: e.target.value }))}
              placeholder="https://yourwebsite.com"
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
            />
          </div>

          {/* Value Proposition */}
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">
              Your Value Proposition
              <span className="text-gray-500 ml-1">(What you help businesses with)</span>
            </label>
            <textarea
              value={profile.value_prop}
              onChange={(e) => setProfile(prev => ({ ...prev, value_prop: e.target.value }))}
              placeholder="I help local businesses get more customers through professional online presence"
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50 resize-none"
            />
          </div>

          {/* Credibility */}
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">
              Your Credibility/Experience
              <span className="text-gray-500 ml-1">(Why they should trust you)</span>
            </label>
            <input
              type="text"
              value={profile.credibility}
              onChange={(e) => setProfile(prev => ({ ...prev, credibility: e.target.value }))}
              placeholder="5+ years helping local businesses grow online"
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
            />
          </div>

          {/* Services */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Services You Offer
              <span className="text-gray-500 ml-1">(AI will mention relevant ones in emails)</span>
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {profile.services.map((service, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 text-sm flex items-center gap-2"
                >
                  {service}
                  <button
                    onClick={() => removeService(idx)}
                    className="hover:text-red-400 transition-colors"
                  >
                    {Icons.x}
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addService()}
                placeholder="Add a service..."
                className="flex-1 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50 text-sm"
              />
              <button
                onClick={addService}
                className="px-4 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors flex items-center gap-1"
              >
                {Icons.plus}
                Add
              </button>
            </div>
          </div>

          {/* Signature Style */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">Signature Style</label>
            <div className="flex gap-3">
              {['professional', 'friendly', 'minimal'].map((style) => (
                <button
                  key={style}
                  onClick={() => setProfile(prev => ({ ...prev, signature_style: style }))}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                    profile.signature_style === style
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                      : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  {style.charAt(0).toUpperCase() + style.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="text-xs text-gray-500 mb-2">EMAIL SIGNATURE PREVIEW</p>
            <div className="text-gray-300 text-sm">
              <p className="font-medium text-white">{profile.name || 'Your Name'}</p>
              <p>{profile.role || 'Your Role'}{profile.business_name ? ` | ${profile.business_name}` : ''}</p>
              {profile.phone && <p>{profile.phone}</p>}
              {profile.website && <p className="text-cyan-400">{profile.website}</p>}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-white/10 bg-black/20">
          <button
            onClick={handleReset}
            className="px-4 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors flex items-center gap-2"
          >
            {Icons.refresh}
            Reset to Defaults
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold hover:from-cyan-400 hover:to-blue-400 transition-all flex items-center gap-2"
          >
            {saved ? Icons.check : Icons.save}
            {saved ? 'Saved!' : 'Save Profile'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
