-- =====================================================
-- FIX 1: Add missing column to user_profiles
-- =====================================================
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS onboarding_complete BOOLEAN DEFAULT false;

-- =====================================================
-- FIX 2: Fix organization insert policy
-- The owner should be able to create org AND add themselves as member
-- =====================================================

-- Drop existing policies
DROP POLICY IF EXISTS "org_insert" ON organizations;
DROP POLICY IF EXISTS "org_members_insert" ON organization_members;

-- Allow any authenticated user to create organization
CREATE POLICY "org_insert" ON organizations FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

-- Allow users to add themselves OR admins to add others
CREATE POLICY "org_members_insert" ON organization_members FOR INSERT
  WITH CHECK (
    user_id = auth.uid() OR
    is_org_admin(auth.uid(), organization_id)
  );

-- =====================================================
-- FIX 3: Create function to add owner as member after org creation
-- =====================================================
CREATE OR REPLACE FUNCTION add_owner_as_member()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO organization_members (organization_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (organization_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS on_org_created ON organizations;
CREATE TRIGGER on_org_created
  AFTER INSERT ON organizations
  FOR EACH ROW EXECUTE FUNCTION add_owner_as_member();

-- =====================================================
-- FIX 4: Update existing users' profiles
-- =====================================================
INSERT INTO user_profiles (user_id, email, full_name, onboarding_complete)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1)), true
FROM auth.users
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  onboarding_complete = true,
  updated_at = NOW();

-- =====================================================
-- DONE
-- =====================================================
