/**
 * Email Template Service - CRUD and variable replacement
 */

import { supabase } from './supabase'

// Get all templates (user's + defaults)
export const getTemplates = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('freelancing_email_templates')
      .select('*')
      .or(`user_id.eq.${userId},is_default.eq.true`)
      .order('is_default', { ascending: false })
      .order('usage_count', { ascending: false })

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error getting templates:', error)
    return { data: [], error: error.message }
  }
}

// Get templates by category
export const getTemplatesByCategory = async (userId, category) => {
  try {
    const { data, error } = await supabase
      .from('freelancing_email_templates')
      .select('*')
      .or(`user_id.eq.${userId},is_default.eq.true`)
      .eq('category', category)
      .order('usage_count', { ascending: false })

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error getting templates by category:', error)
    return { data: [], error: error.message }
  }
}

// Get single template
export const getTemplate = async (templateId) => {
  try {
    const { data, error } = await supabase
      .from('freelancing_email_templates')
      .select('*')
      .eq('id', templateId)
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error getting template:', error)
    return { data: null, error: error.message }
  }
}

// Create template
export const createTemplate = async (userId, templateData) => {
  try {
    const { data, error } = await supabase
      .from('freelancing_email_templates')
      .insert({
        id: `tmpl_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        user_id: userId,
        name: templateData.name,
        subject: templateData.subject,
        body: templateData.body,
        category: templateData.category || 'custom',
        variables: extractVariables(templateData.subject + ' ' + templateData.body),
        is_default: false
      })
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error creating template:', error)
    return { data: null, error: error.message }
  }
}

// Update template
export const updateTemplate = async (templateId, updates) => {
  try {
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    }

    // Re-extract variables if subject or body changed
    if (updates.subject || updates.body) {
      const { data: existing } = await getTemplate(templateId)
      const fullText = (updates.subject || existing.subject) + ' ' + (updates.body || existing.body)
      updateData.variables = extractVariables(fullText)
    }

    const { data, error } = await supabase
      .from('freelancing_email_templates')
      .update(updateData)
      .eq('id', templateId)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error updating template:', error)
    return { data: null, error: error.message }
  }
}

// Delete template
export const deleteTemplate = async (templateId) => {
  try {
    const { error } = await supabase
      .from('freelancing_email_templates')
      .delete()
      .eq('id', templateId)

    if (error) throw error
    return { error: null }
  } catch (error) {
    console.error('Error deleting template:', error)
    return { error: error.message }
  }
}

// Increment usage count
export const incrementUsage = async (templateId) => {
  try {
    const { data: template } = await getTemplate(templateId)
    if (template) {
      await supabase
        .from('freelancing_email_templates')
        .update({ usage_count: (template.usage_count || 0) + 1 })
        .eq('id', templateId)
    }
  } catch (error) {
    console.error('Error incrementing usage:', error)
  }
}

// Extract variables from template text
export const extractVariables = (text) => {
  const regex = /\{\{(\w+)\}\}/g
  const variables = []
  let match

  while ((match = regex.exec(text)) !== null) {
    if (!variables.includes(match[1])) {
      variables.push(match[1])
    }
  }

  return variables
}

// Replace variables in template
export const fillTemplate = (template, variables) => {
  let subject = template.subject
  let body = template.body

  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
    subject = subject.replace(regex, value || '')
    body = body.replace(regex, value || '')
  })

  return { subject, body }
}

// Get variable values from client and sender profile
export const getVariableValues = (client, senderProfile = {}) => {
  return {
    company_name: client?.company_name || '',
    owner_name: client?.owner_name || '',
    email: client?.email || '',
    industry: client?.industry || '',
    website: client?.website || '',
    phone: client?.phone || '',
    sender_name: senderProfile?.name || '',
    sender_title: senderProfile?.title || '',
    sender_company: senderProfile?.company || '',
    sender_email: senderProfile?.email || '',
    sender_phone: senderProfile?.phone || '',
    services: senderProfile?.services || '',
    // Placeholders for manual fill
    project_name: '',
    scope: '',
    timeline: '',
    price: '',
    value_proposition: '',
    next_steps: '',
    time_slot_1: '',
    time_slot_2: '',
    time_slot_3: ''
  }
}

// Template categories
export const TEMPLATE_CATEGORIES = [
  { id: 'cold_outreach', label: 'Cold Outreach', color: 'blue' },
  { id: 'follow_up', label: 'Follow Up', color: 'orange' },
  { id: 'proposal', label: 'Proposal', color: 'green' },
  { id: 'meeting', label: 'Meeting Request', color: 'purple' },
  { id: 'thank_you', label: 'Thank You', color: 'cyan' },
  { id: 'custom', label: 'Custom', color: 'gray' }
]
