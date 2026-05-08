-- =====================================================
-- COMPLETE AUTH FIX - Run this ONCE in Supabase SQL Editor
-- Fixes: "relation user_profiles does not exist" error
-- =====================================================

-- =====================================================
-- STEP 1: DROP OLD TRIGGER (to avoid conflicts)
-- =====================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- =====================================================
-- STEP 2: CREATE user_profiles TABLE (Full Schema)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Basic Info
  full_name TEXT,
  headline TEXT,
  photo_url TEXT,
  phone TEXT,
  location TEXT,
  linkedin_url TEXT,
  portfolio_url TEXT,

  -- Resume Data
  resume_url TEXT,
  resume_file_name TEXT,
  resume_uploaded_at TIMESTAMPTZ,

  -- Parsed from Resume (JSONB)
  parsed_skills JSONB DEFAULT '[]',
  parsed_experience JSONB DEFAULT '[]',
  parsed_education JSONB DEFAULT '[]',
  parsed_certifications JSONB DEFAULT '[]',
  parsed_projects JSONB DEFAULT '[]',
  parsed_summary TEXT,

  -- GitHub Data
  github_username TEXT,
  github_access_token TEXT,
  github_connected_at TIMESTAMPTZ,
  github_data JSONB DEFAULT '{}',
  github_skills JSONB DEFAULT '{}',

  -- GitLab Data
  gitlab_username TEXT,
  gitlab_access_token TEXT,
  gitlab_connected_at TIMESTAMPTZ,
  gitlab_data JSONB DEFAULT '{}',

  -- Job Preferences
  target_roles TEXT[] DEFAULT '{}',
  target_locations TEXT[] DEFAULT '{}',
  work_type TEXT DEFAULT 'any',
  experience_level TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT DEFAULT 'USD',
  available_from DATE,
  notice_period TEXT,

  -- Career Goals
  career_goals TEXT,
  target_companies TEXT[] DEFAULT '{}',
  industries TEXT[] DEFAULT '{}',

  -- Scores
  skill_score INTEGER DEFAULT 0,
  market_fit_score INTEGER DEFAULT 0,
  profile_strength INTEGER DEFAULT 0,
  resume_score INTEGER DEFAULT 0,

  -- Skills Summary
  all_skills JSONB DEFAULT '[]',
  skill_gaps JSONB DEFAULT '[]',

  -- Status
  onboarding_complete BOOLEAN DEFAULT FALSE,
  onboarding_step INTEGER DEFAULT 0,
  profile_visibility TEXT DEFAULT 'private',

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_resume_parse TIMESTAMPTZ,
  last_github_sync TIMESTAMPTZ,
  last_skill_analysis TIMESTAMPTZ
);

-- =====================================================
-- STEP 3: CREATE user_roles TABLE (if not exists)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'super_admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- STEP 4: CREATE user_subscriptions TABLE (if not exists)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'master')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'cancelled', 'past_due')),
  lemon_squeezy_id TEXT,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- STEP 5: CREATE INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_github ON public.user_profiles(github_username);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON public.user_subscriptions(user_id);

-- =====================================================
-- STEP 6: ENABLE RLS ON ALL TABLES
-- =====================================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 7: DROP OLD POLICIES (clean slate)
-- =====================================================
-- user_profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can delete own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "profiles_select" ON public.user_profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.user_profiles;
DROP POLICY IF EXISTS "profiles_update" ON public.user_profiles;
DROP POLICY IF EXISTS "Super admins full access profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Service role full access" ON public.user_profiles;

-- user_roles
DROP POLICY IF EXISTS "Users can view own role" ON public.user_roles;
DROP POLICY IF EXISTS "Allow insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Super admins can update roles" ON public.user_roles;
DROP POLICY IF EXISTS "Super admins can delete roles" ON public.user_roles;
DROP POLICY IF EXISTS "roles_select" ON public.user_roles;
DROP POLICY IF EXISTS "roles_insert" ON public.user_roles;
DROP POLICY IF EXISTS "roles_update" ON public.user_roles;
DROP POLICY IF EXISTS "Enable read for authenticated" ON public.user_roles;
DROP POLICY IF EXISTS "Enable insert for authenticated" ON public.user_roles;
DROP POLICY IF EXISTS "Enable update for authenticated" ON public.user_roles;
DROP POLICY IF EXISTS "Enable delete for authenticated" ON public.user_roles;

-- user_subscriptions
DROP POLICY IF EXISTS "subscriptions_select" ON public.user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_insert" ON public.user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_update" ON public.user_subscriptions;
DROP POLICY IF EXISTS "users_read_own_subscription" ON public.user_subscriptions;
DROP POLICY IF EXISTS "users_insert_own_subscription" ON public.user_subscriptions;
DROP POLICY IF EXISTS "users_update_own_subscription" ON public.user_subscriptions;

-- =====================================================
-- STEP 8: CREATE RLS POLICIES FOR user_profiles
-- =====================================================
-- Anyone can view their own profile
CREATE POLICY "Users can view own profile" ON public.user_profiles
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own profile
CREATE POLICY "Users can insert own profile" ON public.user_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON public.user_profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own profile
CREATE POLICY "Users can delete own profile" ON public.user_profiles
  FOR DELETE USING (auth.uid() = user_id);

-- Service role bypass (for trigger function)
CREATE POLICY "Service role full access" ON public.user_profiles
  FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- =====================================================
-- STEP 9: CREATE RLS POLICIES FOR user_roles
-- =====================================================
-- Users can view their own role
CREATE POLICY "Users can view own role" ON public.user_roles
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'super_admin'
    )
  );

-- Allow insert for own role
CREATE POLICY "Allow insert roles" ON public.user_roles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Super admins can update roles
CREATE POLICY "Super admins can update roles" ON public.user_roles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'super_admin'
    )
  );

-- Super admins can delete roles
CREATE POLICY "Super admins can delete roles" ON public.user_roles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'super_admin'
    )
  );

-- =====================================================
-- STEP 10: CREATE RLS POLICIES FOR user_subscriptions
-- =====================================================
CREATE POLICY "Users can view own subscription" ON public.user_subscriptions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own subscription" ON public.user_subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own subscription" ON public.user_subscriptions
  FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- STEP 11: CREATE/UPDATE handle_new_user() FUNCTION
-- This runs on every signup/OAuth
-- SECURITY DEFINER = runs with creator's permissions (bypasses RLS)
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_full_name TEXT;
  user_role TEXT;
BEGIN
  -- Get full name from metadata (Google OAuth or manual signup)
  user_full_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(NEW.email, '@', 1)
  );

  -- Determine role (super admin for specific email)
  user_role := CASE
    WHEN NEW.email = 'bazedmmii@gmail.com' THEN 'super_admin'
    ELSE 'user'
  END;

  -- 1. Create user profile
  INSERT INTO public.user_profiles (
    user_id,
    full_name,
    photo_url,
    onboarding_complete,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    user_full_name,
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
    FALSE,
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    full_name = COALESCE(EXCLUDED.full_name, user_profiles.full_name),
    photo_url = COALESCE(EXCLUDED.photo_url, user_profiles.photo_url),
    updated_at = NOW();

  -- 2. Create user role
  INSERT INTO public.user_roles (user_id, email, role, created_at)
  VALUES (NEW.id, NEW.email, user_role, NOW())
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();

  -- 3. Create default subscription
  INSERT INTO public.user_subscriptions (user_id, plan, status, created_at)
  VALUES (NEW.id, 'free', 'active', NOW())
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- =====================================================
-- STEP 12: CREATE TRIGGER on auth.users
-- =====================================================
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- STEP 13: BACKFILL - Create records for EXISTING users
-- =====================================================
-- Create profiles for existing users
INSERT INTO public.user_profiles (user_id, full_name, photo_url, onboarding_complete, created_at, updated_at)
SELECT
  id,
  COALESCE(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', split_part(email, '@', 1)),
  COALESCE(raw_user_meta_data->>'avatar_url', raw_user_meta_data->>'picture'),
  TRUE, -- existing users are considered onboarded
  created_at,
  NOW()
FROM auth.users
ON CONFLICT (user_id) DO UPDATE SET
  updated_at = NOW();

-- Create roles for existing users
INSERT INTO public.user_roles (user_id, email, role, created_at)
SELECT
  id,
  email,
  CASE WHEN email = 'bazedmmii@gmail.com' THEN 'super_admin' ELSE 'user' END,
  created_at
FROM auth.users
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  updated_at = NOW();

-- Create subscriptions for existing users
INSERT INTO public.user_subscriptions (user_id, plan, status, created_at)
SELECT id, 'free', 'active', created_at
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- STEP 14: CREATE ADDITIONAL TABLES (if needed by app)
-- =====================================================
-- user_skills table
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category TEXT,
  self_rating INTEGER,
  ai_rating INTEGER,
  verified_rating INTEGER,
  from_resume BOOLEAN DEFAULT FALSE,
  from_github BOOLEAN DEFAULT FALSE,
  from_user BOOLEAN DEFAULT FALSE,
  github_repos_count INTEGER,
  github_commits_count INTEGER,
  github_lines_of_code INTEGER,
  years_of_experience NUMERIC(3,1),
  last_used_date DATE,
  market_demand INTEGER,
  avg_salary_impact INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, skill_name)
);

-- ai_recommendations table
CREATE TABLE IF NOT EXISTS public.ai_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  category TEXT,
  priority INTEGER DEFAULT 5,
  title TEXT NOT NULL,
  description TEXT,
  reason TEXT,
  action_type TEXT,
  action_url TEXT,
  action_data JSONB,
  status TEXT DEFAULT 'pending',
  completed_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- learning_progress table
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  resource_type TEXT,
  resource_name TEXT,
  resource_url TEXT,
  platform TEXT,
  status TEXT DEFAULT 'not_started',
  progress_percent INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  rating INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on additional tables
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;

-- Drop and create policies for user_skills
DROP POLICY IF EXISTS "Users can view own skills" ON public.user_skills;
DROP POLICY IF EXISTS "Users can manage own skills" ON public.user_skills;
CREATE POLICY "Users can view own skills" ON public.user_skills
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own skills" ON public.user_skills
  FOR ALL USING (auth.uid() = user_id);

-- Drop and create policies for ai_recommendations
DROP POLICY IF EXISTS "Users can view own recommendations" ON public.ai_recommendations;
DROP POLICY IF EXISTS "Users can manage own recommendations" ON public.ai_recommendations;
CREATE POLICY "Users can view own recommendations" ON public.ai_recommendations
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own recommendations" ON public.ai_recommendations
  FOR ALL USING (auth.uid() = user_id);

-- Drop and create policies for learning_progress
DROP POLICY IF EXISTS "Users can view own learning" ON public.learning_progress;
DROP POLICY IF EXISTS "Users can manage own learning" ON public.learning_progress;
CREATE POLICY "Users can view own learning" ON public.learning_progress
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own learning" ON public.learning_progress
  FOR ALL USING (auth.uid() = user_id);

-- Indexes for additional tables
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_name ON public.user_skills(skill_name);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_user_id ON public.ai_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_status ON public.ai_recommendations(status);
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_id ON public.learning_progress(user_id);

-- =====================================================
-- STEP 15: VERIFY SETUP
-- =====================================================
SELECT 'Tables created:' AS status;
SELECT tablename,
  CASE WHEN rowsecurity THEN 'RLS ENABLED' ELSE 'NO RLS' END AS rls_status
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('user_profiles', 'user_roles', 'user_subscriptions', 'user_skills', 'ai_recommendations', 'learning_progress')
ORDER BY tablename;

SELECT 'Trigger status:' AS status;
SELECT tgname AS trigger_name, tgrelid::regclass AS table_name
FROM pg_trigger
WHERE tgname = 'on_auth_user_created';

SELECT 'Users with profiles:' AS status;
SELECT COUNT(*) AS total_users FROM auth.users;
SELECT COUNT(*) AS users_with_profiles FROM public.user_profiles;
SELECT COUNT(*) AS users_with_roles FROM public.user_roles;
SELECT COUNT(*) AS users_with_subscriptions FROM public.user_subscriptions;

-- =====================================================
-- DONE! Auth should now work for signup & Google OAuth
-- =====================================================
