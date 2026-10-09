-- ==============================================================================
-- Migration: 017_network_relation_evidence.sql
-- Description: Phase 4 spec-sync for the Hidden Job Market Engine warm-intro
--              table. Adds persisted evidence columns to `warm_intros`
--              (match_reason, evidence_source, confidence, last_verified_at,
--              needs_confirmation) and migrates legacy relation_type values:
--                * current_employee        -> possible_current_employee
--                * second_degree_guess     -> NULL (no evidence; guessing removed)
--              RLS is already enabled on `warm_intros` in migration 011 and the
--              ownership trigger from migration 016 continues to apply.
-- Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
--
-- Rollback Instructions:
--   ALTER TABLE public.warm_intros DROP COLUMN IF EXISTS match_reason;
--   ALTER TABLE public.warm_intros DROP COLUMN IF EXISTS evidence_source;
--   ALTER TABLE public.warm_intros DROP COLUMN IF EXISTS confidence;
--   ALTER TABLE public.warm_intros DROP COLUMN IF EXISTS last_verified_at;
--   ALTER TABLE public.warm_intros DROP COLUMN IF EXISTS needs_confirmation;
--   UPDATE public.warm_intros SET relation_type = 'current_employee'
--     WHERE relation_type = 'possible_current_employee';
-- ==============================================================================

-- 1. Evidence columns (nullable so existing rows stay valid).
ALTER TABLE public.warm_intros
  ADD COLUMN IF NOT EXISTS match_reason TEXT,
  ADD COLUMN IF NOT EXISTS evidence_source TEXT,
  ADD COLUMN IF NOT EXISTS confidence NUMERIC,
  ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS needs_confirmation BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Confidence must, when present, be a 0..1 probability.
ALTER TABLE public.warm_intros
  DROP CONSTRAINT IF EXISTS warm_intros_confidence_range;
ALTER TABLE public.warm_intros
  ADD CONSTRAINT warm_intros_confidence_range
  CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1));

-- 3. Legacy data migration: the LinkedIn-export relation is a *possibility*, not
--    a certainty, so rename it accordingly.
UPDATE public.warm_intros
  SET relation_type = 'possible_current_employee'
  WHERE relation_type = 'current_employee';

-- 4. Drop unverified "guess" rows: the ranker no longer invents a relationship
--    without supporting data, so a NULL relation_type marks them as untrusted.
UPDATE public.warm_intros
  SET relation_type = NULL
  WHERE relation_type = 'second_degree_guess';

-- 5. Fast lookup for outstanding confirmations in the Network tab.
CREATE INDEX IF NOT EXISTS idx_warm_intros_needs_confirmation
  ON public.warm_intros(user_id, needs_confirmation)
  WHERE needs_confirmation = TRUE;

-- 6. Keep the column comment in sync with the new relation vocabulary.
COMMENT ON COLUMN public.warm_intros.relation_type IS
  'verified_current_employee | possible_current_employee | ex_colleague | same_university | same_city | second_degree';
