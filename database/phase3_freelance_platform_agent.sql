-- =====================================================
-- PHASE 3: FREELANCE PLATFORM AGENT
-- =====================================================
-- Complete database schema for AI-powered freelance
-- job discovery and auto-proposal system
-- =====================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. SUPPORTED PLATFORMS CONFIGURATION
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_platforms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  base_url VARCHAR(255) NOT NULL,

  -- Capabilities
  api_available BOOLEAN DEFAULT FALSE,
  scraper_available BOOLEAN DEFAULT TRUE,
  rss_available BOOLEAN DEFAULT FALSE,
  rss_url VARCHAR(500),

  -- Branding
  logo_url VARCHAR(500),
  color VARCHAR(20), -- Brand color for UI

  -- Limits
  daily_limit INTEGER DEFAULT 20,
  min_delay_minutes INTEGER DEFAULT 5,
  max_proposals_per_day INTEGER DEFAULT 20,

  -- Platform-specific settings
  requires_connects BOOLEAN DEFAULT FALSE, -- Upwork
  requires_membership BOOLEAN DEFAULT FALSE, -- Some platforms
  platform_config JSONB DEFAULT '{}', -- Additional config

  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default platforms
INSERT INTO freelance_platforms (name, display_name, base_url, api_available, scraper_available, rss_available, rss_url, requires_connects, color, daily_limit) VALUES
  ('upwork', 'Upwork', 'https://www.upwork.com', TRUE, TRUE, TRUE, 'https://www.upwork.com/ab/feed/jobs/rss', TRUE, '#14a800', 20),
  ('fiverr', 'Fiverr', 'https://www.fiverr.com', FALSE, TRUE, FALSE, NULL, FALSE, '#1dbf73', 10),
  ('flexjobs', 'FlexJobs', 'https://www.flexjobs.com', FALSE, TRUE, TRUE, NULL, FALSE, '#0078d4', 15),
  ('freelancer', 'Freelancer.com', 'https://www.freelancer.com', TRUE, TRUE, FALSE, NULL, FALSE, '#29b2fe', 50),
  ('guru', 'Guru', 'https://www.guru.com', FALSE, TRUE, FALSE, NULL, FALSE, '#4db8ff', 30),
  ('peopleperhour', 'PeoplePerHour', 'https://www.peopleperhour.com', FALSE, TRUE, FALSE, NULL, FALSE, '#ff7b00', 15),
  ('toptal', 'Toptal', 'https://www.toptal.com', FALSE, TRUE, FALSE, NULL, FALSE, '#204ecf', 5),
  ('99designs', '99designs', 'https://99designs.com', FALSE, TRUE, FALSE, NULL, FALSE, '#ff7a59', 10),
  ('weworkremotely', 'We Work Remotely', 'https://weworkremotely.com', FALSE, TRUE, TRUE, 'https://weworkremotely.com/remote-jobs.rss', FALSE, '#000000', 20),
  ('remoteok', 'RemoteOK', 'https://remoteok.com', TRUE, TRUE, TRUE, 'https://remoteok.com/remote-jobs.rss', FALSE, '#2b2b2b', 25),
  ('remoteco', 'Remote.co', 'https://remote.co', FALSE, TRUE, TRUE, NULL, FALSE, '#5850ec', 20),
  ('contra', 'Contra', 'https://contra.com', FALSE, TRUE, FALSE, NULL, FALSE, '#000000', 15),
  ('arcdev', 'Arc.dev', 'https://arc.dev', FALSE, TRUE, FALSE, NULL, FALSE, '#6366f1', 10),
  ('workingnomads', 'Working Nomads', 'https://www.workingnomads.com', FALSE, TRUE, TRUE, 'https://www.workingnomads.com/jobs.rss', FALSE, '#ff6b6b', 20),
  ('simplyhired', 'SimplyHired', 'https://www.simplyhired.com', FALSE, TRUE, TRUE, NULL, FALSE, '#6558f5', 25),
  ('linkedin', 'LinkedIn Jobs', 'https://www.linkedin.com/jobs', FALSE, TRUE, FALSE, NULL, FALSE, '#0a66c2', 20)
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- 2. USER PLATFORM CREDENTIALS
-- =====================================================
CREATE TABLE IF NOT EXISTS user_platform_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_id UUID REFERENCES freelance_platforms(id) ON DELETE CASCADE,

  -- Account Info
  username VARCHAR(255),
  profile_url VARCHAR(500),

  -- API Auth
  api_key VARCHAR(500),
  api_secret VARCHAR(500),
  oauth_token TEXT,
  oauth_refresh_token TEXT,
  oauth_expires_at TIMESTAMPTZ,

  -- Cookie-based Auth (for scrapers)
  cookies_json TEXT,
  session_token TEXT,

  -- Platform-specific
  connects_available INTEGER DEFAULT 0, -- Upwork
  connects_purchased INTEGER DEFAULT 0,
  membership_tier VARCHAR(50), -- free, basic, plus, professional
  profile_completion INTEGER DEFAULT 0, -- percentage

  -- Stats from platform
  platform_rating DECIMAL(3,2),
  platform_reviews INTEGER DEFAULT 0,
  platform_earnings DECIMAL(15,2) DEFAULT 0,
  platform_jobs_completed INTEGER DEFAULT 0,
  platform_job_success_score INTEGER, -- Upwork JSS

  -- Connection status
  is_connected BOOLEAN DEFAULT FALSE,
  connection_error VARCHAR(500),
  last_verified_at TIMESTAMPTZ,
  last_sync_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, platform_id)
);

-- =====================================================
-- 3. USER FREELANCE PROFILE
-- =====================================================
CREATE TABLE IF NOT EXISTS user_freelance_profile (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,

  -- Personal Info
  display_name VARCHAR(255),
  title VARCHAR(255), -- "Full Stack Developer"
  bio TEXT,

  -- Skills (detailed)
  skills JSONB DEFAULT '[]',
  -- [{name: "React", level: "expert", years: 5, verified: true}]

  primary_skills JSONB DEFAULT '[]', -- Top 5 skills for matching
  technologies JSONB DEFAULT '[]', -- Specific tech: "PostgreSQL", "AWS Lambda"

  -- Rates
  hourly_rate_min DECIMAL(8,2) DEFAULT 25,
  hourly_rate_preferred DECIMAL(8,2) DEFAULT 50,
  hourly_rate_max DECIMAL(8,2) DEFAULT 100,
  fixed_rate_multiplier DECIMAL(3,2) DEFAULT 1.2, -- 1.2x hourly for fixed
  currency VARCHAR(10) DEFAULT 'USD',

  -- Preferences
  preferred_project_types JSONB DEFAULT '["web", "api", "mobile"]',
  preferred_industries JSONB DEFAULT '[]',
  preferred_duration JSONB DEFAULT '["short", "medium", "long"]',
  preferred_budget_min DECIMAL(10,2) DEFAULT 500,
  preferred_client_rating_min DECIMAL(3,2) DEFAULT 4.0,

  -- Exclusions
  excluded_categories JSONB DEFAULT '[]',
  excluded_keywords JSONB DEFAULT '[]',
  excluded_countries JSONB DEFAULT '[]',

  -- Portfolio
  portfolio_items JSONB DEFAULT '[]',
  -- [{title, url, description, skills: [], image_url, client_name, result}]

  resume_url VARCHAR(500),
  portfolio_url VARCHAR(500),
  github_url VARCHAR(500),
  linkedin_url VARCHAR(500),

  -- Work Preferences
  availability VARCHAR(50) DEFAULT 'full_time', -- full_time, part_time, hourly
  hours_per_week INTEGER DEFAULT 40,
  timezone VARCHAR(100),
  languages JSONB DEFAULT '["English"]',

  -- Auto-Apply Settings
  auto_apply_enabled BOOLEAN DEFAULT FALSE,
  auto_apply_score_threshold INTEGER DEFAULT 75, -- Min composite score
  auto_apply_daily_limit INTEGER DEFAULT 10,
  auto_apply_platforms JSONB DEFAULT '[]', -- Which platforms
  require_review BOOLEAN DEFAULT TRUE, -- Review before submit

  -- Statistics (aggregated)
  total_proposals_sent INTEGER DEFAULT 0,
  total_proposals_viewed INTEGER DEFAULT 0,
  total_responses_received INTEGER DEFAULT 0,
  total_interviews INTEGER DEFAULT 0,
  total_projects_won INTEGER DEFAULT 0,
  total_projects_completed INTEGER DEFAULT 0,
  total_revenue DECIMAL(15,2) DEFAULT 0,
  average_win_rate DECIMAL(5,2) DEFAULT 0,
  average_project_value DECIMAL(10,2) DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 4. SCRAPED JOBS
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_id UUID REFERENCES freelance_platforms(id),
  platform_job_id VARCHAR(255) NOT NULL,

  -- Basic Info
  title VARCHAR(500) NOT NULL,
  description TEXT,
  url VARCHAR(1000) NOT NULL,

  -- Categories
  category VARCHAR(255),
  subcategory VARCHAR(255),
  job_type VARCHAR(50), -- fixed, hourly, contract

  -- Budget
  budget_type VARCHAR(20), -- fixed, hourly
  budget_min DECIMAL(12,2),
  budget_max DECIMAL(12,2),
  budget_currency VARCHAR(10) DEFAULT 'USD',

  -- Requirements
  skills_required JSONB DEFAULT '[]',
  experience_level VARCHAR(50), -- entry, intermediate, expert
  duration VARCHAR(100), -- "1-3 months", "Less than 1 month"
  hours_per_week VARCHAR(50),

  -- Location/Remote
  is_remote BOOLEAN DEFAULT TRUE,
  location VARCHAR(255),
  timezone_required VARCHAR(100),

  -- Client Info (from platform)
  client_name VARCHAR(255),
  client_username VARCHAR(255),
  client_country VARCHAR(100),
  client_city VARCHAR(100),
  client_payment_verified BOOLEAN,
  client_email_verified BOOLEAN,
  client_total_spent DECIMAL(15,2),
  client_hire_rate INTEGER, -- percentage
  client_jobs_posted INTEGER,
  client_open_jobs INTEGER,
  client_rating DECIMAL(3,2),
  client_reviews_count INTEGER,
  client_member_since DATE,
  client_company VARCHAR(255),
  client_company_size VARCHAR(50),

  -- Competition Analysis
  proposals_count INTEGER DEFAULT 0,
  proposals_count_range VARCHAR(50), -- "10-15", "20-50"
  interviews_count INTEGER DEFAULT 0,
  invites_sent INTEGER DEFAULT 0,
  is_invite BOOLEAN DEFAULT FALSE, -- Were we invited?

  -- Extra Info
  questions JSONB DEFAULT '[]', -- Screening questions
  attachments JSONB DEFAULT '[]', -- Attached files
  connects_required INTEGER, -- Upwork
  is_featured BOOLEAN DEFAULT FALSE,
  is_urgent BOOLEAN DEFAULT FALSE,

  -- AI Calculated Scores (0-100)
  match_score INTEGER DEFAULT 0, -- Skill match
  client_quality_score INTEGER DEFAULT 0, -- Client reliability
  value_score INTEGER DEFAULT 0, -- Budget vs effort
  win_probability INTEGER DEFAULT 0, -- Likelihood to win
  urgency_score INTEGER DEFAULT 0, -- How urgent
  competition_score INTEGER DEFAULT 0, -- Lower = better
  composite_score INTEGER DEFAULT 0, -- Final weighted score

  -- Score Details (for debugging)
  score_breakdown JSONB DEFAULT '{}',
  -- {match: {score, matched_skills, missing_skills}, client: {...}, ...}

  -- AI Analysis
  ai_analysis JSONB DEFAULT '{}',
  -- {pain_points, recommended_approach, red_flags, opportunities}

  -- Status Tracking
  status VARCHAR(50) DEFAULT 'new',
  -- new, analyzed, qualified, disqualified, queued, proposed,
  -- viewed, responded, interviewing, won, lost, expired, skipped

  status_history JSONB DEFAULT '[]',
  -- [{status, timestamp, reason}]

  skip_reason VARCHAR(255),
  disqualify_reason VARCHAR(255),

  -- Timestamps
  posted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  deadline_at TIMESTAMPTZ,
  scraped_at TIMESTAMPTZ DEFAULT NOW(),
  analyzed_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, platform_id, platform_job_id)
);

-- =====================================================
-- 5. PROPOSALS
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_proposals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID REFERENCES freelance_jobs(id) ON DELETE CASCADE,

  -- Proposal Content
  cover_letter TEXT NOT NULL,
  cover_letter_html TEXT, -- Formatted version

  -- Pricing
  proposed_rate DECIMAL(10,2),
  rate_type VARCHAR(20), -- fixed, hourly
  estimated_hours INTEGER,
  estimated_duration VARCHAR(100),

  -- Milestones (for fixed projects)
  milestones JSONB DEFAULT '[]',
  -- [{title, description, amount, duration}]

  -- Attachments
  attachments JSONB DEFAULT '[]',
  -- [{type: "portfolio"|"file"|"link", url, title, description}]

  portfolio_items_used JSONB DEFAULT '[]', -- IDs of portfolio items shown

  -- Questions & Answers
  screening_answers JSONB DEFAULT '[]',
  -- [{question, answer}]

  -- AI Generation Info
  ai_generated BOOLEAN DEFAULT TRUE,
  ai_model VARCHAR(100),
  ai_prompt_used TEXT,
  ai_generation_time_ms INTEGER,
  ai_confidence_score INTEGER, -- How confident AI is

  -- Personalization
  personalization_hooks JSONB DEFAULT '[]',
  -- Things AI used to personalize: client name, specific requirement, etc.

  -- Submission
  status VARCHAR(50) DEFAULT 'draft',
  -- draft, pending_review, approved, queued, submitting, submitted,
  -- failed, viewed, responded, interviewing, won, lost, expired, withdrawn

  platform_proposal_id VARCHAR(255),
  platform_thread_id VARCHAR(255),

  queued_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  submit_attempt_count INTEGER DEFAULT 0,
  submit_error VARCHAR(500),

  -- Platform-specific
  connects_used INTEGER, -- Upwork
  boosted BOOLEAN DEFAULT FALSE,
  boost_type VARCHAR(50),

  -- Response Tracking
  viewed_at TIMESTAMPTZ,
  view_count INTEGER DEFAULT 0,

  response_received BOOLEAN DEFAULT FALSE,
  response_at TIMESTAMPTZ,
  response_type VARCHAR(50), -- message, interview_invite, rejection, offer, question
  response_content TEXT,

  -- Interview
  interview_requested BOOLEAN DEFAULT FALSE,
  interview_scheduled_at TIMESTAMPTZ,
  interview_type VARCHAR(50), -- video, audio, chat
  interview_link VARCHAR(500),
  interview_notes TEXT,
  interview_outcome VARCHAR(50), -- passed, failed, pending

  -- Outcome
  outcome VARCHAR(50), -- won, lost, withdrawn, expired, no_response
  outcome_at TIMESTAMPTZ,
  outcome_reason VARCHAR(255),

  -- If Won
  contract_id VARCHAR(255),
  contract_value DECIMAL(12,2),
  contract_started_at TIMESTAMPTZ,
  contract_completed_at TIMESTAMPTZ,

  -- Feedback
  feedback_received TEXT,
  feedback_rating DECIMAL(3,2),

  -- Review (for require_review flow)
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 6. PROPOSAL TEMPLATES
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_proposal_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  name VARCHAR(255) NOT NULL,
  description TEXT,

  -- Categorization
  category VARCHAR(100), -- web_dev, mobile, design, writing, marketing, data
  subcategory VARCHAR(100),
  tags JSONB DEFAULT '[]',

  -- Template Content
  template_content TEXT NOT NULL,
  -- Supports variables: {{client_name}}, {{project_type}}, {{my_skill}}, etc.

  -- Variables Definition
  variables JSONB DEFAULT '[]',
  -- [{name: "client_name", description: "Client's name", default: "there", required: true}]

  -- Sections (for modular templates)
  sections JSONB DEFAULT '{}',
  -- {hook: "...", understanding: "...", solution: "...", portfolio: "...", cta: "..."}

  -- Performance
  is_active BOOLEAN DEFAULT TRUE,
  use_count INTEGER DEFAULT 0,
  win_count INTEGER DEFAULT 0,
  win_rate DECIMAL(5,2),
  avg_response_rate DECIMAL(5,2),

  -- AI Improvement
  last_optimized_at TIMESTAMPTZ,
  optimization_notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 7. DAILY STATISTICS
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_daily_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,

  -- Scraping Stats
  jobs_found INTEGER DEFAULT 0,
  jobs_new INTEGER DEFAULT 0,
  jobs_qualified INTEGER DEFAULT 0, -- Passed score threshold
  jobs_disqualified INTEGER DEFAULT 0,
  jobs_expired INTEGER DEFAULT 0,

  -- Score Distribution
  avg_match_score DECIMAL(5,2),
  avg_client_quality DECIMAL(5,2),
  avg_composite_score DECIMAL(5,2),

  -- Proposal Stats
  proposals_generated INTEGER DEFAULT 0,
  proposals_reviewed INTEGER DEFAULT 0,
  proposals_approved INTEGER DEFAULT 0,
  proposals_submitted INTEGER DEFAULT 0,
  proposals_failed INTEGER DEFAULT 0,

  -- Response Stats
  proposals_viewed INTEGER DEFAULT 0,
  proposals_responded INTEGER DEFAULT 0,
  response_rate DECIMAL(5,2),
  avg_response_time_hours DECIMAL(6,2),

  -- Interview Stats
  interviews_invited INTEGER DEFAULT 0,
  interviews_scheduled INTEGER DEFAULT 0,
  interviews_completed INTEGER DEFAULT 0,
  interview_rate DECIMAL(5,2),

  -- Outcome Stats
  projects_won INTEGER DEFAULT 0,
  projects_lost INTEGER DEFAULT 0,
  win_rate DECIMAL(5,2),

  -- Revenue
  revenue_won DECIMAL(12,2) DEFAULT 0,
  revenue_completed DECIMAL(12,2) DEFAULT 0,
  avg_project_value DECIMAL(10,2),

  -- Resource Usage
  connects_spent INTEGER DEFAULT 0, -- Upwork
  connects_earned INTEGER DEFAULT 0,
  time_spent_minutes INTEGER DEFAULT 0, -- If tracked

  -- Platform Breakdown
  stats_by_platform JSONB DEFAULT '{}',
  -- {upwork: {found: 50, submitted: 5, won: 1}, fiverr: {...}}

  -- Skill Performance
  stats_by_skill JSONB DEFAULT '{}',
  -- {react: {proposals: 10, wins: 3, rate: 30}, nodejs: {...}}

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, date)
);

-- =====================================================
-- 8. SCRAPER RUNS (MONITORING)
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_scraper_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  platform_id UUID REFERENCES freelance_platforms(id),

  -- Run Info
  run_type VARCHAR(50) DEFAULT 'scheduled', -- scheduled, manual, retry
  status VARCHAR(50), -- queued, running, completed, failed, partial

  -- Timing
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_ms INTEGER,

  -- Results
  pages_scraped INTEGER DEFAULT 0,
  jobs_found INTEGER DEFAULT 0,
  jobs_new INTEGER DEFAULT 0,
  jobs_updated INTEGER DEFAULT 0,
  jobs_expired INTEGER DEFAULT 0,

  -- Errors
  error_count INTEGER DEFAULT 0,
  errors JSONB DEFAULT '[]', -- [{message, page, timestamp}]
  error_message TEXT, -- Final error if failed

  -- Rate Limit Info
  rate_limited BOOLEAN DEFAULT FALSE,
  rate_limit_until TIMESTAMPTZ,

  -- Search Criteria Used
  search_criteria JSONB DEFAULT '{}',
  -- {keywords, category, budget_min, skills, etc.}

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 9. JOB ALERTS / SAVED SEARCHES
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_saved_searches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  name VARCHAR(255) NOT NULL,

  -- Search Criteria
  platforms JSONB DEFAULT '[]', -- Which platforms to search
  keywords JSONB DEFAULT '[]',
  skills JSONB DEFAULT '[]',
  categories JSONB DEFAULT '[]',

  -- Filters
  budget_min DECIMAL(10,2),
  budget_max DECIMAL(10,2),
  budget_type VARCHAR(20), -- fixed, hourly, any
  experience_level JSONB DEFAULT '[]', -- entry, intermediate, expert
  client_rating_min DECIMAL(3,2),
  client_payment_verified BOOLEAN,
  posted_within_hours INTEGER DEFAULT 24,

  -- Exclusions
  exclude_keywords JSONB DEFAULT '[]',
  exclude_clients JSONB DEFAULT '[]', -- Client IDs to exclude

  -- Alert Settings
  is_active BOOLEAN DEFAULT TRUE,
  alert_frequency VARCHAR(50) DEFAULT 'realtime', -- realtime, hourly, daily
  alert_email BOOLEAN DEFAULT TRUE,
  alert_push BOOLEAN DEFAULT TRUE,
  alert_whatsapp BOOLEAN DEFAULT FALSE,

  -- Auto-Apply
  auto_apply BOOLEAN DEFAULT FALSE,
  auto_apply_score_threshold INTEGER DEFAULT 80,

  -- Stats
  jobs_matched INTEGER DEFAULT 0,
  last_run_at TIMESTAMPTZ,
  last_match_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 10. CLIENT BLACKLIST / FAVORITES
-- =====================================================
CREATE TABLE IF NOT EXISTS freelance_client_list (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Client Info
  platform_id UUID REFERENCES freelance_platforms(id),
  client_username VARCHAR(255),
  client_name VARCHAR(255),
  client_company VARCHAR(255),

  -- List Type
  list_type VARCHAR(50) NOT NULL, -- blacklist, favorite, watchlist

  -- Reason
  reason VARCHAR(255),
  notes TEXT,

  -- If favorite, extra info
  favorite_score INTEGER,
  worked_before BOOLEAN DEFAULT FALSE,
  total_projects_together INTEGER DEFAULT 0,
  total_earnings_from DECIMAL(12,2) DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, platform_id, client_username, list_type)
);

-- =====================================================
-- 11. INTEGRATION WITH INTENT SYSTEM
-- =====================================================
-- Link freelance jobs to intent companies (when same company found)
CREATE TABLE IF NOT EXISTS freelance_intent_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  freelance_job_id UUID REFERENCES freelance_jobs(id) ON DELETE CASCADE,
  intent_company_id UUID, -- References intent_companies if exists

  -- Match Info
  match_type VARCHAR(50), -- company_name, domain, client_name
  match_confidence INTEGER, -- 0-100

  -- Combined Score Boost
  cross_source_boost INTEGER DEFAULT 0,
  combined_score INTEGER,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(freelance_job_id, intent_company_id)
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_user ON freelance_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_platform ON freelance_jobs(platform_id);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_status ON freelance_jobs(status);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_composite_score ON freelance_jobs(composite_score DESC);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_posted_at ON freelance_jobs(posted_at DESC);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_scraped_at ON freelance_jobs(scraped_at DESC);
CREATE INDEX IF NOT EXISTS idx_freelance_jobs_match_score ON freelance_jobs(match_score DESC);

CREATE INDEX IF NOT EXISTS idx_freelance_proposals_user ON freelance_proposals(user_id);
CREATE INDEX IF NOT EXISTS idx_freelance_proposals_job ON freelance_proposals(job_id);
CREATE INDEX IF NOT EXISTS idx_freelance_proposals_status ON freelance_proposals(status);
CREATE INDEX IF NOT EXISTS idx_freelance_proposals_submitted ON freelance_proposals(submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_freelance_daily_stats_user_date ON freelance_daily_stats(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_freelance_scraper_runs_user ON freelance_scraper_runs(user_id);
CREATE INDEX IF NOT EXISTS idx_freelance_scraper_runs_platform ON freelance_scraper_runs(platform_id);

CREATE INDEX IF NOT EXISTS idx_user_platform_credentials_user ON user_platform_credentials(user_id);
CREATE INDEX IF NOT EXISTS idx_freelance_client_list_user ON freelance_client_list(user_id, list_type);
CREATE INDEX IF NOT EXISTS idx_freelance_saved_searches_user ON freelance_saved_searches(user_id);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================
ALTER TABLE freelance_platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_platform_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_freelance_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_proposal_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_scraper_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_saved_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_client_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelance_intent_links ENABLE ROW LEVEL SECURITY;

-- Everyone can view platforms (public data)
CREATE POLICY "Platforms are viewable by everyone"
  ON freelance_platforms FOR SELECT
  USING (true);

-- Users can only access their own data
CREATE POLICY "Users can manage their own credentials"
  ON user_platform_credentials FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own profile"
  ON user_freelance_profile FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own jobs"
  ON freelance_jobs FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own proposals"
  ON freelance_proposals FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own templates"
  ON freelance_proposal_templates FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own stats"
  ON freelance_daily_stats FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own scraper runs"
  ON freelance_scraper_runs FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own saved searches"
  ON freelance_saved_searches FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own client lists"
  ON freelance_client_list FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own intent links"
  ON freelance_intent_links FOR ALL
  USING (auth.uid() = user_id);

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function to update daily stats
CREATE OR REPLACE FUNCTION update_freelance_daily_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert or update daily stats when proposals change
  INSERT INTO freelance_daily_stats (user_id, date)
  VALUES (NEW.user_id, CURRENT_DATE)
  ON CONFLICT (user_id, date) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for proposal changes
CREATE TRIGGER trigger_update_freelance_stats
  AFTER INSERT OR UPDATE ON freelance_proposals
  FOR EACH ROW
  EXECUTE FUNCTION update_freelance_daily_stats();

-- Function to calculate composite score
CREATE OR REPLACE FUNCTION calculate_composite_score(
  match_score INTEGER,
  client_quality_score INTEGER,
  value_score INTEGER,
  win_probability INTEGER,
  urgency_score INTEGER,
  competition_score INTEGER
)
RETURNS INTEGER AS $$
BEGIN
  -- Weighted average
  -- Match: 40%, Client: 25%, Value: 15%, Win Prob: 10%, Urgency: 5%, Competition: 5%
  -- Note: competition_score is inverted (lower = better, so we use 100 - competition)
  RETURN ROUND(
    match_score * 0.40 +
    client_quality_score * 0.25 +
    value_score * 0.15 +
    win_probability * 0.10 +
    urgency_score * 0.05 +
    (100 - competition_score) * 0.05
  );
END;
$$ LANGUAGE plpgsql;

-- Function to auto-update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all tables
CREATE TRIGGER update_freelance_platforms_updated_at
  BEFORE UPDATE ON freelance_platforms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_platform_credentials_updated_at
  BEFORE UPDATE ON user_platform_credentials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_freelance_profile_updated_at
  BEFORE UPDATE ON user_freelance_profile
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_freelance_jobs_updated_at
  BEFORE UPDATE ON freelance_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_freelance_proposals_updated_at
  BEFORE UPDATE ON freelance_proposals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_freelance_proposal_templates_updated_at
  BEFORE UPDATE ON freelance_proposal_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_freelance_saved_searches_updated_at
  BEFORE UPDATE ON freelance_saved_searches
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_freelance_client_list_updated_at
  BEFORE UPDATE ON freelance_client_list
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- SAMPLE DATA FOR TESTING (Optional)
-- =====================================================
-- Uncomment to insert test data

/*
INSERT INTO user_freelance_profile (user_id, display_name, title, skills, hourly_rate_preferred)
SELECT
  id,
  'Test User',
  'Full Stack Developer',
  '[{"name": "React", "level": "expert", "years": 5}, {"name": "Node.js", "level": "expert", "years": 4}]'::jsonb,
  50.00
FROM auth.users
LIMIT 1
ON CONFLICT (user_id) DO NOTHING;
*/

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Phase 3: Freelance Platform Agent';
  RAISE NOTICE 'Database schema created successfully!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Tables created:';
  RAISE NOTICE '  - freelance_platforms (16 platforms)';
  RAISE NOTICE '  - user_platform_credentials';
  RAISE NOTICE '  - user_freelance_profile';
  RAISE NOTICE '  - freelance_jobs';
  RAISE NOTICE '  - freelance_proposals';
  RAISE NOTICE '  - freelance_proposal_templates';
  RAISE NOTICE '  - freelance_daily_stats';
  RAISE NOTICE '  - freelance_scraper_runs';
  RAISE NOTICE '  - freelance_saved_searches';
  RAISE NOTICE '  - freelance_client_list';
  RAISE NOTICE '  - freelance_intent_links';
  RAISE NOTICE '========================================';
END $$;
