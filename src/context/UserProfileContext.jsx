import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'

const UserProfileContext = createContext(null)

// Default empty profile
const DEFAULT_PROFILE = {
  // Basic
  full_name: '',
  headline: '',
  photo_url: '',
  phone: '',
  location: '',
  linkedin_url: '',
  portfolio_url: '',

  // Resume
  resume_url: '',
  resume_file_name: '',
  parsed_skills: [],
  parsed_experience: [],
  parsed_education: [],
  parsed_certifications: [],
  parsed_projects: [],
  parsed_summary: '',

  // GitHub
  github_username: '',
  github_connected_at: null,
  github_data: {},
  github_skills: {},

  // Preferences
  target_roles: [],
  target_locations: [],
  work_type: 'any',
  experience_level: '',
  salary_min: null,
  salary_max: null,
  salary_currency: 'USD',
  career_goals: '',
  target_companies: [],
  industries: [],

  // Scores
  skill_score: 0,
  market_fit_score: 0,
  profile_strength: 0,
  resume_score: 0,

  // Combined data
  all_skills: [],
  skill_gaps: [],

  // Status
  onboarding_complete: false,
  onboarding_step: 0,
}

export function UserProfileProvider({ children }) {
  const { user } = useAuth()
  const [profile, setProfile] = useState(DEFAULT_PROFILE)
  const [skills, setSkills] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingFields, setSavingFields] = useState({}) // Track which fields are saving
  const [profileExists, setProfileExists] = useState(false)

  // Load profile when user changes (only if not already loaded)
  useEffect(() => {
    if (user) {
      // Only load if profile not already loaded for this user
      if (!profileExists || profile.user_id !== user.id) {
        loadProfile()
      } else {
        setLoading(false)
      }
    } else {
      setProfile(DEFAULT_PROFILE)
      setSkills([])
      setRecommendations([])
      setLoading(false)
      setProfileExists(false)
    }
  }, [user])

  // Ensure profile exists (create if not)
  const ensureProfileExists = async () => {
    if (!user) return false

    try {
      // Check if profile exists
      const { data: existing, error: selectError } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle() // Use maybeSingle to avoid error when no row found

      if (existing) {
        setProfileExists(true)
        return true
      }

      // Create new profile with minimal required fields
      const newProfile = {
        user_id: user.id,
        full_name: user.user_metadata?.full_name || user.user_metadata?.name || '',
        photo_url: user.user_metadata?.avatar_url || '',
        onboarding_complete: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      const { data: created, error } = await supabase
        .from('user_profiles')
        .insert(newProfile)
        .select()
        .single()

      if (error) {
        // If duplicate key error, profile already exists (race condition)
        if (error.code === '23505') {
          setProfileExists(true)
          return true
        }
        console.error('Error creating profile:', error)
        return false
      }

      if (created) {
        setProfile(prev => ({ ...prev, ...created }))
        setProfileExists(true)
        return true
      }

      return false
    } catch (error) {
      console.error('Error ensuring profile:', error)
      return false
    }
  }

  // Load user profile from Supabase
  const loadProfile = async () => {
    if (!user) return

    setLoading(true)

    // Hard timeout - no matter what, stop loading after 5s
    const hardTimeout = setTimeout(() => {
      console.log('Profile hard timeout - stopping loading')
      setLoading(false)
    }, 5000)

    try {
      // Check if Supabase is available
      if (!supabase) {
        console.log('Supabase not configured, using default profile')
        clearTimeout(hardTimeout)
        setLoading(false)
        return
      }

      // Ensure profile exists first (quick, non-blocking)
      ensureProfileExists().catch(e => console.warn('Ensure profile:', e.message))

      // Load profile with error handling for lock issues
      let profileData = null
      let profileError = null

      try {
        const result = await supabase
          .from('user_profiles')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle()

        profileData = result.data
        profileError = result.error
      } catch (dbError) {
        // Handle lock errors gracefully
        if (dbError.message?.includes('Lock') || dbError.message?.includes('AbortError')) {
          console.warn('Database profile load failed, checking localStorage:', dbError.message)
          // Try to load from localStorage as fallback
          try {
            const cachedProfile = localStorage.getItem(`profile_cache_${user.id}`)
            if (cachedProfile) {
              profileData = JSON.parse(cachedProfile)
              console.log('Loaded profile from cache')
            }
          } catch (cacheErr) {
            console.warn('Cache load failed:', cacheErr.message)
          }
        } else {
          throw dbError
        }
      }

      clearTimeout(hardTimeout)

      if (profileData && !profileError) {
        setProfile({ ...DEFAULT_PROFILE, ...profileData })
        setProfileExists(true)
        // Cache profile for fallback
        try {
          localStorage.setItem(`profile_cache_${user.id}`, JSON.stringify(profileData))
        } catch (e) {
          // Ignore cache errors
        }
      } else if (profileError) {
        // Handle lock errors gracefully
        if (profileError.message?.includes('Lock') || profileError.message?.includes('AbortError')) {
          console.warn('Profile load had lock error, using defaults')
        } else {
          console.warn('Profile load warning:', profileError.message)
        }
      }

      // Load skills (non-blocking, don't let it fail the whole load)
      supabase
        .from('user_skills')
        .select('*')
        .eq('user_id', user.id)
        .order('ai_rating', { ascending: false })
        .then(({ data }) => {
          if (data) setSkills(data)
        })
        .catch(e => console.warn('Skills load skipped:', e.message))

      // Load recommendations (non-blocking)
      supabase
        .from('ai_recommendations')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'pending')
        .order('priority', { ascending: false })
        .limit(10)
        .then(({ data }) => {
          if (data) setRecommendations(data)
        })
        .catch(e => console.warn('Recommendations load skipped:', e.message))

    } catch (error) {
      clearTimeout(hardTimeout)
      // Don't crash on lock errors
      if (error.message?.includes('Lock') || error.message?.includes('AbortError')) {
        console.warn('Profile load lock error, using defaults:', error.message)
      } else {
        console.error('Error loading profile:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  // Update profile (with fallback to insert)
  const updateProfile = useCallback(async (updates, fieldName = null) => {
    if (!user) return { error: { message: 'Not authenticated' } }

    setSaving(true)
    if (fieldName) {
      setSavingFields(prev => ({ ...prev, [fieldName]: true }))
    }

    try {
      // Ensure profile exists first
      if (!profileExists) {
        const created = await ensureProfileExists()
        if (!created) {
          console.error('Failed to create profile - check RLS policies')
          return { data: null, error: { message: 'Failed to create profile. Check database permissions.' } }
        }
      }

      // Sanitize data
      const sanitizedUpdates = { ...updates }

      // Convert empty strings to null for integer fields
      const integerFields = ['salary_min', 'salary_max', 'skill_score', 'market_fit_score', 'profile_strength', 'resume_score', 'onboarding_step']
      integerFields.forEach(field => {
        if (field in sanitizedUpdates && (sanitizedUpdates[field] === '' || sanitizedUpdates[field] === undefined)) {
          sanitizedUpdates[field] = null
        }
      })

      // Ensure arrays are valid (not undefined)
      const arrayFields = ['target_roles', 'target_locations', 'parsed_skills', 'parsed_experience', 'parsed_education', 'parsed_certifications', 'parsed_projects', 'target_companies', 'industries', 'all_skills', 'skill_gaps']
      arrayFields.forEach(field => {
        if (field in sanitizedUpdates) {
          if (!Array.isArray(sanitizedUpdates[field])) {
            sanitizedUpdates[field] = []
          }
        }
      })

      // Ensure objects are valid JSON (not undefined)
      const objectFields = ['github_data', 'github_skills']
      objectFields.forEach(field => {
        if (field in sanitizedUpdates && sanitizedUpdates[field] === undefined) {
          sanitizedUpdates[field] = {}
        }
      })

      // Remove any undefined values
      Object.keys(sanitizedUpdates).forEach(key => {
        if (sanitizedUpdates[key] === undefined) {
          delete sanitizedUpdates[key]
        }
      })

      console.log('Updating profile with:', Object.keys(sanitizedUpdates))

      // Add timeout protection for update
      const updateTimeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Profile update timeout. Please try again.')), 15000)
      )

      // Try UPDATE first (safer than upsert)
      const updateQuery = supabase
        .from('user_profiles')
        .update({
          ...sanitizedUpdates,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
        .select()
        .maybeSingle() // Changed from .single() to avoid error

      const { data, error } = await Promise.race([updateQuery, updateTimeout])

      if (error) {
        console.error('Update error:', error)
        // If update failed (no rows), try insert
        if (error.code === 'PGRST116') {
          const { data: insertData, error: insertError } = await supabase
            .from('user_profiles')
            .insert({
              user_id: user.id,
              ...sanitizedUpdates,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .select()
            .single()

          if (insertError) {
            console.error('Insert error:', insertError)
            return { data: null, error: insertError }
          }

          setProfile(prev => ({ ...prev, ...insertData }))
          setProfileExists(true)
          return { data: insertData, error: null }
        }
        return { data: null, error }
      }

      setProfile(prev => ({ ...prev, ...data }))
      setProfileExists(true)
      return { data, error: null }
    } catch (error) {
      console.error('Error updating profile:', error)
      return { data: null, error: { message: error.message || 'Unknown error' } }
    } finally {
      setSaving(false)
      if (fieldName) {
        setSavingFields(prev => ({ ...prev, [fieldName]: false }))
      }
    }
  }, [user, profileExists])

  // Update specific section
  const updateSection = useCallback(async (section, data) => {
    return updateProfile({ [section]: data })
  }, [updateProfile])

  // Add skill
  const addSkill = useCallback(async (skillData) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { data, error } = await supabase
        .from('user_skills')
        .upsert({
          user_id: user.id,
          ...skillData,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id, skill_name' })
        .select()
        .single()

      if (error) throw error

      setSkills(prev => {
        const existing = prev.findIndex(s => s.skill_name === skillData.skill_name)
        if (existing >= 0) {
          const updated = [...prev]
          updated[existing] = data
          return updated
        }
        return [...prev, data]
      })

      return { data, error: null }
    } catch (error) {
      console.error('Error adding skill:', error)
      return { data: null, error }
    }
  }, [user])

  // Remove skill
  const removeSkill = useCallback(async (skillName) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const { error } = await supabase
        .from('user_skills')
        .delete()
        .eq('user_id', user.id)
        .eq('skill_name', skillName)

      if (error) throw error

      setSkills(prev => prev.filter(s => s.skill_name !== skillName))
      return { error: null }
    } catch (error) {
      console.error('Error removing skill:', error)
      return { error }
    }
  }, [user])

  // Update recommendation status
  const updateRecommendation = useCallback(async (recId, status) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const updateData = {
        status,
        updated_at: new Date().toISOString(),
      }

      if (status === 'completed') {
        updateData.completed_at = new Date().toISOString()
      } else if (status === 'dismissed') {
        updateData.dismissed_at = new Date().toISOString()
      }

      const { error } = await supabase
        .from('ai_recommendations')
        .update(updateData)
        .eq('id', recId)

      if (error) throw error

      setRecommendations(prev => prev.filter(r => r.id !== recId))
      return { error: null }
    } catch (error) {
      console.error('Error updating recommendation:', error)
      return { error }
    }
  }, [user])

  // Upload resume
  const uploadResume = useCallback(async (file) => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}/resume_${Date.now()}.${fileExt}`

      // Upload to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(fileName, file, { upsert: true })

      if (uploadError) throw uploadError

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('resumes')
        .getPublicUrl(fileName)

      // Update profile
      await updateProfile({
        resume_url: urlData.publicUrl,
        resume_file_name: file.name,
        resume_uploaded_at: new Date().toISOString(),
      })

      return { url: urlData.publicUrl, error: null }
    } catch (error) {
      console.error('Error uploading resume:', error)
      return { url: null, error }
    }
  }, [user, updateProfile])

  // Delete resume
  const deleteResume = useCallback(async () => {
    if (!user || !profile.resume_url) return { error: 'No resume to delete' }

    try {
      // Extract file path from URL
      const urlParts = profile.resume_url.split('/')
      const filePath = `${user.id}/${urlParts[urlParts.length - 1]}`

      // Delete from storage
      await supabase.storage.from('resumes').remove([filePath])

      // Update profile
      await updateProfile({
        resume_url: null,
        resume_file_name: null,
        resume_uploaded_at: null,
        parsed_skills: [],
        parsed_experience: [],
        parsed_education: [],
        parsed_certifications: [],
        parsed_projects: [],
        parsed_summary: null,
        last_resume_parse: null,
      })

      return { error: null }
    } catch (error) {
      console.error('Error deleting resume:', error)
      return { error }
    }
  }, [user, profile.resume_url, updateProfile])

  // Clear all profile data
  const clearProfileData = useCallback(async () => {
    if (!user) return { error: 'Not authenticated' }

    try {
      // Delete skills
      await supabase.from('user_skills').delete().eq('user_id', user.id)

      // Delete recommendations
      await supabase.from('ai_recommendations').delete().eq('user_id', user.id)

      // Delete learning progress
      await supabase.from('learning_progress').delete().eq('user_id', user.id)

      // Reset profile to defaults (keep user_id)
      await supabase.from('user_profiles').update({
        ...DEFAULT_PROFILE,
        updated_at: new Date().toISOString(),
      }).eq('user_id', user.id)

      // Reload
      await loadProfile()

      return { error: null }
    } catch (error) {
      console.error('Error clearing profile:', error)
      return { error }
    }
  }, [user, loadProfile])

  // Check if onboarding needed
  const needsOnboarding = !profile.onboarding_complete

  // Get combined skills (from resume + GitHub + manual)
  const getAllSkills = useCallback(() => {
    const combined = new Map()

    // From parsed resume
    profile.parsed_skills?.forEach(skill => {
      combined.set(skill.name?.toLowerCase(), {
        name: skill.name,
        source: 'resume',
        level: skill.level,
        years: skill.years,
      })
    })

    // From GitHub
    Object.entries(profile.github_skills || {}).forEach(([name, score]) => {
      const key = name.toLowerCase()
      if (combined.has(key)) {
        combined.get(key).github_score = score
        combined.get(key).verified = true
      } else {
        combined.set(key, {
          name,
          source: 'github',
          github_score: score,
          verified: true,
        })
      }
    })

    // From user_skills table
    skills.forEach(skill => {
      const key = skill.skill_name.toLowerCase()
      if (combined.has(key)) {
        combined.get(key).self_rating = skill.self_rating
        combined.get(key).ai_rating = skill.ai_rating
      } else {
        combined.set(key, {
          name: skill.skill_name,
          source: skill.from_github ? 'github' : skill.from_resume ? 'resume' : 'manual',
          self_rating: skill.self_rating,
          ai_rating: skill.ai_rating,
        })
      }
    })

    return Array.from(combined.values())
  }, [profile, skills])

  // Get profile completion percentage
  // Focus on required fields: Name, Headline, Resume, Target Roles, Experience Level
  const getProfileCompletion = useCallback(() => {
    let completion = 0

    // Required fields (80% total)
    // Full Name - 15%
    if (profile.full_name?.trim()) completion += 15

    // Job Position/Headline - 15%
    if (profile.headline?.trim()) completion += 15

    // Resume - 25%
    if (profile.resume_url || profile.parsed_skills?.length > 0) {
      completion += 15
      // Bonus for parsed content
      if (profile.parsed_skills?.length > 0) completion += 5
      if (profile.parsed_experience?.length > 0) completion += 5
    }

    // Target Roles - 15%
    if (profile.target_roles?.length > 0) completion += 15

    // Experience Level - 10%
    if (profile.experience_level) completion += 10

    // Optional fields (20% bonus)
    // Location - 5%
    if (profile.location?.trim()) completion += 5

    // LinkedIn/Portfolio - 5%
    if (profile.linkedin_url || profile.portfolio_url) completion += 5

    // GitHub or additional skills - 5%
    if (profile.github_username || Object.keys(profile.github_skills || {}).length > 0) completion += 5

    // Salary expectations - 5%
    if (profile.salary_min || profile.salary_max) completion += 5

    return Math.min(100, completion)
  }, [profile])

  const value = {
    profile,
    skills,
    recommendations,
    loading,
    saving,
    savingFields, // Track which fields are saving

    // Profile operations
    loadProfile,
    updateProfile,
    updateSection,
    clearProfileData,
    ensureProfileExists,

    // Resume operations
    uploadResume,
    deleteResume,

    // Skills operations
    addSkill,
    removeSkill,
    getAllSkills,

    // Recommendations
    updateRecommendation,

    // Helpers
    needsOnboarding,
    getProfileCompletion,
  }

  return (
    <UserProfileContext.Provider value={value}>
      {children}
    </UserProfileContext.Provider>
  )
}

export function useUserProfile() {
  const context = useContext(UserProfileContext)
  if (!context) {
    throw new Error('useUserProfile must be used within UserProfileProvider')
  }
  return context
}

export default UserProfileContext
