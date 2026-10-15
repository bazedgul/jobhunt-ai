-- Candidate writer deduplication for public team-page discoveries.
-- Rollback:
--   DROP INDEX IF EXISTS public.idx_hm_candidates_key;
--   ALTER TABLE public.hiring_manager_candidates DROP COLUMN IF EXISTS candidate_key;
ALTER TABLE public.hiring_manager_candidates
  ADD COLUMN IF NOT EXISTS candidate_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_hm_candidates_key
  ON public.hiring_manager_candidates(user_id, company_id, candidate_key)
  WHERE candidate_key IS NOT NULL;
