-- =====================================================
-- MIGRATION: Add Explicit GRANTs for Supabase Data API
-- Required after May 30, 2026 for new tables
-- Required after October 30, 2026 for ALL tables
-- =====================================================

-- Run this on your existing Supabase project to ensure
-- the Data API (supabase-js) can access your tables

-- Grant to anon (unauthenticated)
GRANT SELECT ON public.freelance_platforms TO anon;

-- Grant to authenticated (logged in users)
GRANT SELECT ON public.freelance_platforms TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_platform_connections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_jobs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_proposals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_templates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_freelance_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_daily_stats TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scraper_runs TO authenticated;

-- Grant to service_role (server-side)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_platforms TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_platform_connections TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_jobs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_proposals TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_templates TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_freelance_profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.freelance_daily_stats TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scraper_runs TO service_role;

-- Verify grants (optional - run to check)
SELECT
    grantee,
    table_name,
    privilege_type
FROM information_schema.table_privileges
WHERE table_schema = 'public'
AND table_name IN (
    'freelance_platforms',
    'user_platform_connections',
    'freelance_jobs',
    'freelance_proposals',
    'proposal_templates',
    'user_freelance_profiles',
    'freelance_daily_stats',
    'scraper_runs'
)
ORDER BY table_name, grantee;
