/**
 * Outreach Context
 * Manages recruiter outreach data, sequences, and email tracking
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { useGmail } from './GmailContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import {
  generatePersonalizedEmail,
  generateFollowUpEmail,
  regenerateEmail,
  calculateLeadScore,
} from '../services/outreachAIService'

const OutreachContext = createContext({})

export const useOutreach = () => {
  const context = useContext(OutreachContext)
  if (!context) {
    throw new Error('useOutreach must be used within an OutreachProvider')
  }
  return context
}

// Outreach status options
export const OUTREACH_STATUSES = [
  { id: 'draft', label: 'Draft', color: 'gray' },
  { id: 'scheduled', label: 'Scheduled', color: 'blue' },
  { id: 'sent', label: 'Sent', color: 'cyan' },
  { id: 'opened', label: 'Opened', color: 'purple' },
  { id: 'replied', label: 'Replied', color: 'green' },
  { id: 'bounced', label: 'Bounced', color: 'red' },
]

// Response types
export const RESPONSE_TYPES = [
  { id: 'positive', label: 'Positive', color: 'green' },
  { id: 'negative', label: 'Not Interested', color: 'red' },
  { id: 'info_needed', label: 'Needs Info', color: 'yellow' },
  { id: 'interview_scheduled', label: 'Interview Scheduled', color: 'purple' },
  { id: 'no_response', label: 'No Response', color: 'gray' },
]

// Seniority levels
export const SENIORITY_LEVELS = [
  { id: 'recruiter', label: 'Recruiter' },
  { id: 'senior_recruiter', label: 'Senior Recruiter' },
  { id: 'hr_manager', label: 'HR Manager' },
  { id: 'talent_head', label: 'Head of Talent' },
  { id: 'unknown', label: 'Unknown' },
]

export const OutreachProvider = ({ children }) => {
  const { user } = useAuth()
  const { accessToken, sendOutreachEmail } = useGmail()

  // State
  const [recruiters, setRecruiters] = useState([])
  const [sequences, setSequences] = useState([])
  const [emails, setEmails] = useState([])
  const [templates, setTemplates] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalRecruiters: 0,
    hotLeads: 0,
    emailsSent: 0,
    responseRate: 0,
    interviewsScheduled: 0,
  })

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    seniority: 'all',
    scoreRange: [0, 100],
    status: 'all',
    sortBy: 'newest', // 'newest', 'oldest', 'name', 'score', 'company'
    showFavoritesOnly: false,
  })

  // =====================================================
  // LOAD RECRUITERS (contacts with profile_source = 'linkedin_extension')
  // =====================================================
  const loadRecruiters = useCallback(async () => {
    if (!user) {
      setRecruiters([])
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    try {
      if (supabase) {
        // Load contacts that are recruiters (from LinkedIn extension or with recruiter relationship)
        const { data, error } = await supabase
          .from('contacts')
          .select('*')
          .eq('user_id', user.id)
          .or('profile_source.eq.linkedin_extension,relationship.eq.recruiter,relationship.eq.hr,relationship.eq.hiring_manager')
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error loading recruiters:', error)
          setRecruiters([])
        } else {
          // Calculate lead scores for recruiters that don't have one
          const recruitersWithScores = await Promise.all(
            (data || []).map(async (recruiter) => {
              if (!recruiter.lead_score || recruiter.lead_score === 0) {
                const score = await calculateLeadScoreForRecruiter(recruiter)
                return { ...recruiter, lead_score: score }
              }
              return recruiter
            })
          )
          setRecruiters(recruitersWithScores)
          calculateStats(recruitersWithScores)
        }
      }
    } catch (err) {
      console.error('Failed to load recruiters:', err)
      setRecruiters([])
    } finally {
      setIsLoading(false)
    }
  }, [user])

  // Helper to calculate lead score for a recruiter
  const calculateLeadScoreForRecruiter = async (recruiter) => {
    try {
      // Get user profile for matching
      const { data: userProfile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      return calculateLeadScore(recruiter, userProfile || {})
    } catch (e) {
      return 50 // Default score
    }
  }

  // =====================================================
  // LOAD SEQUENCES
  // =====================================================
  const loadSequences = useCallback(async () => {
    if (!user || !supabase) return

    try {
      const { data, error } = await supabase
        .from('outreach_sequences')
        .select(`
          *,
          contact:contacts(id, name, email, company, job_title)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (!error) {
        setSequences(data || [])
      }
    } catch (err) {
      console.error('Failed to load sequences:', err)
    }
  }, [user])

  // =====================================================
  // LOAD EMAILS
  // =====================================================
  const loadEmails = useCallback(async () => {
    if (!user || !supabase) return

    try {
      const { data, error } = await supabase
        .from('outreach_emails')
        .select(`
          *,
          contact:contacts(id, name, email, company)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100)

      if (!error) {
        setEmails(data || [])
      }
    } catch (err) {
      console.error('Failed to load emails:', err)
    }
  }, [user])

  // =====================================================
  // LOAD TEMPLATES
  // =====================================================
  const loadTemplates = useCallback(async () => {
    if (!user || !supabase) return

    try {
      const { data, error } = await supabase
        .from('outreach_templates')
        .select('*')
        .eq('user_id', user.id)
        .order('times_used', { ascending: false })

      if (!error) {
        setTemplates(data || [])
      }

      // Create default templates if none exist
      if (!data || data.length === 0) {
        await supabase.rpc('create_default_outreach_templates', { p_user_id: user.id })
        // Reload templates
        const { data: newData } = await supabase
          .from('outreach_templates')
          .select('*')
          .eq('user_id', user.id)
        setTemplates(newData || [])
      }
    } catch (err) {
      console.error('Failed to load templates:', err)
    }
  }, [user])

  // =====================================================
  // CALCULATE STATS
  // =====================================================
  const calculateStats = (recruitersList) => {
    const sentEmails = emails.filter(e => e.status === 'sent' || e.status === 'opened' || e.status === 'replied')
    const repliedEmails = emails.filter(e => e.status === 'replied')
    const interviews = emails.filter(e => e.response_type === 'interview_scheduled')

    setStats({
      totalRecruiters: recruitersList.length,
      hotLeads: recruitersList.filter(r => r.lead_score >= 70).length,
      emailsSent: sentEmails.length,
      responseRate: sentEmails.length > 0 ? Math.round((repliedEmails.length / sentEmails.length) * 100) : 0,
      interviewsScheduled: interviews.length,
    })
  }

  // =====================================================
  // START OUTREACH
  // =====================================================
  const startOutreach = async (contactId, emailContent, options = {}) => {
    if (!user || !supabase) return { error: 'Not authenticated' }

    const { scheduleFor = null, jobId = null, jobTitle = null, jobCompany = null, attachResume = null } = options

    try {
      // Create sequence
      const { data: sequence, error: seqError } = await supabase
        .from('outreach_sequences')
        .insert({
          user_id: user.id,
          contact_id: contactId,
          status: scheduleFor ? 'active' : 'active',
          current_step: 1,
          job_id: jobId,
          job_title: jobTitle,
          job_company: jobCompany,
        })
        .select()
        .single()

      if (seqError) throw seqError

      // Create email record
      const emailData = {
        user_id: user.id,
        sequence_id: sequence.id,
        contact_id: contactId,
        step_number: 1,
        subject: emailContent.subject,
        body: emailContent.body,
        template_used: emailContent.templateName || null,
        status: scheduleFor ? 'scheduled' : 'draft',
        scheduled_for: scheduleFor,
      }

      const { data: email, error: emailError } = await supabase
        .from('outreach_emails')
        .insert(emailData)
        .select()
        .single()

      if (emailError) throw emailError

      // If not scheduled, send immediately
      if (!scheduleFor && accessToken) {
        const result = await sendOutreachEmailNow(email.id, contactId, emailContent, attachResume)
        if (result.success) {
          toast.success('Email sent successfully!')
        } else {
          toast.error(result.error || 'Failed to send email')
        }
        return result
      }

      toast.success(scheduleFor ? 'Email scheduled!' : 'Outreach created')
      loadSequences()
      loadEmails()
      return { data: { sequence, email }, error: null }
    } catch (err) {
      console.error('Start outreach error:', err)
      toast.error('Failed to start outreach')
      return { error: err.message }
    }
  }

  // =====================================================
  // SEND EMAIL NOW
  // =====================================================
  const sendOutreachEmailNow = async (emailId, contactId, emailContent, attachmentUrl = null) => {
    if (!accessToken) {
      return { success: false, error: 'Gmail not connected. Please connect Gmail in settings.' }
    }

    try {
      // Get contact email
      const { data: contact } = await supabase
        .from('contacts')
        .select('email, name')
        .eq('id', contactId)
        .single()

      if (!contact?.email) {
        return { success: false, error: 'Contact has no email address' }
      }

      // Prepare email data with optional attachment
      const emailData = {
        to: contact.email,
        subject: emailContent.subject,
        body: emailContent.body,
      }

      // Add attachment if provided
      if (attachmentUrl) {
        emailData.attachmentUrl = attachmentUrl
      }

      // Send via Gmail
      const result = await sendOutreachEmail(emailData)

      if (result.success) {
        // Update email record
        await supabase
          .from('outreach_emails')
          .update({
            status: 'sent',
            sent_at: new Date().toISOString(),
            gmail_message_id: result.messageId,
            gmail_thread_id: result.threadId,
          })
          .eq('id', emailId)

        // Update contact last_contacted_at
        await supabase
          .from('contacts')
          .update({ last_contacted_at: new Date().toISOString() })
          .eq('id', contactId)

        loadEmails()
        return { success: true, messageId: result.messageId }
      }

      return result
    } catch (err) {
      console.error('Send email error:', err)
      return { success: false, error: err.message }
    }
  }

  // =====================================================
  // SCHEDULE FOLLOW-UP
  // =====================================================
  const scheduleFollowUp = async (sequenceId, contactId, emailContent, scheduledFor) => {
    if (!user || !supabase) return { error: 'Not authenticated' }

    try {
      // Get current step
      const { data: sequence } = await supabase
        .from('outreach_sequences')
        .select('current_step')
        .eq('id', sequenceId)
        .single()

      const nextStep = (sequence?.current_step || 1) + 1

      const { data: email, error } = await supabase
        .from('outreach_emails')
        .insert({
          user_id: user.id,
          sequence_id: sequenceId,
          contact_id: contactId,
          step_number: nextStep,
          subject: emailContent.subject,
          body: emailContent.body,
          template_used: emailContent.templateName || null,
          status: 'scheduled',
          scheduled_for: scheduledFor,
        })
        .select()
        .single()

      if (error) throw error

      toast.success('Follow-up scheduled!')
      loadEmails()
      return { data: email, error: null }
    } catch (err) {
      toast.error('Failed to schedule follow-up')
      return { error: err.message }
    }
  }

  // =====================================================
  // MARK AS REPLIED
  // =====================================================
  const markAsReplied = async (emailId, responseType, notes = '') => {
    if (!supabase) return { error: 'Not configured' }

    try {
      const { error } = await supabase
        .from('outreach_emails')
        .update({
          status: 'replied',
          replied_at: new Date().toISOString(),
          response_type: responseType,
          response_notes: notes,
        })
        .eq('id', emailId)

      if (error) throw error

      toast.success('Response recorded!')
      loadEmails()
      return { error: null }
    } catch (err) {
      toast.error('Failed to update')
      return { error: err.message }
    }
  }

  // =====================================================
  // PAUSE/RESUME SEQUENCE
  // =====================================================
  const updateSequenceStatus = async (sequenceId, status) => {
    if (!supabase) return { error: 'Not configured' }

    try {
      const { error } = await supabase
        .from('outreach_sequences')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', sequenceId)

      if (error) throw error

      toast.success(`Sequence ${status}`)
      loadSequences()
      return { error: null }
    } catch (err) {
      toast.error('Failed to update sequence')
      return { error: err.message }
    }
  }

  // =====================================================
  // UPDATE LEAD SCORE
  // =====================================================
  const updateLeadScore = async (contactId, score) => {
    if (!supabase) return { error: 'Not configured' }

    try {
      const { error } = await supabase
        .from('contacts')
        .update({ lead_score: score })
        .eq('id', contactId)

      if (error) throw error

      setRecruiters(prev => prev.map(r =>
        r.id === contactId ? { ...r, lead_score: score } : r
      ))
      return { error: null }
    } catch (err) {
      return { error: err.message }
    }
  }

  // =====================================================
  // GENERATE AI EMAIL
  // =====================================================
  const generateEmail = async (recruiter, templateType = 'cold_outreach', jobContext = null) => {
    try {
      // Get user profile
      const { data: userProfile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      const result = await generatePersonalizedEmail(
        recruiter,
        userProfile || {},
        jobContext,
        templateType
      )

      return result
    } catch (err) {
      console.error('Generate email error:', err)
      return { error: err.message }
    }
  }

  // =====================================================
  // REGENERATE EMAIL WITH DIFFERENT STYLE
  // =====================================================
  const regenerateEmailContent = async (currentEmail, recruiter, style = 'different_approach') => {
    try {
      // Get user profile
      const { data: userProfile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      const result = await regenerateEmail(
        currentEmail,
        recruiter,
        userProfile || {},
        style
      )

      return result
    } catch (err) {
      console.error('Regenerate email error:', err)
      return { error: err.message }
    }
  }

  // =====================================================
  // TOGGLE FAVORITE
  // =====================================================
  const toggleFavorite = async (contactId) => {
    try {
      // Find current state
      const recruiter = recruiters.find(r => r.id === contactId)
      if (!recruiter) return { error: 'Recruiter not found' }

      const newFavoriteState = !recruiter.is_favorite

      // Update in database
      const { error } = await supabase
        .from('contacts')
        .update({ is_favorite: newFavoriteState })
        .eq('id', contactId)

      if (error) throw error

      // Update local state
      setRecruiters(prev => prev.map(r =>
        r.id === contactId ? { ...r, is_favorite: newFavoriteState } : r
      ))

      toast.success(newFavoriteState ? 'Added to favorites!' : 'Removed from favorites')
      return { error: null }
    } catch (err) {
      console.error('Toggle favorite error:', err)
      toast.error('Failed to update favorite')
      return { error: err.message }
    }
  }

  // =====================================================
  // FILTERED RECRUITERS
  // =====================================================
  const getFilteredRecruiters = useCallback(() => {
    let filtered = [...recruiters]

    // Filter favorites only
    if (filters.showFavoritesOnly) {
      filtered = filtered.filter(r => r.is_favorite)
    }

    // Search
    if (filters.search) {
      const search = filters.search.toLowerCase()
      filtered = filtered.filter(r =>
        r.name?.toLowerCase().includes(search) ||
        r.company?.toLowerCase().includes(search) ||
        r.email?.toLowerCase().includes(search) ||
        r.linkedin_headline?.toLowerCase().includes(search)
      )
    }

    // Seniority
    if (filters.seniority !== 'all') {
      filtered = filtered.filter(r => r.seniority_level === filters.seniority)
    }

    // Score range
    filtered = filtered.filter(r => {
      const score = r.lead_score || 0
      return score >= filters.scoreRange[0] && score <= filters.scoreRange[1]
    })

    // Sort - favorites always first, then by selected sort option
    filtered.sort((a, b) => {
      // Favorites first
      if (a.is_favorite && !b.is_favorite) return -1
      if (!a.is_favorite && b.is_favorite) return 1

      // Then sort by selected option
      switch (filters.sortBy) {
        case 'newest':
          return new Date(b.created_at) - new Date(a.created_at)
        case 'oldest':
          return new Date(a.created_at) - new Date(b.created_at)
        case 'name':
          return (a.name || '').localeCompare(b.name || '')
        case 'score':
          return (b.lead_score || 0) - (a.lead_score || 0)
        case 'company':
          return (a.company || '').localeCompare(b.company || '')
        default:
          return new Date(b.created_at) - new Date(a.created_at)
      }
    })

    return filtered
  }, [recruiters, filters])

  // =====================================================
  // LOAD DATA ON MOUNT
  // =====================================================
  useEffect(() => {
    if (user) {
      loadRecruiters()
      loadSequences()
      loadEmails()
      loadTemplates()
    }
  }, [user, loadRecruiters, loadSequences, loadEmails, loadTemplates])

  // Recalculate stats when emails change
  useEffect(() => {
    if (recruiters.length > 0) {
      calculateStats(recruiters)
    }
  }, [emails, recruiters])

  // Listen for extension recruiter saves
  useEffect(() => {
    const handleRecruiterSaved = (event) => {
      console.log('Recruiter saved from extension:', event.detail?.recruiter)
      loadRecruiters()
    }

    window.addEventListener('jobhunt-recruiter-saved', handleRecruiterSaved)
    return () => window.removeEventListener('jobhunt-recruiter-saved', handleRecruiterSaved)
  }, [loadRecruiters])

  // =====================================================
  // CONTEXT VALUE
  // =====================================================
  const value = {
    // Data
    recruiters,
    sequences,
    emails,
    templates,
    stats,
    isLoading,

    // Filters
    filters,
    setFilters,

    // Data loading
    loadRecruiters,
    loadSequences,
    loadEmails,
    loadTemplates,

    // Filtered data
    getFilteredRecruiters,

    // Actions
    startOutreach,
    scheduleFollowUp,
    markAsReplied,
    updateSequenceStatus,
    updateLeadScore,
    generateEmail,
    regenerateEmailContent,
    sendOutreachEmailNow,
    toggleFavorite,

    // Constants
    OUTREACH_STATUSES,
    RESPONSE_TYPES,
    SENIORITY_LEVELS,
  }

  return (
    <OutreachContext.Provider value={value}>
      {children}
    </OutreachContext.Provider>
  )
}

export default OutreachContext
