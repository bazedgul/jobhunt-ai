-- ==============================================================================
-- Migration: 016_score_history_ownership.sql
-- Description: Hidden Job Market Engine retrofit (spec-sync) — Commit 1.
--   1. Ownership integrity: a user must never be able to attach a record to a
--      target_company / network_connection that belongs to another user.
--      Enforced with BEFORE INSERT/UPDATE triggers (SECURITY DEFINER) so the
--      check is independent of the caller's RLS visibility.
--   2. hiring_score_history: append-only score snapshots so alert transitions
--      can be derived from history (spec 4.3 E) and the scoring algorithm
--      version is stored (Phase 3 acceptance).
--   3. company_signals provenance columns (spec 4.3 B): source_type,
--      source_published_at, first_seen_at, last_seen_at, collector_metadata.
--   4. hiring_alerts.feedback (spec 4.3 I): 'useful' | 'not_useful' | NULL.
--   5. hiring_scores.model_version: scoring algorithm version (spec 4.3 D).
-- Spec Reference: docs/01-hidden-job-market-engine.md (4.3, 4.4, Phase 3)
--
-- Rollback Instructions:
--   DROP TRIGGER IF EXISTS trg_company_signals_ownership ON public.company_signals;
--   DROP TRIGGER IF EXISTS trg_hiring_scores_ownership ON public.hiring_scores;
--   DROP TRIGGER IF EXISTS trg_careers_snapshots_ownership ON public.careers_snapshots;
--   DROP TRIGGER IF EXISTS trg_hiring_alerts_ownership ON public.hiring_alerts;
--   DROP TRIGGER IF EXISTS trg_hiring_manager_candidates_ownership ON public.hiring_manager_candidates;
--   DROP TRIGGER IF EXISTS trg_ats_role_snapshots_ownership ON public.ats_role_snapshots;
--   DROP TRIGGER IF EXISTS trg_hiring_score_history_ownership ON public.hiring_score_history;
--   DROP TRIGGER IF EXISTS trg_warm_intros_ownership ON public.warm_intros;
--   DROP FUNCTION IF EXISTS public.assert_company_ownership();
--   DROP FUNCTION IF EXISTS public.assert_warm_intro_ownership();
--   DROP TABLE IF EXISTS public.hiring_score_history CASCADE;
--   ALTER TABLE public.company_signals
--     DROP COLUMN IF EXISTS source_type,
--     DROP COLUMN IF EXISTS source_published_at,
--     DROP COLUMN IF EXISTS first_seen_at,
--     DROP COLUMN IF EXISTS last_seen_at,
--     DROP COLUMN IF EXISTS collector_metadata;
--   ALTER TABLE public.hiring_alerts DROP CONSTRAINT IF EXISTS hiring_alerts_feedback_check;
--   ALTER TABLE public.hiring_alerts DROP COLUMN IF EXISTS feedback;
--   ALTER TABLE public.hiring_scores DROP COLUMN IF EXISTS model_version;
-- ==============================================================================

-- ==============================================================================
-- 1. Ownership integrity functions + triggers
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.assert_company_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.company_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.target_companies
      WHERE id = NEW.company_id AND user_id = NEW.user_id
    ) THEN
      RAISE EXCEPTION 'Ownership violation: company_id % does not belong to user %',
        NEW.company_id, NEW.user_id
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.assert_warm_intro_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.company_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.target_companies
      WHERE id = NEW.company_id AND user_id = NEW.user_id
    ) THEN
      RAISE EXCEPTION 'Ownership violation: company_id % does not belong to user %',
        NEW.company_id, NEW.user_id
        USING ERRCODE = '42501';
    END IF;
  END IF;
  IF NEW.connection_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.network_connections
      WHERE id = NEW.connection_id AND user_id = NEW.user_id
    ) THEN
      RAISE EXCEPTION 'Ownership violation: connection_id % does not belong to user %',
        NEW.connection_id, NEW.user_id
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Drop-then-create so the migration is idempotent (matches migration 011 style).
DROP TRIGGER IF EXISTS trg_company_signals_ownership ON public.company_signals;
CREATE TRIGGER trg_company_signals_ownership
  BEFORE INSERT OR UPDATE ON public.company_signals
  FOR EACH ROW EXECUTE FUNCTION public.assert_company_ownership();

DROP TRIGGER IF EXISTS trg_hiring_scores_ownership ON public.hiring_scores;
CREATE TRIGGER trg_hiring_scores_ownership
  BEFORE INSERT OR UPDATE ON public.hiring_scores
  FOR EACH ROW EXECUTE FUNCTION public.assert_company_ownership();

DROP TRIGGER IF EXISTS trg_careers_snapshots_ownership ON public.careers_snapshots;
CREATE TRIGGER trg_careers_snapshots_ownership
  BEFORE INSERT OR UPDATE ON public.careers_snapshots
  FOR EACH ROW EXECUTE FUNCTION public.assert_company_ownership();

DROP TRIGGER IF EXISTS trg_hiring_alerts_ownership ON public.hiring_alerts;
CREATE TRIGGER trg_hiring_alerts_ownership
  BEFORE INSERT OR UPDATE ON public.hiring_alerts
  FOR EACH ROW EXECUTE FUNCTION public.assert_company_ownership();

DROP TRIGGER IF EXISTS trg_hiring_manager_candidates_ownership ON public.hiring_manager_candidates;
CREATE TRIGGER trg_hiring_manager_candidates_ownership
  BEFORE INSERT OR UPDATE ON public.hiring_manager_candidates
  FOR EACH ROW EXECUTE FUNCTION public.assert_company_ownership();

DROP TRIGGER IF EXISTS trg_ats_role_snapshots_ownership ON public.ats_role_snapshots;
CREATE TRIGGER trg_ats_role_snapshots_ownership
  BEFORE INSERT OR UPDATE ON public.ats_role_snapshots
  FOR EACH ROW EXECUTE FUNCTION public.assert_company_ownership();

DROP TRIGGER IF EXISTS trg_warm_intros_ownership ON public.warm_intros;
CREATE TRIGGER trg_warm_intros_ownership
  BEFORE INSERT OR UPDATE ON public.warm_intros
  FOR EACH ROW EXECUTE FUNCTION public.assert_warm_intro_ownership();

-- ==============================================================================
-- 2. hiring_score_history (spec 4.3 E)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.hiring_score_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.target_companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score NUMERIC NOT NULL DEFAULT 0,
  reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  model_version TEXT,
  computed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hiring_score_history_company
  ON public.hiring_score_history(company_id, computed_at DESC);

CREATE INDEX IF NOT EXISTS idx_hiring_score_history_user
  ON public.hiring_score_history(user_id, computed_at DESC);

ALTER TABLE public.hiring_score_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own score history"
  ON public.hiring_score_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own score history"
  ON public.hiring_score_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own score history"
  ON public.hiring_score_history FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own score history"
  ON public.hiring_score_history FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER trg_hiring_score_history_ownership
  BEFORE INSERT OR UPDATE ON public.hiring_score_history
  FOR EACH ROW EXECUTE FUNCTION public.assert_company_ownership();

-- ==============================================================================
-- 3. company_signals provenance columns (spec 4.3 B)
-- ==============================================================================
ALTER TABLE public.company_signals
  ADD COLUMN IF NOT EXISTS source_type TEXT,
  ADD COLUMN IF NOT EXISTS source_published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS first_seen_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS collector_metadata JSONB DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_company_signals_last_seen
  ON public.company_signals(user_id, last_seen_at DESC);

-- ==============================================================================
-- 4. hiring_alerts.feedback (spec 4.3 I)
-- ==============================================================================
ALTER TABLE public.hiring_alerts
  ADD COLUMN IF NOT EXISTS feedback TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'hiring_alerts_feedback_check'
  ) THEN
    ALTER TABLE public.hiring_alerts
      ADD CONSTRAINT hiring_alerts_feedback_check
      CHECK (feedback IS NULL OR feedback IN ('useful', 'not_useful'));
  END IF;
END;
$$;

-- ==============================================================================
-- 5. hiring_scores.model_version (spec 4.3 D)
-- ==============================================================================
ALTER TABLE public.hiring_scores
  ADD COLUMN IF NOT EXISTS model_version TEXT;
