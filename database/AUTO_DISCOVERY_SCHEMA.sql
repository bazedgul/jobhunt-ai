-- ==============================================================================
-- JobHunt AI — AUTO DISCOVERY DATABASE SCHEMA
-- Run this script in the Supabase SQL Editor
-- ==============================================================================

-- 1. Extend user_profiles with honesty guard & preference fields
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS languages JSONB DEFAULT '["English"]'::jsonb,
ADD COLUMN IF NOT EXISTS visa_notes TEXT DEFAULT '',
ADD COLUMN IF NOT EXISTS notice_period_days INTEGER DEFAULT 30,
ADD COLUMN IF NOT EXISTS salary_expectation JSONB DEFAULT '{}'::jsonb;

-- 2. Create job_sources table
CREATE TABLE IF NOT EXISTS public.job_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'greenhouse', 'lever', 'ashby', 'hiringcafe', 'remoteok', 'rss', 'gmail_alert'
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_job_sources_user_type ON public.job_sources(user_id, type);
CREATE INDEX IF NOT EXISTS idx_job_sources_enabled ON public.job_sources(enabled);

-- 3. Extend public.jobs table with deduplication and metadata fields
ALTER TABLE public.jobs
ADD COLUMN IF NOT EXISTS source_id UUID REFERENCES public.job_sources(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS external_id TEXT,
ADD COLUMN IF NOT EXISTS remote_type TEXT,
ADD COLUMN IF NOT EXISTS posted_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS fetched_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS fingerprint TEXT;

-- Deduplicate within a user's queue, without preventing another user from
-- saving the same public listing.
DO $$
BEGIN
  ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS unique_jobs_fingerprint;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_user_fingerprint_unique
  ON public.jobs(user_id, fingerprint)
  WHERE fingerprint IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_fingerprint ON public.jobs(fingerprint);
CREATE INDEX IF NOT EXISTS idx_jobs_source_id ON public.jobs(source_id);

-- 4. Create job_scores table (Cache & Detailed Score Breakdown)
CREATE TABLE IF NOT EXISTS public.job_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  hard_filter_pass BOOLEAN DEFAULT TRUE,
  reject_reason TEXT,
  score INTEGER DEFAULT 0,
  breakdown JSONB DEFAULT '{}'::jsonb,
  missing_skills TEXT[] DEFAULT '{}',
  red_flags TEXT[] DEFAULT '{}',
  reasoning TEXT,
  recommend_apply BOOLEAN DEFAULT FALSE,
  model TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_job_score_per_user UNIQUE (job_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_job_scores_user_job ON public.job_scores(user_id, job_id);
CREATE INDEX IF NOT EXISTS idx_job_scores_score ON public.job_scores(score DESC);

-- 5. Create applications table (Review Queue & Apply Assist Lifecycle)
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued', -- 'queued', 'approved', 'applied', 'viewed', 'interview', 'rejected', 'offer', 'skipped'
  tailored_note TEXT,
  resume_variant JSONB DEFAULT '{}'::jsonb,
  draft_answers JSONB DEFAULT '{}'::jsonb,
  applied_at TIMESTAMPTZ,
  followup_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_application_job_user UNIQUE (job_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_user_status ON public.applications(user_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_job ON public.applications(job_id);

-- 6. Create provider_usage table (Token & Call Budget Guard)
CREATE TABLE IF NOT EXISTS public.provider_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  request_count INTEGER NOT NULL DEFAULT 1,
  token_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_provider_usage_daily UNIQUE (provider, usage_date, user_id)
);

CREATE INDEX IF NOT EXISTS idx_provider_usage_lookup ON public.provider_usage(provider, usage_date, user_id);

-- 7. Enable Row Level Security (RLS)
ALTER TABLE public.job_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_usage ENABLE ROW LEVEL SECURITY;

-- 8. RLS Policies
DROP POLICY IF EXISTS "Users can manage their own job sources" ON public.job_sources;
CREATE POLICY "Users can manage their own job sources"
  ON public.job_sources FOR ALL
  USING (auth.uid() = user_id OR user_id IS NULL)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view and manage their job scores" ON public.job_scores;
CREATE POLICY "Users can view and manage their job scores"
  ON public.job_scores FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view and manage their applications" ON public.applications;
CREATE POLICY "Users can view and manage their applications"
  ON public.applications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view and manage their provider usage" ON public.provider_usage;
CREATE POLICY "Users can view and manage their provider usage"
  ON public.provider_usage FOR ALL
  USING (auth.uid() = user_id OR user_id IS NULL)
  WITH CHECK (auth.uid() = user_id);
