import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useUserProfile } from '../context/UserProfileContext'
import {
  calculateSalaryRange,
  analyzeOffer,
  generateNegotiationScript,
  getTopPayingCompanies,
} from '../services/salaryIntelligenceService'

const Icons = {
  dollar: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/>
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  trending: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
      <polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  building: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
    </svg>
  ),
  sparkles: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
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
}

function SalaryIntelligencePage() {
  const { isDark } = useTheme()
  const { profile, skills, loading: profileLoading } = useUserProfile()

  const [salaryData, setSalaryData] = useState(null)
  const [offerAmount, setOfferAmount] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [roleName, setRoleName] = useState('')
  const [offerAnalysis, setOfferAnalysis] = useState(null)
  const [negotiationScript, setNegotiationScript] = useState(null)
  const [loadingScript, setLoadingScript] = useState(false)
  const [topCompanies, setTopCompanies] = useState([])
  const [copied, setCopied] = useState(false)

  // Calculate salary when profile loads
  useEffect(() => {
    if (profile && !profileLoading) {
      const data = calculateSalaryRange(profile, skills)
      setSalaryData(data)

      // Get top paying companies for user's role
      const companies = getTopPayingCompanies(data.factors.role.name)
      setTopCompanies(companies)

      // Pre-fill role name
      if (profile.target_roles?.[0]) {
        setRoleName(profile.target_roles[0])
      }
    }
  }, [profile, skills, profileLoading])

  const handleAnalyzeOffer = () => {
    if (!offerAmount) return

    const analysis = analyzeOffer(
      parseInt(offerAmount),
      roleName || profile.target_roles?.[0] || 'Software Engineer',
      profile.location,
      profile,
      skills
    )
    setOfferAnalysis(analysis)
    setNegotiationScript(null)
  }

  const handleGenerateScript = async () => {
    if (!offerAnalysis) return

    setLoadingScript(true)
    try {
      const script = await generateNegotiationScript(
        parseInt(offerAmount),
        offerAnalysis.suggestedCounter || offerAnalysis.marketValue.mid,
        profile,
        companyName || 'the company',
        roleName || 'this role'
      )
      setNegotiationScript(script)
    } catch (err) {
      console.error('Error generating script:', err)
    } finally {
      setLoadingScript(false)
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const getVerdictColor = (verdict) => {
    switch (verdict) {
      case 'excellent': return 'text-green-400 bg-green-500/10'
      case 'good': return 'text-cyan-400 bg-cyan-500/10'
      case 'fair': return 'text-yellow-400 bg-yellow-500/10'
      case 'low': return 'text-orange-400 bg-orange-500/10'
      case 'very_low': return 'text-red-400 bg-red-500/10'
      default: return 'text-gray-400 bg-gray-500/10'
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: salaryData?.currency || 'USD',
      maximumFractionDigits: 0,
    }).format(amount)
  }

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className={`min-h-screen p-6 ${isDark ? 'bg-dark-900' : 'bg-gray-50'}`}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className={`p-2 rounded-xl ${isDark ? 'bg-green-500/10' : 'bg-green-50'}`}>
              <span className="text-green-400">{Icons.dollar}</span>
            </div>
            <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Salary Intelligence
            </h1>
          </div>
          <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Know your market value and negotiate with confidence
          </p>
        </div>

        {/* Profile Incomplete Warning */}
        {(!profile.target_roles?.length || !profile.parsed_skills?.length) && (
          <div className={`mb-6 p-4 rounded-xl border ${isDark ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-yellow-50 border-yellow-200'}`}>
            <p className={`text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-700'}`}>
              <strong>Tip:</strong> Complete your profile with target roles and upload your resume for more accurate salary estimates.
            </p>
          </div>
        )}

        {salaryData && (
          <div className="space-y-6">
            {/* Market Value Card */}
            <div className={`p-6 rounded-xl border ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-green-400">{Icons.trending}</span>
                <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Your Market Value
                </h2>
              </div>
              <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Based on: {salaryData.factors.role.name} • {salaryData.factors.experience.level} level • {salaryData.factors.location.name || 'Location not set'}
              </p>

              {/* Salary Range Visualization */}
              <div className="mb-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>Low</span>
                  <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>Market</span>
                  <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>High</span>
                </div>
                <div className={`h-3 rounded-full relative ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                  <div
                    className="absolute top-0 left-0 h-full rounded-full bg-gradient-to-r from-green-500 to-cyan-500"
                    style={{ width: '100%' }}
                  />
                  {/* Marker for middle value */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-1 h-5 bg-white rounded"
                    style={{ left: '50%' }}
                  />
                </div>
                <div className="flex justify-between mt-2">
                  <span className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {formatCurrency(salaryData.range.low)}
                  </span>
                  <span className="text-2xl font-bold text-green-400">
                    {formatCurrency(salaryData.range.mid)}
                  </span>
                  <span className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {formatCurrency(salaryData.range.high)}
                  </span>
                </div>
              </div>

              {/* Factors Breakdown */}
              <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Factors Affecting Your Salary
                </h3>
                <div className="space-y-2">
                  {/* Skills Premium */}
                  {salaryData.factors.skills.premium > 0 && (
                    <div className="flex items-center justify-between">
                      <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        Skills Premium
                      </span>
                      <span className="text-sm font-medium text-green-400">
                        +{formatCurrency(salaryData.factors.skills.premium)}
                      </span>
                    </div>
                  )}
                  {salaryData.factors.skills.breakdown.slice(0, 5).map((skill, idx) => (
                    <div key={idx} className="flex items-center justify-between pl-4">
                      <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {skill.skill}
                      </span>
                      <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        +{formatCurrency(skill.premium)}
                      </span>
                    </div>
                  ))}

                  {/* Location Adjustment */}
                  <div className="flex items-center justify-between">
                    <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Location Factor ({salaryData.factors.location.multiplier}x)
                    </span>
                    <span className={`text-sm font-medium ${salaryData.factors.location.adjustment >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {salaryData.factors.location.adjustment >= 0 ? '+' : ''}{formatCurrency(salaryData.factors.location.adjustment)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Offer Analyzer */}
            <div className={`p-6 rounded-xl border ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
              <h2 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Negotiation Assistant
              </h2>
              <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Got an offer? Analyze it and get AI-powered negotiation advice.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Offer Amount
                  </label>
                  <input
                    type="number"
                    value={offerAmount}
                    onChange={(e) => setOfferAmount(e.target.value)}
                    placeholder="130000"
                    className={`w-full p-3 rounded-lg border ${
                      isDark
                        ? 'bg-dark-700 border-white/10 text-white'
                        : 'bg-gray-50 border-gray-200 text-gray-900'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Company (Optional)
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Acme Corp"
                    className={`w-full p-3 rounded-lg border ${
                      isDark
                        ? 'bg-dark-700 border-white/10 text-white'
                        : 'bg-gray-50 border-gray-200 text-gray-900'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Role
                  </label>
                  <input
                    type="text"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    placeholder="Senior Developer"
                    className={`w-full p-3 rounded-lg border ${
                      isDark
                        ? 'bg-dark-700 border-white/10 text-white'
                        : 'bg-gray-50 border-gray-200 text-gray-900'
                    }`}
                  />
                </div>
              </div>

              <button
                onClick={handleAnalyzeOffer}
                disabled={!offerAmount}
                className="px-6 py-2 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Analyze Offer
              </button>

              {/* Offer Analysis Results */}
              {offerAnalysis && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-6 p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Offer Analysis
                    </h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getVerdictColor(offerAnalysis.verdict)}`}>
                      {offerAnalysis.verdict.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Your Offer</p>
                      <p className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {formatCurrency(offerAnalysis.offer)}
                      </p>
                    </div>
                    <div>
                      <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Market Avg</p>
                      <p className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {formatCurrency(offerAnalysis.marketValue.mid)}
                      </p>
                    </div>
                    <div>
                      <p className={`text-xs mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Difference</p>
                      <p className={`text-lg font-semibold ${offerAnalysis.percentDiff >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {offerAnalysis.percentDiff >= 0 ? '+' : ''}{offerAnalysis.percentDiff}%
                      </p>
                    </div>
                  </div>

                  <p className={`text-sm mb-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {offerAnalysis.recommendation}
                  </p>

                  {offerAnalysis.suggestedCounter && (
                    <div className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-green-500/10' : 'bg-green-50'}`}>
                      <p className={`text-sm ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                        <strong>Suggested Counter:</strong> {formatCurrency(offerAnalysis.suggestedCounter)}
                      </p>
                    </div>
                  )}

                  <button
                    onClick={handleGenerateScript}
                    disabled={loadingScript}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg font-medium hover:bg-purple-600 disabled:opacity-50 transition-colors"
                  >
                    {loadingScript ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        {Icons.sparkles}
                        Generate Negotiation Script
                      </>
                    )}
                  </button>
                </motion.div>
              )}

              {/* Negotiation Script */}
              {negotiationScript && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-6 space-y-4`}
                >
                  {/* Talking Points */}
                  <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <h4 className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Key Talking Points
                    </h4>
                    <ul className="space-y-2">
                      {negotiationScript.talkingPoints.map((point, idx) => (
                        <li key={idx} className={`text-sm flex items-start gap-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          <span className="text-green-400 mt-0.5">{Icons.check}</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Email Template */}
                  <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Email Template
                      </h4>
                      <button
                        onClick={() => copyToClipboard(negotiationScript.emailTemplate)}
                        className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                          isDark ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-200 hover:bg-gray-300'
                        }`}
                      >
                        {copied ? Icons.check : Icons.copy}
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <pre className={`text-sm whitespace-pre-wrap font-sans ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {negotiationScript.emailTemplate}
                    </pre>
                  </div>

                  {/* Alternatives */}
                  <div className={`p-4 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <h4 className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      If They Can't Meet Your Number
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {negotiationScript.alternatives.map((alt, idx) => (
                        <span
                          key={idx}
                          className={`px-3 py-1 rounded-full text-xs ${
                            isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                          }`}
                        >
                          {alt}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Tips */}
                  {negotiationScript.tips && (
                    <div className={`p-4 rounded-lg border ${isDark ? 'bg-yellow-500/5 border-yellow-500/20' : 'bg-yellow-50 border-yellow-200'}`}>
                      <h4 className={`font-medium mb-2 ${isDark ? 'text-yellow-400' : 'text-yellow-700'}`}>
                        Pro Tips
                      </h4>
                      <ul className="space-y-1">
                        {negotiationScript.tips.map((tip, idx) => (
                          <li key={idx} className={`text-sm ${isDark ? 'text-yellow-300' : 'text-yellow-800'}`}>
                            • {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            {/* Top Paying Companies */}
            <div className={`p-6 rounded-xl border ${isDark ? 'bg-dark-800 border-white/5' : 'bg-white border-black/5'}`}>
              <div className="flex items-center gap-2 mb-4">
                <span className={isDark ? 'text-purple-400' : 'text-purple-600'}>{Icons.building}</span>
                <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Companies Paying More
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className={`text-left text-xs uppercase ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      <th className="pb-3 font-medium">Company</th>
                      <th className="pb-3 font-medium">Avg Total Comp</th>
                      <th className="pb-3 font-medium">Open Roles</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCompanies.map((company, idx) => (
                      <tr key={idx} className={`border-t ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
                        <td className={`py-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {company.name}
                        </td>
                        <td className="py-3 text-green-400 font-medium">
                          {formatCurrency(company.avgSalary)}
                        </td>
                        <td className={`py-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {company.openRoles}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className={`mt-4 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                * Total compensation includes base salary, bonus, and equity. Data is approximate and varies by level.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SalaryIntelligencePage
