import { supabase } from '../lib/supabase'

/**
 * Resume Service - Handles all resume CRUD operations with Supabase
 */

// Get all resumes for the current user
export const getUserResumes = async () => {
  try {
    const { data, error } = await supabase
      .from('user_resumes')
      .select('*')
      .order('updated_at', { ascending: false })

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error fetching resumes:', error)
    return { data: null, error }
  }
}

// Get a single resume by ID
export const getResumeById = async (resumeId) => {
  try {
    const { data, error } = await supabase
      .from('user_resumes')
      .select('*')
      .eq('id', resumeId)
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error fetching resume:', error)
    return { data: null, error }
  }
}

// Get the default resume for the current user
export const getDefaultResume = async () => {
  try {
    const { data, error } = await supabase
      .from('user_resumes')
      .select('*')
      .eq('is_default', true)
      .single()

    if (error && error.code !== 'PGRST116') throw error // PGRST116 = no rows found
    return { data, error: null }
  } catch (error) {
    console.error('Error fetching default resume:', error)
    return { data: null, error }
  }
}

// Create a new resume
export const createResume = async (resumeData) => {
  try {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData?.user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('user_resumes')
      .insert({
        user_id: userData.user.id,
        name: resumeData.name || 'Untitled Resume',
        template: resumeData.template || 'modern',
        color_theme: resumeData.colorTheme || 'blue',
        font_family: resumeData.fontFamily || 'inter',
        layout: resumeData.layout || 'two-column',
        content: resumeData.content || {},
        target_job_id: resumeData.targetJobId || null,
        ats_score: resumeData.atsScore || null,
      })
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error creating resume:', error)
    return { data: null, error }
  }
}

// Update an existing resume
export const updateResume = async (resumeId, updates) => {
  try {
    const updateData = {}

    // Map frontend field names to database column names
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.template !== undefined) updateData.template = updates.template
    if (updates.colorTheme !== undefined) updateData.color_theme = updates.colorTheme
    if (updates.fontFamily !== undefined) updateData.font_family = updates.fontFamily
    if (updates.layout !== undefined) updateData.layout = updates.layout
    if (updates.content !== undefined) updateData.content = updates.content
    if (updates.targetJobId !== undefined) updateData.target_job_id = updates.targetJobId
    if (updates.atsScore !== undefined) updateData.ats_score = updates.atsScore
    if (updates.isDefault !== undefined) updateData.is_default = updates.isDefault

    const { data, error } = await supabase
      .from('user_resumes')
      .update(updateData)
      .eq('id', resumeId)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error updating resume:', error)
    return { data: null, error }
  }
}

// Delete a resume
export const deleteResume = async (resumeId) => {
  try {
    const { error } = await supabase
      .from('user_resumes')
      .delete()
      .eq('id', resumeId)

    if (error) throw error
    return { error: null }
  } catch (error) {
    console.error('Error deleting resume:', error)
    return { error }
  }
}

// Set a resume as default
export const setDefaultResume = async (resumeId) => {
  try {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData?.user) throw new Error('Not authenticated')

    // First, unset all defaults for this user
    await supabase
      .from('user_resumes')
      .update({ is_default: false })
      .eq('user_id', userData.user.id)

    // Then set the new default
    const { data, error } = await supabase
      .from('user_resumes')
      .update({ is_default: true })
      .eq('id', resumeId)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error setting default resume:', error)
    return { data: null, error }
  }
}

// Duplicate a resume
export const duplicateResume = async (resumeId, newName) => {
  try {
    const { data: original, error: fetchError } = await getResumeById(resumeId)
    if (fetchError) throw fetchError

    const { data, error } = await createResume({
      name: newName || `${original.name} (Copy)`,
      template: original.template,
      colorTheme: original.color_theme,
      fontFamily: original.font_family,
      layout: original.layout,
      content: original.content,
      targetJobId: original.target_job_id,
    })

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error duplicating resume:', error)
    return { data: null, error }
  }
}

// Get resume version history
export const getResumeVersions = async (resumeId) => {
  try {
    const { data, error } = await supabase
      .from('resume_versions')
      .select('*')
      .eq('resume_id', resumeId)
      .order('created_at', { ascending: false })
      .limit(10)

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error fetching resume versions:', error)
    return { data: null, error }
  }
}

// Restore a resume from a version
export const restoreResumeVersion = async (resumeId, versionId) => {
  try {
    // Get the version content
    const { data: version, error: fetchError } = await supabase
      .from('resume_versions')
      .select('content')
      .eq('id', versionId)
      .single()

    if (fetchError) throw fetchError

    // Update the resume with the version content
    const { data, error } = await supabase
      .from('user_resumes')
      .update({ content: version.content })
      .eq('id', resumeId)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error restoring resume version:', error)
    return { data: null, error }
  }
}

// Auto-save resume (with debounce logic handled by caller)
export const autoSaveResume = async (resumeId, content, styleUpdates = {}) => {
  try {
    const updateData = { content }

    if (styleUpdates.template) updateData.template = styleUpdates.template
    if (styleUpdates.colorTheme) updateData.color_theme = styleUpdates.colorTheme
    if (styleUpdates.fontFamily) updateData.font_family = styleUpdates.fontFamily
    if (styleUpdates.layout) updateData.layout = styleUpdates.layout

    const { data, error } = await supabase
      .from('user_resumes')
      .update(updateData)
      .eq('id', resumeId)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error auto-saving resume:', error)
    return { data: null, error }
  }
}

// Get resumes matching a job (for optimization suggestions)
export const getResumesForJob = async (jobId) => {
  try {
    const { data, error } = await supabase
      .from('user_resumes')
      .select('*')
      .or(`target_job_id.eq.${jobId},is_default.eq.true`)
      .order('updated_at', { ascending: false })
      .limit(5)

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error fetching resumes for job:', error)
    return { data: null, error }
  }
}

export default {
  getUserResumes,
  getResumeById,
  getDefaultResume,
  createResume,
  updateResume,
  deleteResume,
  setDefaultResume,
  duplicateResume,
  getResumeVersions,
  restoreResumeVersion,
  autoSaveResume,
  getResumesForJob,
}
