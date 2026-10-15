import { supabase } from '../lib/supabase.js'

export function buildProfileVersion(profile = {}) {
  return JSON.stringify({ skills: profile.parsed_skills || profile.skills || [], experience: profile.parsed_experience || [], seniority: profile.experience_level || null, location: profile.location || null, work_type: profile.work_type || null, salary_min: profile.salary_min || null })
}

export function buildJobContentVersion(job = {}) {
  return JSON.stringify({ title: job.title || '', description: job.description || job.description_text || '', location: job.location || '', salary_min: job.salary_min || null, salary_max: job.salary_max || null, remote: job.remote ?? null })
}

export async function getCachedApplicationFit(userId, jobId, versions) {
  if (!supabase || !userId || !jobId || !versions) return { data: null, error: null }
  return supabase.from('application_fit_scores').select('*').eq('user_id', userId).eq('job_id', jobId).eq('profile_version', versions.profile_version).eq('job_content_hash', versions.job_content_hash).eq('feature_version', versions.feature_version).eq('weights_version', versions.weights_version).eq('model_version', versions.model_version).maybeSingle()
}

export async function saveApplicationFit(userId, jobId, score, versions) {
  if (!supabase || !userId || !jobId || !score || !versions) return { data: null, error: new Error('Missing score cache input') }
  return supabase.from('application_fit_scores').upsert({ user_id: userId, job_id: jobId, fit_score: score.fit_score, recommendation: score.recommendation, score_breakdown: score, data_completeness: score.data_completeness || 0, ...versions }, { onConflict: 'user_id,job_id,profile_version,job_content_hash,feature_version,weights_version,model_version' }).select().single()
}
