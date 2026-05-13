import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const Icons = {
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
    </svg>
  ),
  building: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
      <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
    </svg>
  ),
  users: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  globe: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  star: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  mapPin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  briefcase: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  trendingUp: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
      <polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  dollar: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/>
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  link: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  sparkles: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
      <path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>
    </svg>
  ),
}

// Mock company data - In production, this would come from an API
const getCompanyData = async (companyName) => {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1000))

  // Generate mock data based on company name
  const hash = companyName.split('').reduce((a, b) => a + b.charCodeAt(0), 0)

  const industries = ['Technology', 'Finance', 'Healthcare', 'E-commerce', 'Real Estate', 'Education', 'Marketing', 'Consulting']
  const sizes = ['1-50', '51-200', '201-500', '501-1000', '1001-5000', '5000+']
  const cultures = ['Fast-paced', 'Collaborative', 'Innovation-focused', 'Work-life balance', 'Remote-first', 'Growth-oriented']

  return {
    name: companyName,
    industry: industries[hash % industries.length],
    size: sizes[hash % sizes.length],
    founded: 2000 + (hash % 24),
    headquarters: ['San Francisco, CA', 'New York, NY', 'Austin, TX', 'Seattle, WA', 'Dubai, UAE', 'London, UK'][hash % 6],
    website: `https://${companyName.toLowerCase().replace(/\s+/g, '')}.com`,
    rating: (3 + (hash % 20) / 10).toFixed(1),
    reviewCount: 50 + (hash % 500),
    culture: [cultures[hash % cultures.length], cultures[(hash + 1) % cultures.length]],
    benefits: [
      'Health Insurance',
      'Remote Work',
      '401(k) Match',
      'Unlimited PTO',
      'Learning Budget',
      'Stock Options'
    ].slice(0, 3 + (hash % 4)),
    salaryRange: {
      min: 60000 + (hash % 60) * 1000,
      max: 120000 + (hash % 80) * 1000
    },
    glassdoorUrl: `https://glassdoor.com/Reviews/${companyName.replace(/\s+/g, '-')}-Reviews`,
    linkedinUrl: `https://linkedin.com/company/${companyName.toLowerCase().replace(/\s+/g, '-')}`,
    recentNews: [
      { title: `${companyName} announces expansion plans`, date: '2 days ago' },
      { title: `New partnership announced by ${companyName}`, date: '1 week ago' },
      { title: `${companyName} raises Series funding`, date: '2 weeks ago' },
    ],
    techStack: ['React', 'Node.js', 'Python', 'AWS', 'PostgreSQL', 'Docker'].slice(0, 3 + (hash % 4)),
    interviewProcess: [
      'Phone Screen (30 min)',
      'Technical Interview (1 hr)',
      'System Design (1 hr)',
      'Culture Fit (45 min)',
      'Final Round with Leadership'
    ].slice(0, 3 + (hash % 3)),
  }
}

function CompanyResearch({ isOpen, onClose, companyName: initialCompany, job }) {
  const { isDark } = useTheme()
  const [searchQuery, setSearchQuery] = useState(initialCompany || '')
  const [companyData, setCompanyData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    if (isOpen && initialCompany) {
      setSearchQuery(initialCompany)
      handleSearch(initialCompany)
    }
  }, [isOpen, initialCompany])

  const handleSearch = async (query = searchQuery) => {
    if (!query.trim()) return

    setIsLoading(true)
    setError(null)

    try {
      const data = await getCompanyData(query.trim())
      setCompanyData(data)
    } catch (err) {
      setError('Failed to fetch company data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  if (!isOpen) return null

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'culture', label: 'Culture & Benefits' },
    { id: 'interviews', label: 'Interview Process' },
    { id: 'news', label: 'News' },
  ]

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-2xl max-h-[85vh] rounded-xl overflow-hidden border flex flex-col ${
            isDark ? 'bg-dark-800 border-white/10' : 'bg-white border-black/10'
          }`}
        >
          {/* Header */}
          <div className={`p-4 border-b flex items-center justify-between flex-shrink-0 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isDark ? 'bg-neon-purple/20 text-neon-purple' : 'bg-purple-100 text-purple-600'
              }`}>
                {Icons.building}
              </div>
              <div>
                <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Company Research
                </h3>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Research companies before applying
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-1 rounded-lg transition-colors ${
                isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
              }`}
            >
              {Icons.x}
            </button>
          </div>

          {/* Search Bar */}
          <div className={`p-4 border-b flex-shrink-0 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
            <div className="flex gap-2">
              <div className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg border ${
                isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-black/10'
              }`}>
                <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{Icons.search}</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter company name..."
                  className={`flex-1 bg-transparent outline-none text-sm ${
                    isDark ? 'text-white placeholder:text-gray-500' : 'text-gray-900 placeholder:text-gray-400'
                  }`}
                />
              </div>
              <button
                onClick={() => handleSearch()}
                disabled={isLoading || !searchQuery.trim()}
                className="px-4 py-2 bg-neon-purple text-white rounded-lg text-sm font-medium hover:bg-neon-purple/80 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  Icons.sparkles
                )}
                Research
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {isLoading && (
              <div className="flex items-center justify-center py-16">
                <div className="text-center">
                  <div className="w-12 h-12 border-3 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin mx-auto mb-4" />
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Researching {searchQuery}...
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="p-4">
                <div className={`p-4 rounded-lg ${isDark ? 'bg-red-500/10' : 'bg-red-50'}`}>
                  <p className={`text-sm ${isDark ? 'text-red-400' : 'text-red-600'}`}>{error}</p>
                </div>
              </div>
            )}

            {!isLoading && !error && !companyData && (
              <div className="flex items-center justify-center py-16">
                <div className="text-center">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                    isDark ? 'bg-white/5' : 'bg-gray-100'
                  }`}>
                    {Icons.building}
                  </div>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Enter a company name to start researching
                  </p>
                </div>
              </div>
            )}

            {!isLoading && companyData && (
              <>
                {/* Tabs */}
                <div className={`flex border-b px-4 ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                  {tabs.map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-3 text-sm font-medium transition-colors relative ${
                        activeTab === tab.id
                          ? isDark ? 'text-neon-purple' : 'text-purple-600'
                          : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      {tab.label}
                      {activeTab === tab.id && (
                        <motion.div
                          layoutId="activeTab"
                          className="absolute bottom-0 left-0 right-0 h-0.5 bg-neon-purple"
                        />
                      )}
                    </button>
                  ))}
                </div>

                {/* Tab Content */}
                <div className="p-4">
                  {activeTab === 'overview' && (
                    <div className="space-y-4">
                      {/* Company Header */}
                      <div className="flex items-start gap-4">
                        <div className={`w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-bold ${
                          isDark ? 'bg-neon-purple/20 text-neon-purple' : 'bg-purple-100 text-purple-600'
                        }`}>
                          {companyData.name.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {companyData.name}
                          </h2>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {companyData.industry}
                          </p>
                          <div className="flex items-center gap-4 mt-2">
                            <div className="flex items-center gap-1">
                              <span className="text-yellow-400">{Icons.star}</span>
                              <span className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {companyData.rating}
                              </span>
                              <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                ({companyData.reviewCount} reviews)
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Quick Stats */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                          { icon: Icons.users, label: 'Employees', value: companyData.size },
                          { icon: Icons.mapPin, label: 'HQ', value: companyData.headquarters.split(',')[0] },
                          { icon: Icons.briefcase, label: 'Founded', value: companyData.founded },
                          { icon: Icons.dollar, label: 'Avg Salary', value: `$${Math.round(companyData.salaryRange.min/1000)}k-${Math.round(companyData.salaryRange.max/1000)}k` },
                        ].map((stat, idx) => (
                          <div key={idx} className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                            <div className={`flex items-center gap-2 mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                              {stat.icon}
                              <span className="text-xs">{stat.label}</span>
                            </div>
                            <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                              {stat.value}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Tech Stack */}
                      <div>
                        <h3 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Tech Stack
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {companyData.techStack.map((tech, idx) => (
                            <span
                              key={idx}
                              className={`px-2 py-1 rounded text-xs font-medium ${
                                isDark ? 'bg-neon-cyan/10 text-neon-cyan' : 'bg-cyan-50 text-cyan-600'
                              }`}
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* External Links */}
                      <div className="flex gap-2">
                        <a
                          href={companyData.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                            isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-600'
                          }`}
                        >
                          {Icons.globe} Website {Icons.link}
                        </a>
                        <a
                          href={companyData.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                            isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-600'
                          }`}
                        >
                          LinkedIn {Icons.link}
                        </a>
                        <a
                          href={companyData.glassdoorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                            isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-600'
                          }`}
                        >
                          Glassdoor {Icons.link}
                        </a>
                      </div>
                    </div>
                  )}

                  {activeTab === 'culture' && (
                    <div className="space-y-4">
                      {/* Culture Tags */}
                      <div>
                        <h3 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Company Culture
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {companyData.culture.map((item, idx) => (
                            <span
                              key={idx}
                              className={`px-3 py-1.5 rounded-lg text-sm ${
                                isDark ? 'bg-neon-purple/10 text-neon-purple' : 'bg-purple-50 text-purple-600'
                              }`}
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Benefits */}
                      <div>
                        <h3 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Benefits & Perks
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {companyData.benefits.map((benefit, idx) => (
                            <div
                              key={idx}
                              className={`flex items-center gap-2 p-3 rounded-lg ${
                                isDark ? 'bg-white/5' : 'bg-gray-50'
                              }`}
                            >
                              <span className="text-neon-green">✓</span>
                              <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                {benefit}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Rating Breakdown */}
                      <div>
                        <h3 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Rating Breakdown
                        </h3>
                        <div className="space-y-2">
                          {[
                            { label: 'Work-Life Balance', value: 4.2 },
                            { label: 'Compensation', value: 3.8 },
                            { label: 'Career Growth', value: 4.0 },
                            { label: 'Management', value: 3.5 },
                          ].map((item, idx) => (
                            <div key={idx} className="flex items-center gap-3">
                              <span className={`text-xs w-28 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                {item.label}
                              </span>
                              <div className={`flex-1 h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                                <div
                                  className="h-full bg-neon-purple rounded-full"
                                  style={{ width: `${(item.value / 5) * 100}%` }}
                                />
                              </div>
                              <span className={`text-xs font-medium w-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {item.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'interviews' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className={`text-sm font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Interview Process
                        </h3>
                        <div className="space-y-3">
                          {companyData.interviewProcess.map((step, idx) => (
                            <div key={idx} className="flex items-start gap-3">
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0 ${
                                isDark ? 'bg-neon-purple/20 text-neon-purple' : 'bg-purple-100 text-purple-600'
                              }`}>
                                {idx + 1}
                              </div>
                              <div className={`flex-1 p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                                <p className={`text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{step}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Interview Tips */}
                      <div className={`p-4 rounded-lg ${isDark ? 'bg-neon-cyan/5 border border-neon-cyan/20' : 'bg-cyan-50 border border-cyan-200'}`}>
                        <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-neon-cyan' : 'text-cyan-700'}`}>
                          💡 Interview Tips
                        </h4>
                        <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                          <li>• Research recent company news and projects</li>
                          <li>• Prepare questions about team structure and growth</li>
                          <li>• Be ready to discuss your experience with {companyData.techStack[0]}</li>
                          <li>• Practice system design for senior roles</li>
                        </ul>
                      </div>
                    </div>
                  )}

                  {activeTab === 'news' && (
                    <div className="space-y-3">
                      <h3 className={`text-sm font-medium mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Recent News
                      </h3>
                      {companyData.recentNews.map((news, idx) => (
                        <div
                          key={idx}
                          className={`p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}
                        >
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {news.title}
                          </p>
                          <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            {news.date}
                          </p>
                        </div>
                      ))}

                      <a
                        href={`https://news.google.com/search?q=${encodeURIComponent(companyData.name)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center justify-center gap-2 p-3 rounded-lg text-sm transition-colors ${
                          isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-600'
                        }`}
                      >
                        View more news on Google {Icons.link}
                      </a>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default CompanyResearch
