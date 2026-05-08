-- =====================================================
-- FRESH START: DROP EVERYTHING FIRST
-- =====================================================

-- Drop triggers first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop functions
DROP FUNCTION IF EXISTS get_user_org_ids(UUID);
DROP FUNCTION IF EXISTS is_org_member(UUID, UUID);
DROP FUNCTION IF EXISTS is_org_admin(UUID, UUID);
DROP FUNCTION IF EXISTS handle_new_user();

-- Drop tables (CASCADE handles foreign keys)
DROP TABLE IF EXISTS organization_activity CASCADE;
DROP TABLE IF EXISTS organization_invites CASCADE;
DROP TABLE IF EXISTS organization_shared_jobs CASCADE;
DROP TABLE IF EXISTS organization_members CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;

-- =====================================================
-- CREATE TABLES
-- =====================================================

-- Organizations table
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'master')),
  max_members INTEGER DEFAULT 3,
  jobs_per_member INTEGER DEFAULT 20,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization members table
CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

-- Organization shared jobs table
CREATE TABLE organization_shared_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  job_id UUID NOT NULL,
  shared_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notes TEXT,
  status TEXT DEFAULT 'active',
  shared_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization activity table
CREATE TABLE organization_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization invites table
CREATE TABLE organization_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  token TEXT UNIQUE DEFAULT gen_random_uuid()::text,
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired')),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User profiles table
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- ENABLE RLS
-- =====================================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_shared_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- CREATE HELPER FUNCTIONS
-- =====================================================

CREATE FUNCTION get_user_org_ids(p_user_id UUID)
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT organization_id FROM organization_members WHERE user_id = p_user_id;
$$;

CREATE FUNCTION is_org_member(p_user_id UUID, p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS(SELECT 1 FROM organization_members WHERE user_id = p_user_id AND organization_id = p_org_id);
$$;

CREATE FUNCTION is_org_admin(p_user_id UUID, p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS(SELECT 1 FROM organization_members WHERE user_id = p_user_id AND organization_id = p_org_id AND role IN ('owner', 'admin'));
$$;

-- =====================================================
-- CREATE POLICIES
-- =====================================================

-- Organizations policies
CREATE POLICY "org_select" ON organizations FOR SELECT
  USING (id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "org_insert" ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "org_update" ON organizations FOR UPDATE
  USING (is_org_admin(auth.uid(), id));

CREATE POLICY "org_delete" ON organizations FOR DELETE
  USING (owner_id = auth.uid());

-- Organization members policies
CREATE POLICY "org_members_select" ON organization_members FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "org_members_insert" ON organization_members FOR INSERT
  WITH CHECK (is_org_admin(auth.uid(), organization_id) OR user_id = auth.uid());

CREATE POLICY "org_members_update" ON organization_members FOR UPDATE
  USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "org_members_delete" ON organization_members FOR DELETE
  USING (is_org_admin(auth.uid(), organization_id) OR user_id = auth.uid());

-- Shared jobs policies
CREATE POLICY "jobs_select" ON organization_shared_jobs FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "jobs_insert" ON organization_shared_jobs FOR INSERT
  WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "jobs_delete" ON organization_shared_jobs FOR DELETE
  USING (shared_by = auth.uid() OR is_org_admin(auth.uid(), organization_id));

-- Activity policies
CREATE POLICY "activity_select" ON organization_activity FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "activity_insert" ON organization_activity FOR INSERT
  WITH CHECK (is_org_member(auth.uid(), organization_id));

-- Invites policies
CREATE POLICY "invites_select" ON organization_invites FOR SELECT
  USING (is_org_admin(auth.uid(), organization_id) OR email = (SELECT email FROM auth.users WHERE id = auth.uid()));

CREATE POLICY "invites_insert" ON organization_invites FOR INSERT
  WITH CHECK (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "invites_update" ON organization_invites FOR UPDATE
  USING (is_org_admin(auth.uid(), organization_id) OR email = (SELECT email FROM auth.users WHERE id = auth.uid()));

CREATE POLICY "invites_delete" ON organization_invites FOR DELETE
  USING (is_org_admin(auth.uid(), organization_id));

-- User profiles policies
CREATE POLICY "profiles_select" ON user_profiles FOR SELECT
  USING (true);

CREATE POLICY "profiles_insert" ON user_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "profiles_update" ON user_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- =====================================================
-- CREATE INDEXES
-- =====================================================

CREATE INDEX idx_org_members_user ON organization_members(user_id);
CREATE INDEX idx_org_members_org ON organization_members(organization_id);
CREATE INDEX idx_org_jobs_org ON organization_shared_jobs(organization_id);
CREATE INDEX idx_org_activity_org ON organization_activity(organization_id);
CREATE INDEX idx_org_invites_org ON organization_invites(organization_id);
CREATE INDEX idx_org_invites_email ON organization_invites(email);
CREATE INDEX idx_user_profiles_user ON user_profiles(user_id);

-- =====================================================
-- AUTO-CREATE PROFILE TRIGGER
-- =====================================================

CREATE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO user_profiles (user_id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =====================================================
-- CREATE PROFILES FOR EXISTING USERS
-- =====================================================

INSERT INTO user_profiles (user_id, email, full_name)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1))
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- DONE!
-- =====================================================
