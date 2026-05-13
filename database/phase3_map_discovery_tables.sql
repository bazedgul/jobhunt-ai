-- =====================================================
-- Phase 3: Map Business Discovery - Database Tables
-- =====================================================
-- Run this migration in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- 1. MAP DISCOVERY RUNS TABLE
-- Track each auto-discovery run
-- =====================================================
CREATE TABLE IF NOT EXISTS public.map_discovery_runs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  -- Run Configuration
  search_location TEXT NOT NULL,
  search_categories TEXT[] DEFAULT ARRAY['restaurant'],
  search_radius_km INTEGER DEFAULT 10,
  providers TEXT[] DEFAULT ARRAY['geoapify', 'overpass'],

  -- Status & Progress
  status TEXT DEFAULT 'searching' CHECK (status IN (
    'idle', 'searching', 'analyzing', 'scoring',
    'generating', 'queueing', 'completed', 'paused', 'failed'
  )),
  progress INTEGER DEFAULT 0, -- 0-100

  -- Stats
  businesses_found INTEGER DEFAULT 0,
  businesses_analyzed INTEGER DEFAULT 0,
  businesses_qualified INTEGER DEFAULT 0,
  pitches_generated INTEGER DEFAULT 0,
  emails_queued INTEGER DEFAULT 0,
  emails_sent INTEGER DEFAULT 0,

  -- Error Tracking
  error_message TEXT,

  -- Timestamps
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster user lookups
CREATE INDEX IF NOT EXISTS idx_map_discovery_runs_user_id ON public.map_discovery_runs(user_id);
CREATE INDEX IF NOT EXISTS idx_map_discovery_runs_status ON public.map_discovery_runs(status);

-- =====================================================
-- 2. MAP DISCOVERED BUSINESSES TABLE
-- Store all discovered businesses from map searches
-- =====================================================
CREATE TABLE IF NOT EXISTS public.map_discovered_businesses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  run_id UUID REFERENCES public.map_discovery_runs(id) ON DELETE SET NULL,

  -- Source Information
  source TEXT NOT NULL, -- geoapify, overpass, here, google
  source_place_id TEXT NOT NULL,

  -- Business Information
  business_name TEXT NOT NULL,
  category TEXT,
  address TEXT,
  street TEXT,
  city TEXT,
  state TEXT,
  country TEXT,
  postcode TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),

  -- Contact Information
  phone TEXT,
  website TEXT,
  email TEXT,

  -- Business Metrics
  rating DECIMAL(2, 1),
  review_count INTEGER,
  price_level INTEGER,
  opening_hours TEXT,

  -- AI Analysis Results
  opportunity_score INTEGER DEFAULT 0 CHECK (opportunity_score >= 0 AND opportunity_score <= 100),
  ai_analysis JSONB DEFAULT '{}',
  whats_missing JSONB DEFAULT '[]',
  whats_broken JSONB DEFAULT '[]',
  pain_points JSONB DEFAULT '[]',
  opportunities JSONB DEFAULT '[]',
  suggested_budget JSONB DEFAULT '{}',

  -- Generated Pitch
  pitch_subject TEXT,
  pitch_body TEXT,
  pitch_generated_at TIMESTAMPTZ,

  -- Outreach Status
  status TEXT DEFAULT 'discovered' CHECK (status IN (
    'discovered', 'analyzed', 'qualified', 'pitched',
    'queued', 'contacted', 'replied', 'converted', 'skipped'
  )),

  -- Contact Tracking
  contact_name TEXT,
  contact_email TEXT,
  contact_found_via TEXT, -- email_pattern, linkedin, website, manual

  -- Email Tracking
  emails_sent INTEGER DEFAULT 0,
  last_email_sent_at TIMESTAMPTZ,
  last_reply_at TIMESTAMPTZ,
  reply_sentiment TEXT, -- positive, neutral, negative

  -- Notes
  user_notes TEXT,
  skip_reason TEXT,

  -- Timestamps
  discovered_at TIMESTAMPTZ DEFAULT NOW(),
  analyzed_at TIMESTAMPTZ,
  qualified_at TIMESTAMPTZ,
  contacted_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint to prevent duplicates per user
  CONSTRAINT unique_user_source_place UNIQUE (user_id, source, source_place_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_map_businesses_user_id ON public.map_discovered_businesses(user_id);
CREATE INDEX IF NOT EXISTS idx_map_businesses_status ON public.map_discovered_businesses(status);
CREATE INDEX IF NOT EXISTS idx_map_businesses_score ON public.map_discovered_businesses(opportunity_score DESC);
CREATE INDEX IF NOT EXISTS idx_map_businesses_category ON public.map_discovered_businesses(category);
CREATE INDEX IF NOT EXISTS idx_map_businesses_city ON public.map_discovered_businesses(city);

-- =====================================================
-- 3. MAP DISCOVERY SETTINGS TABLE
-- Store user's discovery preferences
-- =====================================================
CREATE TABLE IF NOT EXISTS public.map_discovery_settings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,

  -- Location Settings
  location_string TEXT,
  radius_km INTEGER DEFAULT 10,

  -- Category Settings
  categories TEXT[] DEFAULT ARRAY['restaurant'],

  -- Filtering Settings
  min_opportunity_score INTEGER DEFAULT 70,
  min_rating DECIMAL(2, 1) DEFAULT 3.5,
  min_reviews INTEGER DEFAULT 10,
  must_be_missing TEXT[] DEFAULT ARRAY[]::TEXT[],

  -- Budget Settings
  min_budget INTEGER DEFAULT 200,
  max_budget INTEGER DEFAULT 2000,
  auto_budget BOOLEAN DEFAULT TRUE,

  -- Outreach Settings
  daily_limit INTEGER DEFAULT 20,
  hourly_limit INTEGER DEFAULT 5,
  send_window_start TIME DEFAULT '09:00',
  send_window_end TIME DEFAULT '17:00',
  send_days TEXT[] DEFAULT ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],

  -- Follow-up Settings
  followup_day_1 INTEGER DEFAULT 3,
  followup_day_2 INTEGER DEFAULT 7,
  followup_day_3 INTEGER DEFAULT 14,

  -- AI Settings
  auto_generate_pitch BOOLEAN DEFAULT TRUE,
  auto_respond BOOLEAN DEFAULT TRUE,
  auto_send_calendar BOOLEAN DEFAULT TRUE,
  require_approval BOOLEAN DEFAULT FALSE,

  -- Provider Settings
  providers TEXT[] DEFAULT ARRAY['geoapify', 'overpass'],

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 4. MAP DISCOVERY EMAIL QUEUE TABLE
-- Queue for scheduled emails from map discovery
-- =====================================================
CREATE TABLE IF NOT EXISTS public.map_discovery_email_queue (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  business_id UUID REFERENCES public.map_discovered_businesses(id) ON DELETE CASCADE NOT NULL,

  -- Email Content
  to_email TEXT NOT NULL,
  to_name TEXT,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  email_type TEXT DEFAULT 'cold_outreach' CHECK (email_type IN (
    'cold_outreach', 'followup_1', 'followup_2', 'followup_3', 'reply'
  )),

  -- Scheduling
  scheduled_for TIMESTAMPTZ NOT NULL,
  priority INTEGER DEFAULT 5, -- 1 (highest) to 10 (lowest)

  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending', 'sending', 'sent', 'failed', 'cancelled'
  )),

  -- Tracking
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,

  -- Error Tracking
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for email queue
CREATE INDEX IF NOT EXISTS idx_map_email_queue_user ON public.map_discovery_email_queue(user_id);
CREATE INDEX IF NOT EXISTS idx_map_email_queue_status ON public.map_discovery_email_queue(status);
CREATE INDEX IF NOT EXISTS idx_map_email_queue_scheduled ON public.map_discovery_email_queue(scheduled_for);

-- =====================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.map_discovery_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.map_discovered_businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.map_discovery_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.map_discovery_email_queue ENABLE ROW LEVEL SECURITY;

-- Map Discovery Runs Policies
CREATE POLICY "Users can view own discovery runs"
  ON public.map_discovery_runs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own discovery runs"
  ON public.map_discovery_runs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own discovery runs"
  ON public.map_discovery_runs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own discovery runs"
  ON public.map_discovery_runs FOR DELETE
  USING (auth.uid() = user_id);

-- Map Discovered Businesses Policies
CREATE POLICY "Users can view own discovered businesses"
  ON public.map_discovered_businesses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own discovered businesses"
  ON public.map_discovered_businesses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own discovered businesses"
  ON public.map_discovered_businesses FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own discovered businesses"
  ON public.map_discovered_businesses FOR DELETE
  USING (auth.uid() = user_id);

-- Map Discovery Settings Policies
CREATE POLICY "Users can view own discovery settings"
  ON public.map_discovery_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own discovery settings"
  ON public.map_discovery_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own discovery settings"
  ON public.map_discovery_settings FOR UPDATE
  USING (auth.uid() = user_id);

-- Map Discovery Email Queue Policies
CREATE POLICY "Users can view own email queue"
  ON public.map_discovery_email_queue FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert to own email queue"
  ON public.map_discovery_email_queue FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own email queue"
  ON public.map_discovery_email_queue FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete from own email queue"
  ON public.map_discovery_email_queue FOR DELETE
  USING (auth.uid() = user_id);

-- =====================================================
-- 6. AUTO-UPDATE TIMESTAMPS TRIGGER
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables
CREATE TRIGGER update_map_discovery_runs_updated_at
  BEFORE UPDATE ON public.map_discovery_runs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_map_discovered_businesses_updated_at
  BEFORE UPDATE ON public.map_discovered_businesses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_map_discovery_settings_updated_at
  BEFORE UPDATE ON public.map_discovery_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_map_discovery_email_queue_updated_at
  BEFORE UPDATE ON public.map_discovery_email_queue
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 7. USEFUL VIEWS
-- =====================================================

-- View: Discovery Stats per User
CREATE OR REPLACE VIEW public.map_discovery_stats AS
SELECT
  user_id,
  COUNT(*) as total_discovered,
  COUNT(CASE WHEN opportunity_score >= 70 THEN 1 END) as qualified,
  COUNT(CASE WHEN status = 'pitched' THEN 1 END) as pitched,
  COUNT(CASE WHEN status = 'contacted' THEN 1 END) as contacted,
  COUNT(CASE WHEN status = 'replied' THEN 1 END) as replied,
  COUNT(CASE WHEN status = 'converted' THEN 1 END) as converted,
  AVG(opportunity_score)::INTEGER as avg_score,
  MAX(discovered_at) as last_discovery
FROM public.map_discovered_businesses
GROUP BY user_id;

-- =====================================================
-- DONE! All tables created for Map Business Discovery
-- =====================================================
