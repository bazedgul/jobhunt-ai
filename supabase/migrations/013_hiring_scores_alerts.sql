-- ==============================================================================
-- Migration: 013_hiring_scores_alerts.sql
-- Description: Hiring-likelihood alert ledger + per-user hidden-market settings
--              for the Hidden Job Market Engine (Phase 3).
-- Spec Reference: docs/01-hidden-job-market-engine.md (Phase 3)
--
-- Rollback Instructions:
--   DROP TABLE IF EXISTS public.hiring_alerts CASCADE;
--   DROP TABLE IF EXISTS public.hidden_market_settings CASCADE;
-- ==============================================================================

-- 1. Alert ledger: one row per delivered in-app alert, deduped per user.
CREATE TABLE IF NOT EXISTS public.hiring_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.target_companies(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,                -- 'threshold_crossed' | 'score_jump'
  score NUMERIC NOT NULL DEFAULT 0,        -- score at alert time (0..100)
  previous_score NUMERIC,                  -- score before this run
  reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  dedupe_key TEXT NOT NULL,                -- deterministic anti-spam key
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_hiring_alert_dedupe UNIQUE (user_id, dedupe_key)
);

CREATE INDEX IF NOT EXISTS idx_hiring_alerts_user_created
  ON public.hiring_alerts(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_hiring_alerts_company
  ON public.hiring_alerts(company_id, created_at DESC);

-- 2. Per-user settings (alerts opt-out, future digest opt-in).
CREATE TABLE IF NOT EXISTS public.hidden_market_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  email_digest_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Row Level Security
ALTER TABLE public.hiring_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hidden_market_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own hiring alerts"
  ON public.hiring_alerts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own hiring alerts"
  ON public.hiring_alerts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own hiring alerts"
  ON public.hiring_alerts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own hiring alerts"
  ON public.hiring_alerts FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own hidden market settings"
  ON public.hidden_market_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own hidden market settings"
  ON public.hidden_market_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own hidden market settings"
  ON public.hidden_market_settings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
