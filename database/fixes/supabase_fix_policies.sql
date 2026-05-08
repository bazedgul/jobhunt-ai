-- STEP 1: Drop all problematic policies first
DROP POLICY IF EXISTS "org_members_select" ON organization_members;
DROP POLICY IF EXISTS "org_members_insert" ON organization_members;
DROP POLICY IF EXISTS "org_members_update" ON organization_members;
DROP POLICY IF EXISTS "org_members_delete" ON organization_members;
DROP POLICY IF EXISTS "Members can view their organizations" ON organization_members;
DROP POLICY IF EXISTS "Admins can manage members" ON organization_members;
DROP POLICY IF EXISTS "Users can view members of their orgs" ON organization_members;
DROP POLICY IF EXISTS "Admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update members" ON organization_members;
DROP POLICY IF EXISTS "Admins can remove members" ON organization_members;

DROP POLICY IF EXISTS "org_select" ON organizations;
DROP POLICY IF EXISTS "org_insert" ON organizations;
DROP POLICY IF EXISTS "org_update" ON organizations;
DROP POLICY IF EXISTS "org_delete" ON organizations;
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
DROP POLICY IF EXISTS "Users can create organizations" ON organizations;
DROP POLICY IF EXISTS "Owners can update their organizations" ON organizations;
DROP POLICY IF EXISTS "Owners can delete their organizations" ON organizations;

DROP POLICY IF EXISTS "jobs_select" ON organization_shared_jobs;
DROP POLICY IF EXISTS "jobs_insert" ON organization_shared_jobs;
DROP POLICY IF EXISTS "jobs_delete" ON organization_shared_jobs;

DROP POLICY IF EXISTS "activity_select" ON organization_activity;
DROP POLICY IF EXISTS "activity_insert" ON organization_activity;

DROP POLICY IF EXISTS "invites_select" ON organization_invites;
DROP POLICY IF EXISTS "invites_insert" ON organization_invites;
DROP POLICY IF EXISTS "invites_update" ON organization_invites;
DROP POLICY IF EXISTS "invites_delete" ON organization_invites;

-- STEP 2: Create helper function (SECURITY DEFINER to bypass RLS)
CREATE OR REPLACE FUNCTION get_user_org_ids(p_user_id UUID)
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT organization_id FROM organization_members WHERE user_id = p_user_id;
$$;

CREATE OR REPLACE FUNCTION is_org_member(p_user_id UUID, p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS(SELECT 1 FROM organization_members WHERE user_id = p_user_id AND organization_id = p_org_id);
$$;

CREATE OR REPLACE FUNCTION is_org_admin(p_user_id UUID, p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS(SELECT 1 FROM organization_members WHERE user_id = p_user_id AND organization_id = p_org_id AND role IN ('owner', 'admin'));
$$;

-- STEP 3: Simple policies for organizations
CREATE POLICY "org_select" ON organizations FOR SELECT
  USING (id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_insert" ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "org_update" ON organizations FOR UPDATE
  USING (is_org_admin(auth.uid(), id));

CREATE POLICY "org_delete" ON organizations FOR DELETE
  USING (owner_id = auth.uid());

-- STEP 4: Simple policies for organization_members
CREATE POLICY "org_members_select" ON organization_members FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "org_members_insert" ON organization_members FOR INSERT
  WITH CHECK (is_org_admin(auth.uid(), organization_id) OR user_id = auth.uid());

CREATE POLICY "org_members_update" ON organization_members FOR UPDATE
  USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "org_members_delete" ON organization_members FOR DELETE
  USING (is_org_admin(auth.uid(), organization_id) OR user_id = auth.uid());

-- STEP 5: Policies for shared jobs
CREATE POLICY "jobs_select" ON organization_shared_jobs FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "jobs_insert" ON organization_shared_jobs FOR INSERT
  WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "jobs_delete" ON organization_shared_jobs FOR DELETE
  USING (shared_by = auth.uid() OR is_org_admin(auth.uid(), organization_id));

-- STEP 6: Policies for activity
CREATE POLICY "activity_select" ON organization_activity FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "activity_insert" ON organization_activity FOR INSERT
  WITH CHECK (is_org_member(auth.uid(), organization_id));

-- STEP 7: Policies for invites
CREATE POLICY "invites_select" ON organization_invites FOR SELECT
  USING (is_org_admin(auth.uid(), organization_id) OR email = (SELECT email FROM auth.users WHERE id = auth.uid()));

CREATE POLICY "invites_insert" ON organization_invites FOR INSERT
  WITH CHECK (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "invites_update" ON organization_invites FOR UPDATE
  USING (is_org_admin(auth.uid(), organization_id) OR email = (SELECT email FROM auth.users WHERE id = auth.uid()));

CREATE POLICY "invites_delete" ON organization_invites FOR DELETE
  USING (is_org_admin(auth.uid(), organization_id));
