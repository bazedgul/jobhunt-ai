  -- =====================================================
  -- INTENT PREDICTION PHASE 2: AI OUTBOUND AGENT
  -- Run this in Supabase SQL Editor
  -- =====================================================

  -- TABLE 1: Company Contacts (Decision Makers)
  CREATE TABLE IF NOT EXISTS intent_company_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT,
    email TEXT NOT NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    email_verification_status TEXT,
    job_title TEXT,
    linkedin_url TEXT,
    phone TEXT,
    source TEXT DEFAULT 'manual',
    source_confidence INTEGER DEFAULT 50,
    is_primary BOOLEAN DEFAULT FALSE,
    outreach_status TEXT DEFAULT 'pending',
    last_contacted_at TIMESTAMPTZ,
    total_emails_sent INTEGER DEFAULT 0,
    notes TEXT,
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_intent_contacts_company ON intent_company_contacts(company_id);
  CREATE INDEX IF NOT EXISTS idx_intent_contacts_user ON intent_company_contacts(user_id);
  CREATE INDEX IF NOT EXISTS idx_intent_contacts_email ON intent_company_contacts(email);

  -- Unique constraint for upsert to work
  CREATE UNIQUE INDEX IF NOT EXISTS idx_intent_contacts_company_email ON intent_company_contacts(company_id, email);

  -- TABLE 2: Outreach Queue & Tracking
  CREATE TABLE IF NOT EXISTS intent_outreach (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES intent_company_contacts(id) ON DELETE SET NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    -- Direct contact info (fallback if contact_id is null)
    contact_email TEXT,
    contact_name TEXT,
    contact_title TEXT,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    email_type TEXT DEFAULT 'initial',
    scheduled_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    gmail_message_id TEXT,
    gmail_thread_id TEXT,
    status TEXT DEFAULT 'queued',
    opened_at TIMESTAMPTZ,
    open_count INTEGER DEFAULT 0,
    clicked_at TIMESTAMPTZ,
    click_count INTEGER DEFAULT 0,
    replied_at TIMESTAMPTZ,
    reply_sentiment TEXT,
    reply_summary TEXT,
    reply_content TEXT,
    ai_response_generated TEXT,
    ai_response_sent BOOLEAN DEFAULT FALSE,
    ai_response_sent_at TIMESTAMPTZ,
    ai_model TEXT,
    signals_used JSONB DEFAULT '[]',
    sequence_id UUID,
    sequence_position INTEGER DEFAULT 1,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    meeting_scheduled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_outreach_status ON intent_outreach(status);
  CREATE INDEX IF NOT EXISTS idx_outreach_scheduled ON intent_outreach(scheduled_at);
  CREATE INDEX IF NOT EXISTS idx_outreach_gmail_thread ON intent_outreach(gmail_thread_id);
  CREATE INDEX IF NOT EXISTS idx_outreach_user ON intent_outreach(user_id);
  CREATE INDEX IF NOT EXISTS idx_outreach_company ON intent_outreach(company_id);

  -- TABLE 3: Outreach Stats (Daily)
  CREATE TABLE IF NOT EXISTS intent_outreach_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    emails_sent INTEGER DEFAULT 0,
    emails_queued INTEGER DEFAULT 0,
    opens INTEGER DEFAULT 0,
    replies INTEGER DEFAULT 0,
    positive_replies INTEGER DEFAULT 0,
    meetings_booked INTEGER DEFAULT 0,
    deals_closed INTEGER DEFAULT 0,
    revenue_generated DECIMAL(12,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
  );

  CREATE INDEX IF NOT EXISTS idx_outreach_stats_user_date ON intent_outreach_stats(user_id, date);

  -- TABLE 4: Meetings
  CREATE TABLE IF NOT EXISTS intent_meetings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES intent_company_contacts(id) ON DELETE CASCADE,
    outreach_id UUID REFERENCES intent_outreach(id) ON DELETE SET NULL,
    calendar_event_id TEXT,
    google_event_id TEXT,
    calendly_event_id TEXT,
    meeting_link TEXT,
    scheduled_at TIMESTAMPTZ,
    duration_minutes INTEGER DEFAULT 30,
    title TEXT,
    notes TEXT,
    prep_notes TEXT,
    meeting_type TEXT DEFAULT 'discovery',
    status TEXT DEFAULT 'scheduled',
    outcome TEXT,
    outcome_notes TEXT,
    meeting_notes TEXT,
    deal_value DECIMAL(12,2),
    follow_up_date DATE,
    follow_up_notes TEXT,
    reminder_sent_24h BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_meetings_user ON intent_meetings(user_id);
  CREATE INDEX IF NOT EXISTS idx_meetings_scheduled ON intent_meetings(scheduled_at);
  CREATE INDEX IF NOT EXISTS idx_meetings_status ON intent_meetings(status);

  -- TABLE 5: Outreach Settings
  CREATE TABLE IF NOT EXISTS intent_outreach_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    is_paused BOOLEAN DEFAULT FALSE,
    daily_limit INTEGER DEFAULT 20,
    min_delay_minutes INTEGER DEFAULT 30,
    max_delay_minutes INTEGER DEFAULT 120,
    send_window_start INTEGER DEFAULT 9,
    send_window_end INTEGER DEFAULT 17,
    working_days INTEGER[] DEFAULT ARRAY[1,2,3,4,5],
    require_approval BOOLEAN DEFAULT TRUE,
    auto_respond BOOLEAN DEFAULT FALSE,
    followup_day_3 BOOLEAN DEFAULT TRUE,
    followup_day_7 BOOLEAN DEFAULT TRUE,
    followup_day_14 BOOLEAN DEFAULT TRUE,
    hunter_api_key TEXT,
    signature TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- TABLE 6: Contact Blacklist
  CREATE TABLE IF NOT EXISTS intent_contact_blacklist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    domain TEXT,
    reason TEXT DEFAULT 'manual',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, email)
  );

  CREATE INDEX IF NOT EXISTS idx_blacklist_user ON intent_contact_blacklist(user_id);
  CREATE INDEX IF NOT EXISTS idx_blacklist_email ON intent_contact_blacklist(email);
  CREATE INDEX IF NOT EXISTS idx_blacklist_domain ON intent_contact_blacklist(domain);

  -- TABLE 7: Conversation History
  CREATE TABLE IF NOT EXISTS intent_conversation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outreach_id UUID REFERENCES intent_outreach(id) ON DELETE CASCADE,
    company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES intent_company_contacts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    direction TEXT NOT NULL,
    message_type TEXT DEFAULT 'email',
    subject TEXT,
    content TEXT,
    gmail_message_id TEXT,
    gmail_thread_id TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_conversation_outreach ON intent_conversation_history(outreach_id);
  CREATE INDEX IF NOT EXISTS idx_conversation_thread ON intent_conversation_history(gmail_thread_id);

  -- =====================================================
  -- ROW LEVEL SECURITY (RLS)
  -- =====================================================

  ALTER TABLE intent_company_contacts ENABLE ROW LEVEL SECURITY;
  ALTER TABLE intent_outreach ENABLE ROW LEVEL SECURITY;
  ALTER TABLE intent_outreach_stats ENABLE ROW LEVEL SECURITY;
  ALTER TABLE intent_meetings ENABLE ROW LEVEL SECURITY;
  ALTER TABLE intent_outreach_settings ENABLE ROW LEVEL SECURITY;
  ALTER TABLE intent_contact_blacklist ENABLE ROW LEVEL SECURITY;
  ALTER TABLE intent_conversation_history ENABLE ROW LEVEL SECURITY;

  -- Drop existing policies if they exist (to avoid errors on re-run)
  DROP POLICY IF EXISTS "Users can manage own contacts" ON intent_company_contacts;
  DROP POLICY IF EXISTS "Users can manage own outreach" ON intent_outreach;
  DROP POLICY IF EXISTS "Users can manage own stats" ON intent_outreach_stats;
  DROP POLICY IF EXISTS "Users can manage own meetings" ON intent_meetings;
  DROP POLICY IF EXISTS "Users can manage own settings" ON intent_outreach_settings;
  DROP POLICY IF EXISTS "Users can manage own blacklist" ON intent_contact_blacklist;
  DROP POLICY IF EXISTS "Users can manage own conversations" ON intent_conversation_history;

  -- Create policies
  CREATE POLICY "Users can manage own contacts" ON intent_company_contacts FOR ALL USING (auth.uid() = user_id);
  CREATE POLICY "Users can manage own outreach" ON intent_outreach FOR ALL USING (auth.uid() = user_id);
  CREATE POLICY "Users can manage own stats" ON intent_outreach_stats FOR ALL USING (auth.uid() = user_id);
  CREATE POLICY "Users can manage own meetings" ON intent_meetings FOR ALL USING (auth.uid() = user_id);
  CREATE POLICY "Users can manage own settings" ON intent_outreach_settings FOR ALL USING (auth.uid() = user_id);
  CREATE POLICY "Users can manage own blacklist" ON intent_contact_blacklist FOR ALL USING (auth.uid() = user_id);
  CREATE POLICY "Users can manage own conversations" ON intent_conversation_history FOR ALL USING (auth.uid() = user_id);

  -- =====================================================
  -- SUCCESS MESSAGE
  -- =====================================================
  -- If you see this without errors, all tables are created!
  -- Go back to the app and try AI Outreach again.
