-- ==============================================================================
-- Migration: 018_alerts_jobruns_provenance.sql
-- Description: Hidden Job Market Engine retrofit — complete the remaining
--              approved-spec schema columns (Commit 4, final pass).
--   1. hiring_alerts (spec 4.3 I): related_signal_id, score_history_id and
--      delivery_status so an alert can point at the signal / score snapshot
--      that triggered it and its delivery state can be tracked.
--   2. job_runs (spec 4.3 J): processed_count and retry_count, plus a checked
--      status vocabulary for safe monitoring.
--   3. hiring_manager_candidates (spec 4.3 H): evidence_url, match_reason and
--      last_verified_at. NOTE: the columns are added for schema completeness,
--      but the Phase 5 discovery writers are NOT implemented (see spec status).
-- Spec Reference: docs/01-hidden-job-market-engine.md (4.3 H/I/J, 4.4, Phase 3)
--
-- Rollback Instructions:
--   DROP TRIGGER IF EXISTS trg_hiring_alerts_reference_ownership ON public.hiring_alerts;
--   DROP FUNCTION IF EXISTS public.assert_alert_reference_ownership();
--   DROP INDEX IF EXISTS public.idx_hiring_alerts_related_signal;
--   DROP INDEX IF EXISTS public.idx_hiring_alerts_score_history;
--   DROP INDEX IF EXISTS public.idx_hiring_alerts_delivery_status;
--   ALTER TABLE public.hiring_alerts DROP CONSTRAINT IF EXISTS hiring_alerts_delivery_status_check;
--   ALTER TABLE public.hiring_alerts
--     DROP COLUMN IF EXISTS related_signal_id,
--     DROP COLUMN IF EXISTS score_history_id,
--     DROP COLUMN IF EXISTS delivery_status;
--   ALTER TABLE public.job_runs DROP CONSTRAINT IF EXISTS job_runs_status_check;
--   ALTER TABLE public.job_runs
--     DROP COLUMN IF EXISTS processed_count,
--     DROP COLUMN IF EXISTS retry_count;
--   ALTER TABLE public.hiring_manager_candidates
--     DROP COLUMN IF EXISTS evidence_url,
--     DROP COLUMN IF EXISTS match_reason,
--     DROP COLUMN IF EXISTS last_verified_at;
-- ==============================================================================

-- ==============================================================================
-- 1. hiring_alerts provenance + delivery state (spec 4.3 I)
-- ==============================================================================
ALTER TABLE public.hiring_alerts
  ADD COLUMN IF NOT EXISTS related_signal_id UUID
    REFERENCES public.company_signals(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS score_history_id UUID
    REFERENCES public.hiring_score_history(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivery_status TEXT NOT NULL DEFAULT 'pending';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'hiring_alerts_delivery_status_check'
  ) THEN
    ALTER TABLE public.hiring_alerts
      ADD CONSTRAINT hiring_alerts_delivery_status_check
      CHECK (delivery_status IN ('pending', 'delivered', 'failed', 'skipped'));
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_hiring_alerts_related_signal
  ON public.hiring_alerts(related_signal_id)
  WHERE related_signal_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_hiring_alerts_score_history
  ON public.hiring_alerts(score_history_id)
  WHERE score_history_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_hiring_alerts_delivery_status
  ON public.hiring_alerts(user_id, delivery_status);

-- Referenced rows must belong to the same user (spec 4.4). Nullable references
-- are allowed to stay NULL; when present they are validated against ownership.
CREATE OR REPLACE FUNCTION public.assert_alert_reference_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.related_signal_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.company_signals
      WHERE id = NEW.related_signal_id
        AND user_id = NEW.user_id
        AND company_id = NEW.company_id
    ) THEN
      RAISE EXCEPTION 'Ownership violation: related_signal_id % does not belong to alert user/company %',
        NEW.related_signal_id, NEW.user_id
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF NEW.score_history_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.hiring_score_history
      WHERE id = NEW.score_history_id
        AND user_id = NEW.user_id
    ) THEN
      RAISE EXCEPTION 'Ownership violation: score_history_id % does not belong to user %',
        NEW.score_history_id, NEW.user_id
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_hiring_alerts_reference_ownership ON public.hiring_alerts;
CREATE TRIGGER trg_hiring_alerts_reference_ownership
  BEFORE INSERT OR UPDATE ON public.hiring_alerts
  FOR EACH ROW EXECUTE FUNCTION public.assert_alert_reference_ownership();

-- ==============================================================================
-- 2. job_runs processed/retry counts + checked status (spec 4.3 J)
-- ==============================================================================
ALTER TABLE public.job_runs
  ADD COLUMN IF NOT EXISTS processed_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'job_runs_status_check'
  ) THEN
    ALTER TABLE public.job_runs
      ADD CONSTRAINT job_runs_status_check
      CHECK (status IN ('running', 'success', 'partial_failure', 'failed'));
  END IF;
END;
$$;

-- ==============================================================================
-- 3. hiring_manager_candidates evidence/provenance columns (spec 4.3 H)
--    Columns only — Phase 5 discovery is not implemented yet.
-- ==============================================================================
ALTER TABLE public.hiring_manager_candidates
  ADD COLUMN IF NOT EXISTS evidence_url TEXT,
  ADD COLUMN IF NOT EXISTS match_reason TEXT,
  ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ;
