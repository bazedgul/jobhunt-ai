/**
 * Client Analysis Modal
 * Displays AI-powered business analysis for a client
 */

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useFreelancing } from '../../context/FreelancingContext'
import { useGmail } from '../../context/GmailContext'
import { useAuth } from '../../context/AuthContext'
import ScheduleEmailModal from './ScheduleEmailModal'
import { scheduleEmail } from '../../lib/automationService'

// Inline SVG Icons
const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  brain: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/>
      <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>
    </svg>
  ),
  xCircle: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
    </svg>
  ),
  alertTriangle: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
      <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  checkCircle: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
  lightbulb: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/>
      <path d="M9 18h6"/><path d="M10 22h4"/>
    </svg>
  ),
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  copy: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  loader: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
  ),
  target: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  dollar: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  zap: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  refresh: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/>
      <path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>
    </svg>
  ),
  tool: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  ),
  users: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  send: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  gmail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"/>
    </svg>
  ),
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
}

export default function ClientAnalysisModal({ isOpen, onClose, client: clientProp }) {
  const { analyzeClient, generateEmail, getClientLanguage, isAnalyzing, clients, updateClient } = useFreelancing()
  const { isConnected: isGmailConnected, connectedEmail, sendOutreachEmail, connectGmail } = useGmail()
  const { user } = useAuth()

  const [activeTab, setActiveTab] = useState('analysis')
  const [generatedEmail, setGeneratedEmail] = useState(null)
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false)
  const [isSendingEmail, setIsSendingEmail] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [useOriginLanguage, setUseOriginLanguage] = useState(false)
  const [clientEmailInput, setClientEmailInput] = useState('')
  const [savingEmail, setSavingEmail] = useState(false)
  const [showScheduleModal, setShowScheduleModal] = useState(false)

  // Get latest client data from context
  const client = useMemo(() => {
    if (!clientProp?.id) return clientProp
    return clients.find(c => c.id === clientProp.id) || clientProp
  }, [clientProp, clients])

  // Get detected language for this client
  const clientLanguage = useMemo(() => {
    if (!client?.id) return { language: 'English', country: 'Unknown', isEnglish: true }
    return getClientLanguage(client.id)
  }, [client, getClientLanguage])

  const analysis = client?.ai_analysis

  const handleAnalyze = async () => {
    if (!client?.id) return
    await analyzeClient(client.id)
  }

  const handleGenerateEmail = async (type = 'cold_outreach', originLang = false) => {
    if (!client?.id) return
    setIsGeneratingEmail(true)
    setUseOriginLanguage(originLang)
    const result = await generateEmail(client.id, type, originLang)
    if (result.data) {
      setGeneratedEmail(result.data)
      setActiveTab('email')
    }
    setIsGeneratingEmail(false)
  }

  const copyEmail = () => {
    if (generatedEmail) {
      const fullEmail = `Subject: ${generatedEmail.subject}\n\n${generatedEmail.body}`
      navigator.clipboard.writeText(fullEmail)
      setCopiedEmail(true)
      setTimeout(() => setCopiedEmail(false), 2000)
    }
  }

  const handleSendEmail = async () => {
    if (!generatedEmail || !client?.email) return

    setIsSendingEmail(true)
    setEmailSent(false)

    const result = await sendOutreachEmail(
      {
        to: client.email,
        subject: generatedEmail.subject,
        body: generatedEmail.body,
      },
      {
        clientId: client.id,
      }
    )

    setIsSendingEmail(false)

    if (result.success) {
      setEmailSent(true)
      setTimeout(() => setEmailSent(false), 5000)
    }
  }

  const handleSaveClientEmail = async () => {
    if (!clientEmailInput || !client?.id) return

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(clientEmailInput)) {
      return
    }

    setSavingEmail(true)
    await updateClient(client.id, { email: clientEmailInput })
    setSavingEmail(false)
    setClientEmailInput('')
  }

  const handleScheduleEmail = async (scheduleData) => {
    const { error } = await scheduleEmail(scheduleData, user?.id)
    if (error) throw new Error(error)
  }

  const getScoreColor = (score) => {
    if (score <= 3) return 'text-red-400'
    if (score <= 6) return 'text-yellow-400'
    return 'text-green-400'
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'none': return { text: 'NO WEBSITE', color: 'bg-red-500/20 text-red-400' }
      case 'basic': return { text: 'BASIC', color: 'bg-yellow-500/20 text-yellow-400' }
      case 'outdated': return { text: 'OUTDATED', color: 'bg-orange-500/20 text-orange-400' }
      case 'good': return { text: 'GOOD', color: 'bg-green-500/20 text-green-400' }
      default: return { text: 'UNKNOWN', color: 'bg-gray-500/20 text-gray-400' }
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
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
            className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border border-white/10 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-cyan-400">
                  {Icons.brain}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">AI Business Analysis</h2>
                  <p className="text-sm text-gray-400">{client?.company_name} • {client?.industry || 'Business'}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors text-gray-400"
              >
                {Icons.x}
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 p-4 border-b border-white/10">
              <button
                onClick={() => setActiveTab('analysis')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  activeTab === 'analysis'
                    ? 'bg-cyan-500/20 text-cyan-400'
                    : 'text-gray-400 hover:bg-white/5'
                }`}
              >
                Analysis
              </button>
              <button
                onClick={() => setActiveTab('email')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  activeTab === 'email'
                    ? 'bg-cyan-500/20 text-cyan-400'
                    : 'text-gray-400 hover:bg-white/5'
                }`}
              >
                Generated Email
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              {/* No Analysis Yet */}
              {!analysis && activeTab === 'analysis' && (
                <div className="text-center py-12">
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center text-gray-600">
                    {Icons.brain}
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">No Analysis Yet</h3>
                  <p className="text-gray-400 mb-6 max-w-md mx-auto">
                    AI will analyze this business and tell you exactly what's missing - no website, no online ordering, poor SEO, etc.
                  </p>
                  <button
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold hover:from-cyan-400 hover:to-blue-400 transition-all disabled:opacity-50 flex items-center gap-2 mx-auto"
                  >
                    {isAnalyzing ? (
                      <>
                        <span className="animate-spin">{Icons.loader}</span>
                        Analyzing...
                      </>
                    ) : (
                      <>
                        {Icons.brain}
                        Run AI Analysis
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Analysis Results */}
              {analysis && activeTab === 'analysis' && (
                <div className="space-y-6">
                  {/* Website Status Header */}
                  <div className="p-5 rounded-xl bg-gradient-to-r from-gray-800 to-gray-900 border border-white/10">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-400 text-sm mb-1">Website Status</p>
                        <div className="flex items-center gap-3">
                          <span className={`text-4xl font-bold ${getScoreColor(analysis.website_score)}`}>
                            {analysis.website_score || '?'}/10
                          </span>
                          {analysis.website_status && (
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(analysis.website_status).color}`}>
                              {getStatusBadge(analysis.website_status).text}
                            </span>
                          )}
                        </div>
                      </div>
                      {analysis.competitor_advantage && (
                        <div className="text-right max-w-xs">
                          <p className="text-gray-400 text-xs mb-1">Competitors Have</p>
                          <p className="text-orange-400 text-sm">{analysis.competitor_advantage}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* What's Missing - CRITICAL */}
                  {analysis.whats_missing?.length > 0 && (
                    <div className="p-5 rounded-xl bg-red-500/5 border border-red-500/20">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <span className="text-red-400">{Icons.xCircle}</span>
                        What's MISSING
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs">
                          {analysis.whats_missing.length} issues
                        </span>
                      </h3>
                      <div className="space-y-3">
                        {analysis.whats_missing.map((item, idx) => (
                          <div key={idx} className="p-4 rounded-lg bg-black/30 border-l-4 border-red-500">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h4 className="font-semibold text-white text-lg">{item.item}</h4>
                                <p className="text-red-300 text-sm mt-1">{item.why_critical}</p>
                              </div>
                              {item.fix_cost && (
                                <span className="text-green-400 text-sm font-medium whitespace-nowrap">
                                  {item.fix_cost}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* What's Broken */}
                  {analysis.whats_broken?.length > 0 && (
                    <div className="p-5 rounded-xl bg-orange-500/5 border border-orange-500/20">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <span className="text-orange-400">{Icons.alertTriangle}</span>
                        What's BROKEN / Outdated
                      </h3>
                      <div className="space-y-3">
                        {analysis.whats_broken.map((item, idx) => (
                          <div key={idx} className="p-4 rounded-lg bg-black/30 border-l-4 border-orange-500">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h4 className="font-semibold text-white">{item.item}</h4>
                                <p className="text-orange-300 text-sm mt-1">{item.problem}</p>
                              </div>
                              {item.fix_cost && (
                                <span className="text-green-400 text-sm font-medium whitespace-nowrap">
                                  {item.fix_cost}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* What They Have */}
                  {analysis.what_exists?.length > 0 && (
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <h3 className="text-sm font-medium text-gray-400 flex items-center gap-2 mb-3">
                        <span className="text-green-400">{Icons.checkCircle}</span>
                        What They Already Have
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.what_exists.map((item, idx) => (
                          <span key={idx} className="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-sm">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Opportunities */}
                  {analysis.opportunities?.length > 0 && (
                    <div className="p-5 rounded-xl bg-white/5 border border-white/10">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <span className="text-yellow-400">{Icons.lightbulb}</span>
                        Services You Can Sell
                      </h3>
                      <div className="grid gap-3">
                        {analysis.opportunities.map((opp, idx) => (
                          <div key={idx} className="p-4 rounded-lg bg-black/30 flex items-center justify-between">
                            <div>
                              <h4 className="font-medium text-white">{opp.service}</h4>
                              <p className="text-gray-400 text-sm">{opp.description}</p>
                            </div>
                            <div className="text-right">
                              {opp.estimated_value && (
                                <p className="text-green-400 font-semibold">
                                  ${opp.estimated_value.min} - ${opp.estimated_value.max}
                                </p>
                              )}
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                opp.priority === 'high' ? 'bg-cyan-500/20 text-cyan-400' :
                                opp.priority === 'medium' ? 'bg-blue-500/20 text-blue-400' :
                                'bg-gray-500/20 text-gray-400'
                              }`}>
                                {opp.priority} priority
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Suggested Approach */}
                  {analysis.suggested_approach && (
                    <div className="p-5 rounded-xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/20">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <span className="text-cyan-400">{Icons.target}</span>
                        How to Pitch This Client
                      </h3>
                      <div className="space-y-3">
                        {analysis.suggested_approach.hook && (
                          <div className="p-3 rounded-lg bg-black/30">
                            <p className="text-cyan-400 text-xs font-medium mb-1">OPENING HOOK</p>
                            <p className="text-white italic">"{analysis.suggested_approach.hook}"</p>
                          </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="p-3 rounded-lg bg-black/20">
                            <p className="text-gray-400 text-xs mb-1">Lead With</p>
                            <p className="text-white text-sm">{analysis.suggested_approach.lead_with}</p>
                          </div>
                          <div className="p-3 rounded-lg bg-black/20">
                            <p className="text-gray-400 text-xs mb-1">Angle</p>
                            <p className="text-white text-sm">{analysis.suggested_approach.angle}</p>
                          </div>
                          <div className="p-3 rounded-lg bg-black/20">
                            <p className="text-gray-400 text-xs mb-1">CTA</p>
                            <p className="text-white text-sm">{analysis.suggested_approach.cta}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Quick Wins */}
                  {analysis.quick_wins?.length > 0 && (
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <h3 className="text-sm font-medium text-white flex items-center gap-2 mb-3">
                        <span className="text-yellow-400">{Icons.zap}</span>
                        Quick Wins (Easy First Projects)
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.quick_wins.map((win, idx) => (
                          <span key={idx} className="px-3 py-1.5 rounded-lg bg-yellow-500/10 text-yellow-400 text-sm">
                            {win}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Industry Insights */}
                  {analysis.industry_insights && (
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <h3 className="text-sm font-medium text-gray-400 flex items-center gap-2 mb-2">
                        <span>{Icons.users}</span>
                        Industry Insight
                      </h3>
                      <p className="text-gray-300">{analysis.industry_insights}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-4 border-t border-white/10">
                    {/* Language info */}
                    {!clientLanguage.isEnglish && (
                      <div className="mb-4 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                        <p className="text-purple-400 text-sm">
                          <strong>Detected:</strong> Client is from <span className="text-white">{clientLanguage.country}</span> -
                          Email can be generated in <span className="text-white">{clientLanguage.language}</span>
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={handleAnalyze}
                        disabled={isAnalyzing}
                        className="px-4 py-2.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors flex items-center gap-2 disabled:opacity-50"
                      >
                        {isAnalyzing ? (
                          <span className="animate-spin">{Icons.loader}</span>
                        ) : (
                          Icons.refresh
                        )}
                        Re-analyze
                      </button>

                      {/* Email buttons - English always available */}
                      <button
                        onClick={() => handleGenerateEmail('cold_outreach', false)}
                        disabled={isGeneratingEmail}
                        className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium hover:from-cyan-400 hover:to-blue-400 transition-colors flex items-center gap-2 disabled:opacity-50"
                      >
                        {isGeneratingEmail && !useOriginLanguage ? (
                          <span className="animate-spin">{Icons.loader}</span>
                        ) : (
                          Icons.mail
                        )}
                        Email (English)
                      </button>

                      {/* Origin language button - only if not English */}
                      {!clientLanguage.isEnglish && (
                        <button
                          onClick={() => handleGenerateEmail('cold_outreach', true)}
                          disabled={isGeneratingEmail}
                          className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium hover:from-purple-400 hover:to-pink-400 transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                          {isGeneratingEmail && useOriginLanguage ? (
                            <span className="animate-spin">{Icons.loader}</span>
                          ) : (
                            Icons.mail
                          )}
                          Email ({clientLanguage.language})
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Generated Email Tab */}
              {activeTab === 'email' && (
                <div className="space-y-4">
                  {!generatedEmail && !isGeneratingEmail && (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center text-gray-600">
                        {Icons.mail}
                      </div>
                      <h3 className="text-xl font-semibold text-white mb-2">Generate Outreach Email</h3>
                      <p className="text-gray-400 mb-4 max-w-md mx-auto">
                        AI will write a personalized email highlighting their specific issues.
                      </p>

                      {/* Language detection info */}
                      {!clientLanguage.isEnglish && (
                        <div className="mb-6 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 max-w-md mx-auto">
                          <p className="text-purple-400 text-sm">
                            Client is from <span className="text-white font-medium">{clientLanguage.country}</span> -
                            You can generate in <span className="text-white font-medium">{clientLanguage.language}</span>
                          </p>
                        </div>
                      )}

                      {/* Email type selection */}
                      <p className="text-gray-500 text-sm mb-3">Choose email type & language:</p>

                      <div className="space-y-3">
                        {/* English Emails */}
                        <div className="flex flex-wrap gap-2 justify-center">
                          <button
                            onClick={() => handleGenerateEmail('cold_outreach', false)}
                            disabled={isGeneratingEmail}
                            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium hover:from-cyan-400 hover:to-blue-400 transition-colors"
                          >
                            Cold Outreach (English)
                          </button>
                          <button
                            onClick={() => handleGenerateEmail('follow_up', false)}
                            disabled={isGeneratingEmail}
                            className="px-4 py-2.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
                          >
                            Follow-up (English)
                          </button>
                        </div>

                        {/* Origin Language Emails - only show if not English */}
                        {!clientLanguage.isEnglish && (
                          <div className="flex flex-wrap gap-2 justify-center">
                            <button
                              onClick={() => handleGenerateEmail('cold_outreach', true)}
                              disabled={isGeneratingEmail}
                              className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium hover:from-purple-400 hover:to-pink-400 transition-colors"
                            >
                              Cold Outreach ({clientLanguage.language})
                            </button>
                            <button
                              onClick={() => handleGenerateEmail('follow_up', true)}
                              disabled={isGeneratingEmail}
                              className="px-4 py-2.5 rounded-lg bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 transition-colors"
                            >
                              Follow-up ({clientLanguage.language})
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {isGeneratingEmail && (
                    <div className="text-center py-12">
                      <div className="w-12 h-12 mx-auto mb-4 text-cyan-400 animate-spin">
                        {Icons.loader}
                      </div>
                      <p className="text-gray-400">Writing personalized email...</p>
                    </div>
                  )}

                  {generatedEmail && !isGeneratingEmail && (
                    <div className="space-y-4">
                      {/* Language badge */}
                      {generatedEmail.detected_language && generatedEmail.detected_language !== 'English' && (
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-400 text-sm font-medium">
                            Written in {generatedEmail.detected_language}
                          </span>
                          <span className="text-gray-500 text-sm">
                            (Client from {generatedEmail.detected_country})
                          </span>
                        </div>
                      )}

                      <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-sm text-gray-400">Subject Line</label>
                          <button
                            onClick={copyEmail}
                            className="text-gray-400 hover:text-white transition-colors flex items-center gap-1 text-sm"
                          >
                            {copiedEmail ? (
                              <><span className="text-green-400">{Icons.check}</span> Copied</>
                            ) : (
                              <>{Icons.copy} Copy All</>
                            )}
                          </button>
                        </div>
                        <p className="text-white font-medium text-lg">{generatedEmail.subject}</p>
                      </div>

                      <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                        <label className="text-sm text-gray-400 block mb-3">Email Body</label>
                        <div className="text-gray-200 whitespace-pre-wrap leading-relaxed">
                          {generatedEmail.body}
                        </div>
                      </div>

                      {generatedEmail.notes && (
                        <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                          <p className="text-yellow-400 text-sm">
                            <strong>Sending Tips:</strong> {generatedEmail.notes}
                          </p>
                        </div>
                      )}

                      {/* Gmail Connection Status */}
                      {!isGmailConnected && (
                        <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 mb-4">
                          <p className="text-yellow-400 text-sm flex items-center gap-2">
                            <span>{Icons.gmail}</span>
                            Gmail not connected.
                            <button
                              onClick={connectGmail}
                              className="underline hover:text-yellow-300"
                            >
                              Connect now
                            </button>
                            to send directly.
                          </p>
                        </div>
                      )}

                      {/* No client email - Show input form */}
                      {isGmailConnected && !client?.email && (
                        <div className="p-4 rounded-lg bg-orange-500/10 border border-orange-500/20 mb-4">
                          <p className="text-orange-400 text-sm mb-3">
                            Client email not available. Add email to send directly:
                          </p>
                          <div className="flex gap-2">
                            <input
                              type="email"
                              value={clientEmailInput}
                              onChange={(e) => setClientEmailInput(e.target.value)}
                              placeholder="client@example.com"
                              className="flex-1 px-3 py-2 rounded-lg bg-black/30 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50 text-sm"
                            />
                            <button
                              onClick={handleSaveClientEmail}
                              disabled={savingEmail || !clientEmailInput}
                              className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium hover:from-cyan-400 hover:to-blue-400 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
                            >
                              {savingEmail ? (
                                <span className="animate-spin">{Icons.loader}</span>
                              ) : (
                                Icons.plus
                              )}
                              {savingEmail ? 'Saving...' : 'Add Email'}
                            </button>
                          </div>
                          <p className="text-gray-500 text-xs mt-2">
                            Tip: Check business website or Google Maps listing for contact email
                          </p>
                        </div>
                      )}

                      {/* Email sent success */}
                      {emailSent && (
                        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 mb-4">
                          <p className="text-green-400 text-sm flex items-center gap-2">
                            {Icons.check}
                            Email sent successfully to {client?.email}!
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-3">
                        {/* Send via Gmail - Primary action if connected */}
                        {isGmailConnected && client?.email && (
                          <>
                            <button
                              onClick={handleSendEmail}
                              disabled={isSendingEmail || emailSent}
                              className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-red-500 to-pink-500 text-white font-medium hover:from-red-400 hover:to-pink-400 transition-colors flex items-center gap-2 disabled:opacity-50"
                            >
                              {isSendingEmail ? (
                                <span className="animate-spin">{Icons.loader}</span>
                              ) : emailSent ? (
                                Icons.check
                              ) : (
                                Icons.send
                              )}
                              {isSendingEmail ? 'Sending...' : emailSent ? 'Sent!' : 'Send via Gmail'}
                            </button>
                            <button
                              onClick={() => setShowScheduleModal(true)}
                              className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-medium hover:from-blue-400 hover:to-cyan-400 transition-colors flex items-center gap-2"
                            >
                              {Icons.clock}
                              Schedule
                            </button>
                          </>
                        )}

                        <button
                          onClick={copyEmail}
                          className={`px-4 py-2.5 rounded-lg ${
                            isGmailConnected && client?.email
                              ? 'bg-white/10 text-white hover:bg-white/20'
                              : 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium hover:from-cyan-400 hover:to-blue-400'
                          } transition-colors flex items-center gap-2`}
                        >
                          {copiedEmail ? Icons.check : Icons.copy}
                          {copiedEmail ? 'Copied!' : 'Copy Email'}
                        </button>

                        <button
                          onClick={() => handleGenerateEmail('cold_outreach', false)}
                          disabled={isGeneratingEmail}
                          className="px-4 py-2.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors flex items-center gap-2"
                        >
                          {Icons.refresh}
                          Regenerate
                        </button>
                      </div>

                      {/* Show connected email */}
                      {isGmailConnected && (
                        <p className="text-gray-500 text-xs mt-3">
                          Sending from: {connectedEmail}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Schedule Email Modal */}
      <ScheduleEmailModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        client={client}
        emailSubject={generatedEmail?.subject}
        emailContent={generatedEmail?.body}
        onSchedule={handleScheduleEmail}
        onSendNow={handleSendEmail}
      />
    </AnimatePresence>
  )
}
