-- =====================================================
-- FIX ALL FOREIGN KEYS TO auth.users
-- =====================================================

-- =====================================================
-- STEP 1: Drop ALL foreign key constraints that reference "users"
-- =====================================================

-- user_profiles
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_user_id_fkey;

-- user_subscriptions
ALTER TABLE user_subscriptions DROP CONSTRAINT IF EXISTS user_subscriptions_user_id_fkey;

-- user_roles
ALTER TABLE user_roles DROP CONSTRAINT IF EXISTS user_roles_user_id_fkey;

-- =====================================================
-- STEP 2: Add correct foreign keys to auth.users
-- =====================================================

ALTER TABLE user_profiles
  ADD CONSTRAINT user_profiles_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE user_subscriptions
  ADD CONSTRAINT user_subscriptions_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE user_roles
  ADD CONSTRAINT user_roles_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- =====================================================
-- STEP 3: Fix organization policies (403 error)
-- =====================================================

DROP POLICY IF EXISTS "org_insert" ON organizations;
DROP POLICY IF EXISTS "org_select" ON organizations;

-- Allow any authenticated user to create (owner_id = their id)
CREATE POLICY "org_insert" ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = owner_id);

-- Allow members to view (using function to avoid recursion)
CREATE POLICY "org_select" ON organizations FOR SELECT
  USING (
    owner_id = auth.uid() OR
    id IN (SELECT get_user_org_ids(auth.uid()))
  );

-- =====================================================
-- STEP 4: Fix org_members_insert policy
-- =====================================================

DROP POLICY IF EXISTS "org_members_insert" ON organization_members;

-- Allow owner to add themselves when creating org
CREATE POLICY "org_members_insert" ON organization_members FOR INSERT
  WITH CHECK (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM organizations
      WHERE id = organization_id AND owner_id = auth.uid()
    ) OR
    is_org_admin(auth.uid(), organization_id)
  );

-- =====================================================
-- STEP 5: Create missing records for current user
-- =====================================================

-- Insert profiles for all existing auth users
INSERT INTO user_profiles (user_id, email, full_name, onboarding_complete)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1)), true
FROM auth.users
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  updated_at = NOW();

-- Insert subscriptions for all existing auth users
INSERT INTO user_subscriptions (user_id, email, plan, status)
SELECT id, email, 'free', 'active'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- Insert roles for all existing auth users
INSERT INTO user_roles (user_id, email, role)
SELECT id, email, 'user'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- DONE!
-- =====================================================
