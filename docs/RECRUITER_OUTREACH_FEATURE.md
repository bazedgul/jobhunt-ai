# LinkedIn Recruiter Outreach System

## Feature Overview

Save LinkedIn recruiter/HR profiles directly from LinkedIn, extract contact information, and send AI-generated personalized outreach emails through Gmail integration.

## User Flow

```
1. Browse LinkedIn → Find Recruiter Profile
2. Click "Save to JobHunt" button (extension)
3. Extension extracts: Name, Email, Phone, Company, Title, Mutual Connections
4. Data saved to Contacts with lead score
5. Open Dashboard → Recruiter Outreach page
6. See saved recruiters with scores (Hot/Warm/Cold leads)
7. Click "Start Outreach"
8. AI generates personalized email based on:
   - Recruiter's profile
   - Your resume/profile
   - Mutual connections
   - Job they're hiring for
9. Review & Send via Gmail
10. Track responses (Replied, Interview Scheduled, etc.)
11. Auto follow-ups after X days if no response
```

## Data Extracted from LinkedIn

| Field | Source | Example |
|-------|--------|---------|
| Name | Profile h1 | "Sarah Johnson" |
| Headline | Below name | "Senior Tech Recruiter at Google" |
| Company | Current position | "Google" |
| Location | Profile location | "San Francisco Bay Area" |
| Email | Contact Info popup | "sarah@google.com" |
| Phone | Contact Info popup | "+1 555-123-4567" |
| LinkedIn URL | Page URL | "linkedin.com/in/sarahjohnson" |
| Mutual Connections | Connections section | ["John Doe", "Jane Smith"] |

## Lead Scoring System

**Score Range: 1-100**

| Factor | Points | Description |
|--------|--------|-------------|
| Base Score | 50 | Starting point |
| Hiring Match | +20 | Hiring for roles matching your skills |
| Target Company | +15 | Works at a company you're targeting |
| Mutual Connections | +10 | Has mutual connections you can mention |
| Recently Active | +10 | Posted/engaged in last 30 days |
| Email Available | +5 | Has extractable email |

**Score Categories:**
- 🔥 **Hot Lead (80-100):** High priority, reach out immediately
- 🟡 **Warm Lead (60-79):** Good match, worth reaching out
- 🔵 **Cold Lead (40-59):** Lower priority, generic outreach
- ⚪ **Low Priority (<40):** Keep for later or skip

## AI Email Generation

### Input Data
```json
{
  "recruiter": {
    "name": "Sarah Johnson",
    "title": "Senior Tech Recruiter",
    "company": "Google",
    "hiring_roles": ["Frontend Engineer", "React Developer"],
    "mutual_connections": ["John Doe"]
  },
  "user": {
    "name": "Ahmed Khan",
    "skills": ["React", "TypeScript", "Node.js"],
    "experience": "3 years at Microsoft",
    "target_role": "Senior Frontend Engineer"
  }
}
```

### Output Email
```
Subject: Frontend Engineer with Microsoft Experience - Referred by John Doe

Hi Sarah,

I noticed you're hiring Frontend Engineers at Google, and our mutual connection John Doe suggested I reach out.

I'm a Frontend Engineer with 3 years at Microsoft, specializing in React and TypeScript. I recently led a project that improved load times by 40% using code splitting and lazy loading.

I'd love to learn more about the Frontend roles at Google. Would you have 15 minutes for a quick chat this week?

Best regards,
Ahmed Khan
```

## Email Sequence Automation

### Default Sequence
1. **Day 0:** Initial outreach email
2. **Day 3:** Soft follow-up (if no reply)
3. **Day 7:** Final follow-up with new angle

### Auto-Stop Triggers
- Recruiter replies
- User manually stops
- Email bounces
- Max attempts reached (3)

## Database Schema

### contacts table (extended)
```sql
seniority_level TEXT,      -- recruiter, senior_recruiter, hr_manager
hiring_roles TEXT[],       -- ['Frontend', 'Backend', 'Full Stack']
industries TEXT[],         -- ['Tech', 'Finance', 'Healthcare']
mutual_connections TEXT[], -- ['John Doe', 'Jane Smith']
lead_score INTEGER,        -- 1-100
linkedin_headline TEXT,    -- Their full headline
profile_source TEXT,       -- 'linkedin_extension', 'manual'
```

### outreach_sequences table
```sql
id UUID PRIMARY KEY,
user_id UUID,
contact_id UUID,
status TEXT,         -- draft, active, paused, completed
current_step INTEGER,
job_id UUID,         -- optional: linked job
```

### outreach_emails table
```sql
id UUID PRIMARY KEY,
sequence_id UUID,
contact_id UUID,
step_number INTEGER,
subject TEXT,
body TEXT,
status TEXT,         -- draft, scheduled, sent, replied
scheduled_for TIMESTAMP,
sent_at TIMESTAMP,
replied_at TIMESTAMP,
response_type TEXT,  -- positive, negative, interview_scheduled
gmail_message_id TEXT,
```

## API Endpoints

### Extension → Dashboard
```javascript
POST /rest/v1/contacts
{
  name, email, phone, company, job_title,
  linkedin_url, linkedin_headline,
  mutual_connections, profile_source: 'linkedin_extension',
  relationship: 'recruiter'
}
```

### Start Outreach
```javascript
POST /rest/v1/outreach_sequences
{
  contact_id, job_id (optional)
}

POST /rest/v1/outreach_emails
{
  sequence_id, subject, body, scheduled_for
}
```

### Send Email (Gmail API)
```javascript
// Uses existing gmailApi.js
sendEmail(accessToken, {
  to: recruiter.email,
  subject: generatedSubject,
  body: generatedBody,
  from: connectedEmail
})
```

## UI Components

### RecruiterOutreachPage
- Stats cards (Total, Hot Leads, Sent, Response Rate)
- Filter bar (Score, Status, Company)
- Recruiter cards grid
- Pagination

### RecruiterCard
- Avatar with lead score badge
- Name, Title, Company
- Contact icons (email, phone, linkedin)
- Mutual connections chips
- "Start Outreach" / "View History" buttons
- Last contacted timestamp

### OutreachModal
1. **Step 1:** AI generates email (loading state)
2. **Step 2:** Preview & edit email
3. **Step 3:** Send now or schedule
4. **Step 4:** Confirmation with next steps

## Analytics Dashboard

### Metrics Tracked
- Total emails sent
- Reply rate (%)
- Interview conversion rate (%)
- Average response time
- Best performing templates
- Best day/time to send
- Top responding companies

### Visualization
- Funnel chart: Sent → Opened → Replied → Interview
- Line chart: Outreach over time
- Pie chart: Response types
- Bar chart: By company/recruiter

## Security Considerations

1. **Email Privacy:** Only store necessary contact data
2. **Rate Limiting:** Max 50 emails/day to avoid spam flags
3. **Opt-out:** Include unsubscribe in emails
4. **Data Encryption:** Encrypt sensitive fields in database
5. **GDPR Compliance:** Allow data deletion on request

## Future Enhancements

1. **LinkedIn InMail Integration** - Send messages without email
2. **CRM Sync** - Export to Salesforce/HubSpot
3. **Chrome Notification** - Alert when recruiter views profile
4. **AI Response Suggestions** - Help reply to recruiter messages
5. **Bulk Import** - Import recruiter list from CSV
6. **Team Sharing** - Share recruiter contacts with team members
