-- =====================================================
-- RECRUITER OUTREACH SYSTEM
-- LinkedIn recruiter profile saving, AI email generation, Gmail sending
-- =====================================================

-- =====================================================
-- 1. EXTEND CONTACTS TABLE
-- =====================================================
-- Add new columns for recruiter outreach functionality
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS location TEXT;  -- city, country
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN DEFAULT FALSE;  -- mark as favorite
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS seniority_level TEXT;  -- 'recruiter', 'senior_recruiter', 'hr_manager', 'talent_head'
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS hiring_roles TEXT[];  -- roles they typically hire for
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS industries TEXT[];  -- industries they recruit in
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS mutual_connections TEXT[];  -- names of mutual connections
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS lead_score INTEGER DEFAULT 0;  -- 1-100 score
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS linkedin_headline TEXT;  -- their headline
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS profile_source TEXT DEFAULT 'manual';  -- 'linkedin_extension', 'manual', 'email'
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS last_activity_date TIMESTAMPTZ;  -- when they were last active
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS profile_image_url TEXT;  -- LinkedIn profile image

-- Create index for profile_source filtering
CREATE INDEX IF NOT EXISTS idx_contacts_profile_source ON contacts(user_id, profile_source);
CREATE INDEX IF NOT EXISTS idx_contacts_lead_score ON contacts(user_id, lead_score DESC);

-- =====================================================
-- 2. OUTREACH SEQUENCES TABLE
-- Track multi-step outreach campaigns
-- =====================================================
CREATE TABLE IF NOT EXISTS outreach_sequences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE NOT NULL,

  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed', 'stopped')),
  current_step INTEGER DEFAULT 0,

  -- Job context (optional - can link to a specific job)
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  job_title TEXT,
  job_company TEXT,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for outreach_sequences
ALTER TABLE outreach_sequences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own sequences" ON outreach_sequences
  FOR ALL USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_outreach_sequences_user ON outreach_sequences(user_id);
CREATE INDEX IF NOT EXISTS idx_outreach_sequences_contact ON outreach_sequences(contact_id);
CREATE INDEX IF NOT EXISTS idx_outreach_sequences_status ON outreach_sequences(user_id, status);

-- =====================================================
-- 3. OUTREACH EMAILS TABLE
-- Track individual emails in sequences
-- =====================================================
CREATE TABLE IF NOT EXISTS outreach_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  sequence_id UUID REFERENCES outreach_sequences(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE NOT NULL,

  step_number INTEGER DEFAULT 1,  -- 1, 2, 3 for sequence steps

  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  template_used TEXT,  -- reference to template name if used

  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sent', 'opened', 'replied', 'bounced')),
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,

  -- Gmail integration
  gmail_message_id TEXT,
  gmail_thread_id TEXT,

  -- Response tracking
  response_type TEXT CHECK (response_type IN ('positive', 'negative', 'info_needed', 'interview_scheduled', 'no_response', NULL)),
  response_notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for outreach_emails
ALTER TABLE outreach_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own emails" ON outreach_emails
  FOR ALL USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_outreach_emails_user ON outreach_emails(user_id);
CREATE INDEX IF NOT EXISTS idx_outreach_emails_sequence ON outreach_emails(sequence_id);
CREATE INDEX IF NOT EXISTS idx_outreach_emails_contact ON outreach_emails(contact_id);
CREATE INDEX IF NOT EXISTS idx_outreach_emails_status ON outreach_emails(user_id, status);
CREATE INDEX IF NOT EXISTS idx_outreach_emails_scheduled ON outreach_emails(user_id, scheduled_for) WHERE status = 'scheduled';

-- =====================================================
-- 4. OUTREACH TEMPLATES TABLE
-- Pre-built email templates for recruiter outreach
-- =====================================================
CREATE TABLE IF NOT EXISTS outreach_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  name TEXT NOT NULL,
  category TEXT DEFAULT 'cold_outreach' CHECK (category IN ('cold_outreach', 'follow_up', 'thank_you', 'referral', 'reconnect')),
  subject TEXT NOT NULL,
  body TEXT NOT NULL,

  -- Variables used: {{recruiter_name}}, {{company}}, {{job_title}}, {{user_name}}, {{mutual_connection}}, etc.
  variables TEXT[],

  times_used INTEGER DEFAULT 0,
  is_default BOOLEAN DEFAULT false,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for outreach_templates
ALTER TABLE outreach_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own templates" ON outreach_templates
  FOR ALL USING (auth.uid() = user_id);

-- Index
CREATE INDEX IF NOT EXISTS idx_outreach_templates_user ON outreach_templates(user_id);

-- =====================================================
-- 5. OUTREACH ANALYTICS TABLE
-- Track outreach performance metrics
-- =====================================================
CREATE TABLE IF NOT EXISTS outreach_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  date DATE NOT NULL DEFAULT CURRENT_DATE,

  -- Daily metrics
  emails_sent INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  replies_received INTEGER DEFAULT 0,
  positive_replies INTEGER DEFAULT 0,
  interviews_scheduled INTEGER DEFAULT 0,

  -- Template performance
  best_template_id UUID REFERENCES outreach_templates(id) ON DELETE SET NULL,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, date)
);

-- RLS for outreach_analytics
ALTER TABLE outreach_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own analytics" ON outreach_analytics
  FOR ALL USING (auth.uid() = user_id);

-- Index
CREATE INDEX IF NOT EXISTS idx_outreach_analytics_user_date ON outreach_analytics(user_id, date DESC);

-- =====================================================
-- 6. INSERT DEFAULT TEMPLATES
-- =====================================================
-- Note: These will be inserted per-user when they first access the feature
-- Here's a function to create default templates for a user

CREATE OR REPLACE FUNCTION create_default_outreach_templates(p_user_id UUID)
RETURNS void AS $$
BEGIN
  -- Only create if user doesn't have templates yet
  IF NOT EXISTS (SELECT 1 FROM outreach_templates WHERE user_id = p_user_id) THEN
    INSERT INTO outreach_templates (user_id, name, category, subject, body, variables, is_default) VALUES
    -- Cold Outreach Template
    (p_user_id, 'Professional Introduction', 'cold_outreach',
     'Quick question about {{company}} opportunities',
     E'Hi {{recruiter_name}},\n\nI noticed you''re a {{recruiter_title}} at {{company}} and wanted to reach out.\n\n{{#if mutual_connection}}We''re both connected to {{mutual_connection}}, and {{/if}}I''m currently exploring opportunities in {{target_role}} roles.\n\nWith my background in {{user_skills}}, I believe I could add value to your team. Would you have 15 minutes this week for a brief chat?\n\nBest regards,\n{{user_name}}',
     ARRAY['recruiter_name', 'recruiter_title', 'company', 'mutual_connection', 'target_role', 'user_skills', 'user_name'],
     true),

    -- Follow-up Template
    (p_user_id, 'Friendly Follow-up', 'follow_up',
     'Following up - {{target_role}} opportunities',
     E'Hi {{recruiter_name}},\n\nI wanted to follow up on my previous message about {{target_role}} opportunities at {{company}}.\n\nI understand you''re busy, but I''m very interested in learning more about the team and any open positions that might be a fit for my background.\n\nWould you have a few minutes to connect this week?\n\nThanks,\n{{user_name}}',
     ARRAY['recruiter_name', 'company', 'target_role', 'user_name'],
     true),

    -- Thank You Template
    (p_user_id, 'Thank You After Chat', 'thank_you',
     'Thank you for the conversation',
     E'Hi {{recruiter_name}},\n\nThank you so much for taking the time to speak with me today about the {{job_title}} role at {{company}}.\n\nI really enjoyed learning more about the team and the exciting work you''re doing. Our conversation reinforced my interest in the position.\n\nPlease let me know if there''s any additional information I can provide. Looking forward to the next steps!\n\nBest,\n{{user_name}}',
     ARRAY['recruiter_name', 'job_title', 'company', 'user_name'],
     true),

    -- Referral Request Template
    (p_user_id, 'Referral Request', 'referral',
     'Would you be open to a quick chat?',
     E'Hi {{recruiter_name}},\n\n{{mutual_connection}} suggested I reach out to you regarding {{target_role}} opportunities at {{company}}.\n\nI''ve been following {{company}}''s work in {{industry}} and am impressed by what the team has accomplished. With my experience in {{user_skills}}, I''d love to learn more about how I might contribute.\n\nWould you be open to a brief conversation?\n\nBest,\n{{user_name}}',
     ARRAY['recruiter_name', 'mutual_connection', 'target_role', 'company', 'industry', 'user_skills', 'user_name'],
     true),

    -- Reconnect Template
    (p_user_id, 'Reconnecting', 'reconnect',
     'Reconnecting - Any new opportunities?',
     E'Hi {{recruiter_name}},\n\nHope you''re doing well! We connected a while back regarding opportunities at {{company}}.\n\nI wanted to reach out again as I''m currently exploring new roles and wondered if there might be any positions that align with my background in {{user_skills}}.\n\nI''d love to reconnect and hear about what''s new with the team.\n\nBest,\n{{user_name}}',
     ARRAY['recruiter_name', 'company', 'user_skills', 'user_name'],
     true);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 7. UPDATED_AT TRIGGER
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to tables
DROP TRIGGER IF EXISTS update_outreach_sequences_updated_at ON outreach_sequences;
CREATE TRIGGER update_outreach_sequences_updated_at
  BEFORE UPDATE ON outreach_sequences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_outreach_templates_updated_at ON outreach_templates;
CREATE TRIGGER update_outreach_templates_updated_at
  BEFORE UPDATE ON outreach_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- DONE
-- =====================================================
