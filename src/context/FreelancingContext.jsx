/**
 * Freelancing Context
 * Manages client data, pipeline, and outreach for freelancing
 * ADMIN ONLY feature
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { analyzeClientBusiness, generateOutreachEmail, detectLanguageFromLocation } from '../lib/businessAnalyzerAI'
import { enrichClientContacts, mergeEnrichedData } from '../lib/contactEnricher'
import { DEFAULT_EMAIL_TEMPLATES } from '../lib/emailTemplateService'
import {
  getPendingFollowUps,
  getDueFollowUps,
  getScheduledEmails,
  processScheduledEmails,
  processReplyDetection,
} from '../lib/automationService'

const FreelancingContext = createContext({})

export const useFreelancing = () => {
  const context = useContext(FreelancingContext)
  if (!context) {
    throw new Error('useFreelancing must be used within a FreelancingProvider')
  }
  return context
}

// Pipeline stages
export const PIPELINE_STAGES = [
  { id: 'lead', label: 'Lead', color: 'gray' },
  { id: 'contacted', label: 'Contacted', color: 'blue' },
  { id: 'replied', label: 'Replied', color: 'cyan' },
  { id: 'meeting', label: 'Meeting', color: 'purple' },
  { id: 'proposal', label: 'Proposal', color: 'orange' },
  { id: 'won', label: 'Won', color: 'green' },
  { id: 'lost', label: 'Lost', color: 'red' },
]

// Industry options
export const INDUSTRIES = [
  'Restaurant',
  'Retail',
  'E-commerce',
  'Healthcare',
  'Real Estate',
  'Technology',
  'Education',
  'Professional Services',
  'Construction',
  'Manufacturing',
  'Finance',
  'Travel',
  'Entertainment',
  'Non-profit',
  'Other',
]

// Business size options
export const BUSINESS_SIZES = [
  { id: 'solo', label: 'Solo (1 person)' },
  { id: '1-10', label: '1-10 employees' },
  { id: '10-50', label: '10-50 employees' },
  { id: '50-100', label: '50-100 employees' },
  { id: '100+', label: '100+ employees' },
]

// Source options
export const LEAD_SOURCES = [
  { id: 'linkedin', label: 'LinkedIn', icon: 'linkedin' },
  { id: 'google_maps', label: 'Google Maps', icon: 'map' },
  { id: 'referral', label: 'Referral', icon: 'users' },
  { id: 'website', label: 'Website', icon: 'globe' },
  { id: 'cold_outreach', label: 'Cold Outreach', icon: 'mail' },
  { id: 'manual', label: 'Manual', icon: 'edit' },
]

export const FreelancingProvider = ({ children }) => {
  const { user, isSuperAdmin } = useAuth()

  // State
  const [clients, setClients] = useState([])
  const [templates, setTemplates] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    total: 0,
    lead: 0,
    contacted: 0,
    replied: 0,
    meeting: 0,
    proposal: 0,
    won: 0,
    lost: 0,
    totalValue: 0,
  })

  // Filters
  const [filters, setFilters] = useState({
    status: 'all',
    industry: 'all',
    source: 'all',
    search: '',
  })

  // =====================================================
  // LOAD CLIENTS
  // =====================================================
  const loadClients = useCallback(async () => {
    if (!user || !isSuperAdmin) {
      setClients([])
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    try {
      // Try to load from Supabase
      if (supabase) {
        const { data, error } = await supabase
          .from('freelancing_clients')
          .select('*')
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error loading clients:', error)
          // Fall back to localStorage
          loadFromLocalStorage()
        } else {
          setClients(data || [])
          calculateStats(data || [])
        }
      } else {
        loadFromLocalStorage()
      }
    } catch (err) {
      console.error('Failed to load clients:', err)
      loadFromLocalStorage()
    } finally {
      setIsLoading(false)
    }
  }, [user, isSuperAdmin])

  const loadFromLocalStorage = () => {
    const stored = localStorage.getItem('freelancing_clients')
    if (stored) {
      const data = JSON.parse(stored)
      setClients(data)
      calculateStats(data)
    }
  }

  const saveToLocalStorage = (data) => {
    localStorage.setItem('freelancing_clients', JSON.stringify(data))
  }

  // =====================================================
  // CALCULATE STATS
  // =====================================================
  const calculateStats = (clientsList) => {
    const newStats = {
      total: clientsList.length,
      lead: 0,
      contacted: 0,
      replied: 0,
      meeting: 0,
      proposal: 0,
      won: 0,
      lost: 0,
      totalValue: 0,
    }

    clientsList.forEach(client => {
      if (newStats[client.status] !== undefined) {
        newStats[client.status]++
      }
      if (client.estimated_value) {
        newStats.totalValue += parseFloat(client.estimated_value) || 0
      }
    })

    setStats(newStats)
  }

  // =====================================================
  // ADD CLIENT
  // =====================================================
  const addClient = async (clientData) => {
    if (!user) return { error: 'Not authenticated' }

    const newClient = {
      id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
      ...clientData,
      status: clientData.status || 'lead',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: user.id,
    }

    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('freelancing_clients')
          .insert(newClient)
          .select()
          .single()

        if (error) throw error

        setClients(prev => [data, ...prev])
        calculateStats([data, ...clients])
        toast.success('Client added successfully')
        return { data, error: null }
      } else {
        // Fallback to localStorage
        const updatedClients = [newClient, ...clients]
        setClients(updatedClients)
        saveToLocalStorage(updatedClients)
        calculateStats(updatedClients)
        toast.success('Client added (local storage)')
        return { data: newClient, error: null }
      }
    } catch (err) {
      toast.error('Failed to add client')
      return { data: null, error: err.message }
    }
  }

  // =====================================================
  // UPDATE CLIENT
  // =====================================================
  const updateClient = async (clientId, updates) => {
    if (!user) return { error: 'Not authenticated' }

    const updatedData = {
      ...updates,
      updated_at: new Date().toISOString(),
    }

    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('freelancing_clients')
          .update(updatedData)
          .eq('id', clientId)
          .select()
          .single()

        if (error) throw error

        setClients(prev => prev.map(c => c.id === clientId ? data : c))
        calculateStats(clients.map(c => c.id === clientId ? data : c))
        toast.success('Client updated')
        return { data, error: null }
      } else {
        const updatedClients = clients.map(c =>
          c.id === clientId ? { ...c, ...updatedData } : c
        )
        setClients(updatedClients)
        saveToLocalStorage(updatedClients)
        calculateStats(updatedClients)
        toast.success('Client updated (local)')
        return { data: updatedClients.find(c => c.id === clientId), error: null }
      }
    } catch (err) {
      toast.error('Failed to update client')
      return { data: null, error: err.message }
    }
  }

  // =====================================================
  // DELETE CLIENT
  // =====================================================
  const deleteClient = async (clientId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      if (supabase) {
        const { error } = await supabase
          .from('freelancing_clients')
          .delete()
          .eq('id', clientId)

        if (error) throw error
      }

      const updatedClients = clients.filter(c => c.id !== clientId)
      setClients(updatedClients)
      saveToLocalStorage(updatedClients)
      calculateStats(updatedClients)
      toast.success('Client deleted')
      return { error: null }
    } catch (err) {
      toast.error('Failed to delete client')
      return { error: err.message }
    }
  }

  // =====================================================
  // UPDATE STATUS (Pipeline drag)
  // =====================================================
  const updateClientStatus = async (clientId, newStatus) => {
    return updateClient(clientId, { status: newStatus })
  }

  // =====================================================
  // BULK UPDATE STATUS
  // =====================================================
  const bulkUpdateStatus = async (clientIds, newStatus) => {
    if (!user || !clientIds.length) return { error: 'Invalid request' }

    try {
      if (supabase) {
        const { error } = await supabase
          .from('freelancing_clients')
          .update({ status: newStatus, updated_at: new Date().toISOString() })
          .in('id', clientIds)

        if (error) throw error
      }

      // Update local state
      setClients(prev => prev.map(c =>
        clientIds.includes(c.id) ? { ...c, status: newStatus } : c
      ))

      // Update stats
      calculateStats()
      toast.success(`Updated ${clientIds.length} clients to ${newStatus}`)
      return { error: null }
    } catch (err) {
      toast.error('Failed to update clients')
      return { error: err.message }
    }
  }

  // =====================================================
  // LOAD TEMPLATES
  // =====================================================
  const loadTemplates = useCallback(async () => {
    if (!user || !isSuperAdmin) return

    try {
      let userTemplates = []

      if (supabase) {
        const { data, error } = await supabase
          .from('freelancing_templates')
          .select('*')
          .order('created_at', { ascending: false })

        if (!error) {
          userTemplates = data || []
        }
      } else {
        const stored = localStorage.getItem('freelancing_templates')
        if (stored) {
          userTemplates = JSON.parse(stored)
        }
      }

      // Merge user templates with default templates (defaults at the end)
      const defaultTemplatesFormatted = (DEFAULT_EMAIL_TEMPLATES || []).map(t => ({
        ...t,
        type: t.category,
        content: t.body,
        times_used: 0,
        is_default: true
      }))

      // Filter out defaults that user has customized (by name)
      const userTemplateNames = userTemplates.map(t => t.name)
      const filteredDefaults = defaultTemplatesFormatted.filter(
        d => !userTemplateNames.includes(d.name)
      )

      setTemplates([...userTemplates, ...filteredDefaults])
    } catch (err) {
      console.error('Failed to load templates:', err)
    }
  }, [user, isSuperAdmin])

  // =====================================================
  // ADD TEMPLATE
  // =====================================================
  const addTemplate = async (templateData) => {
    if (!user) return { error: 'Not authenticated' }

    const newTemplate = {
      id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
      ...templateData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: user.id,
      times_used: 0,
    }

    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('freelancing_templates')
          .insert(newTemplate)
          .select()
          .single()

        if (error) throw error

        setTemplates(prev => [data, ...prev])
        toast.success('Template created')
        return { data, error: null }
      } else {
        const updatedTemplates = [newTemplate, ...templates]
        setTemplates(updatedTemplates)
        localStorage.setItem('freelancing_templates', JSON.stringify(updatedTemplates))
        toast.success('Template created (local)')
        return { data: newTemplate, error: null }
      }
    } catch (err) {
      toast.error('Failed to create template')
      return { data: null, error: err.message }
    }
  }

  // =====================================================
  // DELETE TEMPLATE
  // =====================================================
  const deleteTemplate = async (templateId) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      if (supabase) {
        const { error } = await supabase
          .from('freelancing_templates')
          .delete()
          .eq('id', templateId)

        if (error) throw error
      }

      const updatedTemplates = templates.filter(t => t.id !== templateId)
      setTemplates(updatedTemplates)
      localStorage.setItem('freelancing_templates', JSON.stringify(updatedTemplates))
      toast.success('Template deleted')
      return { error: null }
    } catch (err) {
      toast.error('Failed to delete template')
      return { error: err.message }
    }
  }

  // =====================================================
  // GET FILTERED CLIENTS
  // =====================================================
  const getFilteredClients = useCallback(() => {
    let filtered = [...clients]

    // Filter by status
    if (filters.status !== 'all') {
      filtered = filtered.filter(c => c.status === filters.status)
    }

    // Filter by industry
    if (filters.industry !== 'all') {
      filtered = filtered.filter(c => c.industry === filters.industry)
    }

    // Filter by source
    if (filters.source !== 'all') {
      filtered = filtered.filter(c => c.source === filters.source)
    }

    // Search
    if (filters.search) {
      const search = filters.search.toLowerCase()
      filtered = filtered.filter(c =>
        c.company_name?.toLowerCase().includes(search) ||
        c.owner_name?.toLowerCase().includes(search) ||
        c.email?.toLowerCase().includes(search) ||
        c.industry?.toLowerCase().includes(search)
      )
    }

    return filtered
  }, [clients, filters])

  // =====================================================
  // GET CLIENTS BY STATUS (for pipeline)
  // =====================================================
  const getClientsByStatus = useCallback((status) => {
    return clients.filter(c => c.status === status)
  }, [clients])

  // Load on mount
  useEffect(() => {
    if (user && isSuperAdmin) {
      loadClients()
      loadTemplates()
    }
  }, [user, isSuperAdmin, loadClients, loadTemplates])

  // Listen for extension client saves
  useEffect(() => {
    const handleExtensionClientSaved = (event) => {
      console.log('Client saved from extension:', event.detail?.client)
      // Refresh clients list
      loadClients()
    }

    window.addEventListener('jobhunt-client-saved', handleExtensionClientSaved)

    return () => {
      window.removeEventListener('jobhunt-client-saved', handleExtensionClientSaved)
    }
  }, [loadClients])

  // =====================================================
  // EXPORT CLIENTS TO CSV
  // =====================================================
  const exportClientsCSV = useCallback(() => {
    if (clients.length === 0) {
      toast.error('No clients to export')
      return
    }

    const headers = [
      'company_name', 'owner_name', 'email', 'phone', 'website',
      'linkedin_url', 'industry', 'business_size', 'location',
      'source', 'status', 'estimated_value', 'tags', 'notes'
    ]

    const csvRows = [
      headers.join(','),
      ...clients.map(client => {
        return headers.map(header => {
          let value = client[header] || ''
          // Handle arrays (tags)
          if (Array.isArray(value)) {
            value = value.join(';')
          }
          // Escape quotes and wrap in quotes if contains comma
          if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
            value = `"${value.replace(/"/g, '""')}"`
          }
          return value
        }).join(',')
      })
    ]

    const csvContent = csvRows.join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `freelancing_clients_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${clients.length} clients`)
  }, [clients])

  // =====================================================
  // IMPORT CLIENTS FROM CSV
  // =====================================================
  const importClientsCSV = useCallback(async (file) => {
    if (!user) return { error: 'Not authenticated' }

    return new Promise((resolve) => {
      const reader = new FileReader()

      reader.onload = async (e) => {
        try {
          const text = e.target.result
          const lines = text.split('\n').filter(line => line.trim())

          if (lines.length < 2) {
            toast.error('CSV file is empty or has no data rows')
            resolve({ error: 'Empty file', imported: 0 })
            return
          }

          // Parse headers
          const headers = lines[0].split(',').map(h => h.trim().toLowerCase())

          // Required field
          const companyIndex = headers.indexOf('company_name')
          if (companyIndex === -1) {
            toast.error('CSV must have a "company_name" column')
            resolve({ error: 'Missing company_name column', imported: 0 })
            return
          }

          const importedClients = []
          let errors = 0

          // Parse data rows
          for (let i = 1; i < lines.length; i++) {
            const values = parseCSVLine(lines[i])
            if (!values[companyIndex]?.trim()) {
              errors++
              continue
            }

            const clientData = {
              status: 'lead',
              source: 'manual',
            }

            headers.forEach((header, index) => {
              if (values[index] !== undefined && values[index] !== '') {
                // Handle tags (semicolon separated)
                if (header === 'tags') {
                  clientData[header] = values[index].split(';').map(t => t.trim()).filter(Boolean)
                } else {
                  clientData[header] = values[index].trim()
                }
              }
            })

            const { data, error } = await addClient(clientData)
            if (!error) {
              importedClients.push(data)
            } else {
              errors++
            }
          }

          if (importedClients.length > 0) {
            toast.success(`Imported ${importedClients.length} clients${errors > 0 ? ` (${errors} failed)` : ''}`)
          } else {
            toast.error('No clients imported')
          }

          resolve({ error: null, imported: importedClients.length, errors })
        } catch (err) {
          toast.error('Failed to parse CSV file')
          resolve({ error: err.message, imported: 0 })
        }
      }

      reader.onerror = () => {
        toast.error('Failed to read file')
        resolve({ error: 'File read error', imported: 0 })
      }

      reader.readAsText(file)
    })
  }, [user, addClient])

  // Helper to parse CSV line (handles quoted values)
  const parseCSVLine = (line) => {
    const result = []
    let current = ''
    let inQuotes = false

    for (let i = 0; i < line.length; i++) {
      const char = line[i]

      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"'
          i++
        } else {
          inQuotes = !inQuotes
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current)
        current = ''
      } else {
        current += char
      }
    }
    result.push(current)
    return result
  }

  // =====================================================
  // AI ANALYSIS
  // =====================================================
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const analyzeClient = async (clientId) => {
    const client = clients.find(c => c.id === clientId)
    if (!client) {
      toast.error('Client not found')
      return { error: 'Client not found' }
    }

    setIsAnalyzing(true)
    try {
      const result = await analyzeClientBusiness(client)

      if (result.success) {
        // Save analysis to client record
        const { error } = await updateClient(clientId, {
          ai_analysis: result.data
        })

        if (!error) {
          toast.success('Analysis complete!')
          return { data: result.data, error: null }
        } else {
          // Still return the analysis even if save failed
          toast.success('Analysis complete (not saved)')
          return { data: result.data, error: 'Failed to save analysis' }
        }
      } else {
        toast.error(result.error || 'Analysis failed')
        return { error: result.error }
      }
    } catch (err) {
      toast.error('Analysis failed')
      return { error: err.message }
    } finally {
      setIsAnalyzing(false)
    }
  }

  const generateEmail = async (clientId, templateType = 'cold_outreach', useOriginLanguage = false) => {
    const client = clients.find(c => c.id === clientId)
    if (!client) {
      toast.error('Client not found')
      return { error: 'Client not found' }
    }

    try {
      const result = await generateOutreachEmail(client, client.ai_analysis, templateType, useOriginLanguage)

      if (result.success) {
        return { data: result.data, error: null }
      } else {
        toast.error(result.error || 'Email generation failed')
        return { error: result.error }
      }
    } catch (err) {
      toast.error('Email generation failed')
      return { error: err.message }
    }
  }

  // Helper to get detected language for a client
  const getClientLanguage = (clientId) => {
    const client = clients.find(c => c.id === clientId)
    if (!client) return { language: 'English', country: 'Unknown', isEnglish: true }
    return detectLanguageFromLocation(client.location)
  }

  // =====================================================
  // CONTACT ENRICHMENT
  // =====================================================
  const [isEnriching, setIsEnriching] = useState(false)

  // =====================================================
  // AUTOMATION STATE
  // =====================================================
  const [followUps, setFollowUps] = useState([])
  const [scheduledEmails, setScheduledEmails] = useState([])
  const [dueRemindersCount, setDueRemindersCount] = useState(0)

  // Load automation data
  const loadAutomationData = useCallback(async () => {
    if (!user) return

    try {
      const [followUpsResult, emailsResult, dueResult] = await Promise.all([
        getPendingFollowUps(user.id),
        getScheduledEmails(user.id, 'pending'),
        getDueFollowUps(user.id),
      ])

      setFollowUps(followUpsResult.data || [])
      setScheduledEmails(emailsResult.data || [])
      setDueRemindersCount((dueResult.data || []).length)
    } catch (err) {
      console.error('Load automation data error:', err)
    }
  }, [user])

  // Load automation data on mount
  useEffect(() => {
    if (user && isSuperAdmin) {
      loadAutomationData()
    }
  }, [user, isSuperAdmin, loadAutomationData])

  const enrichClient = async (clientId, options = {}) => {
    const client = clients.find(c => c.id === clientId)
    if (!client) {
      toast.error('Client not found')
      return { error: 'Client not found' }
    }

    if (!client.website) {
      toast.error('Client has no website to scrape')
      return { error: 'No website URL' }
    }

    setIsEnriching(true)
    try {
      const result = await enrichClientContacts(client, {
        useWebsiteScraper: true,
        ...options
      })

      if (result.success && result.data) {
        // Merge enriched data
        const updates = mergeEnrichedData(client, result.data)

        if (Object.keys(updates).length > 0) {
          // Save updates to client (only standard columns)
          const { error } = await updateClient(clientId, updates)

          if (!error) {
            const foundItems = []
            if (result.data.emails?.length) foundItems.push(`${result.data.emails.length} email(s)`)
            if (result.data.phones?.length) foundItems.push(`${result.data.phones.length} phone(s)`)
            const socialCount = Object.values(result.data.social).filter(Boolean).length
            if (socialCount) foundItems.push(`${socialCount} social link(s)`)

            if (foundItems.length > 0) {
              toast.success(`Found: ${foundItems.join(', ')}`)
            } else {
              toast('No new contact info found')
            }

            return { data: result.data, error: null }
          }
        } else {
          toast('No new contact info found')
        }

        return { data: result.data, error: null }
      } else {
        toast.error(result.error || 'Enrichment failed')
        return { error: result.error }
      }
    } catch (err) {
      toast.error('Enrichment failed')
      return { error: err.message }
    } finally {
      setIsEnriching(false)
    }
  }

  // =====================================================
  // CONTEXT VALUE
  // =====================================================
  const value = {
    // Data
    clients,
    templates,
    stats,
    isLoading,

    // Filters
    filters,
    setFilters,

    // Client CRUD
    loadClients,
    addClient,
    updateClient,
    deleteClient,
    updateClientStatus,

    // Template CRUD
    loadTemplates,
    addTemplate,
    deleteTemplate,

    // Helpers
    getFilteredClients,
    getClientsByStatus,

    // Import/Export
    exportClientsCSV,
    importClientsCSV,

    // AI Analysis
    analyzeClient,
    generateEmail,
    getClientLanguage,
    isAnalyzing,

    // Contact Enrichment
    enrichClient,
    isEnriching,

    // Automation
    followUps,
    scheduledEmails,
    dueRemindersCount,
    loadAutomationData,

    // Bulk Operations
    bulkUpdateStatus,

    // Constants
    PIPELINE_STAGES,
    INDUSTRIES,
    BUSINESS_SIZES,
    LEAD_SOURCES,
  }

  return (
    <FreelancingContext.Provider value={value}>
      {children}
    </FreelancingContext.Provider>
  )
}

export default FreelancingContext
