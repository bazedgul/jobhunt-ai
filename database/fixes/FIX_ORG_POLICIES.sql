-- =====================================================
-- FIX: Organization RLS Policies (infinite recursion fix)
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Drop all existing organization policies
DROP POLICY IF EXISTS "org_select" ON organizations;
DROP POLICY IF EXISTS "org_insert" ON organizations;
DROP POLICY IF EXISTS "org_update" ON organizations;
DROP POLICY IF EXISTS "org_delete" ON organizations;

DROP POLICY IF EXISTS "org_members_select" ON organization_members;
DROP POLICY IF EXISTS "org_members_insert" ON organization_members;
DROP POLICY IF EXISTS "org_members_update" ON organization_members;
DROP POLICY IF EXISTS "org_members_delete" ON organization_members;

DROP POLICY IF EXISTS "org_invites_select" ON organization_invites;
DROP POLICY IF EXISTS "org_invites_insert" ON organization_invites;
DROP POLICY IF EXISTS "org_invites_update" ON organization_invites;
DROP POLICY IF EXISTS "org_invites_delete" ON organization_invites;
DROP POLICY IF EXISTS "org_invites_all" ON organization_invites;

DROP POLICY IF EXISTS "org_jobs_all" ON organization_jobs;
DROP POLICY IF EXISTS "org_jobs_select" ON organization_jobs;
DROP POLICY IF EXISTS "org_jobs_insert" ON organization_jobs;
DROP POLICY IF EXISTS "org_jobs_update" ON organization_jobs;
DROP POLICY IF EXISTS "org_jobs_delete" ON organization_jobs;

DROP POLICY IF EXISTS "org_activity_all" ON organization_activity;
DROP POLICY IF EXISTS "org_activity_select" ON organization_activity;
DROP POLICY IF EXISTS "org_activity_insert" ON organization_activity;

-- Step 2: Drop and recreate helper function
DROP FUNCTION IF EXISTS get_user_org_ids(UUID);

CREATE OR REPLACE FUNCTION get_user_org_ids(p_user_id UUID)
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT organization_id FROM organization_members WHERE user_id = p_user_id;
$$;

-- Step 3: Create SIMPLE policies for organizations (no recursion)
CREATE POLICY "organizations_select" ON organizations FOR SELECT USING (
  owner_id = auth.uid() OR id IN (SELECT get_user_org_ids(auth.uid()))
);

CREATE POLICY "organizations_insert" ON organizations FOR INSERT
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "organizations_update" ON organizations FOR UPDATE
USING (owner_id = auth.uid());

CREATE POLICY "organizations_delete" ON organizations FOR DELETE
USING (owner_id = auth.uid());

-- Step 4: Create SIMPLE policies for organization_members (NO self-reference!)
CREATE POLICY "members_select" ON organization_members FOR SELECT USING (
  user_id = auth.uid() OR organization_id IN (SELECT get_user_org_ids(auth.uid()))
);

CREATE POLICY "members_insert" ON organization_members FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "members_update" ON organization_members FOR UPDATE
USING (user_id = auth.uid());

CREATE POLICY "members_delete" ON organization_members FOR DELETE
USING (user_id = auth.uid());

-- Step 5: Create SIMPLE policies for organization_invites
CREATE POLICY "invites_select" ON organization_invites FOR SELECT USING (
  email = (SELECT email FROM auth.users WHERE id = auth.uid())
  OR organization_id IN (SELECT get_user_org_ids(auth.uid()))
);

CREATE POLICY "invites_insert" ON organization_invites FOR INSERT
WITH CHECK (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "invites_update" ON organization_invites FOR UPDATE
USING (
  email = (SELECT email FROM auth.users WHERE id = auth.uid())
  OR organization_id IN (SELECT get_user_org_ids(auth.uid()))
);

CREATE POLICY "invites_delete" ON organization_invites FOR DELETE
USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

-- Step 6: Create SIMPLE policies for organization_jobs
CREATE POLICY "org_jobs_select" ON organization_jobs FOR SELECT
USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_jobs_insert" ON organization_jobs FOR INSERT
WITH CHECK (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_jobs_update" ON organization_jobs FOR UPDATE
USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_jobs_delete" ON organization_jobs FOR DELETE
USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

-- Step 7: Create SIMPLE policies for organization_activity
CREATE POLICY "org_activity_select" ON organization_activity FOR SELECT
USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_activity_insert" ON organization_activity FOR INSERT
WITH CHECK (organization_id IN (SELECT get_user_org_ids(auth.uid())));

-- Step 8: Verify
SELECT 'Organization policies fixed!' AS status;

SELECT tablename, policyname
FROM pg_policies
WHERE tablename LIKE 'organization%'
ORDER BY tablename, policyname;
