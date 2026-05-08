-- =====================================================
-- GMAIL INTEGRATION TABLES
-- Run this in Supabase SQL Editor
-- =====================================================



-- =====================================================
-- 1. CONTACTS TABLE (Recruiters, HR, Hiring Managers)
-- =====================================================
CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  -- Basic Info
  name TEXT,
  email TEXT NOT NULL,
  phone TEXT,

  -- Company Info
  company TEXT,
  job_title TEXT,
  department TEXT,

  -- Social Links
  linkedin_url TEXT,
  twitter_url TEXT,

  -- Source & Tracking
  source TEXT DEFAULT 'manual', -- manual, email, linkedin, referral
  relationship TEXT DEFAULT 'recruiter', -- recruiter, hr, hiring_manager, referral, other

  -- Communication
  last_contacted_at TIMESTAMPTZ,
  last_response_at TIMESTAMPTZ,
  total_emails_sent INT DEFAULT 0,
  total_emails_received INT DEFAULT 0,

  -- Notes & Tags
  notes TEXT,
  tags TEXT[], -- ['responsive', 'google', 'senior-roles']

  -- Metadata
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint per user
  UNIQUE(user_id, email)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_contacts_company ON contacts(company);

-- =====================================================
-- 2. GMAIL SYNC STATUS (Connection & Sync State)
-- =====================================================
CREATE TABLE IF NOT EXISTS gmail_sync_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,

  -- Connection Status
  is_connected BOOLEAN DEFAULT FALSE,
  connected_email TEXT,
  access_token_encrypted TEXT, -- Store encrypted
  refresh_token_encrypted TEXT, -- Store encrypted
  token_expires_at TIMESTAMPTZ,

  -- Sync Status
  last_sync_at TIMESTAMPTZ,
  last_full_sync_at TIMESTAMPTZ,
  sync_token TEXT, -- Gmail history ID for incremental sync

  -- Stats
  total_emails_synced INT DEFAULT 0,
  total_jobs_detected INT DEFAULT 0,
  total_contacts_extracted INT DEFAULT 0,

  -- Settings
  sync_enabled BOOLEAN DEFAULT TRUE,
  auto_sync_interval INT DEFAULT 30, -- minutes
  sync_categories TEXT[] DEFAULT ARRAY['applications', 'interviews', 'offers', 'rejections'],

  -- Error Tracking
  last_error TEXT,
  last_error_at TIMESTAMPTZ,
  consecutive_errors INT DEFAULT 0,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 3. SYNCED EMAILS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS email_sync (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  -- Gmail IDs
  gmail_message_id TEXT NOT NULL,
  gmail_thread_id TEXT,

  -- Email Content
  subject TEXT,
  snippet TEXT, -- Preview text
  body_text TEXT, -- Plain text body
  body_html TEXT, -- HTML body (for parsing)

  -- Sender/Receiver
  from_email TEXT,
  from_name TEXT,
  to_email TEXT,
  to_name TEXT,
  cc_emails TEXT[],

  -- Dates
  received_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,

  -- Classification
  direction TEXT, -- 'inbound' or 'outbound'
  category TEXT, -- application_confirmation, interview_invite, rejection, offer, follow_up, newsletter, recruiter_outreach, other
  confidence_score DECIMAL(3,2), -- 0.00 to 1.00

  -- Extracted Data
  extracted_company TEXT,
  extracted_position TEXT,
  extracted_salary TEXT,
  extracted_location TEXT,
  extracted_interview_date TIMESTAMPTZ,
  extracted_deadline TIMESTAMPTZ,
  extracted_links JSONB, -- [{type: 'calendar', url: '...'}, {type: 'zoom', url: '...'}]

  -- Relationships
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,

  -- Status
  is_read BOOLEAN DEFAULT FALSE,
  is_processed BOOLEAN DEFAULT FALSE,
  is_archived BOOLEAN DEFAULT FALSE,
  requires_action BOOLEAN DEFAULT FALSE,
  action_type TEXT, -- 'reply_needed', 'schedule_interview', 'review_offer', etc.

  -- Labels/Tags
  gmail_labels TEXT[],
  custom_tags TEXT[],

  -- Raw Data (for debugging/reprocessing)
  raw_headers JSONB,
  attachments JSONB, -- [{filename, mimeType, size, attachmentId}]

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint
  UNIQUE(user_id, gmail_message_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_email_sync_user_id ON email_sync(user_id);
CREATE INDEX IF NOT EXISTS idx_email_sync_category ON email_sync(category);
CREATE INDEX IF NOT EXISTS idx_email_sync_received_at ON email_sync(received_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_sync_job_id ON email_sync(job_id);
CREATE INDEX IF NOT EXISTS idx_email_sync_from_email ON email_sync(from_email);

-- =====================================================
-- 4. EMAIL TEMPLATES
-- =====================================================
CREATE TABLE IF NOT EXISTS email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL for system templates

  -- Template Info
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL, -- follow_up, thank_you, application, negotiation, withdrawal, networking, other

  -- Content
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT, -- Plain text version

  -- Variables/Placeholders
  variables JSONB DEFAULT '[]', -- [{name: "company", placeholder: "{{company}}", description: "Company name"}]

  -- Usage Stats
  usage_count INT DEFAULT 0,
  last_used_at TIMESTAMPTZ,

  -- Settings
  is_default BOOLEAN DEFAULT FALSE,
  is_favorite BOOLEAN DEFAULT FALSE,
  is_system BOOLEAN DEFAULT FALSE, -- System-provided templates

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_templates_user_id ON email_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_email_templates_category ON email_templates(category);

-- =====================================================
-- 5. FOLLOW-UP REMINDERS
-- =====================================================
CREATE TABLE IF NOT EXISTS follow_up_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  -- Related Entities
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  email_id UUID REFERENCES email_sync(id) ON DELETE SET NULL,

  -- Reminder Details
  title TEXT NOT NULL,
  description TEXT,
  reminder_type TEXT NOT NULL, -- after_application, after_interview, no_response, custom

  -- Timing
  trigger_date TIMESTAMPTZ NOT NULL,
  days_after_event INT, -- e.g., 7 days after application

  -- Status
  status TEXT DEFAULT 'pending', -- pending, notified, completed, dismissed, snoozed
  snoozed_until TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- Action
  suggested_action TEXT, -- 'send_follow_up', 'check_status', 'schedule_call'
  template_id UUID REFERENCES email_templates(id) ON DELETE SET NULL,

  -- Notification
  notification_sent BOOLEAN DEFAULT FALSE,
  notification_sent_at TIMESTAMPTZ,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_follow_up_reminders_user_id ON follow_up_reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_follow_up_reminders_trigger_date ON follow_up_reminders(trigger_date);
CREATE INDEX IF NOT EXISTS idx_follow_up_reminders_status ON follow_up_reminders(status);

-- =====================================================
-- 6. EMAIL ANALYTICS (Aggregated Stats)
-- =====================================================
CREATE TABLE IF NOT EXISTS email_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  -- Period
  period_type TEXT NOT NULL, -- daily, weekly, monthly
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,

  -- Volume Stats
  emails_sent INT DEFAULT 0,
  emails_received INT DEFAULT 0,
  applications_sent INT DEFAULT 0,

  -- Response Stats
  responses_received INT DEFAULT 0,
  response_rate DECIMAL(5,2), -- percentage
  avg_response_time_hours DECIMAL(10,2),

  -- Outcome Stats
  interviews_scheduled INT DEFAULT 0,
  offers_received INT DEFAULT 0,
  rejections_received INT DEFAULT 0,

  -- Engagement
  follow_ups_sent INT DEFAULT 0,
  follow_up_response_rate DECIMAL(5,2),

  -- Top Performers
  most_responsive_companies JSONB, -- [{company, response_rate, count}]
  best_send_times JSONB, -- [{hour, day_of_week, response_rate}]

  -- Metadata
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, period_type, period_start)
);

CREATE INDEX IF NOT EXISTS idx_email_analytics_user_period ON email_analytics(user_id, period_type, period_start);

-- =====================================================
-- 7. JOB-EMAIL MAPPING (Link jobs to email threads)
-- =====================================================
CREATE TABLE IF NOT EXISTS job_email_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
  gmail_thread_id TEXT NOT NULL,

  -- Thread Info
  thread_subject TEXT,
  email_count INT DEFAULT 1,
  last_email_at TIMESTAMPTZ,

  -- Status derived from thread
  detected_status TEXT, -- What status the emails suggest

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(job_id, gmail_thread_id)
);

-- =====================================================
-- ENABLE RLS ON ALL NEW TABLES
-- =====================================================
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE gmail_sync_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_sync ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE follow_up_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_email_threads ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- RLS POLICIES
-- =====================================================

-- Contacts
CREATE POLICY "contacts_select" ON contacts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "contacts_insert" ON contacts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "contacts_update" ON contacts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "contacts_delete" ON contacts FOR DELETE USING (auth.uid() = user_id);

-- Gmail Sync Status
CREATE POLICY "gmail_sync_select" ON gmail_sync_status FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "gmail_sync_insert" ON gmail_sync_status FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "gmail_sync_update" ON gmail_sync_status FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "gmail_sync_delete" ON gmail_sync_status FOR DELETE USING (auth.uid() = user_id);

-- Email Sync
CREATE POLICY "email_sync_select" ON email_sync FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "email_sync_insert" ON email_sync FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "email_sync_update" ON email_sync FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "email_sync_delete" ON email_sync FOR DELETE USING (auth.uid() = user_id);

-- Email Templates (NULL user_id for system templates)
CREATE POLICY "email_templates_select" ON email_templates FOR SELECT USING (auth.uid() = user_id OR is_system = TRUE OR user_id IS NULL);
CREATE POLICY "email_templates_insert" ON email_templates FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "email_templates_update" ON email_templates FOR UPDATE USING (auth.uid() = user_id AND is_system = FALSE);
CREATE POLICY "email_templates_delete" ON email_templates FOR DELETE USING (auth.uid() = user_id AND is_system = FALSE);

-- Follow-up Reminders
CREATE POLICY "reminders_select" ON follow_up_reminders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "reminders_insert" ON follow_up_reminders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reminders_update" ON follow_up_reminders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "reminders_delete" ON follow_up_reminders FOR DELETE USING (auth.uid() = user_id);

-- Email Analytics
CREATE POLICY "analytics_select" ON email_analytics FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "analytics_insert" ON email_analytics FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "analytics_update" ON email_analytics FOR UPDATE USING (auth.uid() = user_id);

-- Job Email Threads
CREATE POLICY "job_threads_select" ON job_email_threads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "job_threads_insert" ON job_email_threads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "job_threads_update" ON job_email_threads FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "job_threads_delete" ON job_email_threads FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- INSERT DEFAULT EMAIL TEMPLATES
-- =====================================================
INSERT INTO email_templates (user_id, name, description, category, subject, body_html, body_text, variables, is_system, is_default)
VALUES
  -- System templates have NULL user_id
  (NULL,
   'Follow-up After Application',
   'Send 1-2 weeks after applying with no response',
   'follow_up',
   'Following up on {{position}} Application - {{company}}',
   '<p>Dear {{recruiter_name}},</p><p>I hope this email finds you well. I recently applied for the <strong>{{position}}</strong> position at <strong>{{company}}</strong> and wanted to follow up on my application.</p><p>I remain very interested in this opportunity and would welcome the chance to discuss how my skills and experience align with your team''s needs.</p><p>Please let me know if you need any additional information from me.</p><p>Best regards,<br>{{my_name}}</p>',
   'Dear {{recruiter_name}},\n\nI hope this email finds you well. I recently applied for the {{position}} position at {{company}} and wanted to follow up on my application.\n\nI remain very interested in this opportunity and would welcome the chance to discuss how my skills and experience align with your team''s needs.\n\nPlease let me know if you need any additional information from me.\n\nBest regards,\n{{my_name}}',
   '[{"name": "recruiter_name", "placeholder": "{{recruiter_name}}", "default": "Hiring Manager"}, {"name": "position", "placeholder": "{{position}}"}, {"name": "company", "placeholder": "{{company}}"}, {"name": "my_name", "placeholder": "{{my_name}}"}]',
   TRUE, TRUE),

  (NULL,
   'Thank You After Interview',
   'Send within 24 hours after an interview',
   'thank_you',
   'Thank You - {{position}} Interview at {{company}}',
   '<p>Dear {{interviewer_name}},</p><p>Thank you for taking the time to speak with me today about the <strong>{{position}}</strong> role at <strong>{{company}}</strong>.</p><p>I enjoyed learning more about the team and the exciting work you''re doing. Our conversation reinforced my enthusiasm for this opportunity.</p><p>{{custom_note}}</p><p>Please don''t hesitate to reach out if you need any additional information.</p><p>Best regards,<br>{{my_name}}</p>',
   'Dear {{interviewer_name}},\n\nThank you for taking the time to speak with me today about the {{position}} role at {{company}}.\n\nI enjoyed learning more about the team and the exciting work you''re doing. Our conversation reinforced my enthusiasm for this opportunity.\n\n{{custom_note}}\n\nPlease don''t hesitate to reach out if you need any additional information.\n\nBest regards,\n{{my_name}}',
   '[{"name": "interviewer_name", "placeholder": "{{interviewer_name}}"}, {"name": "position", "placeholder": "{{position}}"}, {"name": "company", "placeholder": "{{company}}"}, {"name": "custom_note", "placeholder": "{{custom_note}}", "default": ""}, {"name": "my_name", "placeholder": "{{my_name}}"}]',
   TRUE, TRUE),

  (NULL,
   'Salary Negotiation',
   'Respond to an offer with a counter-offer',
   'negotiation',
   'Re: {{position}} Offer - {{company}}',
   '<p>Dear {{recruiter_name}},</p><p>Thank you so much for extending the offer for the <strong>{{position}}</strong> position. I''m very excited about the opportunity to join <strong>{{company}}</strong>.</p><p>After careful consideration, I would like to discuss the compensation package. Based on my experience and the market rate for this role, I was hoping for a base salary of <strong>{{desired_salary}}</strong>.</p><p>I''m confident in the value I can bring to the team and am happy to discuss this further.</p><p>Best regards,<br>{{my_name}}</p>',
   'Dear {{recruiter_name}},\n\nThank you so much for extending the offer for the {{position}} position. I''m very excited about the opportunity to join {{company}}.\n\nAfter careful consideration, I would like to discuss the compensation package. Based on my experience and the market rate for this role, I was hoping for a base salary of {{desired_salary}}.\n\nI''m confident in the value I can bring to the team and am happy to discuss this further.\n\nBest regards,\n{{my_name}}',
   '[{"name": "recruiter_name", "placeholder": "{{recruiter_name}}"}, {"name": "position", "placeholder": "{{position}}"}, {"name": "company", "placeholder": "{{company}}"}, {"name": "desired_salary", "placeholder": "{{desired_salary}}"}, {"name": "my_name", "placeholder": "{{my_name}}"}]',
   TRUE, FALSE)
ON CONFLICT DO NOTHING;

-- =====================================================
-- VERIFY TABLES CREATED
-- =====================================================
SELECT table_name,
       (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_name IN ('contacts', 'gmail_sync_status', 'email_sync', 'email_templates', 'follow_up_reminders', 'email_analytics', 'job_email_threads')
ORDER BY table_name;
