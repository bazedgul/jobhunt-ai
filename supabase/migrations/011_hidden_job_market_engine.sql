-- ==============================================================================
-- Migration: 011_hidden_job_market_engine.sql
-- Description: Hidden Job Market Engine Schema, RLS, & DB-Level Tier Limits
-- Spec Reference: docs/01-hidden-job-market-engine.md
--
-- Rollback Instructions:
--   DROP TRIGGER IF EXISTS trg_check_target_company_limit ON public.target_companies;
--   DROP FUNCTION IF EXISTS check_target_company_limit();
--   DROP TABLE IF EXISTS public.job_runs CASCADE;
--   DROP TABLE IF EXISTS public.hiring_manager_candidates CASCADE;
--   DROP TABLE IF EXISTS public.warm_intros CASCADE;
--   DROP TABLE IF EXISTS public.network_connections CASCADE;
--   DROP TABLE IF EXISTS public.hiring_scores CASCADE;
--   DROP TABLE IF EXISTS public.company_signals CASCADE;
--   DROP TABLE IF EXISTS public.target_companies CASCADE;
-- ==============================================================================

-- 1. Create target_companies table
CREATE TABLE IF NOT EXISTS public.target_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  domain TEXT,                       -- Normalized domain (e.g. 'stripe.com')
  careers_url TEXT,                  -- Optional manual or detected careers page URL
  github_org TEXT,                   -- GitHub organization name (e.g. 'stripe')
  source TEXT NOT NULL DEFAULT 'manual', -- 'manual', 'map_discovery', 'job_board', 'import'
  priority INTEGER NOT NULL DEFAULT 3,   -- 1 (high) .. 5 (low)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_user_target_company_domain UNIQUE (user_id, domain)
);

CREATE INDEX IF NOT EXISTS idx_target_companies_user_priority ON public.target_companies(user_id, priority);
CREATE INDEX IF NOT EXISTS idx_target_companies_domain ON public.target_companies(domain);

-- 2. Create company_signals table
CREATE TABLE IF NOT EXISTS public.company_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.target_companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,                -- 'careers_change', 'new_role_page', 'gh_new_repo', 'gh_contrib_growth', 'hn_mention', 'funding', 'news_expansion', 'exec_hire'
  strength NUMERIC NOT NULL DEFAULT 0.5, -- 0.0 .. 1.0 confidence/intensity
  summary TEXT,
  evidence_url TEXT,
  dedupe_key TEXT NOT NULL,          -- Deterministic hash(type + url + date bucket)
  detected_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_company_signal_dedupe UNIQUE (company_id, dedupe_key)
);

CREATE INDEX IF NOT EXISTS idx_company_signals_user ON public.company_signals(user_id, detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_company_signals_company ON public.company_signals(company_id, detected_at DESC);

-- 3. Create hiring_scores table
CREATE TABLE IF NOT EXISTS public.hiring_scores (
  company_id UUID PRIMARY KEY REFERENCES public.target_companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score NUMERIC NOT NULL DEFAULT 0,  -- 0 .. 100 hiring likelihood score
  reasons JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{ "signal_type": "...", "weight": 0.5, "note": "..." }]
  computed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hiring_scores_user_score ON public.hiring_scores(user_id, score DESC);

-- 4. Create network_connections table
CREATE TABLE IF NOT EXISTS public.network_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  company_raw TEXT,
  company_norm TEXT,                 -- Normalized for company name matching
  position TEXT,
  connected_on DATE,
  profile_url TEXT,
  imported_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_network_connections_user_company ON public.network_connections(user_id, company_norm);

-- 5. Create warm_intros table
CREATE TABLE IF NOT EXISTS public.warm_intros (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.target_companies(id) ON DELETE CASCADE,
  connection_id UUID REFERENCES public.network_connections(id) ON DELETE SET NULL,
  relation_type TEXT,                -- 'current_employee', 'ex_colleague', 'same_university', 'same_city', 'second_degree_guess'
  rank_score NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'suggested', -- 'suggested', 'drafted', 'sent', 'replied', 'dismissed'
  draft_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_warm_intros_user_company ON public.warm_intros(user_id, company_id);

-- 6. Create hiring_manager_candidates table
CREATE TABLE IF NOT EXISTS public.hiring_manager_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.target_companies(id) ON DELETE CASCADE,
  job_ref TEXT,                      -- Reference job id/url if discovered from JD
  name TEXT,
  title TEXT,
  source TEXT DEFAULT 'manual',      -- 'team_page', 'apollo', 'manual'
  confidence NUMERIC DEFAULT 0.5,
  contact_id UUID,                   -- Optional link to existing recruiter outreach contact
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hm_candidates_user_company ON public.hiring_manager_candidates(user_id, company_id);

-- 7. Create job_runs table
CREATE TABLE IF NOT EXISTS public.job_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name TEXT NOT NULL,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'running', -- 'running', 'success', 'failed'
  error TEXT,
  stats JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_job_runs_name_started ON public.job_runs(job_name, started_at DESC);

-- ==============================================================================
-- 8. DB-Level Tier Limit Enforcement (Requirement 1)
-- Free: max 10 companies | Pro: max 50 companies | Master: max 200 companies
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.check_target_company_limit()
RETURNS TRIGGER AS $$
DECLARE
  v_plan TEXT := 'free';
  v_limit INT := 10;
  v_count INT := 0;
BEGIN
  -- 1. Determine user subscription plan (default 'free')
  SELECT COALESCE(plan, 'free') INTO v_plan
  FROM public.user_subscriptions
  WHERE user_id = NEW.user_id AND status = 'active'
  LIMIT 1;

  IF v_plan IS NULL THEN
    v_plan := 'free';
  END IF;

  -- 2. Map plan to limits
  IF v_plan = 'master' THEN
    v_limit := 200;
  ELSIF v_plan = 'pro' THEN
    v_limit := 50;
  ELSE
    v_limit := 10;
  END IF;

  -- 3. Check existing count for this user
  SELECT COUNT(*) INTO v_count
  FROM public.target_companies
  WHERE user_id = NEW.user_id;

  -- 4. Disallow insertion beyond quota
  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'Target company limit reached for tier % (limit: %)', v_plan, v_limit
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_check_target_company_limit ON public.target_companies;
CREATE TRIGGER trg_check_target_company_limit
BEFORE INSERT ON public.target_companies
FOR EACH ROW
EXECUTE FUNCTION public.check_target_company_limit();

-- ==============================================================================
-- 9. Row Level Security (RLS) Configuration (Requirement 2)
-- Strict user isolation on all 6 user tables + authenticated access on job_runs
-- ==============================================================================

ALTER TABLE public.target_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hiring_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.network_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warm_intros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hiring_manager_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_runs ENABLE ROW LEVEL SECURITY;

-- 9.1 target_companies policies
CREATE POLICY "Users can view own target companies"
  ON public.target_companies FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own target companies"
  ON public.target_companies FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own target companies"
  ON public.target_companies FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own target companies"
  ON public.target_companies FOR DELETE
  USING (auth.uid() = user_id);

-- 9.2 company_signals policies
CREATE POLICY "Users can view own company signals"
  ON public.company_signals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own company signals"
  ON public.company_signals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own company signals"
  ON public.company_signals FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own company signals"
  ON public.company_signals FOR DELETE
  USING (auth.uid() = user_id);

-- 9.3 hiring_scores policies
CREATE POLICY "Users can view own hiring scores"
  ON public.hiring_scores FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own hiring scores"
  ON public.hiring_scores FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own hiring scores"
  ON public.hiring_scores FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own hiring scores"
  ON public.hiring_scores FOR DELETE
  USING (auth.uid() = user_id);

-- 9.4 network_connections policies
CREATE POLICY "Users can view own network connections"
  ON public.network_connections FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own network connections"
  ON public.network_connections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own network connections"
  ON public.network_connections FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own network connections"
  ON public.network_connections FOR DELETE
  USING (auth.uid() = user_id);

-- 9.5 warm_intros policies
CREATE POLICY "Users can view own warm intros"
  ON public.warm_intros FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own warm intros"
  ON public.warm_intros FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own warm intros"
  ON public.warm_intros FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own warm intros"
  ON public.warm_intros FOR DELETE
  USING (auth.uid() = user_id);

-- 9.6 hiring_manager_candidates policies
CREATE POLICY "Users can view own hiring manager candidates"
  ON public.hiring_manager_candidates FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own hiring manager candidates"
  ON public.hiring_manager_candidates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own hiring manager candidates"
  ON public.hiring_manager_candidates FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own hiring manager candidates"
  ON public.hiring_manager_candidates FOR DELETE
  USING (auth.uid() = user_id);

-- 9.7 job_runs policies (monitoring & background jobs)
CREATE POLICY "Authenticated users can view job runs"
  ON public.job_runs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can log job runs"
  ON public.job_runs FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update job runs"
  ON public.job_runs FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
