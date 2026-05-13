-- JobHunt AI - FIXED SQL Setup
-- Run this in Supabase SQL Editor

-- ============================================
-- STEP 1: Drop existing policies (clean start)
-- ============================================
DROP POLICY IF EXISTS "Users can read own role" ON public.user_roles;
DROP POLICY IF EXISTS "Super admins full access" ON public.user_roles;
DROP POLICY IF EXISTS "Allow role creation" ON public.user_roles;
DROP POLICY IF EXISTS "Enable read for all" ON public.user_roles;
DROP POLICY IF EXISTS "Enable all for authenticated" ON public.user_roles;

-- ============================================
-- STEP 2: Create user_roles table if not exists
-- ============================================
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'super_admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT user_roles_user_id_key UNIQUE (user_id),
  CONSTRAINT user_roles_email_key UNIQUE (email)
);

-- ============================================
-- STEP 3: SIMPLE RLS - Allow all for authenticated users
-- (Super admin check done in app code)
-- ============================================
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Simple policy: Authenticated users can read all roles
CREATE POLICY "Enable read for authenticated" ON public.user_roles
  FOR SELECT TO authenticated USING (true);

-- Authenticated users can insert
CREATE POLICY "Enable insert for authenticated" ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (true);

-- Authenticated users can update
CREATE POLICY "Enable update for authenticated" ON public.user_roles
  FOR UPDATE TO authenticated USING (true);

-- Authenticated users can delete
CREATE POLICY "Enable delete for authenticated" ON public.user_roles
  FOR DELETE TO authenticated USING (true);

-- ============================================
-- STEP 4: Jobs table setup
-- ============================================
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON public.jobs(user_id);

-- Jobs RLS
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users see own jobs" ON public.jobs;
DROP POLICY IF EXISTS "Users insert own jobs" ON public.jobs;
DROP POLICY IF EXISTS "Users update own jobs" ON public.jobs;
DROP POLICY IF EXISTS "Users delete own jobs" ON public.jobs;

-- Users see their own jobs (or all if super admin - checked by email)
CREATE POLICY "Users see own jobs" ON public.jobs
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR
    (SELECT email FROM auth.users WHERE id = auth.uid()) = 'bazedmmii@gmail.com'
  );

CREATE POLICY "Users insert own jobs" ON public.jobs
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users update own jobs" ON public.jobs
  FOR UPDATE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users delete own jobs" ON public.jobs
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ============================================
-- STEP 5: Auto-create role trigger
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    CASE WHEN NEW.email = 'bazedmmii@gmail.com' THEN 'super_admin' ELSE 'user' END
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- STEP 6: Add your existing users to user_roles
-- ============================================
INSERT INTO public.user_roles (user_id, email, role)
SELECT id, email,
  CASE WHEN email = 'bazedmmii@gmail.com' THEN 'super_admin' ELSE 'user' END
FROM auth.users
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  role = CASE WHEN EXCLUDED.email = 'bazedmmii@gmail.com' THEN 'super_admin' ELSE user_roles.role END;

-- ============================================
-- DONE! Check your users:
-- ============================================
SELECT * FROM public.user_roles;
