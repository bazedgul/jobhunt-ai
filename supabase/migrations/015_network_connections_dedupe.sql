-- ==============================================================================
-- Migration: 015_network_connections_dedupe.sql
-- Description: Phase 4 (Network import + warm-intro finder) hardening for the
--              Hidden Job Market Engine. Adds re-import dedupe keys for
--              `network_connections` and de-duplicates warm-intro rows per
--              (user, company, connection). RLS already enabled in migration 011.
-- Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
--
-- Rollback Instructions:
--   DROP INDEX IF EXISTS public.unique_user_connection_profile;
--   DROP INDEX IF EXISTS public.unique_user_intro_connection;
--   DROP INDEX IF EXISTS public.idx_network_connections_user_name_company;
--   DROP INDEX IF EXISTS public.idx_warm_intros_user_status;
-- ==============================================================================

-- 1. Re-import dedupe: a LinkedIn profile URL is unique per user.
--    Partial index so rows without a URL (fallback dedupe path) are unaffected
--    (Postgres treats NULLs as distinct anyway).
CREATE UNIQUE INDEX IF NOT EXISTS unique_user_connection_profile
  ON public.network_connections(user_id, profile_url)
  WHERE profile_url IS NOT NULL;

-- 2. Fallback dedupe lookup support for rows imported without a profile URL.
CREATE INDEX IF NOT EXISTS idx_network_connections_user_name_company
  ON public.network_connections(user_id, full_name, company_norm, connected_on);

-- 3. One warm-intro row per (user, company, connection) so re-ranking upserts
--    instead of duplicating.
CREATE UNIQUE INDEX IF NOT EXISTS unique_user_intro_connection
  ON public.warm_intros(user_id, company_id, connection_id)
  WHERE connection_id IS NOT NULL;

-- 4. Fast status filtering in the Network tab.
CREATE INDEX IF NOT EXISTS idx_warm_intros_user_status
  ON public.warm_intros(user_id, status);
