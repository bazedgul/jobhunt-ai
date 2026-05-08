-- =====================================================
-- INTENT PREDICTION PHASE 2: AI OUTBOUND AGENT
-- Database Schema Additions
-- Run this in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- TABLE 1: Company Contacts (Decision Makers)
-- =====================================================

CREATE TABLE IF NOT EXISTS intent_company_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Contact Info
  name TEXT,
  email TEXT NOT NULL,
  email_verified BOOLEAN DEFAULT FALSE,
  email_verification_status TEXT, -- valid, invalid, catch-all, unknown
  job_title TEXT,
  linkedin_url TEXT,
  phone TEXT,

  -- Source tracking
  source TEXT DEFAULT 'manual', -- hunter, apollo, linkedin, manual, pattern_guess
  source_confidence INTEGER DEFAULT 50, -- 1-100

  -- Outreach status
  is_primary BOOLEAN DEFAULT FALSE,
  outreach_status TEXT DEFAULT 'pending', -- pending, contacted, replied, meeting, converted, rejected, blacklisted
  last_contacted_at TIMESTAMPTZ,
  total_emails_sent INTEGER DEFAULT 0,

  -- Metadata
  notes TEXT,
  tags TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_intent_contacts_company ON intent_company_contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_intent_contacts_email ON intent_company_contacts(email);
CREATE INDEX IF NOT EXISTS idx_intent_contacts_user ON intent_company_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_intent_contacts_status ON intent_company_contacts(outreach_status);

-- Unique constraint
ALTER TABLE intent_company_contacts
ADD CONSTRAINT unique_contact_per_company UNIQUE (company_id, email);


-- =====================================================
-- TABLE 2: Outreach Queue & Tracking
-- =====================================================

CREATE TABLE IF NOT EXISTS intent_outreach (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES intent_company_contacts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Email content
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  email_type TEXT DEFAULT 'initial', -- initial, followup_1, followup_2, followup_3, breakup, manual

  -- Scheduling
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,

  -- Gmail tracking
  gmail_message_id TEXT,
  gmail_thread_id TEXT,

  -- Status tracking
  status TEXT DEFAULT 'draft', -- draft, queued, pending, sending, sent, delivered, opened, clicked, replied, bounced, failed, cancelled

  -- Response tracking
  opened_at TIMESTAMPTZ,
  open_count INTEGER DEFAULT 0,
  clicked_at TIMESTAMPTZ,
  click_count INTEGER DEFAULT 0,
  replied_at TIMESTAMPTZ,
  reply_sentiment TEXT, -- positive_interested, positive_meeting, neutral_question, neutral_timing, negative_not_interested, negative_unsubscribe, auto_reply
  reply_summary TEXT,
  reply_content TEXT,

  -- AI Response (if auto-generated)
  ai_response_generated TEXT,
  ai_response_sent BOOLEAN DEFAULT FALSE,
  ai_response_sent_at TIMESTAMPTZ,

  -- AI generation metadata
  ai_model TEXT,
  ai_prompt_tokens INTEGER,
  ai_completion_tokens INTEGER,
  signals_used JSONB DEFAULT '[]',

  -- Sequence tracking
  sequence_id UUID, -- Links emails in same sequence
  sequence_position INTEGER DEFAULT 1, -- 1 = initial, 2 = followup_1, etc.

  -- Error handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_outreach_status ON intent_outreach(status);
CREATE INDEX IF NOT EXISTS idx_outreach_scheduled ON intent_outreach(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_outreach_gmail_thread ON intent_outreach(gmail_thread_id);
CREATE INDEX IF NOT EXISTS idx_outreach_user ON intent_outreach(user_id);
CREATE INDEX IF NOT EXISTS idx_outreach_company ON intent_outreach(company_id);
CREATE INDEX IF NOT EXISTS idx_outreach_sequence ON intent_outreach(sequence_id);


-- =====================================================
-- TABLE 3: Outreach Sequences (Templates)
-- =====================================================

CREATE TABLE IF NOT EXISTS intent_outreach_sequences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Sequence info
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  is_default BOOLEAN DEFAULT FALSE,

  -- Timing configuration
  followup_1_days INTEGER DEFAULT 3,
  followup_2_days INTEGER DEFAULT 7,
  followup_3_days INTEGER DEFAULT 14,
  max_followups INTEGER DEFAULT 3,

  -- Email templates (with {{variables}})
  initial_subject TEXT,
  initial_body TEXT,
  followup_1_subject TEXT,
  followup_1_body TEXT,
  followup_2_subject TEXT,
  followup_2_body TEXT,
  followup_3_subject TEXT,
  followup_3_body TEXT,

  -- Stats
  times_used INTEGER DEFAULT 0,
  total_sent INTEGER DEFAULT 0,
  total_opened INTEGER DEFAULT 0,
  total_replied INTEGER DEFAULT 0,
  total_meetings INTEGER DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sequences_user ON intent_outreach_sequences(user_id);


-- =====================================================
-- TABLE 4: Daily Outreach Stats
-- =====================================================

CREATE TABLE IF NOT EXISTS intent_outreach_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,

  -- Counts
  emails_queued INTEGER DEFAULT 0,
  emails_sent INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  emails_clicked INTEGER DEFAULT 0,
  emails_replied INTEGER DEFAULT 0,
  emails_bounced INTEGER DEFAULT 0,
  emails_failed INTEGER DEFAULT 0,

  -- Reply breakdown
  positive_replies INTEGER DEFAULT 0,
  neutral_replies INTEGER DEFAULT 0,
  negative_replies INTEGER DEFAULT 0,

  -- Conversions
  meetings_booked INTEGER DEFAULT 0,
  deals_closed INTEGER DEFAULT 0,
  revenue_generated DECIMAL(10,2) DEFAULT 0,

  -- Contacts
  contacts_found INTEGER DEFAULT 0,
  contacts_verified INTEGER DEFAULT 0,

  UNIQUE(user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_stats_user_date ON intent_outreach_stats(user_id, date);


-- =====================================================
-- TABLE 5: Meetings
-- =====================================================

CREATE TABLE IF NOT EXISTS intent_meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES intent_company_contacts(id),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  outreach_id UUID REFERENCES intent_outreach(id), -- Which email led to this meeting

  -- Meeting details
  title TEXT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  meeting_type TEXT DEFAULT 'discovery', -- discovery, followup, proposal, closing, other

  -- Platform tracking
  calendly_event_id TEXT,
  calendly_event_uri TEXT,
  google_event_id TEXT,
  meeting_link TEXT,
  location TEXT, -- video, phone, in-person

  -- Status
  status TEXT DEFAULT 'scheduled', -- scheduled, confirmed, completed, cancelled, no_show, rescheduled

  -- Prep & Notes
  prep_notes TEXT, -- Auto-generated meeting prep
  meeting_notes TEXT, -- Post-meeting notes

  -- Outcome
  outcome TEXT, -- interested, needs_proposal, not_a_fit, follow_up_needed, closed_won, closed_lost
  outcome_notes TEXT,
  deal_value DECIMAL(10,2),

  -- Follow-up
  follow_up_date DATE,
  follow_up_notes TEXT,

  -- Reminders
  reminder_sent_24h BOOLEAN DEFAULT FALSE,
  reminder_sent_1h BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meetings_scheduled ON intent_meetings(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_meetings_company ON intent_meetings(company_id);
CREATE INDEX IF NOT EXISTS idx_meetings_user ON intent_meetings(user_id);
CREATE INDEX IF NOT EXISTS idx_meetings_status ON intent_meetings(status);


-- =====================================================
-- TABLE 6: Outreach Settings
-- =====================================================

CREATE TABLE IF NOT EXISTS intent_outreach_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,

  -- Email limits
  max_emails_per_day INTEGER DEFAULT 20,
  max_emails_per_hour INTEGER DEFAULT 5,
  min_delay_seconds INTEGER DEFAULT 60,

  -- Sending window
  send_window_start TIME DEFAULT '09:00',
  send_window_end TIME DEFAULT '17:00',
  send_timezone TEXT DEFAULT 'America/New_York',
  send_days TEXT[] DEFAULT ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],

  -- AI settings
  ai_model TEXT DEFAULT 'gpt-4',
  email_tone TEXT DEFAULT 'professional_friendly', -- professional, friendly, casual, formal
  email_max_words INTEGER DEFAULT 150,
  include_portfolio_link BOOLEAN DEFAULT TRUE,
  include_calendar_link BOOLEAN DEFAULT TRUE,
  portfolio_url TEXT,
  calendly_url TEXT,

  -- Targeting
  min_intent_score INTEGER DEFAULT 70,
  auto_outreach_enabled BOOLEAN DEFAULT FALSE,
  require_verified_email BOOLEAN DEFAULT TRUE,
  target_roles TEXT[] DEFAULT ARRAY['CTO', 'VP Engineering', 'Engineering Manager', 'Founder', 'CEO'],

  -- Reply handling
  auto_reply_mode TEXT DEFAULT 'queue', -- auto, queue, draft_email
  auto_send_calendar BOOLEAN DEFAULT TRUE,

  -- API Keys (encrypted in production)
  hunter_api_key TEXT,
  apollo_api_key TEXT,
  calendly_api_key TEXT,

  -- Warmup tracking
  warmup_started_at DATE,
  warmup_week INTEGER DEFAULT 1,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);


-- =====================================================
-- TABLE 7: Contact Blacklist
-- =====================================================

CREATE TABLE IF NOT EXISTS intent_contact_blacklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Blacklist entry
  email TEXT,
  domain TEXT,
  company_name TEXT,

  -- Reason
  reason TEXT, -- unsubscribed, bounced, complained, manual
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blacklist_email ON intent_contact_blacklist(email);
CREATE INDEX IF NOT EXISTS idx_blacklist_domain ON intent_contact_blacklist(domain);
CREATE INDEX IF NOT EXISTS idx_blacklist_user ON intent_contact_blacklist(user_id);


-- =====================================================
-- TABLE 8: AI Conversation History
-- =====================================================

CREATE TABLE IF NOT EXISTS intent_conversation_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outreach_id UUID REFERENCES intent_outreach(id) ON DELETE CASCADE,
  company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES intent_company_contacts(id),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Message details
  direction TEXT NOT NULL, -- inbound, outbound
  message_type TEXT DEFAULT 'email', -- email, ai_generated, manual
  subject TEXT,
  content TEXT NOT NULL,

  -- Gmail tracking
  gmail_message_id TEXT,
  gmail_thread_id TEXT,

  -- AI analysis (for inbound)
  ai_analysis JSONB, -- sentiment, intent, questions, objections

  -- Timestamps
  sent_at TIMESTAMPTZ,
  received_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_convo_outreach ON intent_conversation_history(outreach_id);
CREATE INDEX IF NOT EXISTS idx_convo_company ON intent_conversation_history(company_id);
CREATE INDEX IF NOT EXISTS idx_convo_thread ON intent_conversation_history(gmail_thread_id);


-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE intent_company_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_outreach ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_outreach_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_outreach_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_outreach_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_contact_blacklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE intent_conversation_history ENABLE ROW LEVEL SECURITY;

-- Policies for intent_company_contacts
CREATE POLICY "Users can view own contacts" ON intent_company_contacts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own contacts" ON intent_company_contacts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own contacts" ON intent_company_contacts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own contacts" ON intent_company_contacts
  FOR DELETE USING (auth.uid() = user_id);

-- Policies for intent_outreach
CREATE POLICY "Users can view own outreach" ON intent_outreach
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own outreach" ON intent_outreach
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own outreach" ON intent_outreach
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own outreach" ON intent_outreach
  FOR DELETE USING (auth.uid() = user_id);

-- Policies for intent_outreach_sequences
CREATE POLICY "Users can manage own sequences" ON intent_outreach_sequences
  FOR ALL USING (auth.uid() = user_id);

-- Policies for intent_outreach_stats
CREATE POLICY "Users can manage own stats" ON intent_outreach_stats
  FOR ALL USING (auth.uid() = user_id);

-- Policies for intent_meetings
CREATE POLICY "Users can manage own meetings" ON intent_meetings
  FOR ALL USING (auth.uid() = user_id);

-- Policies for intent_outreach_settings
CREATE POLICY "Users can manage own settings" ON intent_outreach_settings
  FOR ALL USING (auth.uid() = user_id);

-- Policies for intent_contact_blacklist
CREATE POLICY "Users can manage own blacklist" ON intent_contact_blacklist
  FOR ALL USING (auth.uid() = user_id);

-- Policies for intent_conversation_history
CREATE POLICY "Users can manage own conversations" ON intent_conversation_history
  FOR ALL USING (auth.uid() = user_id);


-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_intent_phase2_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_intent_contacts_updated_at
  BEFORE UPDATE ON intent_company_contacts
  FOR EACH ROW EXECUTE FUNCTION update_intent_phase2_updated_at();

CREATE TRIGGER update_intent_outreach_updated_at
  BEFORE UPDATE ON intent_outreach
  FOR EACH ROW EXECUTE FUNCTION update_intent_phase2_updated_at();

CREATE TRIGGER update_intent_sequences_updated_at
  BEFORE UPDATE ON intent_outreach_sequences
  FOR EACH ROW EXECUTE FUNCTION update_intent_phase2_updated_at();

CREATE TRIGGER update_intent_meetings_updated_at
  BEFORE UPDATE ON intent_meetings
  FOR EACH ROW EXECUTE FUNCTION update_intent_phase2_updated_at();

CREATE TRIGGER update_intent_settings_updated_at
  BEFORE UPDATE ON intent_outreach_settings
  FOR EACH ROW EXECUTE FUNCTION update_intent_phase2_updated_at();


-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function to check daily email limit
CREATE OR REPLACE FUNCTION check_daily_email_limit(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_limit INTEGER;
  v_sent INTEGER;
BEGIN
  -- Get user's limit
  SELECT max_emails_per_day INTO v_limit
  FROM intent_outreach_settings
  WHERE user_id = p_user_id;

  IF v_limit IS NULL THEN
    v_limit := 20; -- Default
  END IF;

  -- Count today's sent emails
  SELECT COUNT(*) INTO v_sent
  FROM intent_outreach
  WHERE user_id = p_user_id
    AND sent_at::DATE = CURRENT_DATE
    AND status = 'sent';

  RETURN v_sent < v_limit;
END;
$$ LANGUAGE plpgsql;


-- Function to get next scheduled outreach
CREATE OR REPLACE FUNCTION get_pending_outreach(p_user_id UUID, p_limit INTEGER DEFAULT 5)
RETURNS TABLE (
  id UUID,
  company_id UUID,
  contact_id UUID,
  subject TEXT,
  body TEXT,
  email_type TEXT,
  contact_email TEXT,
  contact_name TEXT,
  company_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    o.id,
    o.company_id,
    o.contact_id,
    o.subject,
    o.body,
    o.email_type,
    c.email AS contact_email,
    c.name AS contact_name,
    ic.company_name
  FROM intent_outreach o
  JOIN intent_company_contacts c ON o.contact_id = c.id
  JOIN intent_companies ic ON o.company_id = ic.id
  WHERE o.user_id = p_user_id
    AND o.status = 'queued'
    AND o.scheduled_at <= NOW()
    AND c.email NOT IN (
      SELECT email FROM intent_contact_blacklist WHERE user_id = p_user_id AND email IS NOT NULL
    )
  ORDER BY o.scheduled_at ASC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;


-- =====================================================
-- INSERT DEFAULT SEQUENCE
-- =====================================================

-- This will be called when user first enables outreach
CREATE OR REPLACE FUNCTION create_default_outreach_sequence(p_user_id UUID)
RETURNS UUID AS $$
DECLARE
  v_sequence_id UUID;
BEGIN
  INSERT INTO intent_outreach_sequences (
    user_id,
    name,
    description,
    is_default,
    initial_subject,
    initial_body,
    followup_1_subject,
    followup_1_body,
    followup_2_subject,
    followup_2_body,
    followup_3_subject,
    followup_3_body
  ) VALUES (
    p_user_id,
    'Default Sequence',
    'AI-powered outreach sequence with 3 follow-ups',
    TRUE,
    'Quick idea for {{company_name}}',
    'Hi {{contact_first_name}},

{{personalized_opening}}

{{value_proposition}}

Would it make sense to chat for 15 minutes?

Best,
{{sender_name}}',
    'Re: Quick idea for {{company_name}}',
    'Hi {{contact_first_name}},

Just circling back on my note from a few days ago.

{{brief_reminder}}

Worth a quick chat?

{{sender_name}}',
    'Re: Quick idea for {{company_name}}',
    'Hi {{contact_first_name}},

I know you''re busy, so I''ll keep this brief.

{{value_add_content}}

Let me know if you''d like to discuss.

{{sender_name}}',
    'Re: Quick idea for {{company_name}}',
    'Hi {{contact_first_name}},

I''ll assume the timing isn''t right. No worries at all.

If things change down the road, I''m here. Good luck with everything!

{{sender_name}}'
  ) RETURNING id INTO v_sequence_id;

  RETURN v_sequence_id;
END;
$$ LANGUAGE plpgsql;


-- =====================================================
-- DONE!
-- =====================================================
