-- Interview AI Assistant - Mobile Companion Answers Table
-- This stores answers from the Interview AI to sync to mobile devices

CREATE TABLE IF NOT EXISTS interview_answers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast session lookups
CREATE INDEX IF NOT EXISTS idx_interview_answers_session ON interview_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_interview_answers_created ON interview_answers(created_at DESC);

-- Enable RLS
ALTER TABLE interview_answers ENABLE ROW LEVEL SECURITY;

-- Policy: Users can insert their own answers
CREATE POLICY "Users can insert own answers"
  ON interview_answers FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Anyone can read answers by session_id (for mobile companion)
CREATE POLICY "Anyone can read by session"
  ON interview_answers FOR SELECT
  USING (true);

-- Auto-delete old answers (older than 24 hours) - optional cleanup
-- This keeps the table small
CREATE OR REPLACE FUNCTION cleanup_old_interview_answers()
RETURNS void AS $$
BEGIN
  DELETE FROM interview_answers WHERE created_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

-- Comment for documentation
COMMENT ON TABLE interview_answers IS 'Stores Interview AI answers for mobile companion sync';
