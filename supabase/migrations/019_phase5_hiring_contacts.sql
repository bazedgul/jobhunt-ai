-- ==============================================================================
-- Migration: 019_phase5_hiring_contacts.sql
-- Description: Phase 5 - Hiring contact discovery tables
--   1. team_page_cache: per-user cached team/about page extractions (TTL aware)
--   2. edge_rate_limits: per-user Edge Function rate limiting
-- Rollback Instructions:
--   DROP TRIGGER IF EXISTS trg_team_page_cache_ownership ON public.team_page_cache;
--   DROP FUNCTION IF EXISTS public.assert_team_page_cache_ownership();
--   DROP TABLE IF EXISTS public.team_page_cache CASCADE;
--   DROP TABLE IF EXISTS public.edge_rate_limits CASCADE;
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.team_page_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.target_companies(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  url_hash TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  cleaned_text TEXT NOT NULL,
  extracted_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  http_status INTEGER,
  fetched_at TIMESTAMPTZ DEFAULT NOW(),
  last_verified_at TIMESTAMPTZ DEFAULT NOW(),
  ttl_days INTEGER NOT NULL DEFAULT 7,
  byte_size INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT chk_team_page_size CHECK (byte_size <= 200000)
);

CREATE INDEX IF NOT EXISTS idx_team_page_cache_user_company ON public.team_page_cache(user_id, company_id, last_verified_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_team_page_cache_user_url ON public.team_page_cache(user_id, url_hash);

ALTER TABLE public.team_page_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own team page cache"
  ON public.team_page_cache FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own team page cache"
  ON public.team_page_cache FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own team page cache"
  ON public.team_page_cache FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own team page cache"
  ON public.team_page_cache FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.assert_team_page_cache_ownership()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.company_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.target_companies WHERE id = NEW.company_id AND user_id = NEW.user_id) THEN
      RAISE EXCEPTION 'Ownership violation: company_id % does not belong to user %' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_team_page_cache_ownership ON public.team_page_cache;
CREATE TRIGGER trg_team_page_cache_ownership BEFORE INSERT OR UPDATE ON public.team_page_cache
  FOR EACH ROW EXECUTE FUNCTION public.assert_team_page_cache_ownership();

CREATE TABLE IF NOT EXISTS public.edge_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT chk_edge_rate_count CHECK (count >= 0)
);

CREATE INDEX IF NOT EXISTS idx_edge_rate_limits_user_action ON public.edge_rate_limits(user_id, action, window_start DESC);
ALTER TABLE public.edge_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own rate limits"
  ON public.edge_rate_limits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own rate limits"
  ON public.edge_rate_limits FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own rate limits"
  ON public.edge_rate_limits FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
