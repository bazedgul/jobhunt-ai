-- =====================================================
-- FREELANCE PLATFORM COMPLETE DATABASE SCHEMA
-- Phases 1-7: Full automation system
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. PLATFORMS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_platforms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    color VARCHAR(20) DEFAULT '#6b7280',
    logo_url TEXT,
    base_url TEXT,
    api_available BOOLEAN DEFAULT false,
    scraping_enabled BOOLEAN DEFAULT true,
    credentials_type VARCHAR(50) DEFAULT 'cookies', -- cookies, api, oauth, simple
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 2. USER PLATFORM CONNECTIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS user_platform_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    platform_id UUID NOT NULL REFERENCES freelance_platforms(id) ON DELETE CASCADE,
    is_connected BOOLEAN DEFAULT false,
    credentials JSONB DEFAULT '{}', -- Encrypted credentials
    profile_url TEXT,
    username VARCHAR(255),
    last_sync_at TIMESTAMP WITH TIME ZONE,
    sync_status VARCHAR(50) DEFAULT 'pending', -- pending, syncing, synced, error
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, platform_id)
);

-- =====================================================
-- 3. FREELANCE JOBS
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    platform_id UUID REFERENCES freelance_platforms(id),
    platform_job_id VARCHAR(255),
    title TEXT NOT NULL,
    description TEXT,
    url TEXT NOT NULL,
    client_name VARCHAR(255),
    client_country VARCHAR(100),
    client_rating DECIMAL(3,2),
    client_total_spent DECIMAL(15,2),
    client_hires INTEGER DEFAULT 0,
    budget_min DECIMAL(15,2) DEFAULT 0,
    budget_max DECIMAL(15,2) DEFAULT 0,
    budget_type VARCHAR(50) DEFAULT 'fixed', -- fixed, hourly
    duration VARCHAR(100),
    skills_required JSONB DEFAULT '[]',
    experience_level VARCHAR(50) DEFAULT 'mid', -- entry, mid, senior, expert
    posted_at TIMESTAMP WITH TIME ZONE,
    scraped_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- AI Scoring
    composite_score INTEGER DEFAULT 0,
    skill_match_score INTEGER DEFAULT 0,
    budget_score INTEGER DEFAULT 0,
    client_score INTEGER DEFAULT 0,
    competition_score INTEGER DEFAULT 0,
    ai_analysis JSONB DEFAULT '{}',

    -- Status tracking
    status VARCHAR(50) DEFAULT 'new', -- new, qualified, applied, interviewing, won, lost, skipped
    status_changed_at TIMESTAMP WITH TIME ZONE,
    skip_reason TEXT,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, platform_job_id)
);

-- =====================================================
-- 4. PROPOSALS
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_proposals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES freelance_jobs(id) ON DELETE CASCADE,

    -- Proposal content
    cover_letter TEXT NOT NULL,
    proposed_rate DECIMAL(15,2),
    rate_type VARCHAR(50) DEFAULT 'fixed', -- fixed, hourly
    estimated_duration VARCHAR(100),
    milestones JSONB DEFAULT '[]',
    questions_answers JSONB DEFAULT '[]',
    attachments JSONB DEFAULT '[]',

    -- Generation info
    template_id UUID,
    ai_generated BOOLEAN DEFAULT false,
    generation_params JSONB DEFAULT '{}',

    -- Status
    status VARCHAR(50) DEFAULT 'draft', -- draft, pending_review, approved, queued, submitted, viewed, responded, interviewing, won, lost, rejected
    status_changed_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,

    -- Outcome tracking
    submitted_at TIMESTAMP WITH TIME ZONE,
    viewed_at TIMESTAMP WITH TIME ZONE,
    responded_at TIMESTAMP WITH TIME ZONE,
    interview_scheduled_at TIMESTAMP WITH TIME ZONE,
    contract_value DECIMAL(15,2),
    outcome_notes TEXT,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 5. PROPOSAL TEMPLATES
-- =====================================================
CREATE TABLE IF NOT EXISTS proposal_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100), -- web_dev, mobile, design, writing, etc.
    template_type VARCHAR(50) DEFAULT 'professional', -- professional, friendly, direct, storytelling
    content TEXT NOT NULL,
    variables JSONB DEFAULT '[]', -- {job_title}, {client_name}, etc.
    is_default BOOLEAN DEFAULT false,
    use_count INTEGER DEFAULT 0,
    success_rate DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 6. USER FREELANCE PROFILE
-- =====================================================
CREATE TABLE IF NOT EXISTS user_freelance_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Profile info
    title VARCHAR(255),
    bio TEXT,
    hourly_rate DECIMAL(10,2),
    min_rate DECIMAL(10,2),
    experience_level VARCHAR(50) DEFAULT 'mid',
    availability VARCHAR(50) DEFAULT 'full_time', -- full_time, part_time, contract
    timezone VARCHAR(100),

    -- Skills
    skills JSONB DEFAULT '[]',
    categories JSONB DEFAULT '[]',
    languages JSONB DEFAULT '[]',

    -- Auto-apply settings
    auto_apply_enabled BOOLEAN DEFAULT false,
    auto_apply_score_threshold INTEGER DEFAULT 75,
    auto_apply_daily_limit INTEGER DEFAULT 10,
    require_review BOOLEAN DEFAULT true,

    -- Notification preferences
    notify_high_match_jobs BOOLEAN DEFAULT true,
    notify_proposal_views BOOLEAN DEFAULT true,
    notify_responses BOOLEAN DEFAULT true,

    -- Automation settings (synced from AutomationPanel)
    automation_settings JSONB DEFAULT '{}',

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 7. DAILY STATS
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_daily_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,

    jobs_found INTEGER DEFAULT 0,
    jobs_qualified INTEGER DEFAULT 0,
    proposals_sent INTEGER DEFAULT 0,
    proposals_viewed INTEGER DEFAULT 0,
    responses_received INTEGER DEFAULT 0,
    interviews_scheduled INTEGER DEFAULT 0,
    contracts_won INTEGER DEFAULT 0,
    revenue_earned DECIMAL(15,2) DEFAULT 0,

    platform_breakdown JSONB DEFAULT '{}',

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- =====================================================
-- 8. SCRAPER RUNS
-- =====================================================
CREATE TABLE IF NOT EXISTS scraper_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    platform_id UUID REFERENCES freelance_platforms(id),

    status VARCHAR(50) DEFAULT 'pending', -- pending, running, completed, failed
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,

    jobs_found INTEGER DEFAULT 0,
    jobs_new INTEGER DEFAULT 0,
    jobs_updated INTEGER DEFAULT 0,

    error_message TEXT,
    logs JSONB DEFAULT '[]',

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_user ON freelance_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_platform ON freelance_jobs(platform_id);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_status ON freelance_jobs(status);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_score ON freelance_jobs(composite_score DESC);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_scraped ON freelance_jobs(scraped_at DESC);

CREATE INDEX IF NOT EXISTS idx_freelance_proposals_user ON freelance_proposals(user_id);
CREATE INDEX IF NOT EXISTS idx_freelance_proposals_job ON freelance_proposals(job_id);
CREATE INDEX IF NOT EXISTS idx_freelance_proposals_status ON freelance_proposals(status);

CREATE INDEX IF NOT EXISTS idx_user_platform_connections_user ON user_platform_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_freelance_daily_stats_user_date ON freelance_daily_stats(user_id, date);

-- =====================================================
-- SEED DATA: PLATFORMS
-- =====================================================
INSERT INTO freelance_platforms (name, display_name, color, base_url, api_available, credentials_type)
VALUES
    ('upwork', 'Upwork', '#14a800', 'https://www.upwork.com', false, 'cookies'),
    ('freelancer', 'Freelancer.com', '#0e76a8', 'https://www.freelancer.com', true, 'api'),
    ('fiverr', 'Fiverr', '#1dbf73', 'https://www.fiverr.com', false, 'cookies'),
    ('toptal', 'Toptal', '#204ecf', 'https://www.toptal.com', false, 'simple'),
    ('guru', 'Guru', '#4285f4', 'https://www.guru.com', false, 'cookies'),
    ('peopleperhour', 'PeoplePerHour', '#00bcd4', 'https://www.peopleperhour.com', false, 'cookies'),
    ('99designs', '99designs', '#ff5722', 'https://99designs.com', false, 'simple'),
    ('designcrowd', 'DesignCrowd', '#e91e63', 'https://www.designcrowd.com', false, 'simple'),
    ('linkedin', 'LinkedIn Jobs', '#0077b5', 'https://www.linkedin.com/jobs', false, 'cookies'),
    ('remoteok', 'RemoteOK', '#ff6347', 'https://remoteok.com', false, 'simple'),
    ('weworkremotely', 'We Work Remotely', '#3b82f6', 'https://weworkremotely.com', false, 'simple'),
    ('remoteco', 'Remote.co', '#4a90d9', 'https://remote.co', false, 'simple'),
    ('flexjobs', 'FlexJobs', '#00a650', 'https://www.flexjobs.com', false, 'cookies'),
    ('simplyhired', 'SimplyHired', '#5c2d91', 'https://www.simplyhired.com', false, 'simple'),
    ('contra', 'Contra', '#000000', 'https://contra.com', false, 'simple'),
    ('arcdev', 'Arc.dev', '#7c3aed', 'https://arc.dev', false, 'simple'),
    ('workingnomads', 'Working Nomads', '#ff9800', 'https://www.workingnomads.com', false, 'simple')
ON CONFLICT (name) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    color = EXCLUDED.color,
    base_url = EXCLUDED.base_url,
    api_available = EXCLUDED.api_available,
    credentials_type = EXCLUDED.credentials_type,
    updated_at = NOW();

-- =====================================================
-- GRANTS (Required for Supabase Data API - May 2026+)
-- =====================================================

-- Grant access to anon role (unauthenticated users)
GRANT SELECT ON public.freelance_platforms TO anon;

-- Grant access to authenticated role (logged in users)
GRANT SELECT ON public.freelance_platforms TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_platform_connections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_jobs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_proposals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_templates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_freelance_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_daily_stats TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scraper_runs TO authenticated;

-- Grant full access to service_role (server-side operations)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_platforms TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_platform_connections TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_jobs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_proposals TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_templates TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_freelance_profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_daily_stats TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scraper_runs TO service_role;

-- =====================================================
-- RLS POLICIES
-- =====================================================
ALTER TABLE freelance_platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_platform_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposal_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_freelance_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE scraper_runs ENABLE ROW LEVEL SECURITY;

-- Platforms are readable by all
DROP POLICY IF EXISTS "Platforms are viewable by all" ON freelance_platforms;
CREATE POLICY "Platforms are viewable by all" ON freelance_platforms
    FOR SELECT USING (true);

-- User data policies
DROP POLICY IF EXISTS "Users can manage own connections" ON user_platform_connections;
CREATE POLICY "Users can manage own connections" ON user_platform_connections
    FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own jobs" ON freelance_jobs;
CREATE POLICY "Users can manage own jobs" ON freelance_jobs
    FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own proposals" ON freelance_proposals;
CREATE POLICY "Users can manage own proposals" ON freelance_proposals
    FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own templates" ON proposal_templates;
CREATE POLICY "Users can manage own templates" ON proposal_templates
    FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own profile" ON user_freelance_profiles;
CREATE POLICY "Users can manage own profile" ON user_freelance_profiles
    FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own stats" ON freelance_daily_stats;
CREATE POLICY "Users can view own stats" ON freelance_daily_stats
    FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own scraper runs" ON scraper_runs;
CREATE POLICY "Users can view own scraper runs" ON scraper_runs
    FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Update daily stats
CREATE OR REPLACE FUNCTION update_freelance_daily_stats()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO freelance_daily_stats (user_id, date, jobs_found)
    VALUES (NEW.user_id, CURRENT_DATE, 1)
    ON CONFLICT (user_id, date)
    DO UPDATE SET
        jobs_found = freelance_daily_stats.jobs_found + 1,
        jobs_qualified = freelance_daily_stats.jobs_qualified +
            CASE WHEN NEW.composite_score >= 70 THEN 1 ELSE 0 END;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for job stats
DROP TRIGGER IF EXISTS trigger_update_job_stats ON freelance_jobs;
CREATE TRIGGER trigger_update_job_stats
    AFTER INSERT ON freelance_jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_freelance_daily_stats();

-- Update proposal stats
CREATE OR REPLACE FUNCTION update_proposal_stats()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'submitted' AND (OLD.status IS NULL OR OLD.status != 'submitted') THEN
        UPDATE freelance_daily_stats
        SET proposals_sent = proposals_sent + 1
        WHERE user_id = NEW.user_id AND date = CURRENT_DATE;
    END IF;

    IF NEW.status = 'won' AND (OLD.status IS NULL OR OLD.status != 'won') THEN
        UPDATE freelance_daily_stats
        SET
            contracts_won = contracts_won + 1,
            revenue_earned = revenue_earned + COALESCE(NEW.contract_value, 0)
        WHERE user_id = NEW.user_id AND date = CURRENT_DATE;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for proposal stats
DROP TRIGGER IF EXISTS trigger_update_proposal_stats ON freelance_proposals;
CREATE TRIGGER trigger_update_proposal_stats
    AFTER INSERT OR UPDATE ON freelance_proposals
    FOR EACH ROW
    EXECUTE FUNCTION update_proposal_stats();

-- =====================================================
-- COMPLETE!
-- =====================================================
