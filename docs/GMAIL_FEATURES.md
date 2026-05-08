# Gmail Integration Features - Complete Guide

## Overview

Gmail integration allows automatic tracking of job application emails, contact extraction, and communication management.

---

## 7 Features - Status & Priority

| # | Feature | Priority | Status | Database Table | Notes |
|---|---------|----------|--------|----------------|-------|
| 1 | **Gmail OAuth & Connection** | P0 | ✅ Done | `gmail_sync_status` | Connect/disconnect Gmail account |
| 2 | **Email Sync & Categorization** | P0 | ✅ Done | `email_sync` | Fetch & categorize job emails |
| 3 | **Contact Extraction** | P0 | ✅ Done | `contacts` | Auto-extract recruiters from emails |
| 4 | **Email Templates** | P1 | ⚠️ Partial | `email_templates` | DB ready, UI incomplete |
| 5 | **Send Follow-up Emails** | P1 | ❌ Not Started | - | Needs Gmail send API |
| 6 | **Follow-up Reminders** | P2 | ❌ Not Started | `follow_up_reminders` | DB ready, logic missing |
| 7 | **Email Analytics** | P2 | ❌ Not Started | `email_analytics` | DB ready, calculation missing |

**Additional Table:** `job_email_threads` - Links email threads to job applications

---

## Setup Guide (Step-by-Step)

### Step 1: Google Cloud Console Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable **Gmail API**:
   - Go to "APIs & Services" > "Library"
   - Search "Gmail API" > Enable
4. Create OAuth Credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Application type: **Web application**
   - Add Authorized redirect URIs:
     - `http://localhost:5173/gmail-callback` (development)
     - `https://yourdomain.com/gmail-callback` (production)
5. Copy **Client ID** and **Client Secret**

### Step 2: Environment Variables

Add to your `.env` file:

```env
# Gmail OAuth Configuration
VITE_GOOGLE_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
VITE_GOOGLE_CLIENT_SECRET=your_client_secret_here
VITE_GOOGLE_API_KEY=your_api_key_here
```

### Step 3: Database Setup

Run the SQL in Supabase SQL Editor:

```sql
-- Run the entire GMAIL_INTEGRATION_TABLES.sql file
-- This creates 7 tables:
-- 1. contacts
-- 2. gmail_sync_status
-- 3. email_sync
-- 4. email_templates
-- 5. follow_up_reminders
-- 6. email_analytics
-- 7. job_email_threads
```

File location: `GMAIL_INTEGRATION_TABLES.sql`

### Step 4: OAuth Consent Screen

1. Go to "APIs & Services" > "OAuth consent screen"
2. User Type: **External**
3. Fill App Information:
   - App name: JobHunt AI
   - User support email: your email
   - Developer contact: your email
4. Add Scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/gmail.labels`
   - `https://www.googleapis.com/auth/userinfo.email`
   - `https://www.googleapis.com/auth/userinfo.profile`
5. Add Test Users (while in testing mode)

---

## Database Tables Detail

### 1. `contacts` - Recruiter/Contact Management
```
- name, email, phone
- company, job_title, department
- linkedin_url, twitter_url
- source (manual, email, linkedin, referral)
- relationship (recruiter, hr, hiring_manager)
- last_contacted_at, last_response_at
- is_favorite, tags[], notes
```

### 2. `gmail_sync_status` - OAuth & Sync State
```
- is_connected, connected_email
- access_token_encrypted, refresh_token_encrypted
- token_expires_at
- last_sync_at, sync_token
- total_emails_synced, total_jobs_detected
- sync_enabled, auto_sync_interval
```

### 3. `email_sync` - Synced Emails
```
- gmail_message_id, gmail_thread_id
- subject, snippet, body_text, body_html
- from_email, from_name, to_email
- category (application_confirmation, interview_invite, rejection, offer, etc.)
- confidence_score
- extracted_company, extracted_position, extracted_salary
- extracted_interview_date, extracted_links
- job_id (FK), contact_id (FK)
- requires_action, action_type
```

### 4. `email_templates` - Pre-built Templates
```
- name, description, category
- subject, body_html, body_text
- variables (JSON with placeholders)
- usage_count, last_used_at
- is_default, is_favorite, is_system
```

### 5. `follow_up_reminders` - Auto Reminders
```
- job_id, contact_id, email_id
- title, description, reminder_type
- trigger_date, days_after_event
- status (pending, notified, completed, dismissed)
- suggested_action, template_id
- notification_sent
```

### 6. `email_analytics` - Stats & Metrics
```
- period_type (daily, weekly, monthly)
- emails_sent, emails_received, applications_sent
- responses_received, response_rate, avg_response_time_hours
- interviews_scheduled, offers_received, rejections_received
- most_responsive_companies (JSON)
- best_send_times (JSON)
```

### 7. `job_email_threads` - Link Jobs to Email Threads
```
- job_id, gmail_thread_id
- thread_subject, email_count
- last_email_at, detected_status
```

---

## Feature Implementation Details

### ✅ Feature 1: Gmail OAuth & Connection
**Files:**
- `src/lib/gmailApi.js` - OAuth functions
- `src/context/GmailContext.jsx` - State management
- `src/pages/GmailCallbackPage.jsx` - OAuth callback
- `src/components/gmail/GmailSettings.jsx` - UI

**Flow:**
1. User clicks "Connect Gmail"
2. OAuth popup opens
3. User authorizes
4. Callback receives code
5. Exchange code for tokens
6. Save to `gmail_sync_status`

### ✅ Feature 2: Email Sync & Categorization
**Files:**
- `src/lib/gmailApi.js` - `fetchJobEmails()`, `categorizeEmail()`
- `src/context/GmailContext.jsx` - `syncEmails()`

**Categories:**
- `application_confirmation` - "thank you for applying"
- `interview_invite` - "schedule interview"
- `rejection` - "unfortunately", "not moving forward"
- `offer` - "pleased to offer"
- `recruiter_outreach` - "exciting opportunity"

### ✅ Feature 3: Contact Extraction
**Files:**
- `src/lib/gmailApi.js` - `extractContactInfo()`
- `src/pages/ContactsPage.jsx` - Contact management UI
- `src/components/gmail/AddContactModal.jsx` - Add/Edit modal

**Extracts:**
- Name, Email from headers
- Phone number from body
- LinkedIn URL from body
- Job title from signature

### ⚠️ Feature 4: Email Templates (Partial)
**Done:**
- Database table with 3 default templates
- Template placeholders system

**TODO:**
- Template management UI
- Template selection in compose
- Variable replacement logic

### ❌ Feature 5: Send Follow-up Emails
**TODO:**
- Add Gmail send scope (`gmail.send`)
- Create compose email UI
- Implement `sendEmail()` in gmailApi.js
- Template integration

### ❌ Feature 6: Follow-up Reminders
**TODO:**
- Reminder creation logic
- Auto-create after application
- Notification system
- Reminder list UI
- Snooze/complete actions

### ❌ Feature 7: Email Analytics
**TODO:**
- Calculate response rates
- Track avg response time
- Generate weekly/monthly stats
- Analytics dashboard UI
- Best send time analysis

---

## Security Considerations

### Token Encryption (Production)
Current state: Tokens stored as plain text (TODO)

**Recommended:**
```javascript
// Use Supabase Vault or encrypt before storing
import { encrypt, decrypt } from './crypto'

// Before saving
const encryptedToken = await encrypt(tokens.access_token)

// Before using
const decryptedToken = await decrypt(storedToken)
```

### Scopes
Currently using read-only scopes:
- `gmail.readonly` - Read emails
- `gmail.labels` - Access labels

For send feature, need:
- `gmail.send` - Send emails

---

## Remaining Work Summary

### High Priority (P1)
1. [ ] Email Templates UI (full CRUD)
2. [ ] Send Follow-up Emails (add gmail.send scope + compose UI)

### Medium Priority (P2)
3. [ ] Follow-up Reminders (auto-create + notifications)
4. [ ] Email Analytics (calculation + dashboard)

### Low Priority (P3)
5. [ ] Token encryption for production
6. [ ] Incremental sync (using Gmail history ID)
7. [ ] Background auto-sync
8. [ ] Attachment handling

---

## Testing

### Manual Testing
1. Connect Gmail account
2. Verify emails sync
3. Check contact extraction
4. Test disconnect

### Required Test Users
Add your email to Google OAuth consent screen test users during development.

---

## Progress: 3/7 Features Complete (43%)
