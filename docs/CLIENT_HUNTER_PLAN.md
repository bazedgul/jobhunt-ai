# Client Hunter - Feature Plan

> **Status**: Phase 1 Complete (MVP)
> **Type**: Admin Only Feature
> **Purpose**: B2B Lead Generation + CRM + AI Outreach System for Freelancers

---

## Table of Contents

1. [Overview](#overview)
2. [Core Concept](#core-concept)
3. [System Flow](#system-flow)
4. [Database Schema](#database-schema)
5. [Pipeline Stages](#pipeline-stages)
6. [Features Breakdown](#features-breakdown)
7. [Lead Sources](#lead-sources)
8. [AI Features](#ai-features)
9. [Email System](#email-system)
10. [Template System](#template-system)
11. [Multi-User Support](#multi-user-support)
12. [UI/UX Design](#uiux-design)
13. [Implementation Phases](#implementation-phases)
14. [Technical Stack](#technical-stack)
15. [API Endpoints](#api-endpoints)

---

## Overview

Client Hunter is an internal tool (Admin Only) that helps freelancers find potential clients, analyze their business needs, and reach out with personalized pitches. It's essentially a "reverse job hunt" - instead of finding jobs, we find clients who need our services.

### Key Goals
- Find potential clients (small businesses, startups)
- Store and manage client data (CRM)
- AI-powered business analysis for each client
- Personalized email outreach
- Track pipeline from Lead to Won/Lost
- Gmail integration for tracking responses

---

## Core Concept

```
Job Hunt AI (Finding Jobs) ←→ Client Hunt AI (Finding Clients)
```

| Job Hunt | Client Hunt |
|----------|-------------|
| Find job listings | Find potential clients |
| Apply to jobs | Reach out to clients |
| Track applications | Track outreach |
| Interview pipeline | Sales pipeline |
| Get hired | Get project |

---

## System Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CLIENT HUNTER FLOW                                │
└─────────────────────────────────────────────────────────────────────────────┘

  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐
  │   1. FIND    │ ───▶ │   2. STORE   │ ───▶ │  3. ANALYZE  │
  │   CLIENTS    │      │   IN CRM     │      │   BUSINESS   │
  └──────────────┘      └──────────────┘      └──────────────┘
         │                     │                     │
         ▼                     ▼                     ▼
  • Extension scrape     • Client database     • AI analyzes:
  • LinkedIn profiles    • Company info          - Website
  • Google Maps          • Contact details       - Social media
  • Manual add           • Business type         - Pain points
  • Directories          • Source                - Opportunities
                                                  - Competitors

         │                     │                     │
         ▼                     ▼                     ▼
  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐
  │  4. WRITE    │ ◀─── │  5. OUTREACH │ ───▶ │  6. TRACK    │
  │    EMAIL     │      │   PIPELINE   │      │   REPLIES    │
  └──────────────┘      └──────────────┘      └──────────────┘
         │                     │                     │
         ▼                     ▼                     ▼
  • AI personalized      • Lead                • Gmail inbox
  • Client-specific      • Contacted           • Auto-categorize
  • Industry-based       • Replied             • Update pipeline
  • Pain point focus     • Meeting             • Follow-up alerts
  • Manual or Auto send  • Proposal Sent
                         • Won / Lost
```

---

## Database Schema

### 1. Clients Table

```sql
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Basic Info
  company_name VARCHAR(255) NOT NULL,
  owner_name VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(50),
  website VARCHAR(500),

  -- Social Links
  linkedin_url VARCHAR(500),
  facebook_url VARCHAR(500),
  instagram_url VARCHAR(500),
  twitter_url VARCHAR(500),

  -- Business Details
  business_type VARCHAR(100),           -- Restaurant, Retail, Tech Startup, Agency, etc.
  industry VARCHAR(100),                -- Food, Technology, Healthcare, Education, etc.
  business_size VARCHAR(50),            -- Solo, 1-10, 10-50, 50-100, 100+
  location VARCHAR(255),
  city VARCHAR(100),
  country VARCHAR(100),

  -- Source & Acquisition
  source VARCHAR(50),                   -- linkedin, google_maps, manual, referral, directory
  source_url VARCHAR(500),              -- Original URL where found

  -- AI Analysis (JSON)
  ai_analysis JSONB,                    -- Full AI analysis result
  pain_points JSONB,                    -- Identified issues
  opportunities JSONB,                  -- Potential services to offer
  competitor_analysis JSONB,            -- Competitor info
  website_score INTEGER,                -- 1-10 rating

  -- Pipeline
  status VARCHAR(50) DEFAULT 'lead',    -- lead, contacted, replied, meeting, proposal, won, lost, archived
  priority VARCHAR(20) DEFAULT 'medium', -- low, medium, high, urgent
  estimated_value DECIMAL(10,2),        -- Potential project value

  -- Tracking
  last_contacted_at TIMESTAMP,
  next_followup_at TIMESTAMP,
  notes TEXT,
  tags VARCHAR(255)[],                  -- Array of tags

  -- Multi-user
  assigned_to UUID REFERENCES users(id),
  created_by UUID REFERENCES users(id),

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_clients_status ON clients(status);
CREATE INDEX idx_clients_industry ON clients(industry);
CREATE INDEX idx_clients_assigned_to ON clients(assigned_to);
CREATE INDEX idx_clients_source ON clients(source);
```

### 2. Client Outreach Table

```sql
CREATE TABLE client_outreach (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,

  -- Outreach Details
  type VARCHAR(50),                     -- email, call, linkedin_message, whatsapp, meeting
  direction VARCHAR(20),                -- outbound, inbound

  -- Email Specific
  subject VARCHAR(500),
  content TEXT,
  template_id UUID REFERENCES email_templates(id),

  -- Tracking
  sent_at TIMESTAMP,
  delivered_at TIMESTAMP,
  opened_at TIMESTAMP,
  clicked_at TIMESTAMP,

  -- Response
  response_received BOOLEAN DEFAULT FALSE,
  response_at TIMESTAMP,
  response_content TEXT,
  response_sentiment VARCHAR(20),       -- positive, negative, neutral

  -- Gmail Integration
  gmail_message_id VARCHAR(255),
  gmail_thread_id VARCHAR(255),

  -- Multi-user
  sent_by UUID REFERENCES users(id),

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index
CREATE INDEX idx_outreach_client ON client_outreach(client_id);
CREATE INDEX idx_outreach_gmail ON client_outreach(gmail_message_id);
```

### 3. Email Templates Table

```sql
CREATE TABLE email_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Template Info
  name VARCHAR(255) NOT NULL,
  description TEXT,

  -- Categorization
  category VARCHAR(50),                 -- initial_outreach, followup, proposal, thank_you
  industry VARCHAR(100),                -- NULL = all industries
  business_type VARCHAR(100),           -- NULL = all types

  -- Content
  subject_template VARCHAR(500),        -- With {{variables}}
  body_template TEXT,                   -- With {{variables}}

  -- Variables available:
  -- {{company_name}}, {{owner_name}}, {{industry}}, {{pain_point_1}},
  -- {{opportunity_1}}, {{website_score}}, {{sender_name}}, etc.

  -- Stats
  times_used INTEGER DEFAULT 0,
  avg_open_rate DECIMAL(5,2),
  avg_reply_rate DECIMAL(5,2),

  -- Multi-user
  created_by UUID REFERENCES users(id),
  is_shared BOOLEAN DEFAULT TRUE,       -- Available to all team members

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 4. Client Activity Log

```sql
CREATE TABLE client_activity_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,

  -- Activity
  activity_type VARCHAR(50),            -- status_change, note_added, email_sent, call_logged, etc.
  description TEXT,
  old_value TEXT,
  new_value TEXT,

  -- User
  performed_by UUID REFERENCES users(id),

  -- Timestamp
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Pipeline Stages

```
┌─────────┐    ┌───────────┐    ┌─────────┐    ┌─────────┐    ┌──────────┐    ┌─────┐
│  LEAD   │ ─▶ │ CONTACTED │ ─▶ │ REPLIED │ ─▶ │ MEETING │ ─▶ │ PROPOSAL │ ─▶ │ WON │
└─────────┘    └───────────┘    └─────────┘    └─────────┘    └──────────┘    └─────┘
     │              │                │              │               │            │
     │              │                │              │               │            │
     └──────────────┴────────────────┴──────────────┴───────────────┴────────────┘
                                         │
                                    ┌─────────┐
                                    │  LOST   │
                                    └─────────┘
                                         │
                                    ┌──────────┐
                                    │ ARCHIVED │
                                    └──────────┘
```

### Stage Definitions

| Stage | Description | Auto-Trigger |
|-------|-------------|--------------|
| **Lead** | New potential client, not yet contacted | When client is added |
| **Contacted** | Initial outreach sent | When first email is sent |
| **Replied** | Client responded (positive or asking questions) | When reply detected in Gmail |
| **Meeting** | Call/meeting scheduled | Manual or when calendar event created |
| **Proposal** | Proposal/quote sent | When proposal email sent |
| **Won** | Project confirmed, deal closed | Manual |
| **Lost** | Client rejected or went silent | Manual or after X days no response |
| **Archived** | Old leads, not relevant anymore | Manual |

---

## Features Breakdown

### 1. Lead Collection

#### A. Extension - LinkedIn Scraper
```javascript
// On LinkedIn Company/Profile pages
// "Save as Client" button appears

Data Extracted:
- Company name
- Owner/Founder name
- LinkedIn URL
- Company size
- Industry
- Location
- Website (if available)
- About/Description
```

#### B. Extension - Google Maps Scraper
```javascript
// On Google Maps business listings
// "Save as Client" button appears

Data Extracted:
- Business name
- Phone number
- Website
- Address
- Category/Type
- Rating
- Review count
- Opening hours
```

#### C. Manual Add
```
Form fields:
- Company Name *
- Contact Person
- Email
- Phone
- Website
- LinkedIn URL
- Business Type
- Industry
- Location
- Notes
- Tags
```

#### D. Bulk Import (CSV)
```csv
company_name,owner_name,email,phone,website,industry,location
ABC Corp,John Doe,john@abc.com,123-456-7890,abc.com,Technology,New York
```

---

### 2. Lead Sources

#### Free Sources (Available Now)

| Source | Data Available | Extension Support |
|--------|---------------|-------------------|
| **LinkedIn** | Company info, Founders, Employees | Yes |
| **Google Maps** | Local businesses, Contact info | Yes |
| **Google Search** | Website discovery | Manual |
| **Facebook Pages** | Business pages | Future |
| **Instagram Business** | Business profiles | Future |
| **Yellow Pages** | Business directories | Manual |
| **Yelp** | Local businesses with reviews | Future |

#### Paid Sources (Coming Soon)

| Source | Data Type | Estimated Cost |
|--------|-----------|---------------|
| **Apollo.io** | B2B contacts, emails | $49/month |
| **Hunter.io** | Email finder | $49/month |
| **LinkedIn Sales Navigator** | Advanced search | $79/month |
| **ZoomInfo** | Company data | Enterprise |
| **Clearbit** | Company enrichment | Variable |
| **Crunchbase** | Startup data | $29/month |

---

## AI Features

### 1. Business Analyzer

**Input**: Website URL / Company Name / LinkedIn URL

**Analysis Depth Options**:

#### A. Basic Analysis (Free/Fast)
```
┌─────────────────────────────────────────────────────┐
│ BASIC ANALYSIS - ABC Restaurant                     │
├─────────────────────────────────────────────────────┤
│ Website: abc-restaurant.com                         │
│ Industry: Food & Beverage                           │
│ Location: Lahore, Pakistan                          │
│                                                     │
│ Quick Assessment:                                   │
│ ✗ Website not mobile-friendly                       │
│ ✗ No online ordering                                │
│ ✗ Slow loading (5+ seconds)                         │
│ ✓ Has contact info                                  │
│ ✓ Google Maps listing exists                        │
│                                                     │
│ Suggested Services:                                 │
│ • Website Redesign                                  │
│ • Online Ordering System                            │
└─────────────────────────────────────────────────────┘
```

#### B. Full Audit (Detailed)
```
┌─────────────────────────────────────────────────────────────────────────┐
│ FULL BUSINESS AUDIT - ABC Restaurant                                    │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│ 📊 WEBSITE ANALYSIS                                          Score: 3/10│
│ ─────────────────────────────────────────────────────────────────────── │
│ • Load Time: 8.2 seconds (Poor - should be <3s)                        │
│ • Mobile Responsive: No (Critical issue)                                │
│ • SSL Certificate: Yes ✓                                                │
│ • Last Updated: 2 years ago (Outdated)                                 │
│ • SEO Score: 25/100                                                     │
│   - Missing meta descriptions                                           │
│   - No schema markup                                                    │
│   - Poor keyword optimization                                           │
│ • Accessibility: 40/100                                                 │
│                                                                         │
│ 📱 SOCIAL MEDIA PRESENCE                                                │
│ ─────────────────────────────────────────────────────────────────────── │
│ • Facebook: 2.3K followers, Last post 3 months ago                     │
│ • Instagram: 500 followers, Inactive                                    │
│ • Google Reviews: 4.2★ (89 reviews)                                    │
│ • TripAdvisor: Not claimed                                              │
│                                                                         │
│ 🎯 PAIN POINTS IDENTIFIED                                               │
│ ─────────────────────────────────────────────────────────────────────── │
│ 1. No online ordering = losing delivery customers                       │
│ 2. Outdated website = poor first impression                            │
│ 3. Inactive social media = missed engagement                           │
│ 4. No email marketing = no customer retention                          │
│ 5. Poor local SEO = not found in "restaurants near me"                 │
│                                                                         │
│ 💡 OPPORTUNITIES                                                        │
│ ─────────────────────────────────────────────────────────────────────── │
│ 1. Modern website with online menu & ordering                          │
│ 2. Google My Business optimization                                      │
│ 3. Social media management                                              │
│ 4. Email marketing setup                                                │
│ 5. Local SEO optimization                                               │
│                                                                         │
│ 🏆 COMPETITOR ANALYSIS                                                  │
│ ─────────────────────────────────────────────────────────────────────── │
│ • XYZ Restaurant: Modern website, 5K Instagram followers               │
│ • 123 Eatery: Online ordering, Active promotions                       │
│ Gap: ABC is behind competitors in digital presence                     │
│                                                                         │
│ 💰 ESTIMATED PROJECT VALUE                                              │
│ ─────────────────────────────────────────────────────────────────────── │
│ • Website Redesign: $500 - $1,000                                      │
│ • Online Ordering: $300 - $500                                         │
│ • Social Media Setup: $200 - $400                                      │
│ • Monthly Management: $200 - $500/month                                │
│ • Total Potential: $1,200 - $2,400 initial + recurring                 │
│                                                                         │
│ 📧 SUGGESTED EMAIL APPROACH                                             │
│ ─────────────────────────────────────────────────────────────────────── │
│ Lead with: Online ordering opportunity (ROI focused)                   │
│ Mention: Competitor XYZ has it, you're missing customers               │
│ CTA: 15-minute call to discuss                                          │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 2. AI Analysis Data Structure

```json
{
  "analysis_type": "full",
  "analyzed_at": "2024-01-15T10:30:00Z",

  "website_analysis": {
    "url": "https://abc-restaurant.com",
    "score": 3,
    "load_time_seconds": 8.2,
    "mobile_friendly": false,
    "ssl_enabled": true,
    "last_updated": "2022-03-15",
    "seo_score": 25,
    "accessibility_score": 40,
    "issues": [
      "Not mobile responsive",
      "Slow loading time",
      "Missing meta descriptions",
      "No schema markup"
    ]
  },

  "social_media": {
    "facebook": {
      "url": "facebook.com/abcrestaurant",
      "followers": 2300,
      "last_post": "2023-10-15",
      "engagement_rate": "low"
    },
    "instagram": {
      "url": "instagram.com/abcrestaurant",
      "followers": 500,
      "status": "inactive"
    },
    "google_reviews": {
      "rating": 4.2,
      "review_count": 89
    }
  },

  "pain_points": [
    {
      "issue": "No online ordering system",
      "impact": "high",
      "description": "Losing potential delivery and takeout customers"
    },
    {
      "issue": "Outdated website",
      "impact": "high",
      "description": "Poor first impression, not mobile-friendly"
    },
    {
      "issue": "Inactive social media",
      "impact": "medium",
      "description": "Missing engagement and brand awareness opportunities"
    }
  ],

  "opportunities": [
    {
      "service": "Website Redesign",
      "priority": "high",
      "estimated_value": {"min": 500, "max": 1000}
    },
    {
      "service": "Online Ordering Integration",
      "priority": "high",
      "estimated_value": {"min": 300, "max": 500}
    },
    {
      "service": "Social Media Management",
      "priority": "medium",
      "estimated_value": {"min": 200, "max": 500, "recurring": true}
    }
  ],

  "competitors": [
    {
      "name": "XYZ Restaurant",
      "website": "xyz-restaurant.com",
      "strengths": ["Modern website", "Active social media", "Online ordering"]
    }
  ],

  "suggested_approach": {
    "lead_with": "Online ordering opportunity",
    "angle": "ROI focused - show how much revenue they're missing",
    "cta": "15-minute discovery call"
  }
}
```

---

## Email System

### 1. Sending Options

#### A. Manual Send
```
1. AI generates email draft
2. User reviews and edits
3. User clicks "Send"
4. Email sent via Gmail API
5. Tracked in outreach history
```

#### B. Auto Send (Scheduled)
```
1. User selects clients (bulk)
2. User selects template
3. AI personalizes each email
4. User reviews all drafts
5. User sets schedule (e.g., 10 emails/day)
6. System sends automatically
7. All tracked in outreach history
```

### 2. Email Features

```
┌─────────────────────────────────────────────────────────────────┐
│ Compose Email to: ABC Restaurant                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ Template: [Initial Outreach - Restaurant ▼]                     │
│                                                                 │
│ To: ahmed@abc-restaurant.com                                    │
│                                                                 │
│ Subject: Quick idea for ABC Restaurant's online presence        │
│                                                                 │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ Hi Ahmed,                                                   │ │
│ │                                                             │ │
│ │ I noticed ABC Restaurant has great reviews on Google        │ │
│ │ (4.2 stars from 89 reviews!) but your website might be     │ │
│ │ leaving money on the table...                               │ │
│ │                                                             │ │
│ │ I checked and found a few quick wins:                       │ │
│ │ • No online ordering (customers expect this now)            │ │
│ │ • Website takes 8 seconds to load (should be under 3)       │ │
│ │ • Not showing up in "restaurants near me" searches          │ │
│ │                                                             │ │
│ │ Your competitor XYZ Restaurant already has online           │ │
│ │ ordering and is likely capturing customers that could       │ │
│ │ be yours.                                                   │ │
│ │                                                             │ │
│ │ I help restaurants like yours get more orders with          │ │
│ │ modern websites and online ordering systems.                │ │
│ │                                                             │ │
│ │ Would you be open to a quick 15-minute call to see if       │ │
│ │ this could help ABC Restaurant?                             │ │
│ │                                                             │ │
│ │ Best,                                                       │ │
│ │ [Your Name]                                                 │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                 │
│ Variables Used: {{company_name}}, {{owner_name}},               │
│ {{google_rating}}, {{pain_point_1}}, {{competitor_name}}        │
│                                                                 │
│ [🔄 Regenerate] [✏️ Edit] [📋 Copy] [📤 Send] [⏰ Schedule]     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 3. Follow-up Automation

```
Day 0: Initial email sent
Day 3: No response → Auto follow-up #1 (different angle)
Day 7: No response → Auto follow-up #2 (social proof)
Day 14: No response → Auto follow-up #3 (breakup email)
Day 14+: Mark as "Lost" or "Archived"
```

---

## Template System

### Template Categories

1. **Initial Outreach**
   - Cold email first contact
   - LinkedIn connection request message
   - Introduction with referral

2. **Follow-up**
   - No response follow-up
   - After meeting follow-up
   - Check-in after proposal

3. **Proposal**
   - Proposal introduction
   - Quote/pricing email
   - Package options

4. **Thank You**
   - After meeting thank you
   - After project completion
   - Referral request

### Template Variables

#### Client Variables
```
{{company_name}}        - ABC Restaurant
{{owner_name}}          - Ahmed Khan
{{first_name}}          - Ahmed
{{industry}}            - Food & Beverage
{{location}}            - Lahore
{{website}}             - abc-restaurant.com
```

#### AI Analysis Variables
```
{{website_score}}       - 3/10
{{pain_point_1}}        - No online ordering
{{pain_point_2}}        - Slow website
{{opportunity_1}}       - Website redesign
{{competitor_name}}     - XYZ Restaurant
{{google_rating}}       - 4.2
{{review_count}}        - 89
{{estimated_value}}     - $500-$1,000
```

#### Sender Variables
```
{{sender_name}}         - Your Name
{{sender_title}}        - Web Developer
{{sender_email}}        - you@email.com
{{sender_phone}}        - +92-300-1234567
{{sender_website}}      - yourportfolio.com
{{sender_calendly}}     - calendly.com/yourname
```

### Industry-Specific Templates

```
├── Restaurants
│   ├── Initial - Online Ordering Focus
│   ├── Initial - Website Redesign Focus
│   └── Follow-up - Menu Update Offer
│
├── Retail / E-commerce
│   ├── Initial - Online Store Setup
│   ├── Initial - Website Optimization
│   └── Follow-up - Holiday Season Prep
│
├── Healthcare / Clinics
│   ├── Initial - Online Booking System
│   ├── Initial - Patient Portal
│   └── Follow-up - HIPAA Compliance
│
├── Real Estate
│   ├── Initial - Property Listing Website
│   ├── Initial - Virtual Tour Integration
│   └── Follow-up - Lead Generation
│
├── Professional Services
│   ├── Initial - Professional Website
│   ├── Initial - Booking System
│   └── Follow-up - Client Portal
│
└── Startups
    ├── Initial - MVP Development
    ├── Initial - Landing Page
    └── Follow-up - Scale-up Services
```

---

## Multi-User Support

### User Roles

```
┌─────────────────────────────────────────────────────────────────┐
│ Role          │ Permissions                                     │
├───────────────┼─────────────────────────────────────────────────┤
│ Admin         │ Full access to everything                       │
│               │ - Manage users                                  │
│               │ - View all clients                              │
│               │ - Access analytics                              │
│               │ - Manage templates                              │
│               │ - Configure integrations                        │
├───────────────┼─────────────────────────────────────────────────┤
│ Manager       │ Team oversight                                  │
│               │ - View team's clients                           │
│               │ - Assign clients to team                        │
│               │ - View team analytics                           │
│               │ - Create shared templates                       │
├───────────────┼─────────────────────────────────────────────────┤
│ Member        │ Individual contributor                          │
│               │ - View assigned clients only                    │
│               │ - Add new clients                               │
│               │ - Send emails                                   │
│               │ - Use templates                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Team Features

```
1. Client Assignment
   - Assign clients to team members
   - Round-robin auto-assignment
   - Workload balancing

2. Shared Resources
   - Shared template library
   - Team email sequences
   - Common tags/categories

3. Activity Feed
   - See team's recent activities
   - Client updates across team
   - Collaboration notes

4. Analytics
   - Individual performance
   - Team performance
   - Conversion rates by member
```

---

## UI/UX Design

### Dashboard Overview

```
┌────────────────────────────────────────────────────────────────────────────┐
│  🎯 Client Hunter                          [+ Add Client] [📤 Import CSV]  │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  📊 Pipeline Overview                                                      │
│  ┌─────────┬────────────┬─────────┬─────────┬──────────┬─────┬──────┐    │
│  │  Lead   │ Contacted  │ Replied │ Meeting │ Proposal │ Won │ Lost │    │
│  │   23    │     15     │    8    │    3    │    2     │  5  │  12  │    │
│  │  $12K   │    $8K     │   $4K   │  $1.5K  │   $1K    │ $3K │ $6K  │    │
│  └─────────┴────────────┴─────────┴─────────┴──────────┴─────┴──────┘    │
│                                                                            │
│  🔍 Filter: [All Status ▼] [All Industry ▼] [All Source ▼] [Search...]    │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ 🏢 ABC Restaurant              📍 Lahore         🏷️ web-design      │  │
│  │ 👤 Ahmed Khan                  📧 ahmed@abc.com  📱 0300-1234567    │  │
│  │ 🌐 abc-restaurant.com          💰 Est: $800      ⭐ Priority: High  │  │
│  │ Status: LEAD                   Source: Google Maps                  │  │
│  │ AI Score: 3/10 | Pain Points: No online ordering, Slow website     │  │
│  │                                                                     │  │
│  │ [🤖 Analyze] [✉️ Compose Email] [📞 Log Call] [📝 Notes] [⋮ More]  │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ 🏢 XYZ Tech Startup            📍 Karachi        🏷️ app-dev         │  │
│  │ 👤 Sarah Ali                   📧 sarah@xyz.io   📱 0321-9876543    │  │
│  │ 🌐 xyz-startup.io              💰 Est: $2,500    ⭐ Priority: Med   │  │
│  │ Status: CONTACTED              Last Email: 2 days ago   [⏰ F/U Due]│  │
│  │ AI Score: 5/10 | Pain Points: No mobile app, Basic website         │  │
│  │                                                                     │  │
│  │ [🤖 Re-analyze] [✉️ Follow-up] [📞 Log Call] [📝 Notes] [⋮ More]   │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

### Client Detail View

```
┌────────────────────────────────────────────────────────────────────────────┐
│  ← Back to Clients                                         [✏️ Edit] [🗑️] │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  🏢 ABC Restaurant                                                         │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━   │
│                                                                            │
│  ┌─────────────────────┐  ┌─────────────────────────────────────────────┐ │
│  │ 👤 Ahmed Khan       │  │ Status: [LEAD ▼]                            │ │
│  │ 📧 ahmed@abc.com    │  │ Priority: [⭐ High ▼]                       │ │
│  │ 📱 0300-1234567     │  │ Assigned: [You ▼]                           │ │
│  │ 🌐 abc-restaurant   │  │ Est. Value: $800                            │ │
│  │ 📍 Lahore, Pakistan │  │ Source: Google Maps                         │ │
│  │ 🏷️ restaurant,      │  │ Added: Jan 15, 2024                         │ │
│  │    web-design       │  │ Last Contact: Never                         │ │
│  └─────────────────────┘  └─────────────────────────────────────────────┘ │
│                                                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │ Tabs: [📊 Analysis] [✉️ Outreach] [📝 Notes] [📜 Activity]          │ │
│  ├──────────────────────────────────────────────────────────────────────┤ │
│  │                                                                      │ │
│  │  🤖 AI BUSINESS ANALYSIS                    [🔄 Re-analyze]         │ │
│  │  ─────────────────────────────────────────────────────────────────  │ │
│  │                                                                      │ │
│  │  Website Score: ████░░░░░░ 3/10                                     │ │
│  │                                                                      │ │
│  │  🔴 Pain Points:                                                     │ │
│  │  • No online ordering system                                        │ │
│  │  • Website loads in 8 seconds (should be <3)                        │ │
│  │  • Not mobile friendly                                               │ │
│  │  • Inactive social media                                             │ │
│  │                                                                      │ │
│  │  🟢 Opportunities:                                                   │ │
│  │  • Website Redesign ($500-$1,000)                                   │ │
│  │  • Online Ordering Integration ($300-$500)                          │ │
│  │  • Social Media Setup ($200-$400)                                   │ │
│  │                                                                      │ │
│  │  📧 Suggested Approach:                                              │ │
│  │  Lead with online ordering - ROI focused angle                      │ │
│  │                                                                      │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                                                            │
│  Actions: [✉️ Compose Email] [📞 Log Call] [📅 Schedule Meeting]          │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

### Sidebar Navigation

```
┌─────────────────────────┐
│  JobHunt AI             │
├─────────────────────────┤
│  📊 Dashboard           │
│  💼 Jobs Pipeline       │
│  📧 Gmail               │
│  👥 Contacts            │
│  📅 Calendar            │
├─────────────────────────┤
│  🔒 ADMIN ONLY          │
│  ─────────────────────  │
│  🎯 Client Hunter       │
│     ├── Clients         │
│     ├── Pipeline        │
│     ├── Templates       │
│     ├── Analytics       │
│     └── Settings        │
├─────────────────────────┤
│  ⚙️ Settings            │
│  👤 Profile             │
└─────────────────────────┘
```

---

## Implementation Phases

### Phase 1: Foundation (MVP) ✅ COMPLETE
**Priority: HIGH | Timeline: 2-3 weeks**

- [x] Database schema setup
- [x] Client CRUD operations
- [x] Manual client add form
- [x] Basic pipeline view (Kanban + List toggle)
- [x] Admin-only route protection
- [x] Basic client list with filters
- [x] Pagination
- [x] Client detail modal
- [x] Email templates CRUD
- [x] Analytics dashboard

### Phase 2: Core Features ✅ COMPLETE
**Priority: HIGH | Timeline: 2-3 weeks**

- [x] Extension: LinkedIn scraper (company pages)
- [x] Extension: Google Maps scraper (business listings)
- [x] Client detail view (modal with full info)
- [x] Notes in client form
- [x] Tags and categorization
- [x] CSV import/export
- [x] Pipeline: Kanban + List view toggle

### Phase 3: AI Integration ✅ COMPLETE
**Priority: MEDIUM | Timeline: 2-3 weeks**

- [x] AI Business Analyzer (Basic)
- [x] Pain points detection
- [x] Opportunity identification
- [x] Suggested approach generation
- [x] AI-powered email generation
- [ ] AI Business Analyzer (Full Audit) - Future
- [ ] Competitor analysis - Future

### Phase 4: Email System ✅ COMPLETE
**Priority: HIGH | Timeline: 2-3 weeks**

- [x] Email template system (Templates CRUD done in Phase 1)
- [x] AI email writer (done in Phase 3)
- [x] Gmail API send scope added
- [x] sendEmail() function implemented
- [x] "Send via Gmail" button in analysis modal
- [x] Email tracking in freelancing_outreach table
- [x] Multi-language email support
- [ ] Email tracking (opens, clicks) - Future (requires webhook setup)

### Phase 5: Automation
**Priority: MEDIUM | Timeline: 2 weeks**

- [ ] Auto email scheduling
- [ ] Follow-up sequences
- [ ] Gmail reply detection
- [ ] Auto pipeline updates
- [ ] Follow-up reminders

### Phase 6: Multi-User
**Priority: LOW | Timeline: 2 weeks**

- [ ] User roles (Admin, Manager, Member)
- [ ] Client assignment
- [ ] Team activity feed
- [ ] Shared templates
- [ ] Permission system

### Phase 7: Analytics & Polish
**Priority: LOW | Timeline: 2 weeks**

- [ ] Dashboard analytics
- [ ] Conversion tracking
- [ ] Email performance stats
- [ ] Export reports
- [ ] UI polish and optimization

### Phase 3 Extended: Map Business Discovery 🆕
**Priority: HIGH | Timeline: 4 weeks**
**Documentation:** [PHASE3_MAP_BUSINESS_DISCOVERY.md](./PHASE3_MAP_BUSINESS_DISCOVERY.md)

Full automation system for discovering local businesses via Map APIs:

- [ ] Places API Integration (Geoapify FREE, HERE FREE, Google PAID fallback)
- [ ] Auto-Discovery Engine (searches, analyzes, scores, pitches)
- [ ] AI Gap Analysis (website, ordering, booking detection)
- [ ] AI Budget Calculator (auto-price based on gaps)
- [ ] Category-specific analysis (Restaurant, Dentist, Gym, Salon)
- [ ] Batch processing with rate limiting
- [ ] Auto-pipeline integration
- [ ] Reply detection & AI response
- [ ] Meeting booking automation

**Key Features:**
```
User sets: Location + Category + Filters
AI does:  Search → Analyze → Score → Pitch → Send → Reply → Book
Result:   100+ leads/day analyzed, 20 emails sent (rate limited)
```

### Future Enhancements
**Coming Soon**

- [ ] Paid lead sources integration (Apollo, Hunter.io)
- [ ] WhatsApp integration
- [ ] Calendar integration for meetings
- [ ] Proposal generator
- [ ] Invoice integration
- [ ] Mobile app
- [ ] Heat map visualization for business density
- [ ] Competitor analysis per business
- [ ] Voice outreach (AI calling)

---

## Technical Stack

### Frontend
```
- React (existing)
- TailwindCSS (existing)
- Framer Motion (existing)
- React Hot Toast (existing)
```

### Backend / Database
```
- Supabase (existing)
  - PostgreSQL database
  - Row Level Security
  - Edge Functions (for AI)
  - Storage (for attachments)
```

### AI
```
- OpenAI GPT-4 (for analysis and email writing)
- Or Claude API
- Web scraping for website analysis
```

### Email
```
- Gmail API (existing integration)
- Or SendGrid for bulk sending
```

### Extension
```
- Chrome Extension (existing)
- Content scripts for LinkedIn/Google Maps
```

---

## API Endpoints

### Clients

```
GET    /api/clients                 - List all clients (with filters)
POST   /api/clients                 - Create new client
GET    /api/clients/:id             - Get client details
PUT    /api/clients/:id             - Update client
DELETE /api/clients/:id             - Delete client
POST   /api/clients/import          - Bulk import from CSV
GET    /api/clients/:id/activity    - Get client activity log
```

### AI Analysis

```
POST   /api/ai/analyze              - Analyze client's business
POST   /api/ai/analyze-website      - Website-only analysis
POST   /api/ai/generate-email       - Generate personalized email
POST   /api/ai/suggest-approach     - Get outreach suggestions
```

### Outreach

```
GET    /api/outreach/:clientId      - Get outreach history
POST   /api/outreach/send           - Send email
POST   /api/outreach/schedule       - Schedule email
PUT    /api/outreach/:id            - Update outreach record
```

### Templates

```
GET    /api/templates               - List all templates
POST   /api/templates               - Create template
PUT    /api/templates/:id           - Update template
DELETE /api/templates/:id           - Delete template
GET    /api/templates/industry/:ind - Get templates by industry
```

### Analytics

```
GET    /api/analytics/pipeline      - Pipeline stats
GET    /api/analytics/conversion    - Conversion rates
GET    /api/analytics/emails        - Email performance
GET    /api/analytics/team          - Team performance
```

---

## Security Considerations

1. **Admin-Only Access**
   - Feature completely hidden from non-admin users
   - Server-side role verification on all endpoints
   - RLS policies in Supabase

2. **Data Privacy**
   - Client data encrypted at rest
   - Audit log for all access
   - GDPR compliance (delete on request)

3. **Email Compliance**
   - CAN-SPAM compliance
   - Unsubscribe handling
   - Rate limiting to avoid spam flags

4. **API Security**
   - Rate limiting
   - Input validation
   - SQL injection prevention

---

## Notes & Decisions

### Confirmed Requirements
- ✅ AI analyzes each client specifically (not generic)
- ✅ Lead sources: LinkedIn, Google Maps (free), Paid sources = Coming Soon
- ✅ Analysis: Both Basic and Full Audit options
- ✅ Email: Both Manual and Auto send options
- ✅ Templates: Based on Client info AND Industry
- ✅ Multi-user support: Yes

### Open Questions
- [ ] Which AI provider to use? (OpenAI vs Claude)
- [ ] Email sending limits per day?
- [ ] Storage for client attachments?
- [ ] Integration with existing contacts?

---

## Changelog

| Date | Version | Changes |
|------|---------|---------|
| 2024-XX-XX | 0.1 | Initial plan created |

---

*Document Created: Client Hunter Feature Plan*
*Last Updated: [Current Date]*
*Status: Planning Phase*
