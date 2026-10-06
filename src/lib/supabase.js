import { createClient } from '@supabase/supabase-js'

/*
================================================================================
SUPABASE DATABASE SETUP - Run these SQL commands in Supabase SQL Editor
================================================================================

-- 1. Add user_id column to jobs table (if it doesn't exist)
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- 2. Create user_roles table for role-based access control
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'super_admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Add deadline column to jobs table
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS deadline DATE;

-- 4. Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_deadline ON jobs(deadline);

-- 4. Set up the first super admin (bazedmmii@gmail.com)
-- Run this AFTER the user signs up for the first time
-- INSERT INTO user_roles (user_id, email, role)
-- SELECT id, email, 'super_admin'
-- FROM auth.users
-- WHERE email = 'bazedmmii@gmail.com'
-- ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin';

-- 5. Enable Row Level Security (RLS) on jobs table
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

-- 6. Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view own jobs" ON jobs;
DROP POLICY IF EXISTS "Super admins can view all jobs" ON jobs;
DROP POLICY IF EXISTS "Users can insert own jobs" ON jobs;
DROP POLICY IF EXISTS "Users can update own jobs" ON jobs;
DROP POLICY IF EXISTS "Users can delete own jobs" ON jobs;
DROP POLICY IF EXISTS "Super admins can do everything" ON jobs;

-- 7. Create RLS policies for jobs table

-- Policy: Users can view their own jobs
CREATE POLICY "Users can view own jobs"
ON jobs FOR SELECT
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_admin'
  )
);

-- Policy: Users can insert jobs with their own user_id
CREATE POLICY "Users can insert own jobs"
ON jobs FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own jobs, super admins can update all
CREATE POLICY "Users can update own jobs"
ON jobs FOR UPDATE
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_admin'
  )
);

-- Policy: Users can delete their own jobs, super admins can delete all
CREATE POLICY "Users can delete own jobs"
ON jobs FOR DELETE
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_admin'
  )
);

-- 8. Enable RLS on user_roles table
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- 9. Drop existing policies on user_roles if they exist
DROP POLICY IF EXISTS "Users can view own role" ON user_roles;
DROP POLICY IF EXISTS "Super admins can view all roles" ON user_roles;
DROP POLICY IF EXISTS "Super admins can manage roles" ON user_roles;

-- 10. Create RLS policies for user_roles table

-- Policy: Users can view their own role, super admins can view all
CREATE POLICY "Users can view own role"
ON user_roles FOR SELECT
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role = 'super_admin'
  )
);

-- Policy: Allow inserting roles (for signup)
CREATE POLICY "Allow insert roles"
ON user_roles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Super admins can update roles
CREATE POLICY "Super admins can update roles"
ON user_roles FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role = 'super_admin'
  )
);

-- Policy: Super admins can delete roles
CREATE POLICY "Super admins can delete roles"
ON user_roles FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role = 'super_admin'
  )
);

-- 11. Create function to auto-create user role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    CASE
      WHEN NEW.email = 'bazedmmii@gmail.com' THEN 'super_admin'
      ELSE 'user'
    END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Create trigger for auto user role creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

================================================================================
*/

const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : (typeof process !== 'undefined' ? process.env : {})
const supabaseUrl = env?.VITE_SUPABASE_URL
const supabaseAnonKey = env?.VITE_SUPABASE_ANON_KEY

// Create Supabase client with proper auth configuration
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        // Use localStorage for session persistence
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
        // Auto-refresh tokens
        autoRefreshToken: true,
        // Persist session
        persistSession: true,
        // Detect session from URL (handles OAuth callback)
        detectSessionInUrl: true,
        // Flow type for OAuth
        flowType: 'pkce',
        // Use a unique storage key to avoid conflicts
        storageKey: 'jobhunt-ai-auth',
      },
      // Global options
      global: {
        headers: {
          'x-client-info': 'jobhunt-ai',
        },
      },
    })
  : null

export const isSupabaseConfigured = () => supabase !== null

// Get current user
export const getCurrentUser = async () => {
  if (!supabase) return null
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

// Get current user's role
export const getUserRole = async (userId) => {
  if (!supabase || !userId) return 'user'

  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .single()

  if (error) return 'user'
  return data?.role || 'user'
}

// Check if user is super admin
export const isSuperAdmin = async (userId) => {
  const role = await getUserRole(userId)
  return role === 'super_admin'
}

// Job CRUD operations (now user-scoped)
export const jobsApi = {
  // Get all jobs for current user (or all if super admin)
  async getAll(userId = null) {
    if (!supabase) return { data: [], error: null }

    let query = supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false })

    // If userId provided and not admin, filter by user
    if (userId) {
      const isAdmin = await isSuperAdmin(userId)
      if (!isAdmin) {
        query = query.eq('user_id', userId)
      }
    }

    const { data, error } = await query
    return { data, error }
  },

  // Get jobs for a specific user (admin only)
  async getByUserId(userId) {
    if (!supabase) return { data: [], error: null }

    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    return { data, error }
  },

  // Add new job (with user_id)
  async add(job, userId) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    // Minimal job data - only essential fields that definitely exist
    const jobWithUser = {
      title: String(job.title || 'Untitled').slice(0, 255),
      company: String(job.company || 'Unknown').slice(0, 255),
      location: String(job.location || '').slice(0, 255),
      status: job.status || 'saved',
      url: String(job.url || '').slice(0, 500),
      source: String(job.source || '').slice(0, 100),
      user_id: userId,
    }

    try {
      console.log('Inserting job:', jobWithUser)
      const { data, error } = await supabase
        .from('jobs')
        .insert(jobWithUser)
        .select()

      if (error) {
        console.error('Supabase insert error:', error.message, error.details, error.hint)
        return { data: null, error }
      }

      return { data: data?.[0] || null, error: null }
    } catch (err) {
      console.error('Supabase add error:', err)
      return { data: null, error: err.message }
    }
  },

  // Update job
  async update(id, updates) {
    if (!supabase) return { data: null, error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('jobs')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    return { data, error }
  },

  // Delete job
  async delete(id) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { error } = await supabase
      .from('jobs')
      .delete()
      .eq('id', id)

    return { error }
  },

  // Update job status
  async updateStatus(id, status) {
    return this.update(id, {
      status,
      applied_date: status === 'applied' ? new Date().toISOString() : null
    })
  }
}

// User roles API (for admin)
export const userRolesApi = {
  // Get all users with roles (admin only)
  async getAll() {
    if (!supabase) return { data: [], error: null }

    const { data, error } = await supabase
      .from('user_roles')
      .select('*')
      .order('created_at', { ascending: false })

    return { data, error }
  },

  // Update user role (admin only)
  async updateRole(userId, role) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { data, error } = await supabase
      .from('user_roles')
      .update({ role, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .select()
      .single()

    return { data, error }
  },

  // Delete user role (admin only)
  async delete(userId) {
    if (!supabase) return { error: 'Supabase not configured' }

    const { error } = await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', userId)

    return { error }
  }
}

// Auth helper functions
export const authApi = {
  // Sign up
  async signUp(email, password, metadata = {}) {
    if (!supabase) return { error: { message: 'Supabase not configured' } }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata }
    })

    return { data, error }
  },

  // Sign in
  async signIn(email, password) {
    if (!supabase) return { error: { message: 'Supabase not configured' } }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    // Check if MFA is required
    if (data?.user && !error) {
      const { data: factorsData } = await supabase.auth.mfa.listFactors()
      const totpFactor = factorsData?.totp?.[0]

      if (totpFactor) {
        // MFA is enabled, return flag to prompt for code
        return {
          data,
          error: null,
          mfaRequired: true,
          factorId: totpFactor.id
        }
      }
    }

    return { data, error, mfaRequired: false }
  },

  // Verify MFA code
  async verifyMFA(factorId, code) {
    if (!supabase) return { error: { message: 'Supabase not configured' } }

    try {
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId
      })

      if (challengeError) return { error: challengeError }

      const { data, error } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code
      })

      return { data, error }
    } catch (err) {
      return { error: { message: 'MFA verification failed' } }
    }
  },

  // Sign out
  async signOut() {
    if (!supabase) return { error: { message: 'Supabase not configured' } }

    const { error } = await supabase.auth.signOut()
    return { error }
  },

  // Get session
  async getSession() {
    if (!supabase) return { data: { session: null }, error: null }

    return await supabase.auth.getSession()
  },

  // Reset password
  async resetPassword(email) {
    if (!supabase) return { error: { message: 'Supabase not configured' } }

    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    })

    return { data, error }
  },

  // Update password
  async updatePassword(newPassword) {
    if (!supabase) return { error: { message: 'Supabase not configured' } }

    const { data, error } = await supabase.auth.updateUser({
      password: newPassword
    })

    return { data, error }
  }
}
