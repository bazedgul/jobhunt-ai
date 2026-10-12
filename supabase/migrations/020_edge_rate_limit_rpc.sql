-- ============================================================================
-- Migration: 020_edge_rate_limit_rpc.sql
-- Atomic per-user/action Edge Function rate limiting.
-- Rollback:
--   REVOKE EXECUTE ON FUNCTION public.check_and_increment_edge_rate_limit(UUID, TEXT, INTEGER, INTEGER) FROM service_role;
--   DROP FUNCTION IF EXISTS public.check_and_increment_edge_rate_limit(UUID, TEXT, INTEGER, INTEGER);
--   DROP INDEX IF EXISTS public.unique_edge_rate_limits_user_action;
-- ============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS unique_edge_rate_limits_user_action
  ON public.edge_rate_limits(user_id, action);

CREATE OR REPLACE FUNCTION public.check_and_increment_edge_rate_limit(
  p_user_id UUID,
  p_action TEXT,
  p_window_seconds INTEGER,
  p_max INTEGER
)
RETURNS TABLE(allowed BOOLEAN, current_count INTEGER, window_start TIMESTAMPTZ, retry_after_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS NULL OR COALESCE(BTRIM(p_action), '') = '' OR p_window_seconds < 1 OR p_max < 1 THEN
    RAISE EXCEPTION 'Invalid rate-limit input' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH changed AS (
    INSERT INTO public.edge_rate_limits AS limits (user_id, action, count, window_start, created_at, updated_at)
    VALUES (p_user_id, p_action, 1, NOW(), NOW(), NOW())
    ON CONFLICT (user_id, action) DO UPDATE
    SET count = CASE
          WHEN limits.window_start <= NOW() - make_interval(secs => p_window_seconds) THEN 1
          ELSE limits.count + 1
        END,
        window_start = CASE
          WHEN limits.window_start <= NOW() - make_interval(secs => p_window_seconds) THEN NOW()
          ELSE limits.window_start
        END,
        updated_at = NOW()
    RETURNING limits.count, limits.window_start
  )
  SELECT
    changed.count <= p_max,
    changed.count,
    changed.window_start,
    CASE WHEN changed.count <= p_max THEN 0
      ELSE GREATEST(1, CEIL(EXTRACT(EPOCH FROM (changed.window_start + make_interval(secs => p_window_seconds) - NOW())))::INTEGER)
    END
  FROM changed;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_increment_edge_rate_limit(UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_and_increment_edge_rate_limit(UUID, TEXT, INTEGER, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.check_and_increment_edge_rate_limit(UUID, TEXT, INTEGER, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_increment_edge_rate_limit(UUID, TEXT, INTEGER, INTEGER) TO service_role;
