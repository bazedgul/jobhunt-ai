-- =============================================
-- CLIENT INTENT PREDICTION FEATURE
-- Migration: 009_client_intent_prediction.sql
-- Description: AI-powered system to predict which companies
--              will need freelance services before they post jobs
-- =============================================

-- =============================================
-- TABLE: user_icp_config
-- User's Ideal Client Profile configuration
-- =============================================
CREATE TABLE IF NOT EXISTS user_icp_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Technologies user works with
    technologies TEXT[] DEFAULT '{}',

    -- Preferred industries
    industries TEXT[] DEFAULT '{}',

    -- Company size preferences
    company_sizes TEXT[] DEFAULT '{}',

    -- Geographic preferences
    locations TEXT[] DEFAULT '{}',

    -- Budget range
    budget_min INTEGER DEFAULT 0,
    budget_max INTEGER DEFAULT 100000,
    budget_currency TEXT DEFAULT 'USD',

    -- Project type preferences
    project_types TEXT[] DEFAULT '{}',

    -- Blacklisted industries/keywords
    blacklist_industries TEXT[] DEFAULT '{}',
    blacklist_keywords TEXT[] DEFAULT '{}',

    -- Discovery settings
    auto_discovery_enabled BOOLEAN DEFAULT true,
    discovery_frequency TEXT DEFAULT 'daily', -- realtime, daily, weekly
    max_discoveries_per_day INTEGER DEFAULT 20,

    -- Metadata
    is_configured BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(user_id)
);

-- =============================================
-- TABLE: intent_companies
-- Companies being tracked for intent signals
-- =============================================
CREATE TABLE IF NOT EXISTS intent_companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Company identification
    company_name TEXT NOT NULL,
    domain TEXT,
    linkedin_url TEXT,
    website TEXT,
    logo_url TEXT,

    -- Company details
    industry TEXT,
    company_size TEXT, -- 1-10, 11-50, 51-200, 201-500, 500+
    employee_count INTEGER,
    headquarters_location TEXT,
    founded_year INTEGER,
    company_type TEXT, -- startup, scaleup, enterprise, agency

    -- Tech stack (detected)
    tech_stack TEXT[] DEFAULT '{}',

    -- Scoring
    current_score INTEGER DEFAULT 0, -- 0-100
    previous_score INTEGER DEFAULT 0,
    score_trend TEXT DEFAULT 'stable', -- rising, falling, stable
    score_updated_at TIMESTAMPTZ,

    -- ICP matching
    icp_match_score INTEGER DEFAULT 0, -- 0-100

    -- Status
    status TEXT DEFAULT 'watching', -- watching, hot, contacted, converted, archived
    added_via TEXT DEFAULT 'manual', -- manual, discovery, import, extension

    -- Key contacts (JSONB array)
    key_contacts JSONB DEFAULT '[]',

    -- Notes and tags
    notes TEXT,
    tags TEXT[] DEFAULT '{}',

    -- Tracking
    last_signal_at TIMESTAMPTZ,
    signals_count INTEGER DEFAULT 0,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Unique constraint per user per company
    UNIQUE(user_id, company_name, domain)
);

-- =============================================
-- TABLE: intent_signals
-- Detected signals for tracked companies
-- =============================================
CREATE TABLE IF NOT EXISTS intent_signals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES intent_companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Signal classification
    signal_type TEXT NOT NULL, -- job_posting, funding, leadership_change, tech_mention, hiring_surge, etc.
    signal_category TEXT NOT NULL, -- hiring, funding, technology, dissatisfaction, timing

    -- Signal details
    signal_title TEXT NOT NULL,
    signal_description TEXT,
    signal_data JSONB DEFAULT '{}', -- Raw data from source

    -- Source information
    signal_source TEXT NOT NULL, -- linkedin, indeed, crunchbase, news, twitter, etc.
    source_url TEXT,

    -- Scoring contribution
    signal_strength INTEGER DEFAULT 5, -- 1-10
    score_contribution INTEGER DEFAULT 0, -- Calculated contribution to overall score

    -- Timing
    detected_at TIMESTAMPTZ DEFAULT NOW(),
    event_date TIMESTAMPTZ, -- When the actual event occurred
    expires_at TIMESTAMPTZ, -- When signal becomes stale

    -- Status
    is_processed BOOLEAN DEFAULT false,
    is_dismissed BOOLEAN DEFAULT false,

    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: intent_score_history
-- Historical score tracking for trend analysis
-- =============================================
CREATE TABLE IF NOT EXISTS intent_score_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES intent_companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Score snapshot
    score INTEGER NOT NULL,
    icp_match_score INTEGER,

    -- Breakdown by category
    hiring_score INTEGER DEFAULT 0,
    funding_score INTEGER DEFAULT 0,
    technology_score INTEGER DEFAULT 0,
    dissatisfaction_score INTEGER DEFAULT 0,
    timing_score INTEGER DEFAULT 0,

    -- Active signals at this point
    signals_snapshot JSONB DEFAULT '[]',
    signals_count INTEGER DEFAULT 0,

    -- Timestamp
    recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: intent_discoveries
-- Auto-discovered companies matching ICP
-- =============================================
CREATE TABLE IF NOT EXISTS intent_discoveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Company information (before adding to watchlist)
    company_name TEXT NOT NULL,
    domain TEXT,
    linkedin_url TEXT,
    website TEXT,

    -- Company details
    industry TEXT,
    company_size TEXT,
    location TEXT,
    tech_stack TEXT[] DEFAULT '{}',

    -- Scoring
    icp_match_score INTEGER DEFAULT 0, -- 0-100
    intent_score INTEGER DEFAULT 0, -- 0-100
    combined_score INTEGER DEFAULT 0, -- Weighted combination

    -- Discovery reason
    discovery_reason TEXT, -- Why this company was discovered
    discovery_signals JSONB DEFAULT '[]', -- Signals that triggered discovery

    -- Status
    status TEXT DEFAULT 'new', -- new, added, dismissed, snoozed
    snoozed_until TIMESTAMPTZ,

    -- Action tracking
    actioned_at TIMESTAMPTZ,
    added_company_id UUID REFERENCES intent_companies(id) ON DELETE SET NULL,

    -- Timestamps
    discovered_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: whatsapp_settings
-- User's WhatsApp notification configuration
-- =============================================
CREATE TABLE IF NOT EXISTS whatsapp_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Phone configuration
    phone_number TEXT,
    country_code TEXT DEFAULT '+92',
    is_verified BOOLEAN DEFAULT false,
    verification_code TEXT,
    verification_expires_at TIMESTAMPTZ,
    verified_at TIMESTAMPTZ,

    -- Alert preferences (which alerts to send)
    alert_hot_lead BOOLEAN DEFAULT true,
    alert_new_discovery BOOLEAN DEFAULT true,
    alert_score_spike BOOLEAN DEFAULT true,
    alert_funding BOOLEAN DEFAULT true,
    alert_daily_digest BOOLEAN DEFAULT false,
    alert_weekly_report BOOLEAN DEFAULT false,

    -- Thresholds
    hot_lead_threshold INTEGER DEFAULT 80, -- Score threshold for hot lead alerts
    score_spike_threshold INTEGER DEFAULT 15, -- Minimum score jump for spike alerts

    -- Quiet hours
    quiet_hours_enabled BOOLEAN DEFAULT true,
    quiet_hours_start TIME DEFAULT '22:00',
    quiet_hours_end TIME DEFAULT '08:00',
    timezone TEXT DEFAULT 'Asia/Karachi',

    -- Rate limiting
    max_daily_alerts INTEGER DEFAULT 10,
    alerts_sent_today INTEGER DEFAULT 0,
    last_alert_date DATE,

    -- Digest preferences
    daily_digest_time TIME DEFAULT '09:00',
    weekly_report_day INTEGER DEFAULT 1, -- 1=Monday
    weekly_report_time TIME DEFAULT '09:00',

    -- Status
    is_enabled BOOLEAN DEFAULT false,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(user_id)
);

-- =============================================
-- TABLE: intent_notifications
-- Notification logs and status
-- =============================================
CREATE TABLE IF NOT EXISTS intent_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Related entities
    company_id UUID REFERENCES intent_companies(id) ON DELETE SET NULL,
    discovery_id UUID REFERENCES intent_discoveries(id) ON DELETE SET NULL,
    signal_id UUID REFERENCES intent_signals(id) ON DELETE SET NULL,

    -- Notification details
    notification_type TEXT NOT NULL, -- hot_lead, discovery, score_spike, funding, daily_digest, weekly_report
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}', -- Additional data for the notification

    -- Delivery channels
    channel TEXT NOT NULL, -- in_app, whatsapp, email

    -- Status
    status TEXT DEFAULT 'pending', -- pending, sent, delivered, failed, read
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    failed_reason TEXT,

    -- WhatsApp specific
    whatsapp_message_id TEXT,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: intent_data_sources
-- Configuration for data collection sources
-- =============================================
CREATE TABLE IF NOT EXISTS intent_data_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Source configuration
    source_type TEXT NOT NULL, -- linkedin, indeed, adzuna, crunchbase, google_news, etc.
    is_enabled BOOLEAN DEFAULT true,

    -- API credentials (encrypted)
    api_key_encrypted TEXT,
    api_secret_encrypted TEXT,

    -- Rate limiting
    requests_per_hour INTEGER DEFAULT 100,
    requests_today INTEGER DEFAULT 0,
    last_request_at TIMESTAMPTZ,

    -- Sync status
    last_sync_at TIMESTAMPTZ,
    last_sync_status TEXT, -- success, partial, failed
    last_sync_error TEXT,

    -- Settings
    sync_frequency TEXT DEFAULT 'daily', -- realtime, hourly, daily

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(user_id, source_type)
);

-- =============================================
-- INDEXES
-- =============================================

-- user_icp_config indexes
CREATE INDEX IF NOT EXISTS idx_user_icp_config_user_id ON user_icp_config(user_id);

-- intent_companies indexes
CREATE INDEX IF NOT EXISTS idx_intent_companies_user_id ON intent_companies(user_id);
CREATE INDEX IF NOT EXISTS idx_intent_companies_status ON intent_companies(status);
CREATE INDEX IF NOT EXISTS idx_intent_companies_current_score ON intent_companies(current_score DESC);
CREATE INDEX IF NOT EXISTS idx_intent_companies_icp_match ON intent_companies(icp_match_score DESC);
CREATE INDEX IF NOT EXISTS idx_intent_companies_industry ON intent_companies(industry);
CREATE INDEX IF NOT EXISTS idx_intent_companies_score_trend ON intent_companies(score_trend);
CREATE INDEX IF NOT EXISTS idx_intent_companies_last_signal ON intent_companies(last_signal_at DESC);

-- intent_signals indexes
CREATE INDEX IF NOT EXISTS idx_intent_signals_company_id ON intent_signals(company_id);
CREATE INDEX IF NOT EXISTS idx_intent_signals_user_id ON intent_signals(user_id);
CREATE INDEX IF NOT EXISTS idx_intent_signals_type ON intent_signals(signal_type);
CREATE INDEX IF NOT EXISTS idx_intent_signals_category ON intent_signals(signal_category);
CREATE INDEX IF NOT EXISTS idx_intent_signals_source ON intent_signals(signal_source);
CREATE INDEX IF NOT EXISTS idx_intent_signals_detected_at ON intent_signals(detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_intent_signals_expires_at ON intent_signals(expires_at);

-- intent_score_history indexes
CREATE INDEX IF NOT EXISTS idx_intent_score_history_company_id ON intent_score_history(company_id);
CREATE INDEX IF NOT EXISTS idx_intent_score_history_recorded_at ON intent_score_history(recorded_at DESC);

-- intent_discoveries indexes
CREATE INDEX IF NOT EXISTS idx_intent_discoveries_user_id ON intent_discoveries(user_id);
CREATE INDEX IF NOT EXISTS idx_intent_discoveries_status ON intent_discoveries(status);
CREATE INDEX IF NOT EXISTS idx_intent_discoveries_combined_score ON intent_discoveries(combined_score DESC);
CREATE INDEX IF NOT EXISTS idx_intent_discoveries_discovered_at ON intent_discoveries(discovered_at DESC);

-- whatsapp_settings indexes
CREATE INDEX IF NOT EXISTS idx_whatsapp_settings_user_id ON whatsapp_settings(user_id);

-- intent_notifications indexes
CREATE INDEX IF NOT EXISTS idx_intent_notifications_user_id ON intent_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_intent_notifications_type ON intent_notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_intent_notifications_status ON intent_notifications(status);
CREATE INDEX IF NOT EXISTS idx_intent_notifications_channel ON intent_notifications(channel);
CREATE INDEX IF NOT EXISTS idx_intent_notifications_created_at ON intent_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intent_notifications_read_at ON intent_notifications(read_at);

-- intent_data_sources indexes
CREATE INDEX IF NOT EXISTS idx_intent_data_sources_user_id ON intent_data_sources(user_id);
CREATE INDEX IF NOT EXISTS idx_intent_data_sources_type ON intent_data_sources(source_type);

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

-- Enable RLS on all tables
ALTER TABLE user_icp_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_score_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_discoveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_data_sources ENABLE ROW LEVEL SECURITY;

-- user_icp_config policies
CREATE POLICY "Users can view own ICP config" ON user_icp_config
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own ICP config" ON user_icp_config
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own ICP config" ON user_icp_config
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own ICP config" ON user_icp_config
    FOR DELETE USING (auth.uid() = user_id);

-- intent_companies policies
CREATE POLICY "Users can view own intent companies" ON intent_companies
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own intent companies" ON intent_companies
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own intent companies" ON intent_companies
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own intent companies" ON intent_companies
    FOR DELETE USING (auth.uid() = user_id);

-- intent_signals policies
CREATE POLICY "Users can view own intent signals" ON intent_signals
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own intent signals" ON intent_signals
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own intent signals" ON intent_signals
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own intent signals" ON intent_signals
    FOR DELETE USING (auth.uid() = user_id);

-- intent_score_history policies
CREATE POLICY "Users can view own score history" ON intent_score_history
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own score history" ON intent_score_history
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- intent_discoveries policies
CREATE POLICY "Users can view own discoveries" ON intent_discoveries
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own discoveries" ON intent_discoveries
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own discoveries" ON intent_discoveries
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own discoveries" ON intent_discoveries
    FOR DELETE USING (auth.uid() = user_id);

-- whatsapp_settings policies
CREATE POLICY "Users can view own whatsapp settings" ON whatsapp_settings
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own whatsapp settings" ON whatsapp_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own whatsapp settings" ON whatsapp_settings
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own whatsapp settings" ON whatsapp_settings
    FOR DELETE USING (auth.uid() = user_id);

-- intent_notifications policies
CREATE POLICY "Users can view own notifications" ON intent_notifications
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own notifications" ON intent_notifications
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON intent_notifications
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own notifications" ON intent_notifications
    FOR DELETE USING (auth.uid() = user_id);

-- intent_data_sources policies
CREATE POLICY "Users can view own data sources" ON intent_data_sources
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own data sources" ON intent_data_sources
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own data sources" ON intent_data_sources
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own data sources" ON intent_data_sources
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- TRIGGERS
-- =============================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_intent_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_icp_config_updated_at
    BEFORE UPDATE ON user_icp_config
    FOR EACH ROW EXECUTE FUNCTION update_intent_updated_at();

CREATE TRIGGER update_intent_companies_updated_at
    BEFORE UPDATE ON intent_companies
    FOR EACH ROW EXECUTE FUNCTION update_intent_updated_at();

CREATE TRIGGER update_whatsapp_settings_updated_at
    BEFORE UPDATE ON whatsapp_settings
    FOR EACH ROW EXECUTE FUNCTION update_intent_updated_at();

CREATE TRIGGER update_intent_data_sources_updated_at
    BEFORE UPDATE ON intent_data_sources
    FOR EACH ROW EXECUTE FUNCTION update_intent_updated_at();

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to calculate combined discovery score
CREATE OR REPLACE FUNCTION calculate_combined_score(icp_score INTEGER, intent_score INTEGER)
RETURNS INTEGER AS $$
BEGIN
    -- ICP weight: 40%, Intent weight: 60%
    RETURN ROUND((icp_score * 0.4) + (intent_score * 0.6));
END;
$$ LANGUAGE plpgsql;

-- Function to determine score trend
CREATE OR REPLACE FUNCTION determine_score_trend(current_score INTEGER, previous_score INTEGER)
RETURNS TEXT AS $$
BEGIN
    IF current_score > previous_score + 10 THEN
        RETURN 'rising';
    ELSIF current_score < previous_score - 10 THEN
        RETURN 'falling';
    ELSE
        RETURN 'stable';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to reset daily alert count
CREATE OR REPLACE FUNCTION reset_daily_whatsapp_alerts()
RETURNS void AS $$
BEGIN
    UPDATE whatsapp_settings
    SET alerts_sent_today = 0, last_alert_date = CURRENT_DATE
    WHERE last_alert_date < CURRENT_DATE OR last_alert_date IS NULL;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- COMMENTS
-- =============================================

COMMENT ON TABLE user_icp_config IS 'User Ideal Client Profile configuration for auto-discovery';
COMMENT ON TABLE intent_companies IS 'Companies being tracked for intent signals';
COMMENT ON TABLE intent_signals IS 'Individual signals detected for companies';
COMMENT ON TABLE intent_score_history IS 'Historical intent scores for trend analysis';
COMMENT ON TABLE intent_discoveries IS 'Auto-discovered companies matching user ICP';
COMMENT ON TABLE whatsapp_settings IS 'WhatsApp notification preferences and configuration';
COMMENT ON TABLE intent_notifications IS 'All notifications sent across channels';
COMMENT ON TABLE intent_data_sources IS 'Data collection source configurations';
