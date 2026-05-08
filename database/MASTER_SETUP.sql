-- =====================================================
-- JOBHUNT AI - MASTER DATABASE SETUP
-- Run this ONCE in Supabase SQL Editor
-- All tables, triggers, RLS policies in correct order
-- =====================================================

-- =====================================================
-- PART 1: CORE AUTH TABLES
-- =====================================================

-- Drop old trigger first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 1.1 User Profiles Table
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  headline TEXT,
  photo_url TEXT,
  phone TEXT,
  location TEXT,
  linkedin_url TEXT,
  portfolio_url TEXT,
  resume_url TEXT,
  resume_file_name TEXT,
  resume_uploaded_at TIMESTAMPTZ,
  parsed_skills JSONB DEFAULT '[]',
  parsed_experience JSONB DEFAULT '[]',
  parsed_education JSONB DEFAULT '[]',
  parsed_certifications JSONB DEFAULT '[]',
  parsed_projects JSONB DEFAULT '[]',
  parsed_summary TEXT,
  github_username TEXT,
  github_access_token TEXT,
  github_connected_at TIMESTAMPTZ,
  github_data JSONB DEFAULT '{}',
  github_skills JSONB DEFAULT '{}',
  gitlab_username TEXT,
  gitlab_access_token TEXT,
  gitlab_connected_at TIMESTAMPTZ,
  gitlab_data JSONB DEFAULT '{}',
  target_roles TEXT[] DEFAULT '{}',
  target_locations TEXT[] DEFAULT '{}',
  work_type TEXT DEFAULT 'any',
  experience_level TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT DEFAULT 'USD',
  available_from DATE,
  notice_period TEXT,
  career_goals TEXT,
  target_companies TEXT[] DEFAULT '{}',
  industries TEXT[] DEFAULT '{}',
  skill_score INTEGER DEFAULT 0,
  market_fit_score INTEGER DEFAULT 0,
  profile_strength INTEGER DEFAULT 0,
  resume_score INTEGER DEFAULT 0,
  all_skills JSONB DEFAULT '[]',
  skill_gaps JSONB DEFAULT '[]',
  onboarding_complete BOOLEAN DEFAULT FALSE,
  onboarding_step INTEGER DEFAULT 0,
  profile_visibility TEXT DEFAULT 'private',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_resume_parse TIMESTAMPTZ,
  last_github_sync TIMESTAMPTZ,
  last_skill_analysis TIMESTAMPTZ
);

-- 1.2 User Roles Table
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'super_admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1.3 User Subscriptions Table
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'master')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'cancelled', 'past_due', 'trial', 'expired')),
  lemon_squeezy_id TEXT,
  lemon_customer_id TEXT,
  lemon_subscription_id TEXT,
  lemon_order_id TEXT,
  lemon_product_id TEXT,
  lemon_variant_id TEXT,
  trial_ends_at TIMESTAMPTZ,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1.4 Activity Logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email TEXT,
  action TEXT NOT NULL,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1.5 User Skills
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category TEXT,
  self_rating INTEGER,
  ai_rating INTEGER,
  verified_rating INTEGER,
  from_resume BOOLEAN DEFAULT FALSE,
  from_github BOOLEAN DEFAULT FALSE,
  from_user BOOLEAN DEFAULT FALSE,
  github_repos_count INTEGER,
  github_commits_count INTEGER,
  github_lines_of_code INTEGER,
  years_of_experience NUMERIC(3,1),
  last_used_date DATE,
  market_demand INTEGER,
  avg_salary_impact INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, skill_name)
);

-- 1.6 AI Recommendations
CREATE TABLE IF NOT EXISTS public.ai_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  category TEXT,
  priority INTEGER DEFAULT 5,
  title TEXT NOT NULL,
  description TEXT,
  reason TEXT,
  action_type TEXT,
  action_url TEXT,
  action_data JSONB,
  status TEXT DEFAULT 'pending',
  completed_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1.7 Learning Progress
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  path_id UUID,
  skill_name TEXT NOT NULL,
  category TEXT,
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'not_started',
  resources JSONB DEFAULT '[]',
  notes TEXT,
  estimated_hours INTEGER,
  hours_spent DECIMAL DEFAULT 0,
  resource_type TEXT,
  resource_name TEXT,
  resource_url TEXT,
  platform TEXT,
  progress_percent INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  rating INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- PART 2: JOBS TABLE (if not exists)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  company TEXT,
  location TEXT,
  description TEXT,
  url TEXT,
  status TEXT DEFAULT 'saved',
  job_type TEXT,
  experience_level TEXT,
  source TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  match_score INTEGER,
  notes TEXT,
  tags TEXT[],
  follow_up_date DATE,
  deadline DATE,
  applied_date TIMESTAMPTZ,
  last_email_update TIMESTAMPTZ,
  email_thread_id TEXT,
  company_email_domain TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- PART 3: CONTACTS & GMAIL TABLES
-- =====================================================

-- 3.1 Contacts Table
CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  company TEXT,
  job_title TEXT,
  department TEXT,
  linkedin_url TEXT,
  twitter_url TEXT,
  source TEXT DEFAULT 'manual',
  relationship TEXT DEFAULT 'recruiter',
  last_contacted_at TIMESTAMPTZ,
  last_response_at TIMESTAMPTZ,
  total_emails_sent INT DEFAULT 0,
  total_emails_received INT DEFAULT 0,
  notes TEXT,
  tags TEXT[],
  is_favorite BOOLEAN DEFAULT FALSE,
  is_auto_reply BOOLEAN DEFAULT FALSE,
  location TEXT,
  seniority_level TEXT,
  hiring_roles TEXT[],
  industries TEXT[],
  mutual_connections TEXT[],
  lead_score INTEGER DEFAULT 0,
  linkedin_headline TEXT,
  profile_source TEXT DEFAULT 'manual',
  last_activity_date TIMESTAMPTZ,
  profile_image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, email)
);

-- 3.2 Gmail Sync Status
CREATE TABLE IF NOT EXISTS public.gmail_sync_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  is_connected BOOLEAN DEFAULT FALSE,
  connected_email TEXT,
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMPTZ,
  last_sync_at TIMESTAMPTZ,
  last_full_sync_at TIMESTAMPTZ,
  sync_token TEXT,
  total_emails_synced INT DEFAULT 0,
  total_jobs_detected INT DEFAULT 0,
  total_contacts_extracted INT DEFAULT 0,
  sync_enabled BOOLEAN DEFAULT TRUE,
  auto_sync_interval INT DEFAULT 30,
  sync_categories TEXT[] DEFAULT ARRAY['applications', 'interviews', 'offers', 'rejections'],
  last_error TEXT,
  last_error_at TIMESTAMPTZ,
  consecutive_errors INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.3 Email Sync
CREATE TABLE IF NOT EXISTS public.email_sync (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  gmail_message_id TEXT NOT NULL,
  gmail_thread_id TEXT,
  subject TEXT,
  snippet TEXT,
  body_text TEXT,
  body_html TEXT,
  from_email TEXT,
  from_name TEXT,
  to_email TEXT,
  to_name TEXT,
  cc_emails TEXT[],
  received_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  direction TEXT,
  category TEXT,
  confidence_score DECIMAL(3,2),
  extracted_company TEXT,
  extracted_position TEXT,
  extracted_salary TEXT,
  extracted_location TEXT,
  extracted_interview_date TIMESTAMPTZ,
  extracted_deadline TIMESTAMPTZ,
  extracted_links JSONB,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  matched_job_id UUID,
  triggered_stage_change BOOLEAN DEFAULT FALSE,
  triggered_stage TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  is_processed BOOLEAN DEFAULT FALSE,
  is_archived BOOLEAN DEFAULT FALSE,
  requires_action BOOLEAN DEFAULT FALSE,
  action_type TEXT,
  gmail_labels TEXT[],
  custom_tags TEXT[],
  raw_headers JSONB,
  attachments JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, gmail_message_id)
);

-- 3.4 Email Templates
CREATE TABLE IF NOT EXISTS public.email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT,
  variables JSONB DEFAULT '[]',
  usage_count INT DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  is_default BOOLEAN DEFAULT FALSE,
  is_favorite BOOLEAN DEFAULT FALSE,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.5 Follow Up Reminders
CREATE TABLE IF NOT EXISTS public.follow_up_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  email_id UUID REFERENCES email_sync(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  reminder_type TEXT NOT NULL,
  trigger_date TIMESTAMPTZ NOT NULL,
  days_after_event INT,
  status TEXT DEFAULT 'pending',
  snoozed_until TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  suggested_action TEXT,
  template_id UUID REFERENCES email_templates(id) ON DELETE SET NULL,
  notification_sent BOOLEAN DEFAULT FALSE,
  notification_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.6 Email Analytics
CREATE TABLE IF NOT EXISTS public.email_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  period_type TEXT NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  emails_sent INT DEFAULT 0,
  emails_received INT DEFAULT 0,
  applications_sent INT DEFAULT 0,
  responses_received INT DEFAULT 0,
  response_rate DECIMAL(5,2),
  avg_response_time_hours DECIMAL(10,2),
  interviews_scheduled INT DEFAULT 0,
  offers_received INT DEFAULT 0,
  rejections_received INT DEFAULT 0,
  follow_ups_sent INT DEFAULT 0,
  follow_up_response_rate DECIMAL(5,2),
  most_responsive_companies JSONB,
  best_send_times JSONB,
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, period_type, period_start)
);

-- 3.7 Job Email Threads
CREATE TABLE IF NOT EXISTS public.job_email_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
  gmail_thread_id TEXT NOT NULL,
  thread_subject TEXT,
  email_count INT DEFAULT 1,
  last_email_at TIMESTAMPTZ,
  detected_status TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(job_id, gmail_thread_id)
);

-- =====================================================
-- PART 4: ORGANIZATIONS
-- =====================================================

-- Fix existing tables if they have wrong column names (org_id vs organization_id)
DO $$
BEGIN
  -- organization_members: rename org_id to organization_id if exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'organization_members' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE organization_members RENAME COLUMN org_id TO organization_id;
  END IF;

  -- organization_invites: rename org_id to organization_id if exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'organization_invites' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE organization_invites RENAME COLUMN org_id TO organization_id;
  END IF;

  -- organization_jobs: rename org_id to organization_id if exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'organization_jobs' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE organization_jobs RENAME COLUMN org_id TO organization_id;
  END IF;

  -- organization_activity: rename org_id to organization_id if exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'organization_activity' AND column_name = 'org_id'
  ) THEN
    ALTER TABLE organization_activity RENAME COLUMN org_id TO organization_id;
  END IF;
END $$;

-- 4.1 Organizations Table
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'master')),
  billing_cycle TEXT DEFAULT 'monthly',
  max_members INTEGER DEFAULT 3,
  jobs_per_member INTEGER DEFAULT 20,
  lemon_subscription_id TEXT,
  lemon_customer_id TEXT,
  lemon_order_id TEXT,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  logo_url TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4.2 Organization Members
CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  jobs_shared_this_month INTEGER DEFAULT 0,
  last_reset_date DATE DEFAULT CURRENT_DATE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

-- 4.3 Organization Invites
CREATE TABLE IF NOT EXISTS public.organization_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  invited_by UUID REFERENCES auth.users(id),
  token TEXT UNIQUE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days'
);

-- 4.4 Organization Jobs
CREATE TABLE IF NOT EXISTS public.organization_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
  shared_by UUID REFERENCES auth.users(id),
  team_notes TEXT,
  assigned_to UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, job_id)
);

-- 4.5 Organization Activity
CREATE TABLE IF NOT EXISTS public.organization_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- PART 5: LEARNING & INTERVIEW
-- =====================================================

-- 5.1 Interview Prep
CREATE TABLE IF NOT EXISTS public.interview_prep (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID,
  session_type TEXT NOT NULL DEFAULT 'quick',
  target_role TEXT,
  company_name TEXT,
  job_title TEXT,
  questions JSONB DEFAULT '[]',
  answers JSONB DEFAULT '[]',
  overall_score INTEGER DEFAULT 0,
  confidence_level TEXT DEFAULT 'beginner',
  strengths JSONB DEFAULT '[]',
  improvements JSONB DEFAULT '[]',
  status TEXT DEFAULT 'in_progress',
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_minutes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5.2 Learning Paths
CREATE TABLE IF NOT EXISTS public.learning_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_role TEXT,
  description TEXT,
  difficulty TEXT DEFAULT 'intermediate',
  skills JSONB DEFAULT '[]',
  total_skills INTEGER DEFAULT 0,
  completed_skills INTEGER DEFAULT 0,
  progress_percent INTEGER DEFAULT 0,
  estimated_weeks INTEGER,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5.3 Interview Questions Bank
CREATE TABLE IF NOT EXISTS public.interview_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  roles JSONB DEFAULT '[]',
  difficulty TEXT DEFAULT 'medium',
  experience_level TEXT,
  tips TEXT,
  sample_answer TEXT,
  key_points JSONB DEFAULT '[]',
  is_common BOOLEAN DEFAULT false,
  times_asked INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5.4 User Achievements
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_type TEXT NOT NULL,
  achievement_name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  current_value INTEGER DEFAULT 0,
  target_value INTEGER DEFAULT 1,
  unlocked BOOLEAN DEFAULT false,
  unlocked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5.5 Interview Answers (Mobile)
CREATE TABLE IF NOT EXISTS public.interview_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- PART 6: FREELANCING
-- =====================================================

-- 6.1 Freelancing Clients
CREATE TABLE IF NOT EXISTS public.freelancing_clients (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  owner_name TEXT,
  email TEXT,
  phone TEXT,
  website TEXT,
  linkedin_url TEXT,
  google_maps_url TEXT,
  industry TEXT,
  business_size TEXT,
  location TEXT,
  source TEXT DEFAULT 'manual',
  status TEXT DEFAULT 'lead',
  estimated_value DECIMAL(10,2),
  tags TEXT[],
  notes TEXT,
  ai_analysis JSONB,
  last_contacted_at TIMESTAMPTZ,
  last_reply_at TIMESTAMPTZ,
  follow_up_count INTEGER DEFAULT 0,
  active_sequence_id TEXT,
  sequence_paused BOOLEAN DEFAULT FALSE,
  last_activity_at TIMESTAMPTZ DEFAULT NOW(),
  status_changed_at TIMESTAMPTZ DEFAULT NOW(),
  emails_sent INTEGER DEFAULT 0,
  calls_made INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.2 Freelancing Outreach
CREATE TABLE IF NOT EXISTS public.freelancing_outreach (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE SET NULL,
  template_id TEXT,
  subject TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT DEFAULT 'sent',
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  gmail_message_id TEXT,
  gmail_thread_id TEXT,
  is_reply BOOLEAN DEFAULT FALSE,
  reply_content TEXT,
  sequence_id TEXT,
  sequence_step INTEGER,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.3 Freelancing Templates
CREATE TABLE IF NOT EXISTS public.freelancing_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  content TEXT NOT NULL,
  template_type TEXT DEFAULT 'cold_outreach',
  variables TEXT[],
  times_used INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.4 Freelancing Follow Ups
CREATE TABLE IF NOT EXISTS public.freelancing_follow_ups (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE CASCADE,
  reminder_date TIMESTAMPTZ NOT NULL,
  reminder_type TEXT DEFAULT 'follow_up',
  title TEXT NOT NULL,
  notes TEXT,
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  sequence_id TEXT,
  sequence_step INTEGER,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.5 Freelancing Sequences
CREATE TABLE IF NOT EXISTS public.freelancing_sequences (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  steps JSONB NOT NULL DEFAULT '[]',
  is_active BOOLEAN DEFAULT TRUE,
  times_used INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.6 Freelancing Scheduled Emails
CREATE TABLE IF NOT EXISTS public.freelancing_scheduled_emails (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  content TEXT NOT NULL,
  scheduled_for TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'pending',
  sequence_id TEXT REFERENCES freelancing_sequences(id) ON DELETE SET NULL,
  sequence_step INTEGER,
  sent_at TIMESTAMPTZ,
  error_message TEXT,
  gmail_message_id TEXT,
  gmail_thread_id TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.7 Freelancing Email Templates
CREATE TABLE IF NOT EXISTS public.freelancing_email_templates (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  variables TEXT[],
  is_default BOOLEAN DEFAULT FALSE,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.8 Freelancing Notifications
CREATE TABLE IF NOT EXISTS public.freelancing_notifications (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE SET NULL,
  is_read BOOLEAN DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.9 Freelancing Activity Log
CREATE TABLE IF NOT EXISTS public.freelancing_activity_log (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES freelancing_clients(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6.10 Freelancing Reports
CREATE TABLE IF NOT EXISTS public.freelancing_reports (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  filters JSONB DEFAULT '{}',
  date_range TEXT,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- PART 7: RECRUITER OUTREACH
-- =====================================================

-- 7.1 Outreach Sequences
CREATE TABLE IF NOT EXISTS public.outreach_sequences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'draft',
  current_step INTEGER DEFAULT 0,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  job_title TEXT,
  job_company TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7.2 Outreach Emails
CREATE TABLE IF NOT EXISTS public.outreach_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  sequence_id UUID REFERENCES outreach_sequences(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE NOT NULL,
  step_number INTEGER DEFAULT 1,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  template_used TEXT,
  status TEXT DEFAULT 'draft',
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  gmail_message_id TEXT,
  gmail_thread_id TEXT,
  response_type TEXT,
  response_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7.3 Outreach Templates
CREATE TABLE IF NOT EXISTS public.outreach_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'cold_outreach',
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  variables TEXT[],
  times_used INTEGER DEFAULT 0,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7.4 Outreach Analytics
CREATE TABLE IF NOT EXISTS public.outreach_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  emails_sent INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  replies_received INTEGER DEFAULT 0,
  positive_replies INTEGER DEFAULT 0,
  interviews_scheduled INTEGER DEFAULT 0,
  best_template_id UUID REFERENCES outreach_templates(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- =====================================================
-- PART 8: APPLICATION TRACKER
-- =====================================================

-- 8.1 Job Application History
CREATE TABLE IF NOT EXISTS public.job_application_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  job_id UUID NOT NULL,
  stage TEXT NOT NULL,
  previous_stage TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  email_id UUID REFERENCES email_sync(id),
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8.2 Job Stage Order
CREATE TABLE IF NOT EXISTS public.job_stage_order (
  stage TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  color TEXT NOT NULL,
  icon TEXT
);

-- Insert stage order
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
ON CONFLICT (stage) DO NOTHING;

-- =====================================================
-- PART 9: INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON public.user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_user_id ON public.ai_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_id ON public.learning_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON public.jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON public.contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_email_sync_user_id ON public.email_sync(user_id);
CREATE INDEX IF NOT EXISTS idx_organizations_owner ON public.organizations(owner_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user_id ON public.organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_org_id ON public.organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_invites_org_id ON public.organization_invites(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_jobs_org_id ON public.organization_jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_activity_org_id ON public.organization_activity(organization_id);
CREATE INDEX IF NOT EXISTS idx_interview_prep_user ON public.interview_prep(user_id);
CREATE INDEX IF NOT EXISTS idx_freelancing_clients_created_by ON public.freelancing_clients(created_by);
CREATE INDEX IF NOT EXISTS idx_outreach_sequences_user ON public.outreach_sequences(user_id);
CREATE INDEX IF NOT EXISTS idx_job_history_user ON public.job_application_history(user_id);
CREATE INDEX IF NOT EXISTS idx_interview_answers_session ON public.interview_answers(session_id);

-- =====================================================
-- PART 10: ENABLE RLS ON ALL TABLES
-- =====================================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gmail_sync_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_sync ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_up_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_email_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_prep ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_outreach ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_scheduled_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancing_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outreach_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outreach_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outreach_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outreach_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_application_history ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- PART 11: RLS POLICIES (Using DO blocks to avoid duplicates)
-- =====================================================

-- Helper: Drop all existing policies first
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- User Profiles
CREATE POLICY "user_profiles_select" ON public.user_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "user_profiles_insert" ON public.user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "user_profiles_update" ON public.user_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "user_profiles_delete" ON public.user_profiles FOR DELETE USING (auth.uid() = user_id);

-- User Roles
CREATE POLICY "user_roles_select" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "user_roles_insert" ON public.user_roles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "user_roles_update" ON public.user_roles FOR UPDATE USING (auth.uid() = user_id);

-- User Subscriptions
CREATE POLICY "subscriptions_select" ON public.user_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "subscriptions_insert" ON public.user_subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "subscriptions_update" ON public.user_subscriptions FOR UPDATE USING (auth.uid() = user_id);

-- Jobs
CREATE POLICY "jobs_select" ON public.jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "jobs_insert" ON public.jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "jobs_update" ON public.jobs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "jobs_delete" ON public.jobs FOR DELETE USING (auth.uid() = user_id);

-- User Skills
CREATE POLICY "skills_all" ON public.user_skills FOR ALL USING (auth.uid() = user_id);

-- AI Recommendations
CREATE POLICY "recommendations_all" ON public.ai_recommendations FOR ALL USING (auth.uid() = user_id);

-- Learning Progress
CREATE POLICY "learning_all" ON public.learning_progress FOR ALL USING (auth.uid() = user_id);

-- Contacts
CREATE POLICY "contacts_all" ON public.contacts FOR ALL USING (auth.uid() = user_id);

-- Gmail Sync Status
CREATE POLICY "gmail_sync_all" ON public.gmail_sync_status FOR ALL USING (auth.uid() = user_id);

-- Email Sync
CREATE POLICY "email_sync_all" ON public.email_sync FOR ALL USING (auth.uid() = user_id);

-- Email Templates
CREATE POLICY "templates_select" ON public.email_templates FOR SELECT USING (auth.uid() = user_id OR is_system = TRUE OR user_id IS NULL);
CREATE POLICY "templates_insert" ON public.email_templates FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "templates_update" ON public.email_templates FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "templates_delete" ON public.email_templates FOR DELETE USING (auth.uid() = user_id);

-- Follow Up Reminders
CREATE POLICY "reminders_all" ON public.follow_up_reminders FOR ALL USING (auth.uid() = user_id);

-- Email Analytics
CREATE POLICY "email_analytics_all" ON public.email_analytics FOR ALL USING (auth.uid() = user_id);

-- Job Email Threads
CREATE POLICY "job_threads_all" ON public.job_email_threads FOR ALL USING (auth.uid() = user_id);

-- Organizations
CREATE POLICY "org_select" ON public.organizations FOR SELECT USING (
  owner_id = auth.uid() OR
  EXISTS (SELECT 1 FROM organization_members WHERE organization_id = id AND user_id = auth.uid())
);
CREATE POLICY "org_insert" ON public.organizations FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "org_update" ON public.organizations FOR UPDATE USING (owner_id = auth.uid());
CREATE POLICY "org_delete" ON public.organizations FOR DELETE USING (owner_id = auth.uid());

-- Organization Members
CREATE POLICY "org_members_select" ON public.organization_members FOR SELECT USING (
  user_id = auth.uid() OR
  EXISTS (SELECT 1 FROM organization_members om WHERE om.organization_id = organization_id AND om.user_id = auth.uid())
);
CREATE POLICY "org_members_insert" ON public.organization_members FOR INSERT WITH CHECK (
  user_id = auth.uid() OR
  EXISTS (SELECT 1 FROM organizations WHERE id = organization_id AND owner_id = auth.uid())
);
CREATE POLICY "org_members_delete" ON public.organization_members FOR DELETE USING (
  user_id = auth.uid() OR
  EXISTS (SELECT 1 FROM organizations WHERE id = organization_id AND owner_id = auth.uid())
);

-- Organization Invites
CREATE POLICY "org_invites_select" ON public.organization_invites FOR SELECT USING (
  email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR
  EXISTS (SELECT 1 FROM organization_members WHERE organization_id = organization_invites.organization_id AND user_id = auth.uid())
);
CREATE POLICY "org_invites_all" ON public.organization_invites FOR ALL USING (
  EXISTS (SELECT 1 FROM organizations WHERE id = organization_id AND owner_id = auth.uid())
);

-- Organization Jobs
CREATE POLICY "org_jobs_all" ON public.organization_jobs FOR ALL USING (
  EXISTS (SELECT 1 FROM organization_members WHERE organization_id = organization_jobs.organization_id AND user_id = auth.uid())
);

-- Organization Activity
CREATE POLICY "org_activity_all" ON public.organization_activity FOR ALL USING (
  EXISTS (SELECT 1 FROM organization_members WHERE organization_id = organization_activity.organization_id AND user_id = auth.uid())
);

-- Interview Prep
CREATE POLICY "interview_prep_all" ON public.interview_prep FOR ALL USING (auth.uid() = user_id);

-- Learning Paths
CREATE POLICY "learning_paths_all" ON public.learning_paths FOR ALL USING (auth.uid() = user_id);

-- Interview Questions (public read)
CREATE POLICY "questions_select" ON public.interview_questions FOR SELECT USING (true);

-- User Achievements
CREATE POLICY "achievements_all" ON public.user_achievements FOR ALL USING (auth.uid() = user_id);

-- Interview Answers
CREATE POLICY "answers_insert" ON public.interview_answers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "answers_select" ON public.interview_answers FOR SELECT USING (true);

-- Freelancing Clients
CREATE POLICY "fl_clients_all" ON public.freelancing_clients FOR ALL USING (auth.uid() = created_by);

-- Freelancing Outreach
CREATE POLICY "fl_outreach_all" ON public.freelancing_outreach FOR ALL USING (auth.uid() = created_by);

-- Freelancing Templates
CREATE POLICY "fl_templates_all" ON public.freelancing_templates FOR ALL USING (auth.uid() = created_by);

-- Freelancing Follow Ups
CREATE POLICY "fl_followups_all" ON public.freelancing_follow_ups FOR ALL USING (auth.uid() = created_by);

-- Freelancing Sequences
CREATE POLICY "fl_sequences_all" ON public.freelancing_sequences FOR ALL USING (auth.uid() = created_by);

-- Freelancing Scheduled Emails
CREATE POLICY "fl_scheduled_all" ON public.freelancing_scheduled_emails FOR ALL USING (auth.uid() = created_by);

-- Freelancing Email Templates
CREATE POLICY "fl_email_templates_select" ON public.freelancing_email_templates FOR SELECT USING (auth.uid() = user_id OR is_default = TRUE);
CREATE POLICY "fl_email_templates_all" ON public.freelancing_email_templates FOR ALL USING (auth.uid() = user_id);

-- Freelancing Notifications
CREATE POLICY "fl_notifications_all" ON public.freelancing_notifications FOR ALL USING (auth.uid() = user_id);

-- Freelancing Activity Log
CREATE POLICY "fl_activity_all" ON public.freelancing_activity_log FOR ALL USING (auth.uid() = user_id);

-- Freelancing Reports
CREATE POLICY "fl_reports_all" ON public.freelancing_reports FOR ALL USING (auth.uid() = user_id);

-- Outreach Sequences
CREATE POLICY "outreach_seq_all" ON public.outreach_sequences FOR ALL USING (auth.uid() = user_id);

-- Outreach Emails
CREATE POLICY "outreach_emails_all" ON public.outreach_emails FOR ALL USING (auth.uid() = user_id);

-- Outreach Templates
CREATE POLICY "outreach_templates_all" ON public.outreach_templates FOR ALL USING (auth.uid() = user_id);

-- Outreach Analytics
CREATE POLICY "outreach_analytics_all" ON public.outreach_analytics FOR ALL USING (auth.uid() = user_id);

-- Job Application History
CREATE POLICY "job_history_all" ON public.job_application_history FOR ALL USING (auth.uid() = user_id);

-- Activity Logs (admin access)
CREATE POLICY "activity_logs_insert" ON public.activity_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "activity_logs_select" ON public.activity_logs FOR SELECT USING (auth.uid() = user_id);

-- =====================================================
-- PART 12: AUTH TRIGGER FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_full_name TEXT;
  user_role TEXT;
BEGIN
  user_full_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(NEW.email, '@', 1)
  );

  user_role := CASE
    WHEN NEW.email = 'bazedmmii@gmail.com' THEN 'super_admin'
    ELSE 'user'
  END;

  -- Create user profile
  INSERT INTO public.user_profiles (user_id, full_name, photo_url, onboarding_complete, created_at, updated_at)
  VALUES (
    NEW.id,
    user_full_name,
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
    FALSE,
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    full_name = COALESCE(EXCLUDED.full_name, user_profiles.full_name),
    photo_url = COALESCE(EXCLUDED.photo_url, user_profiles.photo_url),
    updated_at = NOW();

  -- Create user role
  INSERT INTO public.user_roles (user_id, email, role, created_at)
  VALUES (NEW.id, NEW.email, user_role, NOW())
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();

  -- Create default subscription
  INSERT INTO public.user_subscriptions (user_id, email, plan, status, created_at)
  VALUES (NEW.id, NEW.email, 'free', 'active', NOW())
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- PART 13: BACKFILL EXISTING USERS
-- =====================================================
INSERT INTO public.user_profiles (user_id, full_name, photo_url, onboarding_complete, created_at, updated_at)
SELECT
  id,
  COALESCE(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', split_part(email, '@', 1)),
  COALESCE(raw_user_meta_data->>'avatar_url', raw_user_meta_data->>'picture'),
  TRUE,
  created_at,
  NOW()
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.user_roles (user_id, email, role, created_at)
SELECT
  id,
  email,
  CASE WHEN email = 'bazedmmii@gmail.com' THEN 'super_admin' ELSE 'user' END,
  created_at
FROM auth.users
ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email;

INSERT INTO public.user_subscriptions (user_id, email, plan, status, created_at)
SELECT id, email, 'free', 'active', created_at
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- PART 14: HELPER FUNCTIONS
-- =====================================================

-- Generate invite token
CREATE OR REPLACE FUNCTION generate_invite_token()
RETURNS TEXT AS $$
BEGIN
  RETURN encode(gen_random_bytes(32), 'hex');
END;
$$ LANGUAGE plpgsql;

-- Update subscription function
CREATE OR REPLACE FUNCTION update_user_subscription(
  p_user_id UUID,
  p_plan TEXT,
  p_status TEXT DEFAULT 'active'
)
RETURNS void AS $$
BEGIN
  INSERT INTO public.user_subscriptions (user_id, email, plan, status, updated_at)
  SELECT p_user_id, email, p_plan, p_status, NOW()
  FROM auth.users WHERE id = p_user_id
  ON CONFLICT (user_id)
  DO UPDATE SET plan = p_plan, status = p_status, updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Log activity function
CREATE OR REPLACE FUNCTION log_activity(
  p_user_id UUID,
  p_action TEXT,
  p_details JSONB DEFAULT NULL
)
RETURNS void AS $$
BEGIN
  INSERT INTO public.activity_logs (user_id, user_email, action, details)
  SELECT p_user_id, email, p_action, p_details
  FROM auth.users WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get job current stage
CREATE OR REPLACE FUNCTION get_job_current_stage(p_job_id UUID)
RETURNS TEXT AS $$
  SELECT stage FROM job_application_history
  WHERE job_id = p_job_id ORDER BY created_at DESC LIMIT 1;
$$ LANGUAGE SQL STABLE;

-- =====================================================
-- PART 15: VERIFICATION
-- =====================================================
SELECT 'Setup Complete!' AS status;

SELECT tablename AS "Table",
  CASE WHEN rowsecurity THEN 'RLS ON' ELSE 'NO RLS' END AS "Security"
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

SELECT 'Trigger Status:' AS info;
SELECT tgname, tgrelid::regclass FROM pg_trigger WHERE tgname = 'on_auth_user_created';

SELECT 'User Counts:' AS info;
SELECT
  (SELECT COUNT(*) FROM auth.users) AS total_users,
  (SELECT COUNT(*) FROM user_profiles) AS profiles,
  (SELECT COUNT(*) FROM user_roles) AS roles,
  (SELECT COUNT(*) FROM user_subscriptions) AS subscriptions;

-- =====================================================
-- DONE! All tables, policies, and triggers are set up
-- =====================================================
