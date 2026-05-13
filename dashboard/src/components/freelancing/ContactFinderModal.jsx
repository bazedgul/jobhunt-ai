/**
 * Contact Finder Modal
 * Find missing contact info using Website Scraping, ZoomInfo, Google Search
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useFreelancing } from '../../context/FreelancingContext'
import { scrapeWebsiteContacts, buildContactSearchQueries } from '../../lib/contactEnricher'
import toast from 'react-hot-toast'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  search: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
  ),
  globe: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  loader: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  mail: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  phone: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  facebook: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  ),
  instagram: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
    </svg>
  ),
  twitter: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  ),
  linkedin: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  externalLink: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  plus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  database: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
    </svg>
  ),
}

// Check if URL is social media
const isSocialMediaUrl = (url) => {
  if (!url) return false
  const socialDomains = ['facebook.com', 'instagram.com', 'twitter.com', 'x.com', 'linkedin.com', 'youtube.com', 'tiktok.com']
  return socialDomains.some(domain => url.toLowerCase().includes(domain))
}

export default function ContactFinderModal({ isOpen, onClose, client }) {
  const { updateClient } = useFreelancing()

  const [activeMethod, setActiveMethod] = useState('website')
  const [isSearching, setIsSearching] = useState(false)
  const [results, setResults] = useState(null)
  const [manualEmail, setManualEmail] = useState('')
  const [manualPhone, setManualPhone] = useState('')
  const [selectedEmail, setSelectedEmail] = useState(0)
  const [selectedPhone, setSelectedPhone] = useState(0)

  const websiteIsSocialMedia = isSocialMediaUrl(client?.website)

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setResults(null)
      setManualEmail('')
      setManualPhone('')
      setSelectedEmail(0)
      setSelectedPhone(0)
    }
  }, [isOpen, client?.id])

  // Reset selections when new results come in
  useEffect(() => {
    if (results) {
      setSelectedEmail(0)
      setSelectedPhone(0)
    }
  }, [results])

  // Method A: Website Scraper
  const handleWebsiteScrape = async () => {
    if (!client?.website) {
      toast.error('Client has no website')
      return
    }

    setIsSearching(true)
    setResults(null)

    try {
      const result = await scrapeWebsiteContacts(client.website)
      if (result.success) {
        setResults(result.data)
        const foundCount = (result.data.emails?.length || 0) +
                          (result.data.phones?.length || 0) +
                          Object.values(result.data.social || {}).filter(Boolean).length

        if (foundCount > 0) {
          toast.success(`Found ${foundCount} contact(s)!`)
        } else if (result.data.scrapedPages?.length === 0) {
          toast.error('Could not access website. Try Google Search instead.')
          setActiveMethod('google')
        } else {
          toast('No contacts found. Try Google Search.')
        }
      } else if (result.isSocialMedia) {
        toast.error('This is a social media URL, not a website. Use Google Search.')
        setActiveMethod('google')
      } else {
        toast.error('Website blocked. Use Google Search instead.')
        setActiveMethod('google')
      }
    } catch (err) {
      toast.error('Scraping failed. Try Google Search.')
      setActiveMethod('google')
    } finally {
      setIsSearching(false)
    }
  }

  // Method C: Google Search
  const handleGoogleSearch = (query) => {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`
    window.open(searchUrl, '_blank')
  }

  const googleQueries = client ? buildContactSearchQueries(client) : []

  // Save found data to client
  const handleSaveResults = async () => {
    const updates = {}

    // Build contact data object for JSON storage
    const contactData = {
      emails: [],
      phones: [],
      social: {}
    }

    // From automated results
    if (results) {
      // Save primary email
      if (results.emails?.length > 0) {
        const primaryEmail = results.emails[selectedEmail] || results.emails[0]
        updates.email = primaryEmail
        // Store all emails for display
        contactData.emails = results.emails
      }

      // Save primary phone
      if (results.phones?.length > 0) {
        const primaryPhone = results.phones[selectedPhone] || results.phones[0]
        updates.phone = primaryPhone
        // Store all phones for display
        contactData.phones = results.phones
      }

      // Store social media
      for (const [platform, url] of Object.entries(results.social || {})) {
        if (url) {
          contactData.social[platform] = url
        }
      }
    }

    // From manual input (override if provided)
    if (manualEmail) {
      updates.email = manualEmail
      if (!contactData.emails.includes(manualEmail)) {
        contactData.emails.unshift(manualEmail)
      }
    }
    if (manualPhone) {
      updates.phone = manualPhone
      if (!contactData.phones.includes(manualPhone)) {
        contactData.phones.unshift(manualPhone)
      }
    }

    // Store contact data as JSON in notes (with marker for parsing)
    const hasContactData = contactData.emails.length > 0 ||
                          contactData.phones.length > 0 ||
                          Object.keys(contactData.social).length > 0

    if (hasContactData) {
      const existingNotes = client.notes || ''
      // Remove old contact data marker if exists
      const cleanNotes = existingNotes.replace(/<!--CONTACT_DATA:.*?-->/s, '').trim()
      // Add new contact data as hidden JSON marker
      const contactDataJson = `<!--CONTACT_DATA:${JSON.stringify(contactData)}-->`
      updates.notes = cleanNotes + '\n' + contactDataJson
    }

    // Check if we have anything to save
    if (Object.keys(updates).length === 0) {
      toast('No new info to save')
      return
    }

    try {
      await updateClient(client.id, updates)
      toast.success('Contact info saved!')
      onClose()
    } catch (err) {
      toast.error('Failed to save: ' + err.message)
    }
  }

  if (!isOpen || !client) return null

  return (
    <AnimatePresence>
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
                {Icons.search}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Find Contact Info</h2>
                <p className="text-sm text-gray-400">{client.company_name}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors text-gray-400"
            >
              {Icons.x}
            </button>
          </div>

          {/* Method Tabs */}
          <div className="flex gap-2 p-4 border-b border-white/10">
            <button
              onClick={() => setActiveMethod('website')}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                activeMethod === 'website'
                  ? 'bg-cyan-500/20 text-cyan-400'
                  : 'text-gray-400 hover:bg-white/5'
              }`}
            >
              {Icons.globe}
              Website Scraper
            </button>
            <button
              onClick={() => setActiveMethod('google')}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                activeMethod === 'google'
                  ? 'bg-cyan-500/20 text-cyan-400'
                  : 'text-gray-400 hover:bg-white/5'
              }`}
            >
              {Icons.search}
              Google Search
            </button>
            <button
              onClick={() => setActiveMethod('manual')}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                activeMethod === 'manual'
                  ? 'bg-cyan-500/20 text-cyan-400'
                  : 'text-gray-400 hover:bg-white/5'
              }`}
            >
              {Icons.plus}
              Manual Add
            </button>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-280px)]">
            {/* Website Scraper */}
            {activeMethod === 'website' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-gray-300 text-sm mb-3">
                    Automatically scrape contact info from the client's website.
                  </p>
                  {client.website ? (
                    websiteIsSocialMedia ? (
                      <div className="space-y-3">
                        <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
                          <p className="text-orange-400 text-sm">
                            <strong>This is a social media URL</strong>, not a business website.
                            Auto-scrape won't work. Use Google Search instead.
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-gray-500 text-sm flex-1 truncate">
                            {client.website}
                          </span>
                          <a
                            href={client.website.startsWith('http') ? client.website : `https://${client.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-lg bg-white/10 text-gray-300 hover:bg-white/20 transition-colors flex items-center gap-1.5 text-sm"
                          >
                            {Icons.externalLink}
                            Visit
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <span className="text-cyan-400 text-sm flex-1 truncate">
                            {client.website}
                          </span>
                          <a
                            href={client.website.startsWith('http') ? client.website : `https://${client.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-lg bg-white/10 text-gray-300 hover:bg-white/20 transition-colors flex items-center gap-1.5 text-sm"
                          >
                            {Icons.externalLink}
                            Visit
                          </a>
                          <button
                            onClick={handleWebsiteScrape}
                            disabled={isSearching}
                            className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium hover:from-cyan-400 hover:to-blue-400 transition-all disabled:opacity-50 flex items-center gap-2"
                          >
                            {isSearching ? (
                              <>
                                <span className="animate-spin">{Icons.loader}</span>
                                Scraping...
                              </>
                            ) : (
                              <>
                                {Icons.search}
                                Auto Scrape
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-gray-500 text-xs">
                          Tip: If auto-scrape fails, visit the website and copy info to "Manual Add"
                        </p>
                      </div>
                    )
                  ) : (
                    <p className="text-orange-400 text-sm">
                      No website URL available. Add website to client first.
                    </p>
                  )}
                </div>

                {/* Results */}
                {results && (
                  <div className="space-y-3">
                    <h4 className="text-white font-medium">Found Contacts:</h4>

                    {/* Emails */}
                    {results.emails?.length > 0 && (
                      <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 text-green-400">
                            {Icons.mail}
                            <span className="font-medium">Emails Found ({results.emails.length})</span>
                          </div>
                          <span className="text-xs text-gray-500">Click to select primary</span>
                        </div>
                        <div className="space-y-1">
                          {results.emails.map((email, i) => (
                            <button
                              key={i}
                              onClick={() => setSelectedEmail(i)}
                              className={`w-full flex items-center justify-between p-2 rounded-lg transition-all ${
                                selectedEmail === i
                                  ? 'bg-green-500/20 border border-green-500/50'
                                  : 'hover:bg-white/5'
                              }`}
                            >
                              <span className="text-gray-300 text-sm">{email}</span>
                              {selectedEmail === i ? (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/30 text-green-400">Primary</span>
                              ) : (
                                <span className="text-xs text-gray-500">Secondary</span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Phones */}
                    {results.phones?.length > 0 && (
                      <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 text-blue-400">
                            {Icons.phone}
                            <span className="font-medium">Phone Numbers ({results.phones.length})</span>
                          </div>
                          <span className="text-xs text-gray-500">Click to select primary</span>
                        </div>
                        <div className="space-y-1">
                          {results.phones.map((phone, i) => (
                            <button
                              key={i}
                              onClick={() => setSelectedPhone(i)}
                              className={`w-full flex items-center justify-between p-2 rounded-lg transition-all ${
                                selectedPhone === i
                                  ? 'bg-blue-500/20 border border-blue-500/50'
                                  : 'hover:bg-white/5'
                              }`}
                            >
                              <span className="text-gray-300 text-sm">{phone}</span>
                              {selectedPhone === i ? (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-400">Primary</span>
                              ) : (
                                <span className="text-xs text-gray-500">Secondary</span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Social Media */}
                    {Object.values(results.social || {}).some(Boolean) && (
                      <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                        <div className="flex items-center gap-2 text-purple-400 mb-2">
                          <span className="font-medium">Social Media</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {results.social.facebook && (
                            <a href={results.social.facebook} target="_blank" rel="noopener noreferrer"
                               className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 text-sm hover:bg-blue-600/30">
                              {Icons.facebook} Facebook
                            </a>
                          )}
                          {results.social.instagram && (
                            <a href={results.social.instagram} target="_blank" rel="noopener noreferrer"
                               className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-500/20 text-pink-400 text-sm hover:bg-pink-500/30">
                              {Icons.instagram} Instagram
                            </a>
                          )}
                          {results.social.twitter && (
                            <a href={results.social.twitter} target="_blank" rel="noopener noreferrer"
                               className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-500/20 text-gray-300 text-sm hover:bg-gray-500/30">
                              {Icons.twitter} X/Twitter
                            </a>
                          )}
                          {results.social.linkedin && (
                            <a href={results.social.linkedin} target="_blank" rel="noopener noreferrer"
                               className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 text-sm hover:bg-blue-500/30">
                              {Icons.linkedin} LinkedIn
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* No results */}
                    {results.emails?.length === 0 && results.phones?.length === 0 &&
                     !Object.values(results.social || {}).some(Boolean) && (
                      <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-center">
                        <p className="text-yellow-400">No contact info found on website.</p>
                        <p className="text-gray-500 text-sm mt-1">Try Google Search or add manually.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Google Search */}
            {activeMethod === 'google' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-gray-300 text-sm mb-3">
                    Click a search query to find contact info on Google:
                  </p>
                  <div className="space-y-2">
                    {googleQueries.map((query, i) => (
                      <button
                        key={i}
                        onClick={() => handleGoogleSearch(query)}
                        className="w-full text-left px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-sm flex items-center justify-between transition-colors"
                      >
                        <span className="truncate">{query}</span>
                        <span className="text-gray-500 ml-2">{Icons.externalLink}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                  <p className="text-yellow-400 text-sm">
                    After finding contact info on Google, use the "Manual Add" tab to save it.
                  </p>
                </div>
              </div>
            )}

            {/* Manual Add */}
            {activeMethod === 'manual' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                  <p className="text-gray-300 text-sm">
                    Manually add contact information:
                  </p>

                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Email Address</label>
                    <input
                      type="email"
                      value={manualEmail}
                      onChange={(e) => setManualEmail(e.target.value)}
                      placeholder="contact@business.com"
                      className="w-full px-4 py-2.5 rounded-lg bg-black/30 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
                    />
                    {client.email && (
                      <p className="text-gray-500 text-xs mt-1">Current: {client.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      value={manualPhone}
                      onChange={(e) => setManualPhone(e.target.value)}
                      placeholder="+1 234 567 8900"
                      className="w-full px-4 py-2.5 rounded-lg bg-black/30 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
                    />
                    {client.phone && (
                      <p className="text-gray-500 text-xs mt-1">Current: {client.phone}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-4 border-t border-white/10 bg-black/20">
            <div className="text-gray-400 text-xs space-y-1">
              {results && (
                <>
                  <div>
                    Found: {results.emails?.length || 0} email(s),{' '}
                    {results.phones?.length || 0} phone(s),{' '}
                    {Object.values(results.social || {}).filter(Boolean).length} social
                  </div>
                  <div className="text-green-400">
                    Will save: {results.emails?.[selectedEmail] ? '1 email, ' : ''}
                    {results.phones?.[selectedPhone] ? '1 phone, ' : ''}
                    all social media to notes
                  </div>
                </>
              )}
              {(manualEmail || manualPhone) && !results && (
                <div className="text-green-400">
                  Will save: {manualEmail ? 'email ' : ''}{manualPhone ? 'phone' : ''}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-white/10 text-gray-300 hover:bg-white/20 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveResults}
                disabled={!results && !manualEmail && !manualPhone}
                className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 text-white font-semibold hover:from-green-400 hover:to-emerald-400 transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-green-500/25"
              >
                {Icons.check}
                Save All Contacts
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
