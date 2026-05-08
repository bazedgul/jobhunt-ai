-- Freelancing / Client Hunter Database Schema
-- Run this in Supabase SQL Editor

-- =====================================================
-- CLIENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS freelancing_clients (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  owner_name TEXT,
  email TEXT,
  phone TEXT,
  website TEXT,
  linkedin_url TEXT,
  google_maps_url TEXT,

  -- Business Details
  industry TEXT,
  business_size TEXT,
  location TEXT,

  -- Pipeline
  status TEXT NOT NULL DEFAULT 'lead',
  source TEXT,

  -- Value
  estimated_value DECIMAL(12,2),

  -- Additional Info
  tags TEXT[],
  notes TEXT,

  -- AI Analysis (JSON)
  ai_analysis JSONB,

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_freelancing_clients_status ON freelancing_clients(status);
CREATE INDEX IF NOT EXISTS idx_freelancing_clients_industry ON freelancing_clients(industry);
CREATE INDEX IF NOT EXISTS idx_freelancing_clients_created_by ON freelancing_clients(created_by);

-- =====================================================
-- TEMPLATES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS freelancing_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'cold_outreach',
  subject TEXT,
  content TEXT NOT NULL,
  industry TEXT,
  times_used INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_freelancing_templates_type ON freelancing_templates(type);
CREATE INDEX IF NOT EXISTS idx_freelancing_templates_created_by ON freelancing_templates(created_by);

-- =====================================================
-- OUTREACH TABLE (Future)
-- =====================================================
CREATE TABLE IF NOT EXISTS freelancing_outreach (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE CASCADE,
  template_id TEXT REFERENCES freelancing_templates(id),
  subject TEXT,
  content TEXT,
  status TEXT DEFAULT 'draft',
  sent_at TIMESTAMP WITH TIME ZONE,
  opened_at TIMESTAMP WITH TIME ZONE,
  replied_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_freelancing_outreach_client ON freelancing_outreach(client_id);
CREATE INDEX IF NOT EXISTS idx_freelancing_outreach_status ON freelancing_outreach(status);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

ALTER TABLE freelancing_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancing_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancing_outreach ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is super admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
  -- Check by email OR by user_roles table
  RETURN (
    (SELECT email FROM auth.users WHERE id = auth.uid()) = 'bazedmmii@gmail.com'
    OR
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role = 'super_admin'
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- POLICIES FOR freelancing_clients
-- =====================================================
DROP POLICY IF EXISTS "Super admins can view all clients" ON freelancing_clients;
CREATE POLICY "Super admins can view all clients"
  ON freelancing_clients FOR SELECT
  USING (is_super_admin());

DROP POLICY IF EXISTS "Super admins can insert clients" ON freelancing_clients;
CREATE POLICY "Super admins can insert clients"
  ON freelancing_clients FOR INSERT
  WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "Super admins can update clients" ON freelancing_clients;
CREATE POLICY "Super admins can update clients"
  ON freelancing_clients FOR UPDATE
  USING (is_super_admin());

DROP POLICY IF EXISTS "Super admins can delete clients" ON freelancing_clients;
CREATE POLICY "Super admins can delete clients"
  ON freelancing_clients FOR DELETE
  USING (is_super_admin());

-- =====================================================
-- POLICIES FOR freelancing_templates
-- =====================================================
DROP POLICY IF EXISTS "Super admins can view all templates" ON freelancing_templates;
CREATE POLICY "Super admins can view all templates"
  ON freelancing_templates FOR SELECT
  USING (is_super_admin());

DROP POLICY IF EXISTS "Super admins can insert templates" ON freelancing_templates;
CREATE POLICY "Super admins can insert templates"
  ON freelancing_templates FOR INSERT
  WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "Super admins can update templates" ON freelancing_templates;
CREATE POLICY "Super admins can update templates"
  ON freelancing_templates FOR UPDATE
  USING (is_super_admin());

DROP POLICY IF EXISTS "Super admins can delete templates" ON freelancing_templates;
CREATE POLICY "Super admins can delete templates"
  ON freelancing_templates FOR DELETE
  USING (is_super_admin());

-- =====================================================
-- POLICIES FOR freelancing_outreach
-- =====================================================
DROP POLICY IF EXISTS "Super admins can view all outreach" ON freelancing_outreach;
CREATE POLICY "Super admins can view all outreach"
  ON freelancing_outreach FOR SELECT
  USING (is_super_admin());

DROP POLICY IF EXISTS "Super admins can insert outreach" ON freelancing_outreach;
CREATE POLICY "Super admins can insert outreach"
  ON freelancing_outreach FOR INSERT
  WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "Super admins can update outreach" ON freelancing_outreach;
CREATE POLICY "Super admins can update outreach"
  ON freelancing_outreach FOR UPDATE
  USING (is_super_admin());

DROP POLICY IF EXISTS "Super admins can delete outreach" ON freelancing_outreach;
CREATE POLICY "Super admins can delete outreach"
  ON freelancing_outreach FOR DELETE
  USING (is_super_admin());

-- =====================================================
-- UPDATE TRIGGER
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_freelancing_clients_updated_at ON freelancing_clients;
CREATE TRIGGER update_freelancing_clients_updated_at
  BEFORE UPDATE ON freelancing_clients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_freelancing_templates_updated_at ON freelancing_templates;
CREATE TRIGGER update_freelancing_templates_updated_at
  BEFORE UPDATE ON freelancing_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
