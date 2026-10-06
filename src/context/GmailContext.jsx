/**
 * Gmail Integration Context
 * Manages Gmail connection, email sync, and contacts
 */

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from './AuthContext'
import {
  getGmailOAuthUrl,
  exchangeCodeForTokens,
  refreshAccessToken,
  getGmailProfile,
  fetchJobEmails,
  getEmailDetails,
  parseEmailHeaders,
  decodeEmailBody,
  categorizeEmail,
  extractJobDetails,
  extractContactInfo,
  saveGmailConnection,
  getGmailConnection,
  disconnectGmail,
  saveEmail,
  saveContact,
  updateContactById,
  deleteContact as deleteContactApi,
  getContacts,
  getSyncedEmails,
  updateSyncStatus,
  sendEmail,
  sendAndTrackEmail,
} from '../lib/gmailApi'
import { findMatchingJob, linkEmailToJob } from '../lib/jobMatcher'
import { detectStageFromEmail, resolveNextStage, extractInterviewDetails, addJobHistory, updateJobStatus, updateJobInterviewDetails } from '../lib/stageDetector'
import toast from 'react-hot-toast'

const GmailContext = createContext({})

export const useGmail = () => {
  const context = useContext(GmailContext)
  if (!context) {
    throw new Error('useGmail must be used within a GmailProvider')
  }
  return context
}

export const GmailProvider = ({ children }) => {
  const { user } = useAuth()

  // Keep user ref updated for callbacks
  const userRef = useRef(user)
  useEffect(() => {
    userRef.current = user
  }, [user])

  // Connection State
  const [isConnected, setIsConnected] = useState(false)
  const [connectedEmail, setConnectedEmail] = useState(null)
  const [connectionLoading, setConnectionLoading] = useState(true)

  // Sync State
  const [isSyncing, setIsSyncing] = useState(false)
  const [lastSyncAt, setLastSyncAt] = useState(null)
  const [syncStats, setSyncStats] = useState({
    totalEmails: 0,
    jobsDetected: 0,
    contactsExtracted: 0,
  })

  // Data State
  const [contacts, setContacts] = useState([])
  const [emails, setEmails] = useState([])
  const [contactsLoading, setContactsLoading] = useState(false)
  const [emailsLoading, setEmailsLoading] = useState(false)

  // Tokens (in memory only for security)
  const [tokens, setTokens] = useState(null)

  // =====================================================
  // LOAD CONNECTION STATUS
  // =====================================================
  const loadConnectionStatus = useCallback(async () => {
    if (!user) {
      setConnectionLoading(false)
      return
    }

    setConnectionLoading(true)
    try {
      const { data, error } = await getGmailConnection(user.id)

      if (error) {
        console.error('Error loading Gmail connection:', error)
      } else if (data) {
        setIsConnected(data.is_connected)
        setConnectedEmail(data.connected_email)
        setLastSyncAt(data.last_sync_at)
        setSyncStats({
          totalEmails: data.total_emails_synced || 0,
          jobsDetected: data.total_jobs_detected || 0,
          contactsExtracted: data.total_contacts_extracted || 0,
        })

        // Store tokens in memory
        if (data.is_connected && data.access_token_encrypted) {
          setTokens({
            access_token: data.access_token_encrypted,
            refresh_token: data.refresh_token_encrypted,
            expires_at: data.token_expires_at,
          })
        }
      }
    } catch (err) {
      console.error('Failed to load Gmail connection:', err)
    } finally {
      setConnectionLoading(false)
    }
  }, [user])

  // Load on mount
  useEffect(() => {
    loadConnectionStatus()
  }, [loadConnectionStatus])

  // =====================================================
  // CONNECT GMAIL
  // =====================================================
  const connectGmail = useCallback(() => {
    console.log('=== Connect Gmail clicked ===')
    const authUrl = getGmailOAuthUrl()

    if (!authUrl) {
      console.error('Failed to generate OAuth URL')
      toast.error('Failed to start Gmail connection. Check console for details.')
      return
    }

    console.log('Redirecting to:', authUrl)
    // Direct redirect instead of popup (avoids COOP issues)
    window.location.href = authUrl
  }, [])

  // Handle OAuth callback - accepts optional user parameter for reliability
  const handleOAuthCallback = async (code, passedUser = null) => {
    // Use passed user, or ref, or context user
    const currentUser = passedUser || userRef.current || user

    if (!currentUser) {
      console.error('handleOAuthCallback: No user available')
      throw new Error('Please log in first')
    }

    console.log('handleOAuthCallback: Starting with code', code?.substring(0, 20) + '...')
    console.log('handleOAuthCallback: User:', currentUser.email)

    try {
      toast.loading('Connecting Gmail...', { id: 'gmail-connect' })

      // Exchange code for tokens
      console.log('handleOAuthCallback: Exchanging code for tokens')
      const { data: tokenData, error: tokenError } = await exchangeCodeForTokens(code)

      if (tokenError) {
        console.error('handleOAuthCallback: Token exchange error', tokenError)
        throw new Error(tokenError)
      }

      console.log('handleOAuthCallback: Got tokens, fetching profile')

      // Get Gmail profile
      const { data: profile, error: profileError } = await getGmailProfile(tokenData.access_token)

      if (profileError) {
        console.error('handleOAuthCallback: Profile fetch error', profileError)
        throw new Error(profileError)
      }

      console.log('handleOAuthCallback: Got profile', profile.emailAddress)

      // Save to database
      const { error: saveError } = await saveGmailConnection(currentUser.id, tokenData, profile.emailAddress)

      if (saveError) {
        console.error('handleOAuthCallback: Save error', saveError)
        throw new Error(saveError)
      }

      console.log('handleOAuthCallback: Saved to database, updating state')

      // Update state
      setTokens({
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        expires_at: new Date(Date.now() + tokenData.expires_in * 1000).toISOString(),
      })
      setIsConnected(true)
      setConnectedEmail(profile.emailAddress)

      toast.success('Gmail connected successfully!', { id: 'gmail-connect' })

      // Start initial sync
      syncEmails()

    } catch (err) {
      console.error('Gmail connection error:', err)
      toast.error(err.message || 'Failed to connect Gmail', { id: 'gmail-connect' })
      throw err // Re-throw so callback page can handle
    }
  }

  // =====================================================
  // DISCONNECT GMAIL
  // =====================================================
  const handleDisconnect = useCallback(async () => {
    if (!user) return

    try {
      const { error } = await disconnectGmail(user.id)

      if (error) {
        throw new Error(error)
      }

      setIsConnected(false)
      setConnectedEmail(null)
      setTokens(null)
      setSyncStats({ totalEmails: 0, jobsDetected: 0, contactsExtracted: 0 })

      toast.success('Gmail disconnected')
    } catch (err) {
      toast.error('Failed to disconnect Gmail')
    }
  }, [user])

  // =====================================================
  // REFRESH TOKEN IF NEEDED
  // =====================================================
  const getValidAccessToken = useCallback(async () => {
    if (!tokens) return null

    // Check if token is expired
    const expiresAt = new Date(tokens.expires_at)
    const now = new Date()
    const bufferMs = 5 * 60 * 1000 // 5 minutes buffer

    if (expiresAt.getTime() - now.getTime() < bufferMs) {
      // Token expired or about to expire, refresh it
      const { data, error } = await refreshAccessToken(tokens.refresh_token)

      if (error) {
        console.error('Failed to refresh token:', error)
        // Token refresh failed, disconnect
        await handleDisconnect()
        return null
      }

      // Update tokens
      const newTokens = {
        access_token: data.access_token,
        refresh_token: tokens.refresh_token, // Keep the same refresh token
        expires_at: new Date(Date.now() + data.expires_in * 1000).toISOString(),
      }
      setTokens(newTokens)

      // Save to database
      if (user) {
        await saveGmailConnection(user.id, {
          access_token: data.access_token,
          refresh_token: tokens.refresh_token,
          expires_in: data.expires_in,
        }, connectedEmail)
      }

      return data.access_token
    }

    return tokens.access_token
  }, [tokens, user, connectedEmail, handleDisconnect])

  // =====================================================
  // SYNC EMAILS (Background Process)
  // =====================================================
  const syncEmails = useCallback(async () => {
    if (!user || !isConnected) return

    const accessToken = await getValidAccessToken()
    if (!accessToken) return

    // Don't block - show toast and run in background
    setIsSyncing(true)
    toast('Syncing emails in background...', {
      id: 'gmail-sync',
      icon: '📧',
      duration: 3000,
    })

    // Run sync in background (non-blocking)
    const runBackgroundSync = async () => {
      try {
        // Last 30 days
        const thirtyDaysAgo = new Date()
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
        const afterDate = thirtyDaysAgo.toISOString().split('T')[0].replace(/-/g, '/')

        // Fetch job-related emails (optimized query)
        const { data: emailList, error: listError } = await fetchJobEmails(accessToken, {
          maxResults: 50, // Reduced for speed
          after: afterDate,
        })

        if (listError) throw new Error(listError)

        const messages = emailList.messages || []
        let processedCount = 0
        let jobsDetected = 0
        let contactsExtracted = 0
        let stageUpdates = 0

        // Process emails in batches of 5 for speed
        const batchSize = 5
        for (let i = 0; i < messages.length; i += batchSize) {
          const batch = messages.slice(i, i + batchSize)

          await Promise.all(batch.map(async (msg) => {
            try {
              const { data: emailData, error: emailError } = await getEmailDetails(accessToken, msg.id)
              if (emailError) return

              // Parse email
              const headers = parseEmailHeaders(emailData.payload.headers)
              const { textBody, htmlBody } = decodeEmailBody(emailData.payload)
              const body = textBody || htmlBody

              // Categorize (pass fromEmail/fromName for job platform detection)
              const { category, confidence, platform } = categorizeEmail(
                headers.subject || '',
                body,
                headers.fromEmail || '',
                headers.fromName || ''
              )

              // Skip if not job-related (category is 'other' with low confidence)
              if (category === 'other' && confidence < 0.6) return

              // Extract details
              const jobDetails = extractJobDetails(headers.subject || '', body)
              const contactInfo = extractContactInfo(headers, body)

              // Save email
              const emailRecord = {
                gmail_message_id: emailData.id,
                gmail_thread_id: emailData.threadId,
                subject: headers.subject,
                snippet: emailData.snippet,
                body_text: textBody?.substring(0, 5000),
                from_email: headers.fromEmail,
                from_name: headers.fromName,
                to_email: headers.toEmail,
                received_at: new Date(parseInt(emailData.internalDate)).toISOString(),
                direction: headers.toEmail?.includes(connectedEmail) ? 'inbound' : 'outbound',
                category,
                confidence_score: confidence,
                extracted_company: jobDetails.company,
                extracted_position: jobDetails.position,
                extracted_salary: jobDetails.salary,
                extracted_links: jobDetails.links?.length > 0 ? jobDetails.links : null,
                gmail_labels: emailData.labelIds,
                is_processed: true,
              }

              const { data: savedEmail } = await saveEmail(user.id, emailRecord)
              processedCount++

              // Track jobs detected (include job_board and move_forward categories too)
              if (['application_confirmation', 'interview_invite', 'offer', 'rejection', 'recruiter_outreach', 'job_board', 'move_forward'].includes(category)) {
                jobsDetected++

                // =====================================================
                // AUTO PIPELINE UPDATE: Match email to job & update stage
                // =====================================================
                try {
                  console.log('🔍 Attempting to match email to job:', {
                    subject: headers.subject,
                    from: headers.fromEmail,
                    category,
                    confidence,
                    platform: platform || 'generic',
                    extractedCompany: jobDetails.company,
                  })

                  // Find matching job for this email
                  const { job: matchedJob, score, details } = await findMatchingJob(user.id, {
                    from_email: headers.fromEmail,
                    from_name: headers.fromName,
                    subject: headers.subject,
                    body_text: textBody,
                    extracted_company: jobDetails.company,
                    extracted_position: jobDetails.position,
                  })

                  // Threshold is now handled inside findMatchingJob based on source
                  if (matchedJob) {
                    console.log('✅ Matched email to job:', {
                      job: `${matchedJob.title} at ${matchedJob.company}`,
                      score,
                      details,
                      currentStatus: matchedJob.status,
                    })
                    // Link email to job
                    if (savedEmail?.id) {
                      await linkEmailToJob(savedEmail.id, matchedJob.id)
                    }

                    // Detect stage from email content
                    const { stage: detectedStage, confidence: stageConfidence } = detectStageFromEmail({
                      subject: headers.subject,
                      body_text: textBody,
                      from_email: headers.fromEmail,
                      from_name: headers.fromName,
                    })

                    console.log('Stage detection:', { detectedStage, stageConfidence, category })

                    // Lower threshold for application confirmations from job boards
                    const confidenceThreshold = ['application_confirmation', 'job_board'].includes(category) ? 0.6 : 0.7

                    if (detectedStage && stageConfidence >= confidenceThreshold) {
                      // Get current stage and resolve next stage
                      const currentStage = matchedJob.status === 'saved' ? 'saved' :
                        matchedJob.status === 'applied' ? 'applied' :
                        matchedJob.status === 'interview' ? 'interview_1' :
                        matchedJob.status === 'offer' ? 'offer' :
                        matchedJob.status === 'rejected' ? 'rejected' : 'saved'

                      const newStage = resolveNextStage(currentStage, detectedStage)

                      // Only update if stage changed
                      if (newStage !== currentStage) {
                        // Extract interview details if it's an interview stage
                        let metadata = {}
                        if (['interview_1', 'interview_2', 'technical', 'final', 'screen'].includes(newStage)) {
                          metadata = extractInterviewDetails({
                            subject: headers.subject,
                            body_text: textBody,
                          })

                          // Save interview details to job record (for calendar sync)
                          if (metadata.interview_date || metadata.meeting_link) {
                            await updateJobInterviewDetails(matchedJob.id, metadata)
                            console.log('📅 Saved interview details to job:', metadata)
                          }
                        }

                        // Add history entry
                        await addJobHistory(user.id, matchedJob.id, {
                          stage: newStage,
                          previousStage: currentStage,
                          source: 'email',
                          emailId: savedEmail?.id,
                          notes: `Auto-detected from email: "${headers.subject?.substring(0, 50)}..."`,
                          metadata,
                        })

                        // Update job status
                        await updateJobStatus(matchedJob.id, newStage, true)

                        stageUpdates++
                        console.log(`🚀 Auto-updated job "${matchedJob.title}" at ${matchedJob.company}: ${currentStage} → ${newStage}`)

                        // Show toast for important updates
                        if (['applied', 'interview', 'offer'].includes(newStage)) {
                          toast.success(
                            `Pipeline Updated: ${matchedJob.company} → ${newStage.toUpperCase()}`,
                            { duration: 4000 }
                          )
                        }

                        // Extra toast for interview with date
                        if (['interview_1', 'interview_2', 'technical', 'final', 'screen'].includes(newStage) && metadata.interview_date) {
                          const dateStr = new Date(metadata.interview_date).toLocaleString()
                          toast.success(
                            `📅 Interview scheduled: ${dateStr}`,
                            { duration: 5000 }
                          )
                        }
                      }
                    }
                  }
                } catch (matchErr) {
                  console.error('Error matching email to job:', matchErr)
                  // Don't fail the whole sync, just log and continue
                }
              }

              // Save contact if from recruiter (not automated noreply accounts)
              // Note: We allow careers@, jobs@, talent@, recruiting@, hr@ as these are often real recruiter contacts
              const isNoReply = /^(no-?reply|donotreply|notifications?|updates?|mailer-daemon|postmaster|bounce)@/i.test(contactInfo.email || '')
              if (category !== 'other' && contactInfo.email && !isNoReply) {
                const contactRecord = {
                  name: contactInfo.name,
                  email: contactInfo.email,
                  phone: contactInfo.phone,
                  linkedin_url: contactInfo.linkedin,
                  job_title: contactInfo.jobTitle,
                  company: jobDetails.company,
                  source: 'email',
                  last_contacted_at: emailRecord.received_at,
                }

                const { data: savedContact, error: contactError } = await saveContact(user.id, contactRecord)
                if (!contactError) {
                  contactsExtracted++
                  if (savedContact) {
                    setContacts(prev => {
                      const existingIndex = prev.findIndex(c => c.id === savedContact.id || c.email === savedContact.email)
                      if (existingIndex === -1) return [savedContact, ...prev]

                      const next = [...prev]
                      next[existingIndex] = savedContact
                      return next
                    })
                  }
                }
              }
            } catch (err) {
              console.error('Error processing email:', err)
            }
          }))
        }

        // Update sync status
        await updateSyncStatus(user.id, {
          last_sync_at: new Date().toISOString(),
          total_emails_synced: processedCount,
          total_jobs_detected: jobsDetected,
          total_contacts_extracted: contactsExtracted,
        })

        setSyncStats({
          totalEmails: processedCount,
          jobsDetected,
          contactsExtracted,
        })
        setLastSyncAt(new Date().toISOString())
        window.dispatchEvent(new CustomEvent('jobhunt-jobs-updated', {
          detail: {
            source: 'gmail',
            stageUpdates,
            jobsDetected,
            contactsExtracted,
          },
        }))

        // Force reload contacts from database after sync
        if (contactsExtracted > 0) {
          const { data: freshContacts, error: contactsError } = await getContacts(user.id)
          if (!contactsError && freshContacts) {
            setContacts(freshContacts)
            console.log(`Refreshed ${freshContacts.length} contacts from database`)
          }
        }

        // Show completion notification
        const stageMsg = stageUpdates > 0 ? `, ${stageUpdates} stage updates` : ''
        toast.success(
          `Sync complete! ${jobsDetected} job emails, ${contactsExtracted} contacts${stageMsg}`,
          { id: 'gmail-sync-complete', duration: 5000 }
        )

      } catch (err) {
        console.error('Email sync error:', err)
        toast.error('Sync failed. Please try again.', { id: 'gmail-sync-error' })
      } finally {
        setIsSyncing(false)
      }
    }

    // Start background sync (don't await)
    runBackgroundSync()

  }, [user, isConnected, getValidAccessToken, connectedEmail])

  // =====================================================
  // LOAD DATA
  // =====================================================
  const loadContacts = useCallback(async (options = {}) => {
    if (!user) return

    setContactsLoading(true)
    try {
      const { data, error } = await getContacts(user.id, options)

      if (error) {
        console.error('Failed to load contacts:', error)
      } else {
        setContacts(data)
      }
    } catch (err) {
      console.error('Error loading contacts:', err)
    } finally {
      setContactsLoading(false)
    }
  }, [user])

  const loadEmails = useCallback(async (options = {}) => {
    if (!user) return

    setEmailsLoading(true)
    try {
      const { data, error } = await getSyncedEmails(user.id, options)

      if (error) {
        console.error('Failed to load emails:', error)
      } else {
        setEmails(data)
      }
    } catch (err) {
      console.error('Error loading emails:', err)
    } finally {
      setEmailsLoading(false)
    }
  }, [user])

  // Load contacts on mount if connected
  useEffect(() => {
    if (isConnected && user) {
      loadContacts()
      loadEmails({ limit: 50 })
    }
  }, [isConnected, user, loadContacts, loadEmails])

  // Reload contacts after sync completes
  const prevSyncingRef = useRef(isSyncing)
  useEffect(() => {
    // If was syncing and now stopped, reload contacts
    if (prevSyncingRef.current && !isSyncing && user) {
      loadContacts()
    }
    prevSyncingRef.current = isSyncing
  }, [isSyncing, user, loadContacts])

  // =====================================================
  // CONTACT CRUD
  // =====================================================
  const addContact = useCallback(async (contactData) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { data, error } = await saveContact(user.id, {
        ...contactData,
        source: 'manual',
      })

      if (error) throw new Error(error)

      setContacts(prev => [data, ...prev])
      toast.success('Contact added')

      return { data, error: null }
    } catch (err) {
      toast.error('Failed to add contact')
      return { data: null, error: err.message }
    }
  }, [user])

  const updateContact = useCallback(async (contactId, updates) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { data, error } = await updateContactById(user.id, contactId, updates)

      if (error) throw new Error(error.message || error)

      setContacts(prev => prev.map(c => c.id === contactId ? { ...c, ...data } : c))

      // Show appropriate toast based on what was updated
      if ('is_favorite' in updates) {
        toast.success(updates.is_favorite ? 'Added to favorites!' : 'Removed from favorites')
      } else {
        toast.success('Contact updated')
      }

      return { data, error: null }
    } catch (err) {
      toast.error('Failed to update contact')
      return { data: null, error: err.message }
    }
  }, [user])

  const deleteContact = useCallback(async (contactId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { error } = await deleteContactApi(user.id, contactId)

      if (error) throw new Error(error)

      setContacts(prev => prev.filter(c => c.id !== contactId))
      toast.success('Contact deleted')

      return { error: null }
    } catch (err) {
      toast.error('Failed to delete contact')
      return { error: err.message }
    }
  }, [user])

  // =====================================================
  // SEND EMAIL (for Freelancing/Client outreach)
  // =====================================================
  const sendOutreachEmail = useCallback(async (emailData, metadata = {}) => {
    if (!isConnected) {
      return { success: false, error: 'Gmail not connected. Please connect Gmail first.' }
    }

    const accessToken = await getValidAccessToken()
    if (!accessToken) {
      return { success: false, error: 'Gmail session expired. Please reconnect Gmail.' }
    }

    // Add from email if connected
    const fullEmailData = {
      ...emailData,
      from: connectedEmail || '',
    }

    // Send and track
    const result = await sendAndTrackEmail(accessToken, user?.id, fullEmailData, metadata)

    if (result.success) {
      toast.success('Email sent successfully!')
    }

    return result
  }, [isConnected, connectedEmail, user, getValidAccessToken])

  // =====================================================
  // CONTEXT VALUE
  // =====================================================
  const value = {
    // Connection
    isConnected,
    connectedEmail,
    connectionLoading,
    connectGmail,
    disconnectGmail: handleDisconnect,

    // Sync
    isSyncing,
    lastSyncAt,
    syncStats,
    syncEmails,

    // Contacts
    contacts,
    contactsLoading,
    loadContacts,
    addContact,
    updateContact,
    deleteContact,

    // Emails
    emails,
    emailsLoading,
    loadEmails,

    // Send Email (for outreach)
    sendOutreachEmail,

    // Access token (for direct API calls if needed)
    accessToken: tokens?.access_token || null,

    // Handle OAuth callback (exposed for callback page)
    handleOAuthCallback,
  }

  return (
    <GmailContext.Provider value={value}>
      {children}
    </GmailContext.Provider>
  )
}

export default GmailContext
