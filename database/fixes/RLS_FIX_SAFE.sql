-- =====================================================
-- RLS FIX - SAFE VERSION (skips problematic tables)
-- =====================================================

-- =====================================================
-- STEP 1: ENABLE RLS ON CORE TABLES
-- =====================================================
ALTER TABLE IF EXISTS public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_roles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_skills') THEN
    ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'contacts') THEN
    ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations') THEN
    ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organization_members') THEN
    ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organization_invites') THEN
    ALTER TABLE public.organization_invites ENABLE ROW LEVEL SECURITY;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organization_jobs') THEN
    ALTER TABLE public.organization_jobs ENABLE ROW LEVEL SECURITY;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organization_activity') THEN
    ALTER TABLE public.organization_activity ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- =====================================================
-- STEP 2: CREATE HELPER FUNCTIONS (if not exist)
-- =====================================================
CREATE OR REPLACE FUNCTION get_user_org_ids(uid UUID)
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT organization_id FROM organization_members WHERE user_id = uid;
$$;

CREATE OR REPLACE FUNCTION is_org_admin(uid UUID, org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM organization_members
    WHERE user_id = uid AND organization_id = org_id AND role IN ('owner', 'admin')
  );
$$;

-- =====================================================
-- STEP 3: JOBS POLICIES
-- =====================================================
DROP POLICY IF EXISTS "jobs_select" ON jobs;
DROP POLICY IF EXISTS "jobs_insert" ON jobs;
DROP POLICY IF EXISTS "jobs_update" ON jobs;
DROP POLICY IF EXISTS "jobs_delete" ON jobs;

CREATE POLICY "jobs_select" ON jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "jobs_insert" ON jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "jobs_update" ON jobs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "jobs_delete" ON jobs FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- STEP 4: USER_PROFILES POLICIES
-- =====================================================
DROP POLICY IF EXISTS "profiles_select" ON user_profiles;
DROP POLICY IF EXISTS "profiles_insert" ON user_profiles;
DROP POLICY IF EXISTS "profiles_update" ON user_profiles;

CREATE POLICY "profiles_select" ON user_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "profiles_insert" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profiles_update" ON user_profiles FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- STEP 5: USER_SUBSCRIPTIONS POLICIES
-- =====================================================
DROP POLICY IF EXISTS "subscriptions_select" ON user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_insert" ON user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_update" ON user_subscriptions;

CREATE POLICY "subscriptions_select" ON user_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "subscriptions_insert" ON user_subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "subscriptions_update" ON user_subscriptions FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- STEP 6: USER_ROLES POLICIES
-- =====================================================
DROP POLICY IF EXISTS "roles_select" ON user_roles;
DROP POLICY IF EXISTS "roles_insert" ON user_roles;
DROP POLICY IF EXISTS "roles_update" ON user_roles;

CREATE POLICY "roles_select" ON user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "roles_insert" ON user_roles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "roles_update" ON user_roles FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- STEP 7: USER_SKILLS POLICIES
-- =====================================================
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_skills') THEN
    DROP POLICY IF EXISTS "skills_select" ON user_skills;
    DROP POLICY IF EXISTS "skills_insert" ON user_skills;
    DROP POLICY IF EXISTS "skills_update" ON user_skills;
    DROP POLICY IF EXISTS "skills_delete" ON user_skills;
    CREATE POLICY "skills_select" ON user_skills FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "skills_insert" ON user_skills FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "skills_update" ON user_skills FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "skills_delete" ON user_skills FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- =====================================================
-- STEP 8: CONTACTS POLICIES
-- =====================================================
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'contacts') THEN
    DROP POLICY IF EXISTS "contacts_select" ON contacts;
    DROP POLICY IF EXISTS "contacts_insert" ON contacts;
    DROP POLICY IF EXISTS "contacts_update" ON contacts;
    DROP POLICY IF EXISTS "contacts_delete" ON contacts;
    CREATE POLICY "contacts_select" ON contacts FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "contacts_insert" ON contacts FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "contacts_update" ON contacts FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "contacts_delete" ON contacts FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- =====================================================
-- STEP 9: ORGANIZATIONS POLICIES
-- =====================================================
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations') THEN
    DROP POLICY IF EXISTS "org_select" ON organizations;
    DROP POLICY IF EXISTS "org_insert" ON organizations;
    DROP POLICY IF EXISTS "org_update" ON organizations;
    DROP POLICY IF EXISTS "org_delete" ON organizations;
    CREATE POLICY "org_select" ON organizations FOR SELECT USING (owner_id = auth.uid() OR id IN (SELECT get_user_org_ids(auth.uid())));
    CREATE POLICY "org_insert" ON organizations FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = owner_id);
    CREATE POLICY "org_update" ON organizations FOR UPDATE USING (owner_id = auth.uid() OR is_org_admin(auth.uid(), id));
    CREATE POLICY "org_delete" ON organizations FOR DELETE USING (owner_id = auth.uid());
  END IF;
END $$;

-- =====================================================
-- STEP 10: ORGANIZATION_MEMBERS POLICIES
-- =====================================================
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organization_members') THEN
    DROP POLICY IF EXISTS "org_members_select" ON organization_members;
    DROP POLICY IF EXISTS "org_members_insert" ON organization_members;
    DROP POLICY IF EXISTS "org_members_update" ON organization_members;
    DROP POLICY IF EXISTS "org_members_delete" ON organization_members;
    CREATE POLICY "org_members_select" ON organization_members FOR SELECT USING (user_id = auth.uid() OR organization_id IN (SELECT get_user_org_ids(auth.uid())));
    CREATE POLICY "org_members_insert" ON organization_members FOR INSERT WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM organizations WHERE id = organization_id AND owner_id = auth.uid()) OR is_org_admin(auth.uid(), organization_id));
    CREATE POLICY "org_members_update" ON organization_members FOR UPDATE USING (is_org_admin(auth.uid(), organization_id));
    CREATE POLICY "org_members_delete" ON organization_members FOR DELETE USING (user_id = auth.uid() OR is_org_admin(auth.uid(), organization_id));
  END IF;
END $$;

-- =====================================================
-- STEP 11: ORGANIZATION_INVITES POLICIES
-- =====================================================
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organization_invites') THEN
    DROP POLICY IF EXISTS "org_invites_select" ON organization_invites;
    DROP POLICY IF EXISTS "org_invites_insert" ON organization_invites;
    DROP POLICY IF EXISTS "org_invites_update" ON organization_invites;
    DROP POLICY IF EXISTS "org_invites_delete" ON organization_invites;
    CREATE POLICY "org_invites_select" ON organization_invites FOR SELECT USING (email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR organization_id IN (SELECT get_user_org_ids(auth.uid())));
    CREATE POLICY "org_invites_insert" ON organization_invites FOR INSERT WITH CHECK (is_org_admin(auth.uid(), organization_id));
    CREATE POLICY "org_invites_update" ON organization_invites FOR UPDATE USING (email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR is_org_admin(auth.uid(), organization_id));
    CREATE POLICY "org_invites_delete" ON organization_invites FOR DELETE USING (is_org_admin(auth.uid(), organization_id));
  END IF;
END $$;

-- =====================================================
-- STEP 12: ORGANIZATION_JOBS - Check column first
-- =====================================================
DO $$
DECLARE
  col_name TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organization_jobs') THEN
    -- Check if org_id column exists (might be named differently)
    SELECT column_name INTO col_name
    FROM information_schema.columns
    WHERE table_name = 'organization_jobs' AND column_name IN ('organization_id', 'org_id')
    LIMIT 1;

    IF col_name = 'org_id' THEN
      DROP POLICY IF EXISTS "org_jobs_select" ON organization_jobs;
      DROP POLICY IF EXISTS "org_jobs_insert" ON organization_jobs;
      DROP POLICY IF EXISTS "org_jobs_update" ON organization_jobs;
      DROP POLICY IF EXISTS "org_jobs_delete" ON organization_jobs;
      CREATE POLICY "org_jobs_select" ON organization_jobs FOR SELECT USING (org_id IN (SELECT get_user_org_ids(auth.uid())));
      CREATE POLICY "org_jobs_insert" ON organization_jobs FOR INSERT WITH CHECK (org_id IN (SELECT get_user_org_ids(auth.uid())));
      CREATE POLICY "org_jobs_update" ON organization_jobs FOR UPDATE USING (org_id IN (SELECT get_user_org_ids(auth.uid())));
      CREATE POLICY "org_jobs_delete" ON organization_jobs FOR DELETE USING (org_id IN (SELECT get_user_org_ids(auth.uid())));
    ELSIF col_name = 'organization_id' THEN
      DROP POLICY IF EXISTS "org_jobs_select" ON organization_jobs;
      DROP POLICY IF EXISTS "org_jobs_insert" ON organization_jobs;
      DROP POLICY IF EXISTS "org_jobs_update" ON organization_jobs;
      DROP POLICY IF EXISTS "org_jobs_delete" ON organization_jobs;
      CREATE POLICY "org_jobs_select" ON organization_jobs FOR SELECT USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));
      CREATE POLICY "org_jobs_insert" ON organization_jobs FOR INSERT WITH CHECK (organization_id IN (SELECT get_user_org_ids(auth.uid())));
      CREATE POLICY "org_jobs_update" ON organization_jobs FOR UPDATE USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));
      CREATE POLICY "org_jobs_delete" ON organization_jobs FOR DELETE USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));
    ELSE
      RAISE NOTICE 'organization_jobs: No org column found, skipping policies';
    END IF;
  END IF;
END $$;

-- =====================================================
-- STEP 13: ORGANIZATION_ACTIVITY - Check column first
-- =====================================================
DO $$
DECLARE
  col_name TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organization_activity') THEN
    SELECT column_name INTO col_name
    FROM information_schema.columns
    WHERE table_name = 'organization_activity' AND column_name IN ('organization_id', 'org_id')
    LIMIT 1;

    IF col_name = 'org_id' THEN
      DROP POLICY IF EXISTS "org_activity_select" ON organization_activity;
      DROP POLICY IF EXISTS "org_activity_insert" ON organization_activity;
      CREATE POLICY "org_activity_select" ON organization_activity FOR SELECT USING (org_id IN (SELECT get_user_org_ids(auth.uid())));
      CREATE POLICY "org_activity_insert" ON organization_activity FOR INSERT WITH CHECK (org_id IN (SELECT get_user_org_ids(auth.uid())));
    ELSIF col_name = 'organization_id' THEN
      DROP POLICY IF EXISTS "org_activity_select" ON organization_activity;
      DROP POLICY IF EXISTS "org_activity_insert" ON organization_activity;
      CREATE POLICY "org_activity_select" ON organization_activity FOR SELECT USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));
      CREATE POLICY "org_activity_insert" ON organization_activity FOR INSERT WITH CHECK (organization_id IN (SELECT get_user_org_ids(auth.uid())));
    ELSE
      RAISE NOTICE 'organization_activity: No org column found, skipping policies';
    END IF;
  END IF;
END $$;

-- =====================================================
-- FINAL: Show all tables and their RLS status
-- =====================================================
SELECT
  tablename as "Table",
  CASE WHEN rowsecurity THEN 'SECURED' ELSE 'NOT SECURED' END as "RLS Status"
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY rowsecurity DESC, tablename;
