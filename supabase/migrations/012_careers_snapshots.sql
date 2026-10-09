-- ==============================================================================
-- Migration: 012_careers_snapshots.sql
-- Description: Careers Page Snapshots Table for Differential Signal Detection
-- Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
--
-- Rollback Instructions:
--   DROP TABLE IF EXISTS public.careers_snapshots CASCADE;
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.careers_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.target_companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  careers_url TEXT NOT NULL,
  content_hash TEXT NOT NULL,            -- SHA-256 hash of cleaned text for fast comparison
  cleaned_text TEXT NOT NULL,            -- Sanitized textual content (scripts & styles removed)
  byte_size INTEGER NOT NULL,            -- Size in bytes (max ~60KB)
  captured_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT chk_cleaned_text_size CHECK (LENGTH(cleaned_text) <= 60000)
);

CREATE INDEX IF NOT EXISTS idx_careers_snapshots_company_captured
  ON public.careers_snapshots(company_id, captured_at DESC);

CREATE INDEX IF NOT EXISTS idx_careers_snapshots_user
  ON public.careers_snapshots(user_id);

-- Row Level Security
ALTER TABLE public.careers_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own careers snapshots"
  ON public.careers_snapshots FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own careers snapshots"
  ON public.careers_snapshots FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own careers snapshots"
  ON public.careers_snapshots FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own careers snapshots"
  ON public.careers_snapshots FOR DELETE
  USING (auth.uid() = user_id);
