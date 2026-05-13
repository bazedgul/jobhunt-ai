-- Phase 6: Analytics, Templates, Bulk Ops, Notifications, Reports
-- Run this in Supabase SQL Editor

-- ============================================
-- 1. Email Templates Table
-- ============================================
CREATE TABLE IF NOT EXISTS freelancing_email_templates (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT DEFAULT 'general', -- cold_outreach, follow_up, proposal, meeting, thank_you, custom
  variables TEXT[], -- ['company_name', 'owner_name', 'services']
  is_default BOOLEAN DEFAULT FALSE,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 2. Notifications Table
-- ============================================
CREATE TABLE IF NOT EXISTS freelancing_notifications (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- follow_up_due, client_replied, email_sent, reminder, system
  title TEXT NOT NULL,
  message TEXT,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE SET NULL,
  is_read BOOLEAN DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 3. Analytics/Activity Log Table
-- ============================================
CREATE TABLE IF NOT EXISTS freelancing_activity_log (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL, -- client_added, status_changed, email_sent, call_made, meeting_scheduled, deal_won, deal_lost
  old_value TEXT,
  new_value TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 4. Reports Table (saved reports)
-- ============================================
CREATE TABLE IF NOT EXISTS freelancing_reports (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- pipeline, activity, revenue, conversion
  filters JSONB DEFAULT '{}',
  date_range TEXT, -- last_7_days, last_30_days, last_90_days, custom
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 5. Add tracking columns to clients
-- ============================================
ALTER TABLE freelancing_clients
ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS emails_sent INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS calls_made INTEGER DEFAULT 0;

-- ============================================
-- 6. Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_templates_user ON freelancing_email_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_templates_category ON freelancing_email_templates(category);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON freelancing_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON freelancing_notifications(user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_activity_user ON freelancing_activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_client ON freelancing_activity_log(client_id);
CREATE INDEX IF NOT EXISTS idx_activity_date ON freelancing_activity_log(created_at);
CREATE INDEX IF NOT EXISTS idx_reports_user ON freelancing_reports(user_id);

-- ============================================
-- 7. RLS Policies
-- ============================================

-- Email Templates RLS
ALTER TABLE freelancing_email_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own templates" ON freelancing_email_templates;
CREATE POLICY "Users can view own templates" ON freelancing_email_templates
  FOR SELECT USING (auth.uid() = user_id OR is_default = TRUE);

DROP POLICY IF EXISTS "Users can insert own templates" ON freelancing_email_templates;
CREATE POLICY "Users can insert own templates" ON freelancing_email_templates
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own templates" ON freelancing_email_templates;
CREATE POLICY "Users can update own templates" ON freelancing_email_templates
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own templates" ON freelancing_email_templates;
CREATE POLICY "Users can delete own templates" ON freelancing_email_templates
  FOR DELETE USING (auth.uid() = user_id);

-- Notifications RLS
ALTER TABLE freelancing_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON freelancing_notifications;
CREATE POLICY "Users can view own notifications" ON freelancing_notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own notifications" ON freelancing_notifications;
CREATE POLICY "Users can insert own notifications" ON freelancing_notifications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON freelancing_notifications;
CREATE POLICY "Users can update own notifications" ON freelancing_notifications
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own notifications" ON freelancing_notifications;
CREATE POLICY "Users can delete own notifications" ON freelancing_notifications
  FOR DELETE USING (auth.uid() = user_id);

-- Activity Log RLS
ALTER TABLE freelancing_activity_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own activity" ON freelancing_activity_log;
CREATE POLICY "Users can view own activity" ON freelancing_activity_log
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own activity" ON freelancing_activity_log;
CREATE POLICY "Users can insert own activity" ON freelancing_activity_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Reports RLS
ALTER TABLE freelancing_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own reports" ON freelancing_reports;
CREATE POLICY "Users can manage own reports" ON freelancing_reports
  FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- 8. Insert Default Email Templates
-- ============================================
INSERT INTO freelancing_email_templates (id, user_id, name, subject, body, category, variables, is_default) VALUES
(
  'default_cold_outreach',
  NULL,
  'Cold Outreach - Introduction',
  'Quick Question for {{company_name}}',
  'Hi {{owner_name}},

I came across {{company_name}} and was impressed by your work in the {{industry}} space.

I help businesses like yours with {{services}}, and I''d love to explore if there''s a fit.

Would you be open to a quick 15-minute call this week?

Best regards,
{{sender_name}}
{{sender_title}}',
  'cold_outreach',
  ARRAY['company_name', 'owner_name', 'industry', 'services', 'sender_name', 'sender_title'],
  TRUE
),
(
  'default_follow_up_1',
  NULL,
  'Follow Up #1 - Gentle Reminder',
  'Following up - {{company_name}}',
  'Hi {{owner_name}},

I wanted to follow up on my previous email. I understand you''re busy, but I believe {{services}} could really benefit {{company_name}}.

Do you have 10 minutes for a quick chat?

Best,
{{sender_name}}',
  'follow_up',
  ARRAY['company_name', 'owner_name', 'services', 'sender_name'],
  TRUE
),
(
  'default_follow_up_2',
  NULL,
  'Follow Up #2 - Value Add',
  'Thought you might find this useful - {{company_name}}',
  'Hi {{owner_name}},

I wanted to share a quick insight that might be valuable for {{company_name}}.

{{value_proposition}}

Would love to discuss how we can help. Are you available for a brief call?

Best,
{{sender_name}}',
  'follow_up',
  ARRAY['company_name', 'owner_name', 'value_proposition', 'sender_name'],
  TRUE
),
(
  'default_proposal',
  NULL,
  'Proposal Template',
  'Proposal for {{company_name}} - {{project_name}}',
  'Hi {{owner_name}},

Thank you for taking the time to discuss your needs. As promised, here''s my proposal for {{project_name}}.

**Scope:**
{{scope}}

**Timeline:** {{timeline}}

**Investment:** {{price}}

Please let me know if you have any questions.

Best regards,
{{sender_name}}',
  'proposal',
  ARRAY['company_name', 'owner_name', 'project_name', 'scope', 'timeline', 'price', 'sender_name'],
  TRUE
),
(
  'default_meeting_request',
  NULL,
  'Meeting Request',
  'Meeting Request - {{company_name}} x {{sender_company}}',
  'Hi {{owner_name}},

I''d love to schedule a call to discuss how we can help {{company_name}}.

Here are a few times that work for me:
- {{time_slot_1}}
- {{time_slot_2}}
- {{time_slot_3}}

Let me know what works best for you!

Best,
{{sender_name}}',
  'meeting',
  ARRAY['company_name', 'owner_name', 'sender_company', 'sender_name', 'time_slot_1', 'time_slot_2', 'time_slot_3'],
  TRUE
),
(
  'default_thank_you',
  NULL,
  'Thank You - Post Meeting',
  'Great chatting with you, {{owner_name}}!',
  'Hi {{owner_name}},

Thank you for taking the time to meet with me today. I really enjoyed learning more about {{company_name}} and your goals.

As discussed, here are the next steps:
{{next_steps}}

Looking forward to working together!

Best regards,
{{sender_name}}',
  'thank_you',
  ARRAY['company_name', 'owner_name', 'next_steps', 'sender_name'],
  TRUE
)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 9. Function to log activity
-- ============================================
CREATE OR REPLACE FUNCTION log_client_activity()
RETURNS TRIGGER AS $$
BEGIN
  -- Log status changes
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO freelancing_activity_log (id, user_id, client_id, action_type, old_value, new_value)
    VALUES (
      'act_' || gen_random_uuid()::text,
      NEW.user_id,
      NEW.id,
      'status_changed',
      OLD.status,
      NEW.status
    );
    NEW.status_changed_at = NOW();
  END IF;

  NEW.last_activity_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_log_client_activity ON freelancing_clients;
CREATE TRIGGER trigger_log_client_activity
  BEFORE UPDATE ON freelancing_clients
  FOR EACH ROW
  EXECUTE FUNCTION log_client_activity();
