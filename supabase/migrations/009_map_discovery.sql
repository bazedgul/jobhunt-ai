-- Map Discovery Tables
-- Phase 3: Map Business Discovery feature

-- Settings table
CREATE TABLE IF NOT EXISTS map_discovery_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  location_string TEXT,
  location_lat FLOAT,
  location_lng FLOAT,
  radius_km INTEGER DEFAULT 10,
  categories TEXT[] DEFAULT ARRAY['restaurant'],
  min_score INTEGER DEFAULT 50,
  auto_analyze BOOLEAN DEFAULT true,
  auto_pitch BOOLEAN DEFAULT false,
  daily_limit INTEGER DEFAULT 50,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Discovered businesses table
CREATE TABLE IF NOT EXISTS map_discovered_businesses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  place_id TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  website TEXT,
  category TEXT,
  location_lat FLOAT,
  location_lng FLOAT,

  -- Analysis results
  opportunity_score INTEGER DEFAULT 0,
  has_website BOOLEAN DEFAULT false,
  website_quality TEXT, -- 'none', 'poor', 'basic', 'good', 'excellent'
  has_social_media BOOLEAN DEFAULT false,
  social_media_count INTEGER DEFAULT 0,
  has_online_ordering BOOLEAN DEFAULT false,
  has_reviews BOOLEAN DEFAULT false,
  review_count INTEGER DEFAULT 0,
  average_rating FLOAT,
  digital_gaps TEXT[], -- Array of identified gaps
  budget_estimate INTEGER, -- Estimated project budget in USD

  -- AI Analysis
  analysis_summary TEXT,
  recommended_services TEXT[],
  pitch_angle TEXT,

  -- Outreach
  pitch_email TEXT,
  pitch_subject TEXT,
  outreach_status TEXT DEFAULT 'pending', -- pending, contacted, replied, converted, rejected
  contacted_at TIMESTAMP WITH TIME ZONE,

  -- Meta
  source TEXT DEFAULT 'geoapify',
  status TEXT DEFAULT 'discovered', -- discovered, analyzed, pitched, skipped
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, place_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_map_discovery_settings_user ON map_discovery_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_map_discovered_businesses_user ON map_discovered_businesses(user_id);
CREATE INDEX IF NOT EXISTS idx_map_discovered_businesses_score ON map_discovered_businesses(opportunity_score DESC);
CREATE INDEX IF NOT EXISTS idx_map_discovered_businesses_status ON map_discovered_businesses(status);

-- RLS Policies
ALTER TABLE map_discovery_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE map_discovered_businesses ENABLE ROW LEVEL SECURITY;

-- Settings policies
CREATE POLICY "Users can view own settings" ON map_discovery_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" ON map_discovery_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" ON map_discovery_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- Businesses policies
CREATE POLICY "Users can view own businesses" ON map_discovered_businesses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own businesses" ON map_discovered_businesses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own businesses" ON map_discovered_businesses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own businesses" ON map_discovered_businesses
  FOR DELETE USING (auth.uid() = user_id);

-- Discovery runs table (history)
CREATE TABLE IF NOT EXISTS map_discovery_runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  location_string TEXT,
  categories TEXT[],
  radius_km INTEGER,
  total_found INTEGER DEFAULT 0,
  total_analyzed INTEGER DEFAULT 0,
  total_qualified INTEGER DEFAULT 0,
  status TEXT DEFAULT 'running', -- running, paused, completed, stopped
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_map_discovery_runs_user ON map_discovery_runs(user_id);

ALTER TABLE map_discovery_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own runs" ON map_discovery_runs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own runs" ON map_discovery_runs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own runs" ON map_discovery_runs
  FOR UPDATE USING (auth.uid() = user_id);
