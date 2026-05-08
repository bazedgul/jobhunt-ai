-- =====================================================
-- FIX: Organization Invites RLS Policy
-- The current policy fails because auth.users query doesn't work well
-- =====================================================

-- Create a helper function to get current user's email
CREATE OR REPLACE FUNCTION get_my_email()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT email FROM auth.users WHERE id = auth.uid();
$$;

-- Drop existing invite policies
DROP POLICY IF EXISTS "org_invites_select" ON organization_invites;
DROP POLICY IF EXISTS "org_invites_insert" ON organization_invites;
DROP POLICY IF EXISTS "org_invites_update" ON organization_invites;
DROP POLICY IF EXISTS "org_invites_delete" ON organization_invites;

-- SELECT: User can see invites sent to their email OR invites for orgs they're in
CREATE POLICY "org_invites_select" ON organization_invites
FOR SELECT USING (
  LOWER(email) = LOWER(get_my_email())
  OR organization_id IN (SELECT get_user_org_ids(auth.uid()))
);

-- INSERT: Only org admins can create invites
CREATE POLICY "org_invites_insert" ON organization_invites
FOR INSERT WITH CHECK (
  is_org_admin(auth.uid(), organization_id)
);

-- UPDATE: User can update invites sent to them (accept/decline) OR org admins can update
CREATE POLICY "org_invites_update" ON organization_invites
FOR UPDATE USING (
  LOWER(email) = LOWER(get_my_email())
  OR is_org_admin(auth.uid(), organization_id)
);

-- DELETE: Only org admins can delete invites
CREATE POLICY "org_invites_delete" ON organization_invites
FOR DELETE USING (
  is_org_admin(auth.uid(), organization_id)
);

-- =====================================================
-- FIX: Organization Members RLS Policy for deletion
-- =====================================================

-- Drop existing member policies
DROP POLICY IF EXISTS "org_members_select" ON organization_members;
DROP POLICY IF EXISTS "org_members_insert" ON organization_members;
DROP POLICY IF EXISTS "org_members_update" ON organization_members;
DROP POLICY IF EXISTS "org_members_delete" ON organization_members;

-- SELECT: User can see their own membership OR all members of orgs they're in
CREATE POLICY "org_members_select" ON organization_members
FOR SELECT USING (
  user_id = auth.uid()
  OR organization_id IN (SELECT get_user_org_ids(auth.uid()))
);

-- INSERT: User can add themselves (accepting invite) OR admins can add
CREATE POLICY "org_members_insert" ON organization_members
FOR INSERT WITH CHECK (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM organizations WHERE id = organization_id AND owner_id = auth.uid())
  OR is_org_admin(auth.uid(), organization_id)
);

-- UPDATE: Only admins can update member roles
CREATE POLICY "org_members_update" ON organization_members
FOR UPDATE USING (
  is_org_admin(auth.uid(), organization_id)
);

-- DELETE: User can remove themselves OR admins can remove others
CREATE POLICY "org_members_delete" ON organization_members
FOR DELETE USING (
  user_id = auth.uid()
  OR is_org_admin(auth.uid(), organization_id)
);

-- =====================================================
-- FIX: Organizations RLS Policy - Allow invited users to see org info
-- =====================================================

-- Drop existing organization policies
DROP POLICY IF EXISTS "org_select" ON organizations;
DROP POLICY IF EXISTS "org_insert" ON organizations;
DROP POLICY IF EXISTS "org_update" ON organizations;
DROP POLICY IF EXISTS "org_delete" ON organizations;

-- SELECT: User can see orgs they own, are member of, OR have pending invites to
CREATE POLICY "org_select" ON organizations
FOR SELECT USING (
  owner_id = auth.uid()
  OR id IN (SELECT get_user_org_ids(auth.uid()))
  OR id IN (
    SELECT organization_id FROM organization_invites
    WHERE LOWER(email) = LOWER(get_my_email())
    AND status = 'pending'
  )
);

-- INSERT: Authenticated users can create orgs (they become owner)
CREATE POLICY "org_insert" ON organizations
FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL AND auth.uid() = owner_id
);

-- UPDATE: Only owner or admin can update
CREATE POLICY "org_update" ON organizations
FOR UPDATE USING (
  owner_id = auth.uid() OR is_org_admin(auth.uid(), id)
);

-- DELETE: Only owner can delete
CREATE POLICY "org_delete" ON organizations
FOR DELETE USING (
  owner_id = auth.uid()
);

-- =====================================================
-- Verify all policies
-- =====================================================
SELECT tablename, policyname, cmd
FROM pg_policies
WHERE tablename IN ('organization_invites', 'organization_members', 'organizations')
ORDER BY tablename, policyname;
