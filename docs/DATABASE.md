# Database Schema

## Overview

JobHunt AI uses **Supabase PostgreSQL** for cloud storage with **Row Level Security (RLS)** for data protection.

---

## Entity Relationship Diagram

```
┌─────────────────┐         ┌─────────────────┐
│   auth.users    │         │   user_roles    │
├─────────────────┤         ├─────────────────┤
│ id (PK)         │◄───────┤│ user_id (FK)    │
│ email           │         │ email           │
│ user_metadata   │         │ role            │
│ created_at      │         │ created_at      │
└────────┬────────┘         └─────────────────┘
         │
         │ 1:N
         ▼
┌─────────────────┐
│      jobs       │
├─────────────────┤
│ id (PK)         │
│ user_id (FK)    │
│ title           │
│ company         │
│ location        │
│ description     │
│ status          │
│ job_type        │
│ source          │
│ salary_min      │
│ salary_max      │
│ match_score     │
│ notes           │
│ tags            │
│ follow_up_date  │
│ applied_date    │
│ created_at      │
└─────────────────┘
```

---

## Tables

### jobs

Main table for storing job postings.

```sql
CREATE TABLE jobs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Job Information
  title TEXT NOT NULL,
  company TEXT,
  location TEXT,
  description TEXT,
  url TEXT,

  -- Classification
  status TEXT DEFAULT 'saved' CHECK (status IN (
    'saved', 'applied', 'interview', 'offer', 'rejected'
  )),
  job_type TEXT CHECK (job_type IN ('remote', 'hybrid', 'onsite')),
  experience_level TEXT CHECK (experience_level IN ('entry', 'mid', 'senior')),
  source TEXT CHECK (source IN ('linkedin', 'indeed', 'glassdoor', 'manual')),

  -- Salary
  salary_min INTEGER,
  salary_max INTEGER,

  -- AI & User Data
  match_score INTEGER CHECK (match_score >= 0 AND match_score <= 100),
  notes TEXT,
  tags TEXT[],  -- Array of tag strings

  -- Dates
  follow_up_date DATE,
  applied_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_jobs_user_id ON jobs(user_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_created_at ON jobs(created_at DESC);
```

**Field Details**:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | Auto | Primary key |
| user_id | UUID | Yes | Owner reference |
| title | TEXT | Yes | Job title |
| company | TEXT | No | Company name |
| location | TEXT | No | Job location |
| description | TEXT | No | Full description |
| url | TEXT | No | Original job URL |
| status | TEXT | Yes | Application status |
| job_type | TEXT | No | Remote/Hybrid/Onsite |
| experience_level | TEXT | No | Entry/Mid/Senior |
| source | TEXT | No | Where job was found |
| salary_min | INTEGER | No | Minimum salary |
| salary_max | INTEGER | No | Maximum salary |
| match_score | INTEGER | No | AI match percentage |
| notes | TEXT | No | User notes |
| tags | TEXT[] | No | User-defined tags |
| follow_up_date | DATE | No | Reminder date |
| applied_date | TIMESTAMP | No | When applied |
| created_at | TIMESTAMP | Auto | Creation time |

---

### user_roles

Role-based access control table.

```sql
CREATE TABLE user_roles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'super_admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for lookups
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
```

**Field Details**:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | Auto | Primary key |
| user_id | UUID | Yes | Auth user reference |
| email | TEXT | Yes | User email (denormalized) |
| role | TEXT | Yes | 'user' or 'super_admin' |
| created_at | TIMESTAMP | Auto | Creation time |

---

## Row Level Security (RLS)

### Jobs Table Policies

```sql
-- Enable RLS
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

-- Users can view their own jobs
CREATE POLICY "Users can view own jobs"
ON jobs FOR SELECT
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_admin'
  )
);

-- Users can insert their own jobs
CREATE POLICY "Users can insert own jobs"
ON jobs FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own jobs
CREATE POLICY "Users can update own jobs"
ON jobs FOR UPDATE
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_admin'
  )
);

-- Users can delete their own jobs
CREATE POLICY "Users can delete own jobs"
ON jobs FOR DELETE
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_admin'
  )
);
```

### User Roles Table Policies

```sql
-- Enable RLS
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Users can view their own role
CREATE POLICY "Users can view own role"
ON user_roles FOR SELECT
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role = 'super_admin'
  )
);

-- Allow inserting own role (signup)
CREATE POLICY "Allow insert roles"
ON user_roles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Super admins can update roles
CREATE POLICY "Super admins can update roles"
ON user_roles FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role = 'super_admin'
  )
);
```

---

## Triggers

### Auto-create user role on signup

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    CASE
      WHEN NEW.email = 'admin@example.com' THEN 'super_admin'
      ELSE 'user'
    END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

## Gmail Integration Tables

### gmail_sync_status

Stores Gmail connection and sync status per user.

```sql
CREATE TABLE gmail_sync_status (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL UNIQUE,

  -- Connection
  is_connected BOOLEAN DEFAULT FALSE,
  connected_email TEXT,

  -- Tokens (encrypted in production)
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMP WITH TIME ZONE,

  -- Sync Stats
  last_sync_at TIMESTAMP WITH TIME ZONE,
  total_emails_synced INTEGER DEFAULT 0,
  total_jobs_detected INTEGER DEFAULT 0,
  total_contacts_extracted INTEGER DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### email_sync

Stores synced emails with categorization.

```sql
CREATE TABLE email_sync (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,

  -- Gmail IDs
  gmail_message_id TEXT NOT NULL,
  gmail_thread_id TEXT,

  -- Email Content
  subject TEXT,
  snippet TEXT,
  body_text TEXT,
  from_email TEXT,
  from_name TEXT,
  to_email TEXT,

  -- Categorization
  category TEXT, -- application_confirmation, interview_invite, rejection, offer, etc.
  confidence_score DECIMAL(3,2),
  direction TEXT, -- inbound, outbound

  -- Extracted Data
  extracted_company TEXT,
  extracted_position TEXT,
  extracted_salary TEXT,
  extracted_links JSONB,

  -- Job Linking (for Application Tracker)
  matched_job_id UUID,
  triggered_stage_change BOOLEAN DEFAULT FALSE,
  triggered_stage TEXT,

  -- Gmail Data
  gmail_labels TEXT[],
  received_at TIMESTAMP WITH TIME ZONE,
  is_processed BOOLEAN DEFAULT FALSE,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, gmail_message_id)
);
```

### contacts

Stores extracted contacts from emails.

```sql
CREATE TABLE contacts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,

  -- Contact Info
  name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  linkedin_url TEXT,

  -- Professional
  company TEXT,
  job_title TEXT,
  relationship TEXT, -- recruiter, hr, hiring_manager, referral

  -- Metadata
  source TEXT DEFAULT 'manual', -- email, manual
  is_favorite BOOLEAN DEFAULT FALSE,
  is_auto_reply BOOLEAN DEFAULT FALSE,
  notes TEXT,

  -- Timestamps
  last_contacted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, email)
);
```

### job_application_history

Tracks all stage changes for job applications (Application Tracker).

```sql
CREATE TABLE job_application_history (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  job_id UUID NOT NULL,

  -- Stage Info
  stage TEXT NOT NULL,
  -- Values: saved, applied, screen, interview_1, interview_2,
  --         technical, final, offer, rejected, withdrawn, accepted, declined
  previous_stage TEXT,

  -- Source
  source TEXT NOT NULL DEFAULT 'manual', -- email, manual, extension
  email_id UUID REFERENCES email_sync,

  -- Details
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  -- For interviews: { interview_time, meeting_link, interviewer_name }
  -- For offers: { salary, start_date, deadline }

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_job_history_user ON job_application_history(user_id);
CREATE INDEX idx_job_history_job ON job_application_history(job_id);
CREATE INDEX idx_job_history_created ON job_application_history(created_at DESC);
```

### job_stage_order

Reference table for stage display configuration.

```sql
CREATE TABLE job_stage_order (
  stage TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  color TEXT NOT NULL,
  icon TEXT
);

-- Seed data
INSERT INTO job_stage_order VALUES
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
  ('declined', 'Declined', 12, 'gray', 'x');
```

---

## Jobs Table Updates (for Application Tracker)

```sql
-- Add email tracking columns
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS last_email_update TIMESTAMP WITH TIME ZONE;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS email_thread_id TEXT;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS company_email_domain TEXT;
```

---

## Local Storage Schema

For offline-first functionality, jobs are also stored locally:

### localStorage (Dashboard)

```javascript
// Key: 'jobhunt_jobs'
// Value: JSON array of jobs
[
  {
    id: "1709234567890_abc123def",
    user_id: "uuid-here",
    title: "Software Engineer",
    company: "TechCorp",
    // ... all job fields
  }
]
```

### chrome.storage.local (Extension)

```javascript
// Key: 'savedJobs_{userId}'
// Value: Same structure as localStorage
```

### Sync Strategy

1. Extension saves to `chrome.storage.local`
2. Dashboard sync script reads both storages
3. Merges by URL (unique identifier)
4. Updates both storages
5. Optionally syncs to Supabase

---

## Migration Scripts

### Initial Setup

```sql
-- Run in Supabase SQL Editor

-- 1. Create jobs table (if not exists)
-- 2. Create user_roles table
-- 3. Set up RLS policies
-- 4. Create triggers

-- Full script in: src/lib/supabase.js (comments)
```

### Adding New Fields

```sql
-- Example: Add a new field
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS new_field TEXT;
```

---

**Last Updated:** March 2026
