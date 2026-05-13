-- =====================================================
-- Supabase Performance Optimization Indexes
-- Run this in Supabase SQL Editor
-- =====================================================

-- 1. user_roles table - 12,792 calls, most frequent query
-- Query: SELECT role FROM user_roles WHERE user_id = $1
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id
ON public.user_roles(user_id);

-- 2. jobs table - 11,656 calls, second most frequent
-- Query: SELECT * FROM jobs ORDER BY created_at DESC
-- Also filtered by user_id via RLS
CREATE INDEX IF NOT EXISTS idx_jobs_user_id_created_at
ON public.jobs(user_id, created_at DESC);

-- Index just on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_jobs_created_at_desc
ON public.jobs(created_at DESC);

-- 3. interview_prep table - 348 calls
-- Query: SELECT * FROM interview_prep WHERE user_id = $1 ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_interview_prep_user_id_created_at
ON public.interview_prep(user_id, created_at DESC);

-- 4. learning_paths table - 348 calls
-- Query: SELECT * FROM learning_paths WHERE user_id = $1 ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_learning_paths_user_id_created_at
ON public.learning_paths(user_id, created_at DESC);

-- 5. user_profiles table - frequent lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id
ON public.user_profiles(user_id);

-- 6. user_subscriptions table - frequent lookups
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id
ON public.user_subscriptions(user_id);

-- 7. user_skills table - ordered by ai_rating
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id_rating
ON public.user_skills(user_id, ai_rating DESC);

-- 8. ai_recommendations table
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_user_id
ON public.ai_recommendations(user_id);

-- =====================================================
-- Verify indexes were created
-- =====================================================
SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;
