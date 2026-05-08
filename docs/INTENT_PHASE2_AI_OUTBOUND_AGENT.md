# Intent Prediction - Phase 2: AI Outbound Sales Agent

> **Status:** In Development
> **Priority:** High
> **Depends On:** Intent Prediction Phase 1 (Complete)
> **Purpose:** Fully automated client acquisition system

---

## Overview

Phase 2 transforms the Intent Prediction system from a **notification system** into a **fully automated sales agent**. Instead of just alerting you about hot leads, the system will:

1. **Automatically find decision-maker contacts**
2. **Write personalized outreach emails using AI**
3. **Send emails without manual intervention**
4. **Detect and categorize replies**
5. **Handle conversations with AI**
6. **Book meetings automatically**

---

## Phase 1 vs Phase 2 Comparison

```
PHASE 1 (Current - COMPLETE):
┌─────────────────────────────────────────────────────────────┐
│ Find Companies ──▶ Detect Signals ──▶ Score ──▶ Alert YOU  │
│                                                     │       │
│                                              YOU manually   │
│                                              reach out      │
└─────────────────────────────────────────────────────────────┘

PHASE 2 (Building Now):
┌─────────────────────────────────────────────────────────────┐
│ Phase 1 System                                              │
│      │                                                      │
│      ▼                                                      │
│ ┌─────────────────────────────────────────────────────────┐│
│ │              AI OUTBOUND ENGINE                         ││
│ │                                                         ││
│ │ Find Contact ──▶ AI Email ──▶ Auto Send ──▶ Track Reply ││
│ │                                                   │     ││
│ │                              AI Conversation ◀────┘     ││
│ │                                    │                    ││
│ │                              Book Meeting               ││
│ │                                    │                    ││
│ │                              YOU just attend!           ││
│ └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

---

## System Architecture

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    AI OUTBOUND SALES AGENT - PHASE 2                          │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                         PHASE 1 (EXISTING)                               │ │
│  │   Companies ──▶ Signals ──▶ Scoring ──▶ Hot Leads (Score 70+)           │ │
│  └──────────────────────────────────────────┬──────────────────────────────┘ │
│                                              │                                │
│                                              ▼                                │
│  ┌──────────────────────────────────────────────────────────────────────────┐│
│  │                         PHASE 2 (NEW)                                    ││
│  │                                                                          ││
│  │  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐                 ││
│  │  │   MODULE 1   │   │   MODULE 2   │   │   MODULE 3   │                 ││
│  │  │   CONTACT    │──▶│   AI EMAIL   │──▶│   AUTO       │                 ││
│  │  │   FINDER     │   │   GENERATOR  │   │   SENDER     │                 ││
│  │  └──────────────┘   └──────────────┘   └──────────────┘                 ││
│  │         │                  │                  │                          ││
│  │         ▼                  ▼                  ▼                          ││
│  │  • Hunter.io API    • GPT-4/Claude     • Gmail API                      ││
│  │  • Apollo.io        • Signal-based     • Rate limiting                  ││
│  │  • LinkedIn         • Personalized     • Spam check                     ││
│  │  • Domain search    • Multi-language   • Best time send                 ││
│  │                                                                          ││
│  │  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐                 ││
│  │  │   MODULE 4   │   │   MODULE 5   │   │   MODULE 6   │                 ││
│  │  │   REPLY      │──▶│   AI CONVO   │──▶│   MEETING    │                 ││
│  │  │   DETECTOR   │   │   HANDLER    │   │   BOOKER     │                 ││
│  │  └──────────────┘   └──────────────┘   └──────────────┘                 ││
│  │         │                  │                  │                          ││
│  │         ▼                  ▼                  ▼                          ││
│  │  • Gmail webhook    • Context-aware    • Calendly API                   ││
│  │  • Thread tracking  • Objection handle • Cal.com API                    ││
│  │  • Sentiment        • Portfolio share  • Auto-confirm                   ││
│  │  • Auto-categorize  • Push for meeting • Calendar sync                  ││
│  │                                                                          ││
│  └──────────────────────────────────────────────────────────────────────────┘│
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────────────────┐│
│  │                         AUTOMATION ENGINE                                ││
│  │                                                                          ││
│  │  • Daily cron job: Process hot leads queue                              ││
│  │  • Follow-up scheduler: Day 3, 7, 14 sequences                          ││
│  │  • Reply processor: Check inbox every 5 minutes                         ││
│  │  • Analytics tracker: Open rates, reply rates, conversion               ││
│  │                                                                          ││
│  └──────────────────────────────────────────────────────────────────────────┘│
│                                                                               │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Module Details

### Module 1: Contact Finder

**Purpose:** Find decision-maker email for companies with high intent scores.

#### Data Sources

| Source | Type | Cost | Data Available |
|--------|------|------|----------------|
| Hunter.io | API | 25 free/month, then $49/mo | Email finder, domain search |
| Apollo.io | API | 50 free/month, then $49/mo | Emails, phone, LinkedIn |
| Snov.io | API | 50 free/month | Email finder, verifier |
| RocketReach | API | Paid only | Emails, phone numbers |
| LinkedIn (manual) | Scraping | Free | Profile URLs, names |
| Google Search | Scraping | Free | Email patterns |

#### Contact Finding Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    CONTACT FINDER FLOW                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   INPUT: Company with high intent score                         │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Company: TechFlow Inc                                   │  │
│   │ Domain: techflow.io                                     │  │
│   │ Intent Score: 85                                        │  │
│   │ Signals: Hiring React devs, Series A funding            │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   STEP 1: Define target roles (priority order)                  │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ 1. CTO / VP Engineering (decision maker)                │  │
│   │ 2. Engineering Manager (influencer)                     │  │
│   │ 3. Founder / CEO (for startups < 20 people)            │  │
│   │ 4. HR / Talent Acquisition (backup)                     │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   STEP 2: Search each API in sequence                           │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Hunter.io: domain-search(techflow.io)                   │  │
│   │    ↓ No result?                                         │  │
│   │ Apollo.io: people-search(company=TechFlow, title=CTO)   │  │
│   │    ↓ No result?                                         │  │
│   │ LinkedIn: Search company page → employees               │  │
│   │    ↓ Found name but no email?                           │  │
│   │ Email Pattern: firstname@domain.com                     │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   STEP 3: Verify email                                          │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Hunter.io verify OR Snov.io verify                      │  │
│   │ Status: valid / invalid / catch-all                     │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   OUTPUT: Contact saved                                         │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Name: Sarah Chen                                        │  │
│   │ Title: VP Engineering                                   │  │
│   │ Email: sarah@techflow.io (verified)                     │  │
│   │ LinkedIn: linkedin.com/in/sarahchen                     │  │
│   │ Source: hunter.io                                       │  │
│   └─────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Database Schema Addition

```sql
-- Contact for intent companies
CREATE TABLE intent_company_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,

  -- Contact Info
  name TEXT,
  email TEXT NOT NULL,
  email_verified BOOLEAN DEFAULT FALSE,
  email_verification_status TEXT, -- valid, invalid, catch-all, unknown
  job_title TEXT,
  linkedin_url TEXT,
  phone TEXT,

  -- Source tracking
  source TEXT, -- hunter, apollo, linkedin, manual, pattern_guess
  source_confidence INTEGER, -- 1-100

  -- Outreach status
  is_primary BOOLEAN DEFAULT FALSE, -- Primary contact for this company
  outreach_status TEXT DEFAULT 'pending', -- pending, contacted, replied, meeting, converted, rejected
  last_contacted_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_intent_contacts_company ON intent_company_contacts(company_id);
CREATE INDEX idx_intent_contacts_email ON intent_company_contacts(email);
```

---

### Module 2: AI Email Generator

**Purpose:** Generate highly personalized outreach emails using detected signals.

#### Email Generation Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                  AI EMAIL GENERATION FLOW                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   INPUT: Company + Contact + Signals                            │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Company: TechFlow Inc                                   │  │
│   │ Contact: Sarah Chen, VP Engineering                     │  │
│   │ Signals:                                                │  │
│   │   • 3 React developer jobs open (15 days)              │  │
│   │   • $4M Series A (2 weeks ago)                         │  │
│   │   • New VP Eng joined (that's Sarah!)                  │  │
│   │   • Tech stack: React, Node, PostgreSQL                │  │
│   │ Your services: React/Node development                   │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   AI PROMPT CONSTRUCTION                                        │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ System: You are an expert freelance sales copywriter.  │  │
│   │ Write a cold email that:                                │  │
│   │ - Is under 150 words                                    │  │
│   │ - Opens with a specific observation (signal-based)      │  │
│   │ - Shows you understand their problem                    │  │
│   │ - Offers clear value                                    │  │
│   │ - Has a soft CTA (reply or quick call)                 │  │
│   │ - Sounds human, not salesy                              │  │
│   │                                                         │  │
│   │ Context:                                                │  │
│   │ - Company: {company_name}                               │  │
│   │ - Contact: {name}, {title}                              │  │
│   │ - Signals: {signals_list}                               │  │
│   │ - My services: {services}                               │  │
│   │ - My portfolio: {portfolio_url}                         │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   OUTPUT: Personalized Email                                    │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Subject: Quick idea for TechFlow's React hiring         │  │
│   │                                                         │  │
│   │ Hi Sarah,                                               │  │
│   │                                                         │  │
│   │ Congrats on joining TechFlow - and on the Series A!    │  │
│   │ Exciting times.                                         │  │
│   │                                                         │  │
│   │ I noticed you're hiring 3 React developers and they've │  │
│   │ been open for a couple weeks. Finding good React devs  │  │
│   │ is tough right now.                                     │  │
│   │                                                         │  │
│   │ I'm a senior React/Node developer who helps startups   │  │
│   │ like yours scale quickly. I've helped [similar company] │  │
│   │ ship their MVP in 6 weeks.                              │  │
│   │                                                         │  │
│   │ Would it make sense to chat for 15 minutes about how   │  │
│   │ I could help while you're building the team?            │  │
│   │                                                         │  │
│   │ [Your name]                                             │  │
│   └─────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Email Templates by Signal Type

| Primary Signal | Email Angle | Opening Line Example |
|----------------|-------------|---------------------|
| Hiring (jobs open) | Team augmentation | "I noticed you're hiring X developers..." |
| Funding round | Growth support | "Congrats on the Series A! When we raised..." |
| New leadership | Fresh initiatives | "Congrats on the new role! First 90 days are crucial..." |
| Tech migration | Expertise offer | "Saw you're moving to React - that's a big project..." |
| Long-open jobs | Struggle point | "Your React role has been open 30+ days - finding talent is hard..." |

#### Follow-up Sequence

```
DAY 0: Initial email
       ↓ No reply after 3 days
DAY 3: Follow-up #1 (different angle, shorter)
       "Hi Sarah, circling back on my note about React help..."
       ↓ No reply after 4 days
DAY 7: Follow-up #2 (add value - share article/insight)
       "Hi Sarah, thought you might find this useful -
        [article about scaling React teams]..."
       ↓ No reply after 7 days
DAY 14: Follow-up #3 (breakup email)
        "Hi Sarah, I'll assume the timing isn't right.
         If things change, I'm here. Good luck with the hiring!"
        ↓ Mark as "no_response" - stop sequence
```

---

### Module 3: Auto Email Sender

**Purpose:** Automatically send emails via Gmail with proper rate limiting and timing.

#### Sending Configuration

```javascript
const SENDING_CONFIG = {
  // Daily limits
  maxEmailsPerDay: 30,           // Start conservative, increase over time
  maxEmailsPerHour: 5,           // Spread throughout day

  // Timing
  sendingWindow: {
    start: '09:00',              // 9 AM local time
    end: '17:00',                // 5 PM local time
    timezone: 'America/New_York' // Target timezone
  },
  bestDays: ['tuesday', 'wednesday', 'thursday'], // Best open rates

  // Safety
  minDelayBetweenEmails: 60,     // Seconds between sends
  warmupPeriod: {
    week1: 10,                   // 10 emails/day first week
    week2: 20,                   // 20 emails/day second week
    week3: 30,                   // Full capacity
  },

  // Quality checks
  spamScoreThreshold: 5,         // Max spam score (check before send)
  requireVerifiedEmail: true,    // Only send to verified emails
}
```

#### Sending Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTO SEND FLOW                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   CRON JOB: Every hour during sending window                    │
│                              │                                  │
│                              ▼                                  │
│   1. Get pending emails from queue                              │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ SELECT * FROM outreach_queue                            │  │
│   │ WHERE status = 'pending'                                │  │
│   │ AND scheduled_at <= NOW()                               │  │
│   │ ORDER BY priority DESC, created_at ASC                  │  │
│   │ LIMIT {remaining_hourly_quota}                          │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   2. For each email in batch:                                   │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ a. Check spam score (if > threshold, skip)              │  │
│   │ b. Check if contact replied to previous (skip if yes)   │  │
│   │ c. Add tracking pixel (optional)                        │  │
│   │ d. Send via Gmail API                                   │  │
│   │ e. Store message_id and thread_id                       │  │
│   │ f. Update status to 'sent'                              │  │
│   │ g. Wait {minDelayBetweenEmails} seconds                 │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   3. Schedule follow-ups                                        │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ If initial email: Schedule follow-up for Day 3          │  │
│   │ If follow-up 1: Schedule follow-up for Day 7            │  │
│   │ If follow-up 2: Schedule breakup for Day 14             │  │
│   └─────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Database Schema Addition

```sql
-- Outreach queue and tracking
CREATE TABLE intent_outreach (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES intent_company_contacts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Email content
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  email_type TEXT DEFAULT 'initial', -- initial, followup_1, followup_2, followup_3, breakup

  -- Scheduling
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,

  -- Gmail tracking
  gmail_message_id TEXT,
  gmail_thread_id TEXT,

  -- Status
  status TEXT DEFAULT 'draft', -- draft, queued, pending, sent, delivered, opened, clicked, replied, bounced, failed

  -- Response tracking
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  reply_sentiment TEXT, -- positive, negative, neutral
  reply_content TEXT,

  -- AI generation metadata
  ai_model TEXT,
  ai_prompt_tokens INTEGER,
  signals_used JSONB, -- Which signals were used to generate

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_outreach_status ON intent_outreach(status);
CREATE INDEX idx_outreach_scheduled ON intent_outreach(scheduled_at);
CREATE INDEX idx_outreach_gmail_thread ON intent_outreach(gmail_thread_id);

-- Daily sending stats
CREATE TABLE intent_outreach_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,

  emails_sent INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  emails_clicked INTEGER DEFAULT 0,
  emails_replied INTEGER DEFAULT 0,
  emails_bounced INTEGER DEFAULT 0,

  positive_replies INTEGER DEFAULT 0,
  meetings_booked INTEGER DEFAULT 0,

  UNIQUE(user_id, date)
);
```

---

### Module 4: Reply Detector

**Purpose:** Monitor Gmail inbox for replies and categorize them automatically.

#### Reply Detection Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    REPLY DETECTION FLOW                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   CRON JOB: Every 5 minutes                                     │
│                              │                                  │
│                              ▼                                  │
│   1. Fetch new emails from Gmail                                │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Gmail API: messages.list                                │  │
│   │ Filter: after:{last_check_time} in:inbox                │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   2. For each new email:                                        │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ a. Check if thread_id matches any sent outreach         │  │
│   │ b. If match found → This is a REPLY!                    │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   3. Analyze reply with AI                                      │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Prompt: Analyze this email reply and categorize:        │  │
│   │                                                         │  │
│   │ Categories:                                             │  │
│   │ • POSITIVE_INTERESTED: Wants to talk/learn more         │  │
│   │ • POSITIVE_MEETING: Ready to schedule call              │  │
│   │ • NEUTRAL_QUESTION: Has questions, needs more info      │  │
│   │ • NEUTRAL_TIMING: Not now, maybe later                  │  │
│   │ • NEGATIVE_NOT_INTERESTED: Clear rejection              │  │
│   │ • NEGATIVE_UNSUBSCRIBE: Wants to be removed             │  │
│   │ • AUTO_REPLY: Out of office / auto-response             │  │
│   │                                                         │  │
│   │ Also extract:                                           │  │
│   │ • Key questions asked                                   │  │
│   │ • Objections raised                                     │  │
│   │ • Next steps mentioned                                  │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   4. Take action based on category                              │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ POSITIVE_MEETING → Trigger Module 6 (Meeting Booker)    │  │
│   │ POSITIVE_INTERESTED → Trigger Module 5 (AI Convo)       │  │
│   │ NEUTRAL_QUESTION → Trigger Module 5 (Answer questions)  │  │
│   │ NEUTRAL_TIMING → Schedule follow-up in 30 days          │  │
│   │ NEGATIVE_* → Stop sequence, mark as rejected            │  │
│   │ AUTO_REPLY → Ignore, continue sequence                  │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   5. Send alert to user                                         │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ WhatsApp/In-App: "🔔 Sarah from TechFlow replied!"      │  │
│   │ Include: Sentiment, summary, suggested action           │  │
│   └─────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Reply Categories & Actions

| Category | Example Reply | Automatic Action |
|----------|---------------|------------------|
| `POSITIVE_MEETING` | "Sure, let's chat. When are you free?" | Send calendar link |
| `POSITIVE_INTERESTED` | "This sounds interesting, tell me more" | AI sends portfolio + case study |
| `NEUTRAL_QUESTION` | "What's your hourly rate?" | AI answers with pricing info |
| `NEUTRAL_TIMING` | "Not right now, maybe in Q2" | Schedule follow-up in 60 days |
| `NEGATIVE_NOT_INTERESTED` | "We're not looking for contractors" | Stop sequence, mark rejected |
| `NEGATIVE_UNSUBSCRIBE` | "Please don't email me again" | Stop sequence, add to blacklist |
| `AUTO_REPLY` | "I'm out of office until..." | Ignore, continue sequence |

---

### Module 5: AI Conversation Handler

**Purpose:** Handle back-and-forth email conversations automatically.

#### Conversation Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                 AI CONVERSATION HANDLER                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   INPUT: Reply detected + conversation history                  │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Reply: "Interesting. What's your rate and do you have   │  │
│   │        experience with fintech?"                        │  │
│   │                                                         │  │
│   │ History:                                                │  │
│   │ - Your initial email about React help                   │  │
│   │ - Company: TechFlow (fintech startup)                   │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   AI RESPONSE GENERATION                                        │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ System prompt:                                          │  │
│   │ You are responding to a potential client's email.       │  │
│   │ Be helpful, professional, and push towards a call.      │  │
│   │                                                         │  │
│   │ Context:                                                │  │
│   │ - Your rate: $50-75/hour depending on project           │  │
│   │ - Your fintech experience: [list relevant projects]     │  │
│   │ - Your portfolio: [url]                                 │  │
│   │ - Goal: Get them on a call                              │  │
│   │                                                         │  │
│   │ Guidelines:                                             │  │
│   │ - Answer their questions directly                       │  │
│   │ - Include 1 relevant case study/example                 │  │
│   │ - End with soft CTA for call                            │  │
│   │ - Keep under 100 words                                  │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   OUTPUT: AI-generated reply                                    │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Hi Sarah,                                               │  │
│   │                                                         │  │
│   │ Great questions!                                        │  │
│   │                                                         │  │
│   │ My rate is $60/hour for ongoing work, with project      │  │
│   │ rates available for larger scopes.                      │  │
│   │                                                         │  │
│   │ Re: fintech - I actually built the payment dashboard    │  │
│   │ for PayFlow last year (similar to what you're doing).   │  │
│   │ Happy to share details.                                 │  │
│   │                                                         │  │
│   │ Worth a quick call to see if there's a fit?             │  │
│   │ Here's my calendar: [calendly link]                     │  │
│   │                                                         │  │
│   │ [Your name]                                             │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   APPROVAL FLOW (configurable)                                  │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Option A: Auto-send (fully automated)                   │  │
│   │ Option B: Queue for approval (show in dashboard)        │  │
│   │ Option C: Send draft to user's email for review         │  │
│   └─────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Conversation Context Management

```javascript
// Build conversation context for AI
function buildConversationContext(companyId, threadId) {
  return {
    // Company info
    company: getCompanyDetails(companyId),
    signals: getCompanySignals(companyId),
    contact: getContactDetails(companyId),

    // Conversation history
    emails: getThreadEmails(threadId), // All emails in thread

    // Your info (for AI to reference)
    yourProfile: {
      name: 'Your Name',
      services: ['React Development', 'Node.js', 'Full Stack'],
      hourlyRate: '$50-75',
      portfolio: 'https://yourportfolio.com',
      caseStudies: [
        { client: 'PayFlow', industry: 'fintech', result: 'Built payment dashboard' },
        { client: 'ShopEasy', industry: 'ecommerce', result: 'Increased conversions 40%' }
      ],
      calendlyLink: 'https://calendly.com/yourname'
    },

    // Objection handling scripts
    objections: {
      'too expensive': 'Focus on ROI and value delivered',
      'need to think': 'Offer a no-commitment discovery call',
      'using agency': 'Highlight advantages of working directly',
      'bad timing': 'Offer to follow up in specific timeframe'
    }
  }
}
```

---

### Module 6: Meeting Booker

**Purpose:** Automatically book meetings when prospect is ready.

#### Integration Options

| Platform | API Available | Cost | Features |
|----------|--------------|------|----------|
| Calendly | Yes | Free tier available | Easy integration, popular |
| Cal.com | Yes | Free & open source | Self-hostable, customizable |
| Google Calendar | Yes | Free | Direct integration |
| Microsoft Bookings | Yes | Requires M365 | Enterprise option |

#### Meeting Booking Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    MEETING BOOKER FLOW                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   TRIGGER: Positive reply detected OR explicit meeting request  │
│                              │                                  │
│                              ▼                                  │
│   1. Generate booking link                                      │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Calendly API: Create one-time scheduling link           │  │
│   │ Pre-filled:                                             │  │
│   │ - Guest name: Sarah Chen                                │  │
│   │ - Guest email: sarah@techflow.io                        │  │
│   │ - Meeting title: "TechFlow + [Your Name] - Discovery"   │  │
│   │ - Duration: 30 minutes                                  │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   2. Send booking email                                         │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Hi Sarah,                                               │  │
│   │                                                         │  │
│   │ Great! Here's my calendar - pick any time that works:   │  │
│   │ [CALENDLY LINK]                                         │  │
│   │                                                         │  │
│   │ Looking forward to chatting!                            │  │
│   │ [Your name]                                             │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   3. Track booking                                              │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Calendly Webhook: booking.created                       │  │
│   │ → Update company status to "meeting_scheduled"          │  │
│   │ → Send WhatsApp alert: "🎉 Meeting booked with Sarah!"  │  │
│   │ → Add to your calendar                                  │  │
│   │ → Send reminder 1 day before                            │  │
│   └─────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│   4. Pre-meeting prep (auto-generated)                          │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │ Email to YOU before meeting:                            │  │
│   │                                                         │  │
│   │ "Meeting Prep: TechFlow Inc"                            │  │
│   │                                                         │  │
│   │ Company: TechFlow Inc (fintech startup)                 │  │
│   │ Contact: Sarah Chen, VP Engineering                     │  │
│   │ Intent Score: 85 (HOT)                                  │  │
│   │                                                         │  │
│   │ Key Signals:                                            │  │
│   │ • Just raised $4M Series A                              │  │
│   │ • Hiring 3 React developers                             │  │
│   │ • Sarah just joined (new VP)                            │  │
│   │                                                         │  │
│   │ Conversation Summary:                                   │  │
│   │ • Interested in React help                              │  │
│   │ • Asked about fintech experience                        │  │
│   │ • Budget: Not discussed yet                             │  │
│   │                                                         │  │
│   │ Suggested Talking Points:                               │  │
│   │ • Your PayFlow project (fintech relevance)              │  │
│   │ • Team augmentation model                               │  │
│   │ • Flexible engagement options                           │  │
│   └─────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Database Schema Addition

```sql
-- Meeting tracking
CREATE TABLE intent_meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES intent_companies(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES intent_company_contacts(id),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Meeting details
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  meeting_type TEXT DEFAULT 'discovery', -- discovery, followup, proposal, closing

  -- Platform tracking
  calendly_event_id TEXT,
  google_event_id TEXT,
  meeting_link TEXT,

  -- Status
  status TEXT DEFAULT 'scheduled', -- scheduled, completed, cancelled, no_show, rescheduled

  -- Notes
  prep_notes TEXT, -- Auto-generated meeting prep
  meeting_notes TEXT, -- Post-meeting notes (manual)
  outcome TEXT, -- interested, needs_proposal, not_a_fit, follow_up_needed
  next_steps TEXT,

  -- Follow-up
  follow_up_scheduled_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_meetings_scheduled ON intent_meetings(scheduled_at);
CREATE INDEX idx_meetings_company ON intent_meetings(company_id);
```

---

## User Interface

### Outreach Dashboard

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  🚀 AI Outbound Agent                                    [⚙️ Settings]       │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌────────────┬────────────┬────────────┬────────────┬────────────┐         │
│  │  📤 SENT   │  📬 OPENED │  💬 REPLIED│  📅 MEETINGS│  ✅ CLOSED │         │
│  │    127     │     43     │     12     │      5     │      2     │         │
│  │   today:5  │   rate:34% │   rate:9%  │   rate:4%  │  $4,500    │         │
│  └────────────┴────────────┴────────────┴────────────┴────────────┘         │
│                                                                              │
│  🔥 NEEDS ATTENTION                                                          │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │ 💬 Sarah Chen (TechFlow) replied 5 mins ago                            │ │
│  │    "Sounds interesting. What's your availability next week?"           │ │
│  │    [View] [AI Reply] [Send Calendar] [Mark Handled]                    │ │
│  ├────────────────────────────────────────────────────────────────────────┤ │
│  │ 💬 Mike Johnson (DataSync) replied 2 hours ago                         │ │
│  │    "What's your hourly rate?"                                          │ │
│  │    [View] [AI Reply] [Manual Reply] [Mark Handled]                     │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  📤 TODAY'S OUTREACH QUEUE                                    [Pause Queue] │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │ Status: 5/20 emails sent today                    Next send: 10:30 AM  │ │
│  │ ████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ 25%       │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  │ Company          │ Contact       │ Email Type  │ Status    │ Action    │ │
│  ├──────────────────┼───────────────┼─────────────┼───────────┼───────────┤ │
│  │ CloudBase Inc    │ John Smith    │ Initial     │ ⏳ Queued │ [Preview] │ │
│  │ RetailHub        │ Lisa Park     │ Follow-up 1 │ ⏳ Queued │ [Preview] │ │
│  │ FinanceApp       │ David Lee     │ Initial     │ ⏳ Queued │ [Preview] │ │
│  │ HealthTech       │ Emma Wilson   │ Follow-up 2 │ ⏳ Queued │ [Preview] │ │
│  └──────────────────┴───────────────┴─────────────┴───────────┴───────────┘ │
│                                                                              │
│  📊 THIS WEEK'S PERFORMANCE                                                  │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │                                                                        │ │
│  │  Emails ████████████████████████░░░░░░░░░░  127 sent                  │ │
│  │  Opens  ████████████░░░░░░░░░░░░░░░░░░░░░░   43 (34%)                 │ │
│  │  Replies ████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   12 (9%)                  │ │
│  │  Meetings ██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░    5 (4%)                  │ │
│  │                                                                        │ │
│  │  Best performing subject line:                                        │ │
│  │  "Quick idea for {{company}}'s hiring" - 42% open rate                │ │
│  │                                                                        │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Email Preview Modal

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  ✉️ Email Preview                                                    [×]     │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  To: sarah@techflow.io                                                       │
│  Subject: Quick idea for TechFlow's React hiring                             │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │                                                                        │ │
│  │  Hi Sarah,                                                             │ │
│  │                                                                        │ │
│  │  Congrats on joining TechFlow - and on the Series A! Exciting times.  │ │
│  │                                                                        │ │
│  │  I noticed you're hiring 3 React developers and they've been open     │ │
│  │  for a couple weeks. Finding good React devs is tough right now.      │ │
│  │                                                                        │ │
│  │  I'm a senior React/Node developer who helps startups like yours      │ │
│  │  scale quickly. I've helped PayFlow ship their payment dashboard      │ │
│  │  in 6 weeks.                                                          │ │
│  │                                                                        │ │
│  │  Would it make sense to chat for 15 minutes about how I could help    │ │
│  │  while you're building the team?                                      │ │
│  │                                                                        │ │
│  │  Best,                                                                 │ │
│  │  [Your Name]                                                          │ │
│  │                                                                        │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  📊 Signals Used:                                                            │
│  • Series A funding ($4M, 2 weeks ago)                                       │
│  • 3 React developer jobs (open 15 days)                                     │
│  • New VP Engineering joined (Sarah)                                         │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  [🔄 Regenerate]  [✏️ Edit]  [⏰ Schedule]  [📤 Send Now]  [❌ Cancel]  │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Settings Configuration

### Outreach Settings Page

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  ⚙️ AI Outbound Agent Settings                                               │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  📧 EMAIL SETTINGS                                                           │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  Daily email limit:        [20     ▼]                                  │ │
│  │  Sending window:           [9:00 AM] to [5:00 PM]                      │ │
│  │  Timezone:                 [America/New_York ▼]                        │ │
│  │  Best days to send:        ☑ Mon ☑ Tue ☑ Wed ☑ Thu ☐ Fri ☐ Sat ☐ Sun  │ │
│  │  Min delay between sends:  [60] seconds                                │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  🤖 AI SETTINGS                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  AI Model:                 [GPT-4 ▼]                                   │ │
│  │  Email tone:               [Professional but friendly ▼]              │ │
│  │  Email length:             [Short (under 150 words) ▼]                │ │
│  │  Include portfolio link:   ☑ Yes                                      │ │
│  │  Include calendar link:    ☑ Yes                                      │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  🔄 FOLLOW-UP SEQUENCE                                                       │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  Follow-up 1:              [3] days after initial                      │ │
│  │  Follow-up 2:              [7] days after initial                      │ │
│  │  Breakup email:            [14] days after initial                     │ │
│  │  Max follow-ups:           [3]                                         │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  🎯 TARGETING                                                                │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  Min intent score to outreach:    [70]                                 │ │
│  │  Auto-outreach new hot leads:     ☑ Enabled                           │ │
│  │  Require email verification:      ☑ Yes                               │ │
│  │  Target roles (priority order):                                        │ │
│  │    1. [CTO / VP Engineering        ]                                   │ │
│  │    2. [Engineering Manager         ]                                   │ │
│  │    3. [Founder / CEO               ]                                   │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  💬 REPLY HANDLING                                                           │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  Auto-reply mode:          ◉ Queue for approval                       │ │
│  │                            ○ Fully automatic                          │ │
│  │                            ○ Draft to my email                        │ │
│  │                                                                        │ │
│  │  Auto-send calendar for:   ☑ Meeting requests                         │ │
│  │  Alert on replies via:     ☑ WhatsApp  ☑ In-App  ☐ Email              │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  📅 CALENDAR INTEGRATION                                                     │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  Calendly API Key:         [••••••••••••••••] [Connect]               │ │
│  │  Default meeting duration: [30 minutes ▼]                             │ │
│  │  Meeting type:             [Discovery Call ▼]                         │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  🔍 CONTACT FINDER                                                           │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  Hunter.io API Key:        [••••••••••••••••] [Connect] ✅ Connected  │ │
│  │  Apollo.io API Key:        [                ] [Connect]               │ │
│  │  Auto-find contacts:       ☑ Enabled                                  │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│                                                    [Save Settings]           │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Implementation Phases

### Phase 2.1: Contact Finder (Week 1)
- [ ] Hunter.io API integration
- [ ] Contact finder service
- [ ] Email verification
- [ ] Database schema for contacts
- [ ] UI: Contact display in company detail

### Phase 2.2: AI Email Generator (Week 1-2)
- [ ] Email generation prompts
- [ ] Signal-based personalization
- [ ] Email preview component
- [ ] Edit/regenerate functionality
- [ ] Follow-up email templates

### Phase 2.3: Auto Email Sender (Week 2)
- [ ] Gmail send integration (already have)
- [ ] Outreach queue system
- [ ] Rate limiting logic
- [ ] Scheduling system
- [ ] Database schema for outreach

### Phase 2.4: Reply Detector (Week 2-3)
- [ ] Gmail inbox monitoring
- [ ] Thread matching logic
- [ ] AI reply categorization
- [ ] Alert system integration
- [ ] Follow-up sequence management

### Phase 2.5: AI Conversation Handler (Week 3)
- [ ] Conversation context builder
- [ ] AI response generation
- [ ] Approval queue UI
- [ ] Objection handling scripts
- [ ] Auto-response option

### Phase 2.6: Meeting Booker (Week 3-4)
- [ ] Calendly API integration
- [ ] Booking link generation
- [ ] Webhook for confirmations
- [ ] Meeting prep auto-generation
- [ ] Calendar sync

### Phase 2.7: Dashboard & Analytics (Week 4)
- [ ] Outreach dashboard UI
- [ ] Performance metrics
- [ ] A/B testing for subject lines
- [ ] Conversion tracking
- [ ] Weekly report generation

---

## API Integrations Required

| Service | Purpose | Cost | API Docs |
|---------|---------|------|----------|
| Hunter.io | Email finder | 25 free/mo, $49/mo | https://hunter.io/api |
| Apollo.io | Contact enrichment | 50 free/mo, $49/mo | https://apolloio.github.io/apollo-api-docs |
| OpenAI GPT-4 | Email generation | ~$0.03/email | https://platform.openai.com |
| Calendly | Meeting booking | Free tier | https://developer.calendly.com |
| Gmail API | Send/receive | Free | Already integrated |

---

## Success Metrics

| Metric | Target | How to Measure |
|--------|--------|----------------|
| Emails sent/day | 20-30 | Daily count |
| Open rate | > 40% | Tracking pixel |
| Reply rate | > 10% | Reply detection |
| Positive reply rate | > 5% | AI categorization |
| Meeting book rate | > 3% | Calendly webhook |
| Time saved | 10+ hrs/week | Manual comparison |

---

## Security & Compliance

1. **Email Compliance**
   - CAN-SPAM compliant (include unsubscribe)
   - GDPR compliant (consent tracking)
   - Rate limiting to avoid spam flags

2. **Data Privacy**
   - Contact data encrypted
   - API keys stored securely
   - Audit log for all sends

3. **User Control**
   - Pause/resume outreach anytime
   - Blacklist management
   - Full send history

---

**Document Version:** 1.0
**Created:** May 2026
**Status:** In Development
**Priority:** High
