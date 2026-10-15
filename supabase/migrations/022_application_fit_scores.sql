-- Application Fit Stage 1 score cache.
-- Rollback:
--   DROP TABLE IF EXISTS public.application_fit_scores CASCADE;
CREATE TABLE IF NOT EXISTS public.application_fit_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  fit_score INTEGER CHECK (fit_score IS NULL OR (fit_score >= 0 AND fit_score <= 100)),
  recommendation TEXT NOT NULL CHECK (recommendation IN ('apply_now', 'apply_with_referral', 'skip', 'review_manually')),
  score_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  data_completeness NUMERIC NOT NULL DEFAULT 0 CHECK (data_completeness >= 0 AND data_completeness <= 1),
  profile_version TEXT NOT NULL,
  job_content_hash TEXT NOT NULL,
  feature_version TEXT NOT NULL,
  weights_version TEXT NOT NULL,
  model_version TEXT NOT NULL,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, job_id, profile_version, job_content_hash, feature_version, weights_version, model_version)
);
ALTER TABLE public.application_fit_scores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own application fit scores" ON public.application_fit_scores;
CREATE POLICY "Users can manage own application fit scores" ON public.application_fit_scores
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_application_fit_scores_user_job ON public.application_fit_scores(user_id, job_id, computed_at DESC);
