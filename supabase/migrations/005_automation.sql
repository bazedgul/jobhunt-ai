-- Phase 5: Automation Features
-- Follow-up reminders, email scheduling, sequences

-- =====================================================
-- FOLLOW UP REMINDERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS freelancing_follow_ups (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE CASCADE,
  reminder_date TIMESTAMP WITH TIME ZONE NOT NULL,
  reminder_type TEXT DEFAULT 'follow_up', -- follow_up, meeting, call, custom
  title TEXT NOT NULL,
  notes TEXT,
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  sequence_id TEXT, -- If part of a sequence
  sequence_step INTEGER, -- Which step in sequence
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- FOLLOW UP SEQUENCES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS freelancing_sequences (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  steps JSONB NOT NULL DEFAULT '[]', -- Array of {delay_days, action, template_id, subject, content}
  is_active BOOLEAN DEFAULT TRUE,
  times_used INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- SCHEDULED EMAILS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS freelancing_scheduled_emails (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  content TEXT NOT NULL,
  scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, sent, cancelled, failed
  sequence_id TEXT REFERENCES freelancing_sequences(id) ON DELETE SET NULL,
  sequence_step INTEGER,
  sent_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  gmail_message_id TEXT,
  gmail_thread_id TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ADD COLUMNS TO CLIENTS TABLE
-- =====================================================
ALTER TABLE freelancing_clients ADD COLUMN IF NOT EXISTS last_contacted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE freelancing_clients ADD COLUMN IF NOT EXISTS last_reply_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE freelancing_clients ADD COLUMN IF NOT EXISTS follow_up_count INTEGER DEFAULT 0;
ALTER TABLE freelancing_clients ADD COLUMN IF NOT EXISTS active_sequence_id TEXT;
ALTER TABLE freelancing_clients ADD COLUMN IF NOT EXISTS sequence_paused BOOLEAN DEFAULT FALSE;

-- =====================================================
-- ADD COLUMNS TO OUTREACH TABLE
-- =====================================================
ALTER TABLE freelancing_outreach ADD COLUMN IF NOT EXISTS is_reply BOOLEAN DEFAULT FALSE;
ALTER TABLE freelancing_outreach ADD COLUMN IF NOT EXISTS reply_content TEXT;
ALTER TABLE freelancing_outreach ADD COLUMN IF NOT EXISTS sequence_id TEXT;
ALTER TABLE freelancing_outreach ADD COLUMN IF NOT EXISTS sequence_step INTEGER;

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_follow_ups_client ON freelancing_follow_ups(client_id);
CREATE INDEX IF NOT EXISTS idx_follow_ups_date ON freelancing_follow_ups(reminder_date);
CREATE INDEX IF NOT EXISTS idx_follow_ups_completed ON freelancing_follow_ups(is_completed);
CREATE INDEX IF NOT EXISTS idx_follow_ups_created_by ON freelancing_follow_ups(created_by);

CREATE INDEX IF NOT EXISTS idx_scheduled_emails_client ON freelancing_scheduled_emails(client_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_emails_status ON freelancing_scheduled_emails(status);
CREATE INDEX IF NOT EXISTS idx_scheduled_emails_scheduled ON freelancing_scheduled_emails(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_scheduled_emails_created_by ON freelancing_scheduled_emails(created_by);

CREATE INDEX IF NOT EXISTS idx_sequences_created_by ON freelancing_sequences(created_by);

CREATE INDEX IF NOT EXISTS idx_clients_last_contacted ON freelancing_clients(last_contacted_at);
CREATE INDEX IF NOT EXISTS idx_clients_sequence ON freelancing_clients(active_sequence_id);

-- =====================================================
-- RLS POLICIES
-- =====================================================
ALTER TABLE freelancing_follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancing_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancing_scheduled_emails ENABLE ROW LEVEL SECURITY;

-- Follow-ups
CREATE POLICY "Users can view own follow_ups" ON freelancing_follow_ups
  FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own follow_ups" ON freelancing_follow_ups
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update own follow_ups" ON freelancing_follow_ups
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete own follow_ups" ON freelancing_follow_ups
  FOR DELETE USING (auth.uid() = created_by);

-- Sequences
CREATE POLICY "Users can view own sequences" ON freelancing_sequences
  FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own sequences" ON freelancing_sequences
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update own sequences" ON freelancing_sequences
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete own sequences" ON freelancing_sequences
  FOR DELETE USING (auth.uid() = created_by);

-- Scheduled Emails
CREATE POLICY "Users can view own scheduled_emails" ON freelancing_scheduled_emails
  FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own scheduled_emails" ON freelancing_scheduled_emails
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update own scheduled_emails" ON freelancing_scheduled_emails
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete own scheduled_emails" ON freelancing_scheduled_emails
  FOR DELETE USING (auth.uid() = created_by);
