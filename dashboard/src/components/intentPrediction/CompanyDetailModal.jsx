/**
 * Company Detail Modal
 * Full company view with signals, score breakdown, and actions
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useTheme } from '../../context/ThemeContext'
import { useIntentPrediction, SIGNAL_TYPES, SIGNAL_CATEGORIES } from '../../context/IntentPredictionContext'
import { useUserProfile } from '../../context/UserProfileContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { getGmailConnection, sendEmailWithAttachment, fetchFileAsBase64, refreshAccessToken } from '../../lib/gmailApi'
import { findCompanyContacts, extractDomain } from '../../services/contactFinderService'
import { generateOutreachEmail } from '../../lib/intentPrediction/emailGenerator'
import { queueEmail, getOutreachStats } from '../../lib/intentPrediction/outreachQueue'

const Icons = {
  x: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  building: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
    </svg>
  ),
  trendUp: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  trendDown: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>
    </svg>
  ),
  globe: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  ),
  users: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
    </svg>
  ),
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  externalLink: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  archive: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/>
      <line x1="10" y1="12" x2="14" y2="12"/>
    </svg>
  ),
  clock: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
}

function CompanyDetailModal({ isOpen, onClose, company }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const { profile } = useUserProfile()
  const {
    getScoreCategory,
    getCompanySignals,
    loadSignals,
    deleteCompany,
    archiveCompany,
    updateCompany,
    collectCompanySignals,
    cleanupDuplicateSignals,
    SIGNAL_CATEGORIES,
  } = useIntentPrediction()

  const [signals, setSignals] = useState([])
  const [activeTab, setActiveTab] = useState('overview')
  const [isDeleting, setIsDeleting] = useState(false)
  const [isStartingOutreach, setIsStartingOutreach] = useState(false)
  const [isGeneratingPitch, setIsGeneratingPitch] = useState(false)
  const [generatedPitch, setGeneratedPitch] = useState(null)
  const [isQueueingOutreach, setIsQueueingOutreach] = useState(false)
  const [aiOutreachEmail, setAiOutreachEmail] = useState(null)
  const [newContact, setNewContact] = useState({ name: '', title: '', linkedin_url: '', email: '' })
  const [showAddContact, setShowAddContact] = useState(false)
  const [isCollectingSignals, setIsCollectingSignals] = useState(false)

  // Email send state
  const [isSendingEmail, setIsSendingEmail] = useState(false)
  const [emailRecipient, setEmailRecipient] = useState('')
  const [includeResume, setIncludeResume] = useState(true)
  const [gmailConnected, setGmailConnected] = useState(false)
  const [isFetchingContacts, setIsFetchingContacts] = useState(false)

  // Loading states for better UX
  const [isLoadingSignals, setIsLoadingSignals] = useState(true)
  const [localContacts, setLocalContacts] = useState([])
  const [signalsLoaded, setSignalsLoaded] = useState(false)

  // Selective contacts for AI Outreach
  const [selectedContacts, setSelectedContacts] = useState(new Set())
  const [bulkOutreachProgress, setBulkOutreachProgress] = useState({ current: 0, total: 0, status: '' })

  // Keep local contacts in sync with company data
  useEffect(() => {
    if (company?.key_contacts) {
      setLocalContacts(company.key_contacts)
    }
  }, [company?.key_contacts])

  // Load signals when modal opens - single source of truth
  useEffect(() => {
    if (!company?.id || !isOpen) {
      return
    }

    // Reset state when opening
    setIsLoadingSignals(true)
    setSignalsLoaded(false)
    setSignals([])

    // Fetch signals directly from database - single source
    const fetchSignals = async () => {
      try {
        console.log('Fetching signals for company:', company.id)
        const { data, error } = await supabase
          .from('intent_signals')
          .select('*')
          .eq('company_id', company.id)
          .order('detected_at', { ascending: false })

        if (error) {
          console.error('Error fetching signals:', error)
        } else {
          console.log('Signals fetched:', data?.length || 0)
          setSignals(data || [])
        }
      } catch (err) {
        console.error('Signal fetch error:', err)
      } finally {
        setIsLoadingSignals(false)
        setSignalsLoaded(true)
      }
    }

    fetchSignals()

    // Check Gmail connection
    if (user) {
      getGmailConnection(user.id).then(({ data }) => {
        setGmailConnected(data?.is_connected && data?.access_token_encrypted)
      })
    }

    // Set default email recipient from contacts
    if (company.key_contacts?.length > 0) {
      const contactWithEmail = company.key_contacts.find(c => c.email)
      if (contactWithEmail) {
        setEmailRecipient(contactWithEmail.email)
      }
    }
  }, [company?.id, isOpen, user])

  if (!company) return null

  const scoreCategory = getScoreCategory(company.current_score)
  const scoreDiff = company.current_score - (company.previous_score || 0)

  // Calculate category scores
  const categoryScores = SIGNAL_CATEGORIES.map(cat => {
    const categorySignals = signals.filter(s => s.signal_category === cat.id)
    const totalStrength = categorySignals.reduce((sum, s) => sum + (s.signal_strength || 0), 0)
    const maxPossible = 30 // Approximate max per category
    const percentage = Math.min(Math.round((totalStrength / maxPossible) * 100), 100)
    return { ...cat, percentage, signalCount: categorySignals.length }
  })

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to remove this company from watchlist?')) return
    setIsDeleting(true)
    await deleteCompany(company.id)
    setIsDeleting(false)
    onClose()
  }

  const handleArchive = async () => {
    await archiveCompany(company.id)
    onClose()
  }

  const handleStartOutreach = async () => {
    setIsStartingOutreach(true)
    try {
      await updateCompany(company.id, {
        status: 'contacted',
        notes: company.notes
          ? `${company.notes}\n\n[${new Date().toLocaleDateString()}] Outreach started`
          : `[${new Date().toLocaleDateString()}] Outreach started`
      })
      toast.success(`Outreach started for ${company.company_name}`)
    } catch (err) {
      console.error('Error starting outreach:', err)
      toast.error('Failed to start outreach')
    } finally {
      setIsStartingOutreach(false)
    }
  }

  // Generate AI Pitch based on signals
  const handleGeneratePitch = async () => {
    setIsGeneratingPitch(true)
    try {
      const signalContext = signals.map(s => `- ${s.signal_title}: ${s.signal_description}`).join('\n')
      const techStack = company.tech_stack?.join(', ') || 'their tech stack'

      const prompt = `Generate a short, professional cold outreach message for a freelance developer reaching out to ${company.company_name}.

Company Info:
- Industry: ${company.industry || 'Technology'}
- Size: ${company.company_size || 'Unknown'}
- Intent Score: ${company.current_score}/100

Recent Signals Detected:
${signalContext || '- Company appears to be hiring for tech roles'}

Write a personalized 3-4 sentence LinkedIn message or email that:
1. References a specific signal/pain point
2. Offers relevant help with ${techStack}
3. Has a clear call-to-action
4. Sounds human, not salesy

Keep it under 100 words.`

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 300,
        }),
      })

      const data = await response.json()
      const pitch = data.choices?.[0]?.message?.content || 'Failed to generate pitch'
      setGeneratedPitch(pitch)
      toast.success('AI pitch generated!')
    } catch (err) {
      console.error('Error generating pitch:', err)
      toast.error('Failed to generate pitch')
    } finally {
      setIsGeneratingPitch(false)
    }
  }

  // Generate and Queue AI Outreach Email (Phase 2 System)
  const handleQueueAIOutreach = async (contactToUse = null) => {
    // Find primary contact if not provided
    const contact = contactToUse || localContacts?.find(c => c.is_primary && c.email) || localContacts?.find(c => c.email)

    if (!contact?.email) {
      toast.error('No contact email found. Please add a contact with email first.')
      return
    }

    setIsQueueingOutreach(true)
    try {
      // Get user profile for personalization
      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      const userProfile = {
        name: profileData?.full_name || user.email?.split('@')[0] || 'there',
        services: profileData?.services || ['Development'],
        portfolioUrl: profileData?.portfolio_url,
        hourlyRate: profileData?.hourly_rate,
      }

      // Generate AI email using Phase 2 emailGenerator
      const emailResult = await generateOutreachEmail({
        company: {
          company_name: company.company_name,
          industry: company.industry,
          tech_stack: company.tech_stack,
        },
        contact: {
          name: contact.name,
          job_title: contact.job_title || contact.title,
          email: contact.email,
        },
        signals: signals.map(s => ({
          signal_type: s.signal_type,
          signal_data: { title: s.signal_title, description: s.signal_description },
        })),
        userProfile,
      })

      if (!emailResult.success) {
        throw new Error(emailResult.error || 'Failed to generate email')
      }

      setAiOutreachEmail(emailResult.email)

      // Queue the email using Phase 2 outreachQueue
      const queueResult = await queueEmail({
        companyId: company.id,
        contactId: contact.id || null,
        userId: user.id,
        subject: emailResult.email.subject,
        body: emailResult.email.body,
        emailType: 'initial',
        // Store contact info directly for reliability
        contactEmail: contact.email,
        contactName: contact.name,
        contactTitle: contact.job_title || contact.title,
      })

      if (queueResult.success) {
        toast.success('Email queued to AI Outreach! Check AI Outreach page.')

        // Update company status
        await updateCompany(company.id, { status: 'contacted' })
      } else {
        throw new Error(queueResult.error)
      }

    } catch (err) {
      console.error('Error queueing AI outreach:', err)
      toast.error(err.message || 'Failed to queue outreach')
    } finally {
      setIsQueueingOutreach(false)
    }
  }

  // Send email via Gmail with AI pitch + resume
  const handleSendEmail = async () => {
    if (!generatedPitch) {
      toast.error('Generate a pitch first!')
      return
    }
    if (!emailRecipient) {
      toast.error('Enter recipient email address')
      return
    }

    setIsSendingEmail(true)
    try {
      // Get Gmail tokens
      const { data: gmailData } = await getGmailConnection(user.id)

      if (!gmailData?.access_token_encrypted) {
        toast.error('Gmail not connected. Go to Settings → Integrations')
        setIsSendingEmail(false)
        return
      }

      let accessToken = gmailData.access_token_encrypted

      // Check if token expired, refresh if needed
      if (new Date(gmailData.token_expires_at) < new Date()) {
        const { data: refreshed, error: refreshError } = await refreshAccessToken(gmailData.refresh_token_encrypted)
        if (refreshError || !refreshed) {
          toast.error('Gmail session expired. Please reconnect Gmail.')
          setIsSendingEmail(false)
          return
        }
        accessToken = refreshed.access_token

        // Update stored token
        await supabase.from('gmail_sync_status').update({
          access_token_encrypted: refreshed.access_token,
          token_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
        }).eq('user_id', user.id)
      }

      // Prepare email
      const emailSubject = `${profile?.headline || 'Freelance Developer'} - Available for ${company.tech_stack?.[0] || 'Development'} Projects`

      let attachment = null

      // Fetch resume if included and available
      if (includeResume && profile?.resume_url) {
        const { data: resumeData, mimeType, error: fetchError } = await fetchFileAsBase64(profile.resume_url)
        if (!fetchError && resumeData) {
          attachment = {
            name: profile.resume_file_name || 'Resume.pdf',
            mimeType: mimeType || 'application/pdf',
            data: resumeData,
          }
        }
      }

      // Send email
      const result = await sendEmailWithAttachment(accessToken, {
        to: emailRecipient,
        subject: emailSubject,
        body: generatedPitch + `\n\nBest regards,\n${profile?.full_name || 'Your Name'}\n${profile?.phone || ''}\n${profile?.linkedin_url || ''}`,
        attachment,
      })

      if (result.success) {
        toast.success('Email sent successfully!')

        // Update company status to contacted
        await updateCompany(company.id, {
          status: 'contacted',
          notes: company.notes
            ? `${company.notes}\n\n[${new Date().toLocaleDateString()}] Email sent to ${emailRecipient}`
            : `[${new Date().toLocaleDateString()}] Email sent to ${emailRecipient}`
        })
      } else {
        toast.error(result.error || 'Failed to send email')
      }
    } catch (err) {
      console.error('Email send error:', err)
      toast.error('Failed to send email')
    } finally {
      setIsSendingEmail(false)
    }
  }

  // Auto-fetch contacts using Hunter.io + Apollo.io APIs
  const handleAutoFetchContacts = async () => {
    setIsFetchingContacts(true)
    try {
      // Try to get domain from multiple sources
      let domain = null

      // 1. Try company.domain (saved from extension)
      if (company.domain) {
        domain = company.domain
      }

      // 2. Try extracting from website
      if (!domain && company.website) {
        domain = extractDomain(company.website)
      }

      // 3. Try extracting from LinkedIn URL
      if (!domain && company.linkedin_url) {
        // Extract company slug from LinkedIn and try common domain patterns
        const linkedInMatch = company.linkedin_url.match(/\/company\/([^\/\?]+)/)
        if (linkedInMatch) {
          const companySlug = linkedInMatch[1].replace(/-/g, '')
          // Try common TLDs
          domain = `${companySlug}.com`
        }
      }

      // 4. Try using company name
      if (!domain && company.company_name) {
        // Convert company name to domain format (remove spaces, special chars)
        const cleanName = company.company_name.toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .substring(0, 20)
        domain = `${cleanName}.com`
      }

      if (!domain) {
        toast.error('Could not determine company domain. Add website URL.')
        setIsFetchingContacts(false)
        return
      }

      // Make sure domain doesn't include linkedin.com
      if (domain.includes('linkedin.com')) {
        toast.error('Please add the company website (not LinkedIn URL)')
        setIsFetchingContacts(false)
        return
      }

      console.log('Auto-find contacts for domain:', domain)

      // Get API keys from env
      const hunterApiKey = import.meta.env.VITE_HUNTER_API_KEY
      const apolloApiKey = import.meta.env.VITE_APOLLO_API_KEY

      if (!hunterApiKey && !apolloApiKey) {
        toast.error('No contact finder APIs configured. Add Hunter.io or Apollo.io API key in .env')
        // Fallback to demo contacts
        const demoContacts = [
          { name: 'CEO', title: 'CEO', email: `ceo@${domain}`, linkedin_url: '' },
          { name: 'CTO', title: 'CTO', email: `cto@${domain}`, linkedin_url: '' },
        ]
        const updatedContacts = [...(localContacts || []), ...demoContacts]
        // Update local state IMMEDIATELY
        setLocalContacts(updatedContacts)
        await updateCompany(company.id, { key_contacts: updatedContacts })
        toast.success('Added placeholder contacts. Add API keys for real data.', { icon: '⚠️' })
        setIsFetchingContacts(false)
        return
      }

      toast.loading('Searching Hunter.io + Apollo.io...', { id: 'contact-search' })

      // Search using both APIs
      const result = await findCompanyContacts(company.company_name, domain, {
        hunterApiKey,
        apolloApiKey,
      })

      // Show errors if any
      if (result.errors.length > 0) {
        result.errors.forEach(err => {
          console.warn(`${err.source}: ${err.error}`)
        })
      }

      if (result.contacts.length === 0) {
        toast.error('No contacts found. Try searching manually on LinkedIn.', { id: 'contact-search' })
        setIsFetchingContacts(false)
        return
      }

      // Map to our contact format
      const newContacts = result.contacts.map(c => ({
        name: c.name,
        title: c.title,
        email: c.email || '',
        linkedin_url: c.linkedin_url || '',
      }))

      // Filter out duplicates
      const existingEmails = new Set((company.key_contacts || []).map(c => c.email?.toLowerCase()).filter(Boolean))
      const uniqueNewContacts = newContacts.filter(c => !c.email || !existingEmails.has(c.email.toLowerCase()))

      if (uniqueNewContacts.length === 0) {
        toast.success('All found contacts already exist!', { id: 'contact-search' })
        setIsFetchingContacts(false)
        return
      }

      // Add to company contacts
      const updatedContacts = [...(company.key_contacts || []), ...uniqueNewContacts]

      // Update local state IMMEDIATELY for instant UI feedback
      setLocalContacts(updatedContacts)

      // Then save to database
      await updateCompany(company.id, { key_contacts: updatedContacts })

      toast.success(
        `Found ${uniqueNewContacts.length} contacts from ${result.sources.join(' + ')}!`,
        { id: 'contact-search' }
      )
    } catch (err) {
      console.error('Auto-fetch contacts error:', err)
      toast.error('Failed to fetch contacts', { id: 'contact-search' })
    } finally {
      setIsFetchingContacts(false)
    }
  }

  // Add manual contact
  const handleAddContact = async () => {
    if (!newContact.name || !newContact.title) {
      toast.error('Name and title are required')
      return
    }

    const updatedContacts = [...(localContacts || []), newContact]

    // Update local state IMMEDIATELY
    setLocalContacts(updatedContacts)
    setNewContact({ name: '', title: '', linkedin_url: '', email: '' })
    setShowAddContact(false)
    toast.success('Contact added!')

    // Then save to database
    await updateCompany(company.id, { key_contacts: updatedContacts })
  }

  // Copy pitch to clipboard
  const copyPitchToClipboard = () => {
    if (generatedPitch) {
      navigator.clipboard.writeText(generatedPitch)
      toast.success('Pitch copied to clipboard!')
    }
  }

  // Open LinkedIn search for company decision makers
  const searchLinkedInContacts = () => {
    // Better LinkedIn search - search for people at the company with tech titles
    const companyName = company.company_name.replace(/[^\w\s]/gi, '') // Remove special chars
    const searchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(companyName)}&titleFreeText=${encodeURIComponent('CTO OR CEO OR "Engineering Manager" OR "Tech Lead" OR "VP Engineering" OR Founder')}&origin=FACETED_SEARCH`
    window.open(searchUrl, '_blank')
  }

  // Alternative: Search on Google for LinkedIn profiles
  const searchGoogleForContacts = () => {
    const companyName = company.company_name.replace(/[^\w\s]/gi, '')
    const searchQuery = `site:linkedin.com/in "${companyName}" (CTO OR CEO OR "Engineering Manager" OR Founder)`
    window.open(`https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`, '_blank')
  }

  const handleCollectSignals = async () => {
    if (collectCompanySignals) {
      setIsCollectingSignals(true)
      setIsLoadingSignals(true)
      try {
        await collectCompanySignals(company.id)

        // Fetch signals directly from database for immediate update
        const { data: freshSignals } = await supabase
          .from('intent_signals')
          .select('*')
          .eq('company_id', company.id)
          .order('detected_at', { ascending: false })

        if (freshSignals) {
          setSignals(freshSignals)
        }
      } finally {
        setIsCollectingSignals(false)
        setIsLoadingSignals(false)
      }
    }
  }

  const formatDate = (date) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatRelativeTime = (date) => {
    if (!date) return ''
    const diff = Date.now() - new Date(date).getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    if (days === 0) return 'Today'
    if (days === 1) return 'Yesterday'
    if (days < 7) return `${days} days ago`
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`
    return `${Math.floor(days / 30)} months ago`
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl"
          >
            <div
              className={`
                h-full overflow-hidden shadow-2xl
                ${isDark ? 'bg-gray-900' : 'bg-white'}
              `}
            >
              {/* Header */}
              <div className={`
                p-4 border-b
                ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'}
              `}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    {/* Score */}
                    <div className={`
                      w-16 h-16 rounded-xl flex flex-col items-center justify-center
                      ${company.current_score >= 70 ? 'bg-red-500/20' : company.current_score >= 50 ? 'bg-orange-500/20' : 'bg-blue-500/20'}
                    `}>
                      <span className={`text-2xl font-bold ${company.current_score >= 70 ? 'text-red-500' : company.current_score >= 50 ? 'text-orange-500' : 'text-blue-500'}`}>
                        {company.current_score}
                      </span>
                      <span className="text-xs">{scoreCategory.icon}</span>
                    </div>

                    <div>
                      <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {company.company_name}
                      </h2>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {company.industry || 'Unknown Industry'}
                        </span>
                        {scoreDiff !== 0 && (
                          <span className={`flex items-center gap-1 text-sm ${scoreDiff > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {scoreDiff > 0 ? Icons.trendUp : Icons.trendDown}
                            {scoreDiff > 0 ? '+' : ''}{scoreDiff} this week
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={onClose}
                    className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
                  >
                    {Icons.x}
                  </button>
                </div>

                {/* Meta Info */}
                <div className="flex flex-wrap gap-4 mt-4">
                  {company.headquarters_location && (
                    <div className={`flex items-center gap-1.5 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {Icons.globe}
                      {company.headquarters_location}
                    </div>
                  )}
                  {company.company_size && (
                    <div className={`flex items-center gap-1.5 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {Icons.users}
                      {company.company_size} employees
                    </div>
                  )}
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex items-center gap-1.5 text-sm ${isDark ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'}`}
                    >
                      {Icons.externalLink}
                      Website
                    </a>
                  )}
                  {company.linkedin_url && (
                    <a
                      href={company.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex items-center gap-1.5 text-sm ${isDark ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'}`}
                    >
                      {Icons.externalLink}
                      LinkedIn
                    </a>
                  )}
                </div>

                {/* Tabs */}
                <div className="flex gap-4 mt-4 border-b border-gray-200 dark:border-gray-700 -mx-4 px-4">
                  {['overview', 'signals', 'contacts', 'outreach'].map(tab => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`
                        pb-2 px-1 text-sm font-medium capitalize transition-colors border-b-2 -mb-px
                        ${activeTab === tab
                          ? 'border-indigo-500 text-indigo-500'
                          : `border-transparent ${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'}`
                        }
                      `}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Content */}
              <div className="p-4 overflow-y-auto h-[calc(100%-250px)]">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Score Breakdown */}
                    <div>
                      <h3 className={`text-sm font-semibold mb-3 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Signal Breakdown
                        {isLoadingSignals && (
                          <span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                        )}
                      </h3>
                      <div className="space-y-3">
                        {isLoadingSignals ? (
                          // Skeleton loader for signal breakdown
                          [1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="animate-pulse">
                              <div className="flex justify-between mb-1">
                                <div className={`h-4 w-24 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                                <div className={`h-4 w-8 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                              </div>
                              <div className={`h-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                            </div>
                          ))
                        ) : (
                          categoryScores.map(cat => (
                            <div key={cat.id}>
                              <div className="flex justify-between text-sm mb-1">
                                <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>{cat.label}</span>
                                <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                                  {cat.percentage}%
                                </span>
                              </div>
                              <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${cat.percentage}%` }}
                                  transition={{ duration: 0.5, ease: 'easeOut' }}
                                  className={`h-full rounded-full bg-${cat.color}-500`}
                                  style={{ backgroundColor: `var(--${cat.color}-500, #6366f1)` }}
                                />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Tech Stack */}
                    {company.tech_stack && company.tech_stack.length > 0 && (
                      <div>
                        <h3 className={`text-sm font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Tech Stack
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {company.tech_stack.map(tech => (
                            <span
                              key={tech}
                              className={`
                                px-3 py-1 rounded-full text-sm
                                ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}
                              `}
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* AI Recommendation */}
                    <div className={`p-4 rounded-xl ${isDark ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-indigo-50 border border-indigo-100'}`}>
                      <h3 className={`text-sm font-semibold mb-2 ${isDark ? 'text-indigo-400' : 'text-indigo-700'}`}>
                        AI Recommendation
                      </h3>
                      <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        {company.current_score >= 70
                          ? 'This is a hot lead! Reach out within 48 hours to maximize your chances.'
                          : company.current_score >= 50
                            ? 'Good opportunity. Monitor for more signals and prepare your pitch.'
                            : 'Keep watching. Set up alerts for new signals from this company.'
                        }
                      </p>
                    </div>

                    {/* Notes */}
                    {company.notes && (
                      <div>
                        <h3 className={`text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Notes
                        </h3>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {company.notes}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'signals' && (
                  <div className="space-y-3">
                    {/* Loading skeleton for signals */}
                    {isLoadingSignals && (
                      <>
                        {[1, 2, 3].map(i => (
                          <div key={i} className={`p-3 rounded-lg animate-pulse ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                            <div className={`h-4 w-48 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                            <div className={`h-3 w-64 rounded mt-2 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                            <div className="flex gap-2 mt-2">
                              <div className={`h-5 w-20 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                              <div className={`h-5 w-16 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                            </div>
                          </div>
                        ))}
                      </>
                    )}

                    {!isLoadingSignals && signals.length > 0 ? (
                      signals.map(signal => (
                        <div
                          key={signal.id}
                          className={`
                            p-3 rounded-lg
                            ${isDark ? 'bg-gray-800' : 'bg-gray-50'}
                          `}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {signal.signal_title}
                              </h4>
                              <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                {signal.signal_description}
                              </p>
                              <div className="flex items-center gap-2 mt-2">
                                <span className={`
                                  px-2 py-0.5 rounded text-xs
                                  ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'}
                                `}>
                                  {SIGNAL_TYPES[signal.signal_type]?.label || signal.signal_type}
                                </span>
                                <span className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                  {Icons.clock}
                                  {formatRelativeTime(signal.detected_at)}
                                </span>
                              </div>
                            </div>
                            <span className={`
                              px-2 py-1 rounded text-sm font-medium
                              ${signal.signal_strength >= 8 ? 'bg-red-500/20 text-red-500' :
                                signal.signal_strength >= 6 ? 'bg-orange-500/20 text-orange-500' :
                                  'bg-blue-500/20 text-blue-500'}
                            `}>
                              +{signal.signal_strength}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : !isLoadingSignals ? (
                      <div className={`text-center py-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        <p className="mb-4">No signals detected yet.</p>
                        <p className="text-sm mb-4">
                          Signals are collected from job boards & funding news automatically.
                          <br/>Make sure company name matches exactly.
                        </p>
                        <button
                          onClick={handleCollectSignals}
                          disabled={isCollectingSignals}
                          className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-500 text-white hover:bg-indigo-600 transition-colors disabled:opacity-50"
                        >
                          {isCollectingSignals ? '⏳ Scanning...' : '🔍 Scan for Signals'}
                        </button>
                      </div>
                    ) : null}

                    {/* Scan button when signals exist */}
                    {!isLoadingSignals && signals.length > 0 && (
                      <div className="pt-2 border-t border-gray-200 dark:border-gray-700 mt-4 flex gap-2">
                        <button
                          onClick={handleCollectSignals}
                          disabled={isCollectingSignals}
                          className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'} disabled:opacity-50`}
                        >
                          {isCollectingSignals ? '⏳ Scanning...' : '🔄 Scan for More'}
                        </button>
                        <button
                          onClick={async () => {
                            await cleanupDuplicateSignals(company.id)
                            // Refresh signals
                            const { data: freshSignals } = await supabase
                              .from('intent_signals')
                              .select('*')
                              .eq('company_id', company.id)
                              .order('detected_at', { ascending: false })
                            if (freshSignals) setSignals(freshSignals)
                          }}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                        >
                          🧹 Remove Duplicates
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'contacts' && (
                  <div className="space-y-4">
                    {/* Find Contacts Section */}
                    <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <h4 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        🔍 Find Decision Makers
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={searchLinkedInContacts}
                          className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                          </svg>
                          Search on LinkedIn
                        </button>
                        <button
                          onClick={searchGoogleForContacts}
                          className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"/>
                          </svg>
                          Search on Google
                        </button>
                        <button
                          onClick={() => setShowAddContact(!showAddContact)}
                          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'}`}
                        >
                          + Add Manually
                        </button>
                        <button
                          onClick={handleAutoFetchContacts}
                          disabled={isFetchingContacts}
                          className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium bg-purple-600 text-white hover:bg-purple-700 transition-colors disabled:opacity-50"
                        >
                          {isFetchingContacts ? '⏳ Finding...' : '🤖 Auto-Find Contacts'}
                        </button>
                      </div>
                      <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        Tip: After finding contacts, add their email for one-click outreach in the Outreach tab
                      </p>
                    </div>

                    {/* Add Contact Form */}
                    {showAddContact && (
                      <div className={`p-4 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`}>
                        <h4 className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          Add New Contact
                        </h4>
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Name *"
                            value={newContact.name}
                            onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                            className={`px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border`}
                          />
                          <input
                            type="text"
                            placeholder="Title * (e.g., CTO)"
                            value={newContact.title}
                            onChange={(e) => setNewContact({ ...newContact, title: e.target.value })}
                            className={`px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border`}
                          />
                          <input
                            type="text"
                            placeholder="LinkedIn URL"
                            value={newContact.linkedin_url}
                            onChange={(e) => setNewContact({ ...newContact, linkedin_url: e.target.value })}
                            className={`px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border`}
                          />
                          <input
                            type="email"
                            placeholder="Email"
                            value={newContact.email}
                            onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                            className={`px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border`}
                          />
                        </div>
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={handleAddContact}
                            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-indigo-500 text-white hover:bg-indigo-600"
                          >
                            Save Contact
                          </button>
                          <button
                            onClick={() => setShowAddContact(false)}
                            className={`px-3 py-1.5 rounded-lg text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Contact List */}
                    {isFetchingContacts && (
                      <div className="space-y-3">
                        {[1, 2, 3].map(i => (
                          <div key={i} className={`p-3 rounded-lg animate-pulse ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                            <div className={`h-4 w-32 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                            <div className={`h-3 w-24 rounded mt-2 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                            <div className={`h-3 w-40 rounded mt-2 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                          </div>
                        ))}
                        <p className={`text-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          Searching Hunter.io + Apollo.io...
                        </p>
                      </div>
                    )}

                    {!isFetchingContacts && localContacts && localContacts.length > 0 ? (
                      <div className="space-y-3">
                        {localContacts.map((contact, index) => (
                          <div
                            key={index}
                            className={`
                              p-3 rounded-lg
                              ${isDark ? 'bg-gray-800' : 'bg-gray-50'}
                            `}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                  {contact.name}
                                </h4>
                                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                  {contact.title}
                                </p>
                                <div className="flex gap-3 mt-2">
                                  {contact.linkedin_url && (
                                    <a
                                      href={contact.linkedin_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-sm text-blue-500 hover:text-blue-600"
                                    >
                                      {Icons.externalLink}
                                      LinkedIn
                                    </a>
                                  )}
                                  {contact.email && (
                                    <a
                                      href={`mailto:${contact.email}`}
                                      className="inline-flex items-center gap-1 text-sm text-indigo-500 hover:text-indigo-600"
                                    >
                                      {Icons.mail}
                                      Email
                                    </a>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  if (contact.linkedin_url) {
                                    window.open(contact.linkedin_url, '_blank')
                                  }
                                }}
                                className="px-3 py-1 rounded-lg text-xs font-medium bg-blue-500 text-white hover:bg-blue-600"
                              >
                                Connect
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : !isFetchingContacts ? (
                      <div className={`text-center py-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        <p className="mb-2">No contacts saved yet.</p>
                        <p className="text-sm">
                          Click "🤖 Auto-Find Contacts" or search on LinkedIn,
                          <br/>then add contacts manually.
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Outreach Tab */}
                {activeTab === 'outreach' && (
                  <div className="space-y-4">
                    {/* AI Outreach - Phase 2 System */}
                    <div className={`p-4 rounded-xl border-2 ${isDark ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-indigo-50 border-indigo-200'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className={`font-semibold flex items-center gap-2 ${isDark ? 'text-indigo-400' : 'text-indigo-700'}`}>
                            🤖 AI Outreach System
                          </h3>
                          <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Generate personalized email, queue it, track replies & book meetings automatically
                          </p>
                        </div>
                      </div>

                      {/* Contact Selection with Checkboxes */}
                      {localContacts?.filter(c => c.email).length > 0 ? (
                        <div className="space-y-3">
                          {/* Header with Select All */}
                          <div className="flex items-center justify-between">
                            <div className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                              Select contacts to outreach:
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={selectedContacts.size === localContacts.filter(c => c.email).length && selectedContacts.size > 0}
                                  onChange={() => {
                                    const emailContacts = localContacts.filter(c => c.email)
                                    if (selectedContacts.size === emailContacts.length) {
                                      setSelectedContacts(new Set())
                                    } else {
                                      setSelectedContacts(new Set(emailContacts.map((_, i) => i)))
                                    }
                                  }}
                                  className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                  Select All ({localContacts.filter(c => c.email).length})
                                </span>
                              </label>
                            </div>
                          </div>

                          {/* Contact List with Checkboxes */}
                          <div className={`space-y-2 max-h-60 overflow-y-auto p-2 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`}>
                            {localContacts.filter(c => c.email).map((contact, i) => (
                              <label
                                key={i}
                                className={`
                                  flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-all
                                  ${selectedContacts.has(i)
                                    ? isDark ? 'bg-indigo-500/20 border border-indigo-500/50' : 'bg-indigo-50 border border-indigo-200'
                                    : isDark ? 'bg-gray-700/50 hover:bg-gray-700 border border-transparent' : 'bg-white hover:bg-gray-100 border border-gray-200'
                                  }
                                `}
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedContacts.has(i)}
                                  onChange={() => {
                                    setSelectedContacts(prev => {
                                      const newSet = new Set(prev)
                                      if (newSet.has(i)) {
                                        newSet.delete(i)
                                      } else {
                                        newSet.add(i)
                                      }
                                      return newSet
                                    })
                                  }}
                                  className="w-4 h-4 mt-1 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                      {contact.name || 'Unknown'}
                                    </span>
                                    {contact.is_primary && (
                                      <span className="px-1.5 py-0.5 text-xs rounded bg-indigo-500 text-white">Primary</span>
                                    )}
                                  </div>
                                  <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    {contact.job_title || contact.title || 'No title'}
                                  </div>
                                  <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                    {contact.email}
                                  </div>
                                </div>
                                {/* Quick send single */}
                                <button
                                  onClick={(e) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    handleQueueAIOutreach(contact)
                                  }}
                                  disabled={isQueueingOutreach}
                                  className={`px-2 py-1 text-xs rounded ${isDark ? 'bg-gray-600 hover:bg-gray-500 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}
                                >
                                  🚀 Quick
                                </button>
                              </label>
                            ))}
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 pt-2">
                            {/* Send Selected */}
                            <button
                              onClick={async () => {
                                if (selectedContacts.size === 0) {
                                  toast.error('Select at least one contact')
                                  return
                                }
                                const contactsWithEmail = localContacts.filter(c => c.email)
                                const toSend = Array.from(selectedContacts).map(i => contactsWithEmail[i])

                                setBulkOutreachProgress({ current: 0, total: toSend.length, status: 'Starting...' })

                                for (let i = 0; i < toSend.length; i++) {
                                  setBulkOutreachProgress({
                                    current: i + 1,
                                    total: toSend.length,
                                    status: `Generating for ${toSend[i].name}...`
                                  })
                                  await handleQueueAIOutreach(toSend[i])
                                  await new Promise(r => setTimeout(r, 800))
                                }

                                setBulkOutreachProgress({ current: 0, total: 0, status: '' })
                                setSelectedContacts(new Set())
                                toast.success(`Queued ${toSend.length} personalized emails!`)
                              }}
                              disabled={isQueueingOutreach || selectedContacts.size === 0}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isQueueingOutreach ? (
                                <>
                                  <span className="animate-spin">⏳</span>
                                  {bulkOutreachProgress.status || 'Processing...'}
                                </>
                              ) : (
                                <>
                                  📧 Send to Selected ({selectedContacts.size})
                                </>
                              )}
                            </button>

                            {/* Send to All */}
                            <button
                              onClick={async () => {
                                const contactsWithEmail = localContacts.filter(c => c.email)
                                if (!confirm(`Queue AI emails to all ${contactsWithEmail.length} contacts?`)) return

                                setBulkOutreachProgress({ current: 0, total: contactsWithEmail.length, status: 'Starting...' })

                                for (let i = 0; i < contactsWithEmail.length; i++) {
                                  setBulkOutreachProgress({
                                    current: i + 1,
                                    total: contactsWithEmail.length,
                                    status: `${contactsWithEmail[i].name}...`
                                  })
                                  await handleQueueAIOutreach(contactsWithEmail[i])
                                  await new Promise(r => setTimeout(r, 800))
                                }

                                setBulkOutreachProgress({ current: 0, total: 0, status: '' })
                                toast.success(`Queued ${contactsWithEmail.length} emails!`)
                              }}
                              disabled={isQueueingOutreach}
                              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
                            >
                              📨 All ({localContacts.filter(c => c.email).length})
                            </button>
                          </div>

                          {/* Progress Bar */}
                          {bulkOutreachProgress.total > 0 && (
                            <div className="mt-2">
                              <div className="flex justify-between text-xs mb-1">
                                <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                                  {bulkOutreachProgress.status}
                                </span>
                                <span className={isDark ? 'text-white' : 'text-gray-900'}>
                                  {bulkOutreachProgress.current}/{bulkOutreachProgress.total}
                                </span>
                              </div>
                              <div className={`w-full h-1.5 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                                <div
                                  className="h-full bg-indigo-500 rounded-full transition-all"
                                  style={{ width: `${(bulkOutreachProgress.current / bulkOutreachProgress.total) * 100}%` }}
                                />
                              </div>
                            </div>
                          )}

                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            ✨ Each email is AI-personalized based on company signals. View & edit in AI Outreach page before sending.
                          </p>
                        </div>
                      ) : (
                        <div className={`text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>
                          ⚠️ No contacts with email found. Go to Contacts tab and add email or use Auto-Find.
                        </div>
                      )}

                      {/* Show generated email preview */}
                      {aiOutreachEmail && (
                        <div className={`mt-4 p-3 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                          <div className={`text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Generated Email Preview:
                          </div>
                          <div className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Subject: {aiOutreachEmail.subject}
                          </div>
                          <div className={`text-sm mt-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            {aiOutreachEmail.body?.substring(0, 200)}...
                          </div>
                          <div className={`mt-2 text-xs ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                            ✓ Queued! Check AI Outreach page to send.
                          </div>
                        </div>
                      )}
                    </div>

                    <div className={`border-t ${isDark ? 'border-gray-700' : 'border-gray-200'} pt-4`}>
                      <p className={`text-xs mb-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        Or use simple pitch generator below:
                      </p>
                    </div>

                    {/* Generate AI Pitch - Old System */}
                    <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          AI Pitch Generator
                        </h3>
                        <button
                          onClick={handleGeneratePitch}
                          disabled={isGeneratingPitch}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50"
                        >
                          {isGeneratingPitch ? (
                            <>
                              <span className="animate-spin">⏳</span>
                              Generating...
                            </>
                          ) : (
                            <>
                              ✨ Generate Pitch
                            </>
                          )}
                        </button>
                      </div>

                      {generatedPitch ? (
                        <div className="space-y-3">
                          <div className={`p-3 rounded-lg ${isDark ? 'bg-gray-700' : 'bg-white'}`}>
                            <pre className={`whitespace-pre-wrap text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                              {generatedPitch}
                            </pre>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={copyPitchToClipboard}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-green-500 text-white hover:bg-green-600"
                            >
                              📋 Copy to Clipboard
                            </button>
                            <button
                              onClick={handleGeneratePitch}
                              className={`px-3 py-1.5 rounded-lg text-sm ${isDark ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                              🔄 Regenerate
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          AI will generate a personalized pitch based on detected signals and company info.
                        </p>
                      )}
                    </div>

                    {/* One-Click Email Send */}
                    {generatedPitch && (
                      <div className={`p-4 rounded-xl border-2 border-dashed ${isDark ? 'bg-green-500/10 border-green-500/30' : 'bg-green-50 border-green-200'}`}>
                        <h3 className={`font-semibold mb-3 flex items-center gap-2 ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                          📧 Send Email via Gmail
                          {gmailConnected && <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded">Connected</span>}
                        </h3>

                        {gmailConnected ? (
                          <div className="space-y-3">
                            {/* Recipient Email */}
                            <div>
                              <label className={`block text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Recipient Email *
                              </label>
                              <input
                                type="email"
                                placeholder="contact@company.com"
                                value={emailRecipient}
                                onChange={(e) => setEmailRecipient(e.target.value)}
                                className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border`}
                              />
                              {localContacts?.some(c => c.email) && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {localContacts.filter(c => c.email).map((c, i) => (
                                    <button
                                      key={i}
                                      onClick={() => setEmailRecipient(c.email)}
                                      className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                    >
                                      {c.name}: {c.email}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Include Resume Toggle */}
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={includeResume}
                                onChange={(e) => setIncludeResume(e.target.checked)}
                                className="w-4 h-4 text-green-500 rounded"
                              />
                              <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                Attach Resume {profile?.resume_url ? '✓' : '(Not uploaded)'}
                              </span>
                            </label>

                            {/* Send Button */}
                            <button
                              onClick={handleSendEmail}
                              disabled={isSendingEmail || !emailRecipient}
                              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              {isSendingEmail ? (
                                <>
                                  <span className="animate-spin">⏳</span>
                                  Sending...
                                </>
                              ) : (
                                <>
                                  🚀 Send Email with {includeResume && profile?.resume_url ? 'Resume' : 'Pitch Only'}
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <div className="text-center py-4">
                            <p className={`text-sm mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                              Connect Gmail to send emails directly
                            </p>
                            <a
                              href="/settings"
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-blue-500 text-white hover:bg-blue-600"
                            >
                              ⚙️ Connect Gmail in Settings
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Quick Actions */}
                    <div>
                      <h3 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Quick Actions
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        {company.linkedin_url && (
                          <a
                            href={company.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex items-center gap-2 p-3 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-800 hover:bg-gray-700 text-blue-400' : 'bg-gray-50 hover:bg-gray-100 text-blue-600'}`}
                          >
                            {Icons.externalLink}
                            Visit LinkedIn Page
                          </a>
                        )}
                        {company.website && (
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex items-center gap-2 p-3 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-800 hover:bg-gray-700 text-indigo-400' : 'bg-gray-50 hover:bg-gray-100 text-indigo-600'}`}
                          >
                            {Icons.globe}
                            Visit Website
                          </a>
                        )}
                        <button
                          onClick={searchLinkedInContacts}
                          className={`flex items-center gap-2 p-3 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-800 hover:bg-gray-700 text-green-400' : 'bg-gray-50 hover:bg-gray-100 text-green-600'}`}
                        >
                          {Icons.users}
                          Find Contacts
                        </button>
                        <button
                          onClick={() => {
                            const subject = encodeURIComponent(`Freelance ${company.tech_stack?.[0] || 'Developer'} Available`)
                            window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${subject}`, '_blank')
                          }}
                          className={`flex items-center gap-2 p-3 rounded-lg text-sm font-medium transition-colors ${isDark ? 'bg-gray-800 hover:bg-gray-700 text-orange-400' : 'bg-gray-50 hover:bg-gray-100 text-orange-600'}`}
                        >
                          {Icons.mail}
                          Compose Email
                        </button>
                      </div>
                    </div>

                    {/* Outreach Tips */}
                    <div className={`p-4 rounded-xl ${isDark ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-indigo-50 border border-indigo-100'}`}>
                      <h3 className={`text-sm font-semibold mb-2 ${isDark ? 'text-indigo-400' : 'text-indigo-700'}`}>
                        Outreach Tips for {company.company_name}
                      </h3>
                      <ul className={`text-sm space-y-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        <li>• Reference their recent {signals[0]?.signal_type === 'job_posting' ? 'job posting' : 'activity'} in your message</li>
                        <li>• Mention specific technologies: {company.tech_stack?.slice(0, 3).join(', ') || 'their stack'}</li>
                        <li>• Best time to reach out: {company.current_score >= 70 ? 'NOW - Hot lead!' : 'Within 1 week'}</li>
                        <li>• Connect with decision makers on LinkedIn first</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className={`
                absolute bottom-0 left-0 right-0 p-4 border-t
                ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'}
              `}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* Current Status */}
                    <span className={`
                      px-2 py-1 rounded text-xs font-medium
                      ${company.status === 'contacted' ? 'bg-blue-500/20 text-blue-500' :
                        company.status === 'converted' ? 'bg-green-500/20 text-green-500' :
                        company.status === 'hot' ? 'bg-red-500/20 text-red-500' :
                        isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'}
                    `}>
                      {company.status === 'watching' ? '👀 Watching' :
                       company.status === 'hot' ? '🔥 Hot Lead' :
                       company.status === 'contacted' ? '📧 Contacted' :
                       company.status === 'converted' ? '✅ Converted' :
                       company.status}
                    </span>
                    <div className="flex gap-1">
                      <button
                        onClick={handleArchive}
                        className={`
                          flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors
                          ${isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-500 hover:bg-gray-100'}
                        `}
                      >
                        {Icons.archive}
                      </button>
                      <button
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs text-red-500 hover:bg-red-500/10 transition-colors"
                      >
                        {Icons.trash}
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {company.status !== 'contacted' && company.status !== 'converted' && (
                      <button
                        onClick={handleStartOutreach}
                        disabled={isStartingOutreach}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50 transition-colors"
                      >
                        {Icons.mail}
                        {isStartingOutreach ? 'Marking...' : 'Mark as Contacted'}
                      </button>
                    )}
                    {company.status === 'contacted' && (
                      <button
                        onClick={async () => {
                          await updateCompany(company.id, { status: 'converted' })
                          toast.success('Marked as converted!')
                        }}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-green-500 text-white hover:bg-green-600 transition-colors"
                      >
                        ✅ Mark as Converted
                      </button>
                    )}
                    <button
                      onClick={() => setActiveTab('outreach')}
                      className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'outreach' ? 'bg-indigo-600 text-white' : isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    >
                      ✨ AI Outreach
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export default CompanyDetailModal
