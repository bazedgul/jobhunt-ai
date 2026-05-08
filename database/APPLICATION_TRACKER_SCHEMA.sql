-- =====================================================
-- APPLICATION TRACKER DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- 1. JOB APPLICATION HISTORY TABLE
-- Tracks all stage changes for each job application
-- =====================================================

CREATE TABLE IF NOT EXISTS job_application_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users NOT NULL,
  job_id UUID NOT NULL, -- References jobs table

  -- Stage Information
  stage TEXT NOT NULL,
  -- Possible values:
  -- 'saved'        - Job saved (via extension/manual/AI)
  -- 'applied'      - Application submitted
  -- 'screen'       - Initial phone/HR screen
  -- 'interview_1'  - 1st round interview
  -- 'interview_2'  - 2nd round interview
  -- 'technical'    - Technical/coding interview
  -- 'final'        - Final/onsite interview
  -- 'offer'        - Offer received
  -- 'rejected'     - Application rejected
  -- 'withdrawn'    - User withdrew application
  -- 'accepted'     - User accepted offer
  -- 'declined'     - User declined offer

  previous_stage TEXT, -- Stage before this change

  -- Source of the update
  source TEXT NOT NULL DEFAULT 'manual',
  -- 'email'     - Auto-detected from email
  -- 'manual'    - User manually updated
  -- 'extension' - Added via browser extension
  -- 'ai'        - Added via AI Job Finder

  -- Linked email (if source is 'email')
  email_id UUID REFERENCES email_sync(id),

  -- Additional details
  notes TEXT,

  -- Metadata (JSON)
  -- For interviews: { interview_time, meeting_link, interviewer_name }
  -- For offers: { salary, start_date, deadline }
  metadata JSONB DEFAULT '{}',

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Indexes for performance
  CONSTRAINT job_history_stage_check CHECK (
    stage IN ('saved', 'applied', 'screen', 'interview_1', 'interview_2',
              'technical', 'final', 'offer', 'rejected', 'withdrawn',
              'accepted', 'declined')
  )
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_job_history_user ON job_application_history(user_id);
CREATE INDEX IF NOT EXISTS idx_job_history_job ON job_application_history(job_id);
CREATE INDEX IF NOT EXISTS idx_job_history_stage ON job_application_history(stage);
CREATE INDEX IF NOT EXISTS idx_job_history_created ON job_application_history(created_at DESC);

-- =====================================================
-- 2. ROW LEVEL SECURITY (RLS)
-- =====================================================

ALTER TABLE job_application_history ENABLE ROW LEVEL SECURITY;

-- Users can only view their own history
CREATE POLICY "Users can view own job history"
  ON job_application_history
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only insert their own history
CREATE POLICY "Users can insert own job history"
  ON job_application_history
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only update their own history
CREATE POLICY "Users can update own job history"
  ON job_application_history
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can only delete their own history
CREATE POLICY "Users can delete own job history"
  ON job_application_history
  FOR DELETE
  USING (auth.uid() = user_id);


-- =====================================================
-- 3. UPDATE JOBS TABLE
-- Add columns for email tracking
-- =====================================================

-- Last time job was updated from email
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS
  last_email_update TIMESTAMP WITH TIME ZONE;

-- Gmail thread ID for linking related emails
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS
  email_thread_id TEXT;

-- Company email domain (for matching)
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS
  company_email_domain TEXT;


-- =====================================================
-- 4. UPDATE EMAIL_SYNC TABLE
-- Add column for job linking
-- =====================================================

-- Link email to matched job
ALTER TABLE email_sync ADD COLUMN IF NOT EXISTS
  matched_job_id UUID;

-- Whether this email triggered a stage change
ALTER TABLE email_sync ADD COLUMN IF NOT EXISTS
  triggered_stage_change BOOLEAN DEFAULT FALSE;

-- The stage change triggered
ALTER TABLE email_sync ADD COLUMN IF NOT EXISTS
  triggered_stage TEXT;


-- =====================================================
-- 5. HELPER FUNCTIONS
-- =====================================================

-- Function to get latest stage for a job
CREATE OR REPLACE FUNCTION get_job_current_stage(p_job_id UUID)
RETURNS TEXT AS $$
  SELECT stage
  FROM job_application_history
  WHERE job_id = p_job_id
  ORDER BY created_at DESC
  LIMIT 1;
$$ LANGUAGE SQL STABLE;

-- Function to get job history timeline
CREATE OR REPLACE FUNCTION get_job_timeline(p_job_id UUID)
RETURNS TABLE (
  id UUID,
  stage TEXT,
  previous_stage TEXT,
  source TEXT,
  notes TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
  SELECT id, stage, previous_stage, source, notes, metadata, created_at
  FROM job_application_history
  WHERE job_id = p_job_id
  ORDER BY created_at DESC;
$$ LANGUAGE SQL STABLE;


-- =====================================================
-- 6. STAGE ORDER (for pipeline visualization)
-- =====================================================

CREATE TABLE IF NOT EXISTS job_stage_order (
  stage TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  color TEXT NOT NULL,
  icon TEXT
);

INSERT INTO job_stage_order (stage, display_name, order_index, color, icon) VALUES
  ('saved', 'Saved', 1, 'gray', 'bookmark'),
  ('applied', 'Applied', 2, 'blue', 'send'),
  ('screen', 'Screen', 3, 'cyan', 'phone'),
  ('interview_1', '1st Interview', 4, 'purple', 'users'),
  ('interview_2', '2nd Interview', 5, 'purple', 'users'),
  ('technical', 'Technical', 6, 'orange', 'code'),
  ('final', 'Final', 7, 'pink', 'building'),
  ('offer', 'Offer', 8, 'green', 'check-circle'),
  ('rejected', 'Rejected', 9, 'red', 'x-circle'),
  ('withdrawn', 'Withdrawn', 10, 'gray', 'minus-circle'),
  ('accepted', 'Accepted', 11, 'green', 'check'),
  ('declined', 'Declined', 12, 'gray', 'x')
ON CONFLICT (stage) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  order_index = EXCLUDED.order_index,
  color = EXCLUDED.color,
  icon = EXCLUDED.icon;


-- =====================================================
-- 7. CONTACTS TABLE UPDATE
-- Add field to mark as auto-reply
-- =====================================================

ALTER TABLE contacts ADD COLUMN IF NOT EXISTS
  is_auto_reply BOOLEAN DEFAULT FALSE;

-- Update existing contacts to mark auto-reply
UPDATE contacts SET is_auto_reply = TRUE
WHERE email ~* '(no-?reply|donotreply|notifications?@|updates?@|info@|support@|hello@|team@|careers@|jobs@|talent@|recruiting@|hr@)';


-- =====================================================
-- DONE!
-- =====================================================
