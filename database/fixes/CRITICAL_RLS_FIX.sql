-- =====================================================
-- CRITICAL SECURITY FIX: Enable RLS on ALL tables
-- Run this IMMEDIATELY in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- STEP 1: ENABLE RLS ON ALL PUBLIC TABLES
-- =====================================================

-- Core user tables
ALTER TABLE IF EXISTS public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_skills ENABLE ROW LEVEL SECURITY;

-- Application tracking
ALTER TABLE IF EXISTS public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.email_templates ENABLE ROW LEVEL SECURITY;

-- AI/Learning features
ALTER TABLE IF EXISTS public.ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interview_sessions ENABLE ROW LEVEL SECURITY;

-- Organizations
ALTER TABLE IF EXISTS public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.organization_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.organization_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.organization_activity ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 2: DROP ALL EXISTING POLICIES (clean slate)
-- =====================================================

-- Jobs policies
DROP POLICY IF EXISTS "jobs_select" ON jobs;
DROP POLICY IF EXISTS "jobs_insert" ON jobs;
DROP POLICY IF EXISTS "jobs_update" ON jobs;
DROP POLICY IF EXISTS "jobs_delete" ON jobs;
DROP POLICY IF EXISTS "Users can view own jobs" ON jobs;
DROP POLICY IF EXISTS "Users can insert own jobs" ON jobs;
DROP POLICY IF EXISTS "Users can update own jobs" ON jobs;
DROP POLICY IF EXISTS "Users can delete own jobs" ON jobs;

-- User profiles policies
DROP POLICY IF EXISTS "profiles_select" ON user_profiles;
DROP POLICY IF EXISTS "profiles_insert" ON user_profiles;
DROP POLICY IF EXISTS "profiles_update" ON user_profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;

-- User subscriptions policies
DROP POLICY IF EXISTS "subscriptions_select" ON user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_insert" ON user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_update" ON user_subscriptions;

-- User roles policies
DROP POLICY IF EXISTS "roles_select" ON user_roles;
DROP POLICY IF EXISTS "roles_insert" ON user_roles;
DROP POLICY IF EXISTS "roles_update" ON user_roles;

-- User skills policies
DROP POLICY IF EXISTS "skills_select" ON user_skills;
DROP POLICY IF EXISTS "skills_insert" ON user_skills;
DROP POLICY IF EXISTS "skills_update" ON user_skills;
DROP POLICY IF EXISTS "skills_delete" ON user_skills;

-- Applications policies
DROP POLICY IF EXISTS "applications_select" ON applications;
DROP POLICY IF EXISTS "applications_insert" ON applications;
DROP POLICY IF EXISTS "applications_update" ON applications;
DROP POLICY IF EXISTS "applications_delete" ON applications;

-- Contacts policies
DROP POLICY IF EXISTS "contacts_select" ON contacts;
DROP POLICY IF EXISTS "contacts_insert" ON contacts;
DROP POLICY IF EXISTS "contacts_update" ON contacts;
DROP POLICY IF EXISTS "contacts_delete" ON contacts;

-- Email templates policies
DROP POLICY IF EXISTS "templates_select" ON email_templates;
DROP POLICY IF EXISTS "templates_insert" ON email_templates;
DROP POLICY IF EXISTS "templates_update" ON email_templates;
DROP POLICY IF EXISTS "templates_delete" ON email_templates;

-- AI recommendations policies
DROP POLICY IF EXISTS "recommendations_select" ON ai_recommendations;
DROP POLICY IF EXISTS "recommendations_insert" ON ai_recommendations;
DROP POLICY IF EXISTS "recommendations_update" ON ai_recommendations;

-- Learning progress policies
DROP POLICY IF EXISTS "learning_select" ON learning_progress;
DROP POLICY IF EXISTS "learning_insert" ON learning_progress;
DROP POLICY IF EXISTS "learning_update" ON learning_progress;

-- Interview policies
DROP POLICY IF EXISTS "interview_questions_select" ON interview_questions;
DROP POLICY IF EXISTS "interview_sessions_select" ON interview_sessions;
DROP POLICY IF EXISTS "interview_sessions_insert" ON interview_sessions;
DROP POLICY IF EXISTS "interview_sessions_update" ON interview_sessions;

-- Organization policies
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
DROP POLICY IF EXISTS "org_jobs_select" ON organization_jobs;
DROP POLICY IF EXISTS "org_jobs_insert" ON organization_jobs;
DROP POLICY IF EXISTS "org_jobs_update" ON organization_jobs;
DROP POLICY IF EXISTS "org_jobs_delete" ON organization_jobs;
DROP POLICY IF EXISTS "org_activity_select" ON organization_activity;
DROP POLICY IF EXISTS "org_activity_insert" ON organization_activity;

-- =====================================================
-- STEP 3: CREATE SECURE POLICIES
-- =====================================================

-- Helper function to get user's organization IDs (avoid recursion)
CREATE OR REPLACE FUNCTION get_user_org_ids(uid UUID)
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT organization_id FROM organization_members WHERE user_id = uid;
$$;

-- Helper function to check if user is org admin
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
-- JOBS TABLE POLICIES
-- =====================================================
CREATE POLICY "jobs_select" ON jobs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "jobs_insert" ON jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "jobs_update" ON jobs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "jobs_delete" ON jobs FOR DELETE
  USING (auth.uid() = user_id);

-- =====================================================
-- USER_PROFILES TABLE POLICIES
-- =====================================================
CREATE POLICY "profiles_select" ON user_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "profiles_insert" ON user_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "profiles_update" ON user_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- USER_SUBSCRIPTIONS TABLE POLICIES
-- =====================================================
CREATE POLICY "subscriptions_select" ON user_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "subscriptions_insert" ON user_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "subscriptions_update" ON user_subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- USER_ROLES TABLE POLICIES
-- =====================================================
CREATE POLICY "roles_select" ON user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "roles_insert" ON user_roles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "roles_update" ON user_roles FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- USER_SKILLS TABLE POLICIES
-- =====================================================
CREATE POLICY "skills_select" ON user_skills FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "skills_insert" ON user_skills FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "skills_update" ON user_skills FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "skills_delete" ON user_skills FOR DELETE
  USING (auth.uid() = user_id);

-- =====================================================
-- APPLICATIONS TABLE POLICIES
-- =====================================================
CREATE POLICY "applications_select" ON applications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "applications_insert" ON applications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "applications_update" ON applications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "applications_delete" ON applications FOR DELETE
  USING (auth.uid() = user_id);

-- =====================================================
-- CONTACTS TABLE POLICIES
-- =====================================================
CREATE POLICY "contacts_select" ON contacts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "contacts_insert" ON contacts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "contacts_update" ON contacts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "contacts_delete" ON contacts FOR DELETE
  USING (auth.uid() = user_id);

-- =====================================================
-- EMAIL_TEMPLATES TABLE POLICIES
-- =====================================================
CREATE POLICY "templates_select" ON email_templates FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "templates_insert" ON email_templates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "templates_update" ON email_templates FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "templates_delete" ON email_templates FOR DELETE
  USING (auth.uid() = user_id);

-- =====================================================
-- AI_RECOMMENDATIONS TABLE POLICIES
-- =====================================================
CREATE POLICY "recommendations_select" ON ai_recommendations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "recommendations_insert" ON ai_recommendations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "recommendations_update" ON ai_recommendations FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- LEARNING_PROGRESS TABLE POLICIES
-- =====================================================
CREATE POLICY "learning_select" ON learning_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "learning_insert" ON learning_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "learning_update" ON learning_progress FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- INTERVIEW_QUESTIONS TABLE POLICIES (public read)
-- =====================================================
CREATE POLICY "interview_questions_select" ON interview_questions FOR SELECT
  USING (true);

-- =====================================================
-- INTERVIEW_SESSIONS TABLE POLICIES
-- =====================================================
CREATE POLICY "interview_sessions_select" ON interview_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "interview_sessions_insert" ON interview_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "interview_sessions_update" ON interview_sessions FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- ORGANIZATIONS TABLE POLICIES
-- =====================================================
CREATE POLICY "org_select" ON organizations FOR SELECT
  USING (
    owner_id = auth.uid() OR
    id IN (SELECT get_user_org_ids(auth.uid()))
  );

CREATE POLICY "org_insert" ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = owner_id);

CREATE POLICY "org_update" ON organizations FOR UPDATE
  USING (owner_id = auth.uid() OR is_org_admin(auth.uid(), id));

CREATE POLICY "org_delete" ON organizations FOR DELETE
  USING (owner_id = auth.uid());

-- =====================================================
-- ORGANIZATION_MEMBERS TABLE POLICIES
-- =====================================================
CREATE POLICY "org_members_select" ON organization_members FOR SELECT
  USING (
    user_id = auth.uid() OR
    organization_id IN (SELECT get_user_org_ids(auth.uid()))
  );

CREATE POLICY "org_members_insert" ON organization_members FOR INSERT
  WITH CHECK (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM organizations WHERE id = organization_id AND owner_id = auth.uid()) OR
    is_org_admin(auth.uid(), organization_id)
  );

CREATE POLICY "org_members_update" ON organization_members FOR UPDATE
  USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "org_members_delete" ON organization_members FOR DELETE
  USING (
    user_id = auth.uid() OR
    is_org_admin(auth.uid(), organization_id)
  );

-- =====================================================
-- ORGANIZATION_INVITES TABLE POLICIES
-- =====================================================
CREATE POLICY "org_invites_select" ON organization_invites FOR SELECT
  USING (
    email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR
    organization_id IN (SELECT get_user_org_ids(auth.uid()))
  );

CREATE POLICY "org_invites_insert" ON organization_invites FOR INSERT
  WITH CHECK (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "org_invites_update" ON organization_invites FOR UPDATE
  USING (
    email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR
    is_org_admin(auth.uid(), organization_id)
  );

CREATE POLICY "org_invites_delete" ON organization_invites FOR DELETE
  USING (is_org_admin(auth.uid(), organization_id));

-- =====================================================
-- ORGANIZATION_JOBS TABLE POLICIES
-- =====================================================
CREATE POLICY "org_jobs_select" ON organization_jobs FOR SELECT
  USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_jobs_insert" ON organization_jobs FOR INSERT
  WITH CHECK (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_jobs_update" ON organization_jobs FOR UPDATE
  USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_jobs_delete" ON organization_jobs FOR DELETE
  USING (
    shared_by = auth.uid() OR
    is_org_admin(auth.uid(), organization_id)
  );

-- =====================================================
-- ORGANIZATION_ACTIVITY TABLE POLICIES
-- =====================================================
CREATE POLICY "org_activity_select" ON organization_activity FOR SELECT
  USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_activity_insert" ON organization_activity FOR INSERT
  WITH CHECK (organization_id IN (SELECT get_user_org_ids(auth.uid())));

-- =====================================================
-- DONE! All tables are now secured with RLS
-- =====================================================

-- Verify RLS is enabled
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
