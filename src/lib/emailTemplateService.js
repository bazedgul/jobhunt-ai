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
    // Sender profile links
    sender_portfolio: senderProfile?.portfolio || 'https://bazed-portfolio.vercel.app',
    sender_github: senderProfile?.github || 'https://github.com/bazedgul',
    sender_linkedin: senderProfile?.linkedin || 'https://www.linkedin.com/in/bazedgul',
    sender_product: senderProfile?.own_product || 'https://jobhunt-ai-eight.vercel.app',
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
  { id: 'map_discovery', label: 'Map Discovery', color: 'teal' },
  { id: 'follow_up', label: 'Follow Up', color: 'orange' },
  { id: 'proposal', label: 'Proposal', color: 'green' },
  { id: 'meeting', label: 'Meeting Request', color: 'purple' },
  { id: 'thank_you', label: 'Thank You', color: 'cyan' },
  { id: 'custom', label: 'Custom', color: 'gray' }
]

// Default email templates with profile links
export const DEFAULT_EMAIL_TEMPLATES = [
  {
    id: 'default_map_discovery_1',
    name: 'Map Discovery - Digital Gaps',
    category: 'map_discovery',
    subject: 'Quick idea to boost {{company_name}}\'s online presence',
    body: `Hi {{owner_name}},

I came across {{company_name}} while researching businesses in your area and noticed you might be missing some digital tools that could help you get more customers.

I'm Bazed, a full-stack developer specializing in helping local businesses go digital. I build:
• Custom websites & web apps
• Online ordering/booking systems
• Business automation tools

My work speaks for itself:
• Portfolio: https://bazed-portfolio.vercel.app
• Live Product: https://jobhunt-ai-eight.vercel.app (AI automation platform I built)
• LinkedIn: https://www.linkedin.com/in/bazedgul

I'd love to show you how a simple online presence could help {{company_name}} reach more customers without the overhead of a big agency.

Would you be open to a quick 10-minute call this week?

Best,
Bazed Gul
Full-Stack Developer
GitHub: https://github.com/bazedgul`,
    variables: ['company_name', 'owner_name'],
    is_default: true
  },
  {
    id: 'default_map_discovery_2',
    name: 'Map Discovery - No Website',
    category: 'map_discovery',
    subject: 'Noticed {{company_name}} doesn\'t have a website yet',
    body: `Hi {{owner_name}},

I noticed {{company_name}} doesn't have a website yet - that's actually a huge opportunity in 2024.

Most customers search online before visiting. Without a website, you're likely losing customers to competitors who show up in Google searches.

I help local businesses like yours get online quickly and affordably. Here's what I can do:

• Professional, mobile-friendly website
• Google My Business optimization
• Online booking/ordering (if applicable)

Check out my work:
• Portfolio: https://bazed-portfolio.vercel.app
• My own product: https://jobhunt-ai-eight.vercel.app
• LinkedIn: https://www.linkedin.com/in/bazedgul

Quick question - would a simple online presence help bring in more customers for {{company_name}}?

Best,
Bazed Gul
Full-Stack Developer`,
    variables: ['company_name', 'owner_name'],
    is_default: true
  },
  {
    id: 'default_map_discovery_3',
    name: 'Map Discovery - Restaurant/Food',
    category: 'map_discovery',
    subject: 'Online ordering idea for {{company_name}}',
    body: `Hi {{owner_name}},

I noticed {{company_name}} doesn't have online ordering yet - in 2024, that's leaving money on the table.

Most food businesses see 20-30% more orders after adding online ordering. Your competitors probably already have it.

I specialize in building affordable ordering systems for local restaurants. No monthly fees to third parties like DoorDash taking 30%.

See my work:
• Portfolio: https://bazed-portfolio.vercel.app
• Live Project: https://jobhunt-ai-eight.vercel.app
• GitHub: https://github.com/bazedgul

Would you be open to a quick chat about how online ordering could work for {{company_name}}?

Best,
Bazed Gul
Full-Stack Developer
LinkedIn: https://www.linkedin.com/in/bazedgul`,
    variables: ['company_name', 'owner_name'],
    is_default: true
  },
  {
    id: 'default_map_discovery_4',
    name: 'Map Discovery - Short & Direct',
    category: 'map_discovery',
    subject: 'Quick question about {{company_name}}',
    body: `Hi {{owner_name}},

Found {{company_name}} on Google Maps. Noticed a few digital gaps that might be costing you customers.

I'm a developer who helps local businesses get online. Built this myself: https://jobhunt-ai-eight.vercel.app

Portfolio: https://bazed-portfolio.vercel.app
LinkedIn: https://www.linkedin.com/in/bazedgul

Worth a quick chat?

- Bazed`,
    variables: ['company_name', 'owner_name'],
    is_default: true
  },
  {
    id: 'default_follow_up_1',
    name: 'Follow Up - After Cold Email',
    category: 'follow_up',
    subject: 'Re: {{company_name}} - following up',
    body: `Hi {{owner_name}},

Just wanted to follow up on my last email about helping {{company_name}} with your online presence.

I recently helped a similar business get their first website up, and they saw new customer inquiries within the first week.

Still happy to have a quick chat if you're interested. No pressure at all.

Portfolio: https://bazed-portfolio.vercel.app
LinkedIn: https://www.linkedin.com/in/bazedgul

Best,
Bazed Gul`,
    variables: ['company_name', 'owner_name'],
    is_default: true
  }
]
