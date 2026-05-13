-- =============================================
-- ORGANIZATIONS FEATURE - DATABASE MIGRATION
-- Version: 1.0.0
-- Date: March 2025
-- =============================================

-- =============================================
-- ORGANIZATIONS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL, -- URL: app.com/org/slug
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Subscription
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'master')),
  billing_cycle TEXT DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  max_members INTEGER DEFAULT 3,
  jobs_per_member INTEGER DEFAULT 20, -- Pro: 100, Master: -1 (unlimited)

  -- LemonSqueezy
  lemon_subscription_id TEXT,
  lemon_customer_id TEXT,
  lemon_order_id TEXT,

  -- Subscription dates
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,

  -- Metadata
  logo_url TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ORGANIZATION MEMBERS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),

  -- Usage tracking (monthly reset)
  jobs_shared_this_month INTEGER DEFAULT 0,
  last_reset_date DATE DEFAULT CURRENT_DATE,

  -- Metadata
  joined_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(org_id, user_id)
);

-- =============================================
-- ORGANIZATION INVITES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.organization_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,

  email TEXT NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  invited_by UUID REFERENCES auth.users(id),

  token TEXT UNIQUE NOT NULL, -- Unique invite link
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'cancelled')),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days',

  UNIQUE(org_id, email, status) -- Prevent duplicate pending invites
);

-- =============================================
-- ORGANIZATION JOBS (Shared Jobs)
-- =============================================
CREATE TABLE IF NOT EXISTS public.organization_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE, -- Delete shared = delete job

  shared_by UUID REFERENCES auth.users(id),
  team_notes TEXT,
  assigned_to UUID REFERENCES auth.users(id), -- Optional assignment

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(org_id, job_id) -- Job can only be shared once per org
);

-- =============================================
-- ORGANIZATION ACTIVITY (History)
-- =============================================
CREATE TABLE IF NOT EXISTS public.organization_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  action TEXT NOT NULL, -- 'org_created', 'member_joined', 'job_shared', etc.
  target_type TEXT, -- 'job', 'member', 'invite', 'settings'
  target_id UUID,
  details JSONB, -- Additional context data

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX IF NOT EXISTS idx_organizations_owner ON public.organizations(owner_id);
CREATE INDEX IF NOT EXISTS idx_organizations_slug ON public.organizations(slug);
CREATE INDEX IF NOT EXISTS idx_organizations_plan ON public.organizations(plan);

CREATE INDEX IF NOT EXISTS idx_org_members_org_id ON public.organization_members(org_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user_id ON public.organization_members(user_id);

CREATE INDEX IF NOT EXISTS idx_org_invites_org_id ON public.organization_invites(org_id);
CREATE INDEX IF NOT EXISTS idx_org_invites_email ON public.organization_invites(email);
CREATE INDEX IF NOT EXISTS idx_org_invites_token ON public.organization_invites(token);
CREATE INDEX IF NOT EXISTS idx_org_invites_status ON public.organization_invites(status);

CREATE INDEX IF NOT EXISTS idx_org_jobs_org_id ON public.organization_jobs(org_id);
CREATE INDEX IF NOT EXISTS idx_org_jobs_job_id ON public.organization_jobs(job_id);
CREATE INDEX IF NOT EXISTS idx_org_jobs_shared_by ON public.organization_jobs(shared_by);

CREATE INDEX IF NOT EXISTS idx_org_activity_org_id ON public.organization_activity(org_id);
CREATE INDEX IF NOT EXISTS idx_org_activity_user_id ON public.organization_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_org_activity_created ON public.organization_activity(created_at DESC);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_activity ENABLE ROW LEVEL SECURITY;

-- =============================================
-- ORGANIZATIONS POLICIES
-- =============================================

-- Users can view organizations they are members of
CREATE POLICY "Members can view their organizations"
ON public.organizations FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_members.org_id = organizations.id
    AND organization_members.user_id = auth.uid()
  )
  OR owner_id = auth.uid()
);

-- Only authenticated users can create organizations
CREATE POLICY "Users can create organizations"
ON public.organizations FOR INSERT
WITH CHECK (auth.uid() = owner_id);

-- Only owners can update organization
CREATE POLICY "Owners can update organizations"
ON public.organizations FOR UPDATE
USING (owner_id = auth.uid());

-- Only owners can delete organization
CREATE POLICY "Owners can delete organizations"
ON public.organizations FOR DELETE
USING (owner_id = auth.uid());

-- =============================================
-- ORGANIZATION MEMBERS POLICIES
-- =============================================

-- Members can view other members in their org
CREATE POLICY "Members can view org members"
ON public.organization_members FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_members.org_id
    AND om.user_id = auth.uid()
  )
);

-- Owners and admins can add members
CREATE POLICY "Admins can add members"
ON public.organization_members FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_members.org_id
    AND om.user_id = auth.uid()
    AND om.role IN ('owner', 'admin')
  )
  OR
  EXISTS (
    SELECT 1 FROM public.organizations o
    WHERE o.id = organization_members.org_id
    AND o.owner_id = auth.uid()
  )
);

-- Owners and admins can update members (except owner role)
CREATE POLICY "Admins can update members"
ON public.organization_members FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_members.org_id
    AND om.user_id = auth.uid()
    AND om.role IN ('owner', 'admin')
  )
);

-- Owners and admins can remove members (members can remove themselves)
CREATE POLICY "Admins can remove members"
ON public.organization_members FOR DELETE
USING (
  user_id = auth.uid() -- Can leave org
  OR EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_members.org_id
    AND om.user_id = auth.uid()
    AND om.role IN ('owner', 'admin')
  )
);

-- =============================================
-- ORGANIZATION INVITES POLICIES
-- =============================================

-- Members can view invites for their org
CREATE POLICY "Members can view org invites"
ON public.organization_invites FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_invites.org_id
    AND om.user_id = auth.uid()
  )
  OR email = (SELECT email FROM auth.users WHERE id = auth.uid())
);

-- Owners and admins can create invites
CREATE POLICY "Admins can create invites"
ON public.organization_invites FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_invites.org_id
    AND om.user_id = auth.uid()
    AND om.role IN ('owner', 'admin')
  )
);

-- Owners and admins can update invites (cancel)
CREATE POLICY "Admins can update invites"
ON public.organization_invites FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_invites.org_id
    AND om.user_id = auth.uid()
    AND om.role IN ('owner', 'admin')
  )
  OR email = (SELECT email FROM auth.users WHERE id = auth.uid())
);

-- Owners and admins can delete invites
CREATE POLICY "Admins can delete invites"
ON public.organization_invites FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_invites.org_id
    AND om.user_id = auth.uid()
    AND om.role IN ('owner', 'admin')
  )
);

-- =============================================
-- ORGANIZATION JOBS POLICIES
-- =============================================

-- Members can view shared jobs
CREATE POLICY "Members can view shared jobs"
ON public.organization_jobs FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_jobs.org_id
    AND om.user_id = auth.uid()
  )
);

-- Members can share jobs
CREATE POLICY "Members can share jobs"
ON public.organization_jobs FOR INSERT
WITH CHECK (
  shared_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_jobs.org_id
    AND om.user_id = auth.uid()
  )
);

-- Members can update shared jobs they own, admins can update all
CREATE POLICY "Members can update own shared jobs"
ON public.organization_jobs FOR UPDATE
USING (
  shared_by = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_jobs.org_id
    AND om.user_id = auth.uid()
    AND om.role IN ('owner', 'admin')
  )
);

-- Members can delete their shared jobs, admins can delete all
CREATE POLICY "Members can delete own shared jobs"
ON public.organization_jobs FOR DELETE
USING (
  shared_by = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_jobs.org_id
    AND om.user_id = auth.uid()
    AND om.role IN ('owner', 'admin')
  )
);

-- =============================================
-- ORGANIZATION ACTIVITY POLICIES
-- =============================================

-- Members can view activity
CREATE POLICY "Members can view org activity"
ON public.organization_activity FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_activity.org_id
    AND om.user_id = auth.uid()
  )
);

-- System/members can insert activity
CREATE POLICY "Members can log activity"
ON public.organization_activity FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    WHERE om.org_id = organization_activity.org_id
    AND om.user_id = auth.uid()
  )
);

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to generate unique invite token
CREATE OR REPLACE FUNCTION generate_invite_token()
RETURNS TEXT AS $$
BEGIN
  RETURN encode(gen_random_bytes(32), 'hex');
END;
$$ LANGUAGE plpgsql;

-- Function to reset monthly job counts (run via cron)
CREATE OR REPLACE FUNCTION reset_monthly_job_counts()
RETURNS void AS $$
BEGIN
  UPDATE public.organization_members
  SET jobs_shared_this_month = 0,
      last_reset_date = CURRENT_DATE
  WHERE last_reset_date < date_trunc('month', CURRENT_DATE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check member limit before adding
CREATE OR REPLACE FUNCTION check_member_limit()
RETURNS TRIGGER AS $$
DECLARE
  current_count INTEGER;
  max_allowed INTEGER;
BEGIN
  SELECT COUNT(*) INTO current_count
  FROM public.organization_members
  WHERE org_id = NEW.org_id;

  SELECT max_members INTO max_allowed
  FROM public.organizations
  WHERE id = NEW.org_id;

  IF current_count >= max_allowed THEN
    RAISE EXCEPTION 'Organization member limit reached (% / %)', current_count, max_allowed;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_member_limit_trigger
BEFORE INSERT ON public.organization_members
FOR EACH ROW EXECUTE FUNCTION check_member_limit();

-- Function to check job sharing limit
CREATE OR REPLACE FUNCTION check_job_share_limit()
RETURNS TRIGGER AS $$
DECLARE
  current_count INTEGER;
  max_allowed INTEGER;
  member_record RECORD;
BEGIN
  -- Get member's current count and org's limit
  SELECT om.jobs_shared_this_month, o.jobs_per_member
  INTO member_record
  FROM public.organization_members om
  JOIN public.organizations o ON o.id = om.org_id
  WHERE om.org_id = NEW.org_id AND om.user_id = NEW.shared_by;

  -- -1 means unlimited (Master plan)
  IF member_record.jobs_per_member = -1 THEN
    RETURN NEW;
  END IF;

  IF member_record.jobs_shared_this_month >= member_record.jobs_per_member THEN
    RAISE EXCEPTION 'Monthly job sharing limit reached (% / %)',
      member_record.jobs_shared_this_month, member_record.jobs_per_member;
  END IF;

  -- Increment counter
  UPDATE public.organization_members
  SET jobs_shared_this_month = jobs_shared_this_month + 1
  WHERE org_id = NEW.org_id AND user_id = NEW.shared_by;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_job_share_limit_trigger
BEFORE INSERT ON public.organization_jobs
FOR EACH ROW EXECUTE FUNCTION check_job_share_limit();

-- Function to auto-add owner as member on org creation
CREATE OR REPLACE FUNCTION add_owner_as_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.organization_members (org_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner');

  -- Log activity
  INSERT INTO public.organization_activity (org_id, user_id, action, details)
  VALUES (NEW.id, NEW.owner_id, 'org_created', jsonb_build_object('name', NEW.name));

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER add_owner_as_member_trigger
AFTER INSERT ON public.organizations
FOR EACH ROW EXECUTE FUNCTION add_owner_as_member();

-- Function to log activity on member join
CREATE OR REPLACE FUNCTION log_member_joined()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role != 'owner' THEN -- Don't log for owner (already logged in org_created)
    INSERT INTO public.organization_activity (org_id, user_id, action, target_type, target_id, details)
    VALUES (
      NEW.org_id,
      NEW.user_id,
      'member_joined',
      'member',
      NEW.id,
      jsonb_build_object('role', NEW.role)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER log_member_joined_trigger
AFTER INSERT ON public.organization_members
FOR EACH ROW EXECUTE FUNCTION log_member_joined();

-- Function to log job shared
CREATE OR REPLACE FUNCTION log_job_shared()
RETURNS TRIGGER AS $$
DECLARE
  job_title TEXT;
  job_company TEXT;
BEGIN
  SELECT title, company INTO job_title, job_company
  FROM public.jobs WHERE id = NEW.job_id;

  INSERT INTO public.organization_activity (org_id, user_id, action, target_type, target_id, details)
  VALUES (
    NEW.org_id,
    NEW.shared_by,
    'job_shared',
    'job',
    NEW.job_id,
    jsonb_build_object('title', job_title, 'company', job_company)
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER log_job_shared_trigger
AFTER INSERT ON public.organization_jobs
FOR EACH ROW EXECUTE FUNCTION log_job_shared();

-- =============================================
-- PLAN CONFIGURATIONS (Reference)
-- =============================================
COMMENT ON TABLE public.organizations IS '
Plan configurations:
- free: max_members=3, jobs_per_member=20
- pro: max_members=10, jobs_per_member=100, price=$7/seat/month
- master: max_members=30, jobs_per_member=-1 (unlimited), price=$15/seat/month
';
