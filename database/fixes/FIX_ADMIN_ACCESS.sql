-- =====================================================
-- FIX: Admin Access - Super admin can see all users
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Create helper function to check if user is super_admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid() AND role = 'super_admin'
  );
$$;

-- Step 2: Fix user_roles policies (admin can see all)
DROP POLICY IF EXISTS "user_roles_select" ON user_roles;
DROP POLICY IF EXISTS "user_roles_insert" ON user_roles;
DROP POLICY IF EXISTS "user_roles_update" ON user_roles;
DROP POLICY IF EXISTS "user_roles_delete" ON user_roles;
DROP POLICY IF EXISTS "roles_select" ON user_roles;
DROP POLICY IF EXISTS "roles_insert" ON user_roles;
DROP POLICY IF EXISTS "roles_update" ON user_roles;

-- Users can see own role, super_admin can see all
CREATE POLICY "roles_select" ON user_roles FOR SELECT USING (
  auth.uid() = user_id OR is_super_admin()
);

-- Anyone can insert their own role (for signup trigger)
CREATE POLICY "roles_insert" ON user_roles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Super admin can update any role
CREATE POLICY "roles_update" ON user_roles FOR UPDATE USING (
  is_super_admin()
);

-- Super admin can delete roles
CREATE POLICY "roles_delete" ON user_roles FOR DELETE USING (
  is_super_admin()
);

-- Step 3: Fix user_profiles policies (admin can see all)
DROP POLICY IF EXISTS "user_profiles_select" ON user_profiles;
DROP POLICY IF EXISTS "user_profiles_insert" ON user_profiles;
DROP POLICY IF EXISTS "user_profiles_update" ON user_profiles;
DROP POLICY IF EXISTS "user_profiles_delete" ON user_profiles;
DROP POLICY IF EXISTS "profiles_select" ON user_profiles;
DROP POLICY IF EXISTS "profiles_insert" ON user_profiles;
DROP POLICY IF EXISTS "profiles_update" ON user_profiles;

-- Users can see own profile, super_admin can see all
CREATE POLICY "profiles_select" ON user_profiles FOR SELECT USING (
  auth.uid() = user_id OR is_super_admin()
);

-- Anyone can insert their own profile
CREATE POLICY "profiles_insert" ON user_profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update own profile, super_admin can update all
CREATE POLICY "profiles_update" ON user_profiles FOR UPDATE USING (
  auth.uid() = user_id OR is_super_admin()
);

-- Step 4: Fix user_subscriptions policies (admin can see all)
DROP POLICY IF EXISTS "subscriptions_select" ON user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_insert" ON user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_update" ON user_subscriptions;

-- Users can see own subscription, super_admin can see all
CREATE POLICY "subscriptions_select" ON user_subscriptions FOR SELECT USING (
  auth.uid() = user_id OR is_super_admin()
);

-- Anyone can insert their own subscription
CREATE POLICY "subscriptions_insert" ON user_subscriptions FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update own subscription, super_admin can update all
CREATE POLICY "subscriptions_update" ON user_subscriptions FOR UPDATE USING (
  auth.uid() = user_id OR is_super_admin()
);

-- Step 5: Fix jobs policies (admin can see all)
DROP POLICY IF EXISTS "jobs_select" ON jobs;
DROP POLICY IF EXISTS "jobs_insert" ON jobs;
DROP POLICY IF EXISTS "jobs_update" ON jobs;
DROP POLICY IF EXISTS "jobs_delete" ON jobs;

-- Users can see own jobs, super_admin can see all
CREATE POLICY "jobs_select" ON jobs FOR SELECT USING (
  auth.uid() = user_id OR is_super_admin()
);

CREATE POLICY "jobs_insert" ON jobs FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "jobs_update" ON jobs FOR UPDATE USING (
  auth.uid() = user_id OR is_super_admin()
);

CREATE POLICY "jobs_delete" ON jobs FOR DELETE USING (
  auth.uid() = user_id OR is_super_admin()
);

-- Step 6: Fix activity_logs policies (admin can see all)
DROP POLICY IF EXISTS "activity_logs_select" ON activity_logs;
DROP POLICY IF EXISTS "activity_logs_insert" ON activity_logs;

CREATE POLICY "activity_logs_select" ON activity_logs FOR SELECT USING (
  auth.uid() = user_id OR is_super_admin()
);

CREATE POLICY "activity_logs_insert" ON activity_logs FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Step 7: Verify super_admin exists
SELECT 'Checking super_admin...' AS status;
SELECT user_id, email, role FROM user_roles WHERE role = 'super_admin';

-- Step 8: Count all users
SELECT 'User counts:' AS status;
SELECT
  (SELECT COUNT(*) FROM user_roles) AS total_roles,
  (SELECT COUNT(*) FROM user_profiles) AS total_profiles,
  (SELECT COUNT(*) FROM user_subscriptions) AS total_subscriptions;

SELECT 'Admin access fixed!' AS status;
