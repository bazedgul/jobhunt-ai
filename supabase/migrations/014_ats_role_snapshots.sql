-- ==============================================================================
-- Migration: 014_ats_role_snapshots.sql
-- Description: ATS role-snapshot ledger for the Hidden Job Market Engine.
--              Stores the cumulative set of role identities ever seen on a
--              company's public ATS board so the FIRST scan is treated as a
--              baseline (zero "new_role_page" signals) and only genuinely new
--              roles alert afterwards. A role that disappears and later
--              reappears stays in `seen_role_ids` and never re-alerts.
-- Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2b)
--
-- Rollback Instructions:
--   DROP TABLE IF EXISTS public.ats_role_snapshots CASCADE;
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.ats_role_snapshots (
  company_id UUID PRIMARY KEY REFERENCES public.target_companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,                            -- 'greenhouse' | 'lever' | 'ashby'
  seen_role_ids JSONB NOT NULL DEFAULT '[]'::jsonb,  -- cumulative role identities ever observed
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ats_role_snapshots_user
  ON public.ats_role_snapshots(user_id);

-- ==============================================================================
-- Row Level Security (strict per-user isolation)
-- ==============================================================================
ALTER TABLE public.ats_role_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ats role snapshots"
  ON public.ats_role_snapshots FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own ats role snapshots"
  ON public.ats_role_snapshots FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own ats role snapshots"
  ON public.ats_role_snapshots FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own ats role snapshots"
  ON public.ats_role_snapshots FOR DELETE
  USING (auth.uid() = user_id);
