-- Freelancing/Client Hunter Feature Tables
-- For B2B lead generation and outreach

-- =====================================================
-- FREELANCING CLIENTS TABLE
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
  industry TEXT,
  business_size TEXT,
  location TEXT,
  source TEXT DEFAULT 'manual',
  status TEXT DEFAULT 'lead',
  estimated_value DECIMAL(10,2),
  tags TEXT[],
  notes TEXT,
  ai_analysis JSONB,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- FREELANCING OUTREACH TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS freelancing_outreach (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE SET NULL,
  template_id TEXT,
  subject TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT DEFAULT 'sent',
  sent_at TIMESTAMP WITH TIME ZONE,
  opened_at TIMESTAMP WITH TIME ZONE,
  replied_at TIMESTAMP WITH TIME ZONE,
  gmail_message_id TEXT,
  gmail_thread_id TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- FREELANCING TEMPLATES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS freelancing_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  content TEXT NOT NULL,
  template_type TEXT DEFAULT 'cold_outreach',
  variables TEXT[],
  times_used INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_freelancing_clients_created_by ON freelancing_clients(created_by);
CREATE INDEX IF NOT EXISTS idx_freelancing_clients_status ON freelancing_clients(status);
CREATE INDEX IF NOT EXISTS idx_freelancing_clients_industry ON freelancing_clients(industry);
CREATE INDEX IF NOT EXISTS idx_freelancing_outreach_client_id ON freelancing_outreach(client_id);
CREATE INDEX IF NOT EXISTS idx_freelancing_outreach_created_by ON freelancing_outreach(created_by);

-- =====================================================
-- RLS POLICIES
-- =====================================================
ALTER TABLE freelancing_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancing_outreach ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancing_templates ENABLE ROW LEVEL SECURITY;

-- Clients: Users can only see their own clients
CREATE POLICY "Users can view own clients" ON freelancing_clients
  FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own clients" ON freelancing_clients
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update own clients" ON freelancing_clients
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete own clients" ON freelancing_clients
  FOR DELETE USING (auth.uid() = created_by);

-- Outreach: Users can only see their own outreach
CREATE POLICY "Users can view own outreach" ON freelancing_outreach
  FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own outreach" ON freelancing_outreach
  FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Templates: Users can only see their own templates
CREATE POLICY "Users can view own templates" ON freelancing_templates
  FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own templates" ON freelancing_templates
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update own templates" ON freelancing_templates
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete own templates" ON freelancing_templates
  FOR DELETE USING (auth.uid() = created_by);
