# Implementation Roadmap

## Gmail Integration + Application Tracker

---

## Phase 1: Foundation ✅ COMPLETE

### 1.1 Gmail OAuth Connection ✅
- [x] Google OAuth flow
- [x] Token storage in Supabase
- [x] Settings UI for connect/disconnect
- [x] Connection status display

### 1.2 Email Sync ✅
- [x] Background sync (non-blocking)
- [x] Batch processing (5 at a time)
- [x] Job board domain detection
- [x] Subject keyword filtering
- [x] Toast notifications

### 1.3 Email Categorization ✅
- [x] Application confirmation
- [x] Interview invite
- [x] Rejection
- [x] Offer
- [x] Recruiter outreach
- [x] Move forward
- [x] Priority-based matching

### 1.4 Contacts (People Only) ✅
- [x] Auto-reply email detection
- [x] Person vs Auto-Reply filter
- [x] Contact detail modal
- [x] Pagination
- [x] CRUD operations

---

## Phase 2: Database Setup ⏳ NEXT

### 2.1 Run SQL Schema
```bash
# In Supabase SQL Editor, run:
docs/APPLICATION_TRACKER_SCHEMA.sql
```

### 2.2 Tables to Create
- [ ] `job_application_history` - Stage tracking
- [ ] `job_stage_order` - Stage display config
- [ ] Update `jobs` table - Add email tracking columns
- [ ] Update `email_sync` table - Add job linking columns
- [ ] Update `contacts` table - Add is_auto_reply column

---

## Phase 3: Job Matching Logic ⏳

### 3.1 Email → Job Matching
- [ ] Extract company name from email
- [ ] Extract position from email subject
- [ ] Match with user's saved jobs
- [ ] Handle multiple potential matches

### 3.2 Stage Detection
- [ ] Map email category to stage
- [ ] Detect interview type (initial, technical, final)
- [ ] Handle "next round" / "move forward" emails
- [ ] Parse interview date/time

### 3.3 Auto Pipeline Update
- [ ] Update job status in database
- [ ] Add history entry
- [ ] Link email to job
- [ ] Update dashboard stats

### Files to Create/Modify:
```
dashboard/src/lib/jobMatcher.js    - Job matching logic
dashboard/src/lib/stageDetector.js - Stage detection
dashboard/src/lib/gmailApi.js      - Update sync to match jobs
```

---

## Phase 4: Application Tracker UI ⏳

### 4.1 Sidebar Update
- [ ] Add "Application Tracker" menu item
- [ ] Icon and styling

### 4.2 Application Tracker Page
- [ ] Application list view
- [ ] Status badges
- [ ] Filter by status
- [ ] Sort by date
- [ ] Search

### 4.3 Timeline Component
- [ ] Timeline visualization per job
- [ ] Stage icons and colors
- [ ] Email snippet preview
- [ ] Date/time display
- [ ] Click to expand details

### Files to Create:
```
dashboard/src/pages/ApplicationTrackerPage.jsx
dashboard/src/components/tracker/ApplicationList.jsx
dashboard/src/components/tracker/ApplicationTimeline.jsx
dashboard/src/components/tracker/StageIcon.jsx
dashboard/src/components/tracker/StageBadge.jsx
```

---

## Phase 5: Sync Improvements ⏳

### 5.1 Auto Sync
- [ ] Daily background sync option
- [ ] Sync on app open
- [ ] Settings toggle for auto-sync

### 5.2 Duplicate Prevention
- [ ] Check gmail_message_id before processing
- [ ] Skip already processed emails
- [ ] Track processed email IDs

### 5.3 Sync Status
- [ ] Last sync timestamp
- [ ] Sync in progress indicator
- [ ] Error handling and retry

---

## Phase 6: Interview Calendar ⏳

### 6.1 Date/Time Extraction
- [ ] Parse interview date from email
- [ ] Handle various date formats
- [ ] Timezone handling

### 6.2 Meeting Link Extraction
- [ ] Zoom links
- [ ] Google Meet links
- [ ] Microsoft Teams links

### 6.3 Calendar Integration
- [ ] Add to interview calendar page
- [ ] Create calendar event
- [ ] Reminder notifications

---

## Phase 7: Enhancements ⏳

### 7.1 Email Templates
- [ ] Template list page
- [ ] Create/edit templates
- [ ] Use template for follow-up

### 7.2 Follow-up Reminders
- [ ] Set reminder for job
- [ ] Reminder notifications
- [ ] Auto-suggest follow-up

### 7.3 Analytics Dashboard
- [ ] Response rate stats
- [ ] Stage conversion rates
- [ ] Company response times
- [ ] Charts and graphs

---

## File Structure (New)

```
dashboard/src/
├── pages/
│   └── ApplicationTrackerPage.jsx    # New page
│
├── components/
│   └── tracker/
│       ├── ApplicationList.jsx       # List of applications
│       ├── ApplicationCard.jsx       # Single application card
│       ├── ApplicationTimeline.jsx   # Timeline view
│       ├── StageIcon.jsx             # Stage icons
│       ├── StageBadge.jsx            # Stage badges
│       └── TimelineEvent.jsx         # Single timeline event
│
├── lib/
│   ├── jobMatcher.js                 # Email → Job matching
│   ├── stageDetector.js              # Stage detection logic
│   └── gmailApi.js                   # Updated with matching
│
└── context/
    └── GmailContext.jsx              # Updated with job linking
```

---

## Priority Order

1. **Database Setup** - Run SQL schema
2. **Job Matching** - Connect emails to jobs
3. **Auto Update** - Pipeline stage changes
4. **History Tracking** - Record all changes
5. **Tracker Page** - UI to view everything
6. **Timeline** - Visual history per job
7. **Calendar** - Interview scheduling
8. **Templates** - Email templates
9. **Reminders** - Follow-up reminders
10. **Analytics** - Stats and charts

---

## Testing Checklist

### Email Sync
- [ ] Sync completes without errors
- [ ] Only job-related emails synced
- [ ] No duplicate emails
- [ ] Background sync works

### Job Matching
- [ ] Email matched to correct job
- [ ] Unmatched emails handled gracefully
- [ ] Multiple jobs from same company handled

### Stage Updates
- [ ] Correct stage detected
- [ ] Job pipeline updated
- [ ] History entry created
- [ ] Dashboard stats updated

### Application Tracker
- [ ] All applications shown
- [ ] Filters work correctly
- [ ] Timeline displays correctly
- [ ] Click to expand works

---

## Notes

### Company Name Extraction
```javascript
// Common patterns:
"Your application to Google" → Google
"Thank you for applying at Microsoft" → Microsoft
"Interview with Amazon" → Amazon
From: careers@google.com → Google
From: recruiting@stripe.com → Stripe
```

### Interview Type Detection
```javascript
// Keywords:
"phone screen" → screen
"initial call" → screen
"first round" → interview_1
"second round" → interview_2
"technical interview" → technical
"coding challenge" → technical
"onsite" → final
"final round" → final
```
