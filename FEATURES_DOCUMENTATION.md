# JobHunt AI - Features Documentation

## Overview

JobHunt AI is an intelligent job hunting dashboard that uses AI to help users find better job matches, analyze skill gaps, and prepare for their career goals.

---

## Table of Contents

1. [User Profile System](#1-user-profile-system)
2. [Skill Detection](#2-skill-detection)
3. [AI Features](#3-ai-features)
4. [Subscription Plans](#4-subscription-plans)
5. [Testing Guide](#5-testing-guide)

---

## 1. User Profile System

### Overview
Central hub for all user data that powers AI recommendations across the app.

### Components

#### 1.1 Basic Information
- **Full Name**: User's display name
- **Headline**: Professional title (e.g., "Senior Software Engineer")
- **Phone**: Contact number
- **Location**: Current city/country
- **LinkedIn URL**: Profile link
- **Portfolio URL**: Personal website

#### 1.2 Resume Upload & Parsing
- Upload PDF/DOC/TXT resume files
- AI automatically extracts:
  - Skills (with proficiency levels)
  - Work Experience (company, role, duration, achievements)
  - Education (degree, field, school)
  - Certifications
  - Projects
  - Professional Summary

#### 1.3 GitHub Integration
- Connect GitHub username (no OAuth required)
- Auto-detects:
  - Programming languages used
  - Frameworks & tools from repo analysis
  - Contribution statistics
  - Tech stack from repository names/descriptions

#### 1.4 Job Preferences
- **Target Roles**: Up to 5 roles (e.g., "Full Stack Developer", "DevOps Engineer")
- **Target Locations**: Up to 5 locations (e.g., "Remote", "San Francisco")
- **Experience Level**: Entry/Mid/Senior/Lead
- **Work Type**: Remote/Hybrid/On-site/Any
- **Salary Range**: Min-Max expected salary
- **Career Goals**: Free text description

### Database Tables
```sql
-- Main profile table
user_profiles (
  user_id, full_name, headline, phone, location,
  linkedin_url, portfolio_url, resume_url,
  parsed_skills, parsed_experience, parsed_education,
  github_username, github_skills, github_data,
  target_roles, target_locations, experience_level,
  work_type, salary_min, salary_max, career_goals,
  profile_strength, onboarding_complete
)

-- Individual skills with ratings
user_skills (
  user_id, skill_name, category, self_rating, ai_rating,
  from_resume, from_github, years_experience
)

-- AI-generated recommendations
ai_recommendations (
  user_id, type, title, description, priority, status
)
```

---

## 2. Skill Detection

### Sources of Skills

#### 2.1 From Resume (AI Parsing)
```
Resume Text → Groq AI (LLaMA 3.3 70B) → Structured JSON
```
- Extracts skill names
- Determines proficiency level (beginner/intermediate/advanced/expert)
- Categorizes (programming/framework/tool/database/cloud/soft_skill)

#### 2.2 From GitHub
```
GitHub Username → Fetch Repos → Analyze Languages → Detect Frameworks
```
- Primary languages from repos
- Framework detection from repo names/descriptions
- Tech stack patterns (React, Vue, Django, etc.)
- Skill score based on usage percentage

#### 2.3 Combined Skills
All skills are merged into a unified view:
```javascript
getAllSkills() → [
  { name: "React", source: "github", github_score: 85, verified: true },
  { name: "Python", source: "resume", level: "advanced", years: 3 },
  { name: "AWS", source: "both", github_score: 60, level: "intermediate" }
]
```

---

## 3. AI Features

### 3.1 Skill Gap Analysis (`/skillGap`)

**How it works:**
1. Extracts skills from saved job descriptions
2. Compares with user's skills (from profile)
3. Calculates match percentage
4. AI generates personalized learning recommendations

**Data Flow:**
```
User Profile Skills + Job Requirements → AI Analysis → Personalized Recommendations
```

**AI Prompt includes:**
- Most demanded skills from jobs
- User's current skills
- Target roles from preferences
- Experience level

**Output:**
- Priority skills to learn
- Learning path (beginner → advanced)
- Quick wins (1-2 weeks)
- Long-term investments
- Powerful skill combinations

### 3.2 Market Insights (`/marketInsights`)

**How it works:**
1. Analyzes saved jobs data
2. Considers user's preferences
3. Provides personalized market analysis

**Data included in AI prompt:**
- Total jobs, salary ranges
- Job types distribution
- User's target roles
- User's preferred locations
- Work type preference
- Salary expectations

**Output:**
- Market overview for target roles
- Salary insights (realistic expectations?)
- Location analysis
- Remote vs on-site opportunities
- Top employers hiring
- Action plan

### 3.3 Resume Builder (`/resumeBuilder`)

**How it works:**
1. Auto-fills from user profile
2. Uses parsed experience, education, projects
3. Generates ATS-optimized content

**Auto-populated data:**
- Current role (from headline)
- Years of experience (from experience_level)
- Target role (from target_roles[0])
- Skills (from combined profile skills)

**AI generates:**
- Professional Summary
- Work Experience bullets
- Technical Skills section
- Key Achievements
- Education section
- Project descriptions

### 3.4 AI Job Analysis (`AIAnalysisModal`)

**How it works:**
1. Analyzes job description
2. Compares with user's profile
3. Provides match score and recommendations

### 3.5 Cover Letter Generator

**How it works:**
1. Uses job details + user profile
2. Generates personalized cover letter
3. Highlights matching skills

### 3.6 Resume Matcher

**How it works:**
1. Compares job requirements vs user skills
2. Shows matching/missing skills
3. Provides improvement suggestions

---

## 4. Subscription Plans

### Free Plan ($0/month)
- Save unlimited jobs
- Basic job tracking
- Manual skill entry
- Limited AI features (3/day)

### Pro Plan ($9/month or $90/year)
- Everything in Free
- Unlimited AI Analysis
- Cover Letter Generator
- Resume Matcher
- Skill Gap Analysis
- Market Insights
- Resume Builder

### Master Plan ($19/month or $190/year)
- Everything in Pro
- Interview Calendar
- Referral Network
- Priority Support
- Advanced Analytics
- Custom Email Templates

### Feature Gating
```javascript
// In components:
if (shouldShowUpgrade('skillGap')) {
  setShowUpgradeModal(true)
  return
}
```

---

## 5. Testing Guide

### Prerequisites
1. Supabase project configured
2. Database migrations run (001_subscriptions.sql, 002_user_profiles.sql)
3. Groq API key set in `.env`
4. Storage bucket "resumes" created in Supabase (Public: Yes)

### Test Flow

#### Step 1: Create Storage Bucket (IMPORTANT)
1. Go to Supabase Dashboard → Storage
2. Click "New Bucket"
3. Name: `resumes`
4. Public: **Yes** (check the box)
5. Click "Create bucket"

#### Step 2: User Registration & Onboarding
1. Go to app → Landing Page
2. Click "Get Started"
3. Sign up with email/password OR Google OAuth
4. Verify email if required
5. **Onboarding Flow** will automatically appear:

   **Step 1 - Basic Info:**
   - Enter Full Name (required)
   - Enter Professional Headline (optional)
   - Click "Continue"

   **Step 2 - Job Goals:**
   - Select or type Target Roles (at least 1 required)
   - Select or type Preferred Locations
   - Select Experience Level (required)
   - Click "Continue"

   **Step 3 - Skills (Optional):**
   - Upload Resume (AI will extract skills)
   - OR Connect GitHub username
   - Click "Complete Setup"

6. You'll be redirected to Dashboard

#### Step 3: Profile Settings (After Onboarding)
1. Go to Settings → "Profile & Preferences" tab
2. You can edit/update:
   - Basic info
   - Resume (re-upload or delete)
   - GitHub (connect/disconnect)
   - Job preferences (add custom roles/locations)
3. Click "Save Changes"

#### Step 3: Upload Resume
1. In Profile Settings → Resume section
2. Click "Upload your resume"
3. Select PDF/DOC/TXT file
4. Wait for AI parsing (shows "Parsing with AI...")
5. **Verify**: Should show "X skills extracted"

#### Step 4: Connect GitHub
1. In Profile Settings → GitHub Integration
2. Enter GitHub username (e.g., "your-username")
3. Click "Connect"
4. **Verify**: Should show repos count and detected skills

#### Step 5: Set Job Preferences
1. In Profile Settings → Job Preferences
2. Select target roles (click to select, max 5)
3. Select preferred locations
4. Choose experience level
5. Set work type preference
6. Enter salary range
7. Click "Save Changes"

#### Step 6: Verify Profile Completion
1. Go to Dashboard
2. **Verify**: Profile completion widget shows percentage
3. Should show skills count

#### Step 7: Test Skill Gap Analysis
1. First, add some jobs (manually or via extension)
2. Go to "Skill Gap" from sidebar
3. **Verify**:
   - Your skills auto-selected (green checkmarks)
   - "X skills detected from your profile" banner shows
   - Skill match percentage calculated
4. Click "AI Analysis"
5. **Verify**: AI response includes your skills and target roles

#### Step 8: Test Market Insights
1. Go to "Market Insights" from sidebar
2. Click "AI Analysis"
3. **Verify**: AI response mentions your:
   - Target roles
   - Preferred locations
   - Work type preference
   - Salary expectations

#### Step 9: Test Resume Builder
1. Go to "Resume Builder" from sidebar
2. **Verify**:
   - "Data populated from your profile" banner shows
   - Current Role field pre-filled
   - Skills field pre-filled
   - Target Role pre-filled
3. Click any section (e.g., "Professional Summary")
4. **Verify**: Generated content uses your profile data

#### Step 10: Test Settings Tabs
1. Go to Settings
2. **Verify**: Two tabs visible:
   - "Profile & Preferences" (ProfileSettings component)
   - "App Settings" (Account, Security, Appearance, etc.)

### Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Profile not saving | Check Supabase RLS policies for user_profiles |
| Resume parsing fails | Verify VITE_GROQ_API_KEY is set |
| GitHub connection fails | Check if username exists, API rate limits |
| Skills not showing | Refresh page, check browser console |
| AI features blocked | User needs Pro/Master subscription |

### Database Verification Queries

```sql
-- Check user profile
SELECT * FROM user_profiles WHERE user_id = 'USER_UUID';

-- Check parsed skills
SELECT parsed_skills, github_skills FROM user_profiles WHERE user_id = 'USER_UUID';

-- Check user skills table
SELECT * FROM user_skills WHERE user_id = 'USER_UUID';

-- Check subscription
SELECT * FROM user_subscriptions WHERE user_id = 'USER_UUID';
```

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Interface                           │
├─────────────────────────────────────────────────────────────────┤
│  Dashboard  │  Skill Gap  │  Market  │  Resume  │  Settings     │
│             │   Analysis  │ Insights │  Builder │               │
└──────┬──────┴──────┬──────┴────┬─────┴────┬─────┴───────┬───────┘
       │             │           │          │             │
       └─────────────┴───────────┴──────────┴─────────────┘
                              │
                    ┌─────────▼─────────┐
                    │  UserProfileContext │
                    │  (Central Data Hub) │
                    └─────────┬─────────┘
                              │
          ┌───────────────────┼───────────────────┐
          │                   │                   │
    ┌─────▼─────┐      ┌─────▼─────┐      ┌─────▼─────┐
    │  Resume   │      │  GitHub   │      │  Manual   │
    │  Parser   │      │   API     │      │   Input   │
    │ (Groq AI) │      │           │      │           │
    └─────┬─────┘      └─────┬─────┘      └─────┬─────┘
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
                    ┌────────▼────────┐
                    │    Supabase     │
                    │  (user_profiles │
                    │   user_skills)  │
                    └─────────────────┘
```

---

## Environment Variables

```env
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key

# AI (for resume parsing & analysis)
VITE_GROQ_API_KEY=your_groq_api_key

# Payments (optional)
VITE_LEMON_SQUEEZY_API_KEY=your_lemon_key
```

---

## File Structure

```
src/
├── context/
│   ├── AuthContext.jsx        # Authentication
│   ├── UserProfileContext.jsx # Central profile data
│   └── ThemeContext.jsx       # Dark/Light mode
├── components/
│   ├── ProfileSettings.jsx    # Profile editing UI
│   ├── SkillGapPage.jsx      # Skill gap analysis
│   ├── MarketInsightsPage.jsx # Market analysis
│   ├── ResumeBuilderPage.jsx  # Resume generation
│   └── Toast.jsx              # Notifications
├── lib/
│   ├── github.js              # GitHub API integration
│   ├── resumeParser.js        # AI resume parsing
│   ├── ai.js                  # General AI functions
│   └── supabase.js            # Database client
├── pages/
│   ├── DashboardPage.jsx      # Main dashboard
│   └── SettingsPage.jsx       # Settings with tabs
└── hooks/
    └── useSubscription.jsx    # Subscription management
```

---

## Support

For issues or questions:
- GitHub Issues: [repository-url]/issues
- Email: support@jobhuntai.com
