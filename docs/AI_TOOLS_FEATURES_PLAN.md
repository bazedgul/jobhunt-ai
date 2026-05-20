# AI Tools Sub-Features Implementation Plan

## Status: IMPLEMENTED

**Last Updated:** 2026-05-20

## Overview
Add two new AI-powered features under the "AI Tools" section in sidebar:
1. **Success Predictor** - Predicts chances of getting interview/offer for a job
2. **Salary Intelligence** - Shows market salary data + negotiation AI

Both features use data from User Profile:
- Resume (parsed skills, experience)
- Job preferences (target roles, locations, salary expectations)
- Skills (from resume + GitHub + manual)

---

## Sidebar Structure

```
AI Tools
├── Skill Gap (existing)
├── Market Insights (existing)
├── Resume Builder (existing)
├── Success Predictor ← NEW
└── Salary Intelligence ← NEW
```

---

## Feature 1: Success Predictor

### UI Design
```
┌─────────────────────────────────────────────────────────────┐
│  🎯 SUCCESS PREDICTOR                                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Select a Job to Analyze:                                   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ [Dropdown: Your saved jobs]                         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  📊 YOUR SUCCESS PROBABILITY                                │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │     INTERVIEW CHANCE                                │   │
│  │     ████████████░░░░ 76%                           │   │
│  │                                                     │   │
│  │     OFFER PROBABILITY                               │   │
│  │     ██████████░░░░░░ 58%                           │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  📋 ANALYSIS BREAKDOWN                                      │
│                                                             │
│  ✅ Skills Match: 85%                                       │
│     React, Node.js, TypeScript matched                      │
│                                                             │
│  ✅ Experience: Strong                                      │
│     4 years (job needs 3+)                                  │
│                                                             │
│  ⚠️ Location: Partial Match                                 │
│     Remote OK, but they prefer US timezone                  │
│                                                             │
│  ❌ Missing Skills:                                         │
│     Kubernetes, AWS Lambda                                  │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  💡 AI RECOMMENDATIONS                                      │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ • Add Kubernetes experience to boost score by 12%   │   │
│  │ • Mention timezone flexibility in cover letter      │   │
│  │ • Highlight your React projects prominently         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [Generate Optimized Cover Letter]  [View Similar Jobs]     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Scoring Algorithm

```javascript
// Factors and weights
const SCORING_FACTORS = {
  skillsMatch: 0.35,        // 35% - How many required skills you have
  experienceMatch: 0.20,    // 20% - Years of experience vs requirement
  locationMatch: 0.15,      // 15% - Location/remote compatibility
  educationMatch: 0.10,     // 10% - Education requirements
  salaryAlignment: 0.10,    // 10% - Your expectations vs their range
  profileStrength: 0.10,    // 10% - Resume completeness, GitHub, etc.
}

// Interview probability
interviewChance = (
  skillsMatchScore * 0.35 +
  experienceScore * 0.20 +
  locationScore * 0.15 +
  educationScore * 0.10 +
  salaryScore * 0.10 +
  profileScore * 0.10
)

// Offer probability (interview chance * conversion factors)
offerChance = interviewChance * companyHiringRate * marketDemandFactor
```

### Data Sources
- **User Profile**: skills, experience, location, salary expectations
- **Job Data**: requirements, location, salary range, company
- **AI Analysis**: Parse job description for hidden requirements

---

## Feature 2: Salary Intelligence

### UI Design
```
┌─────────────────────────────────────────────────────────────┐
│  💰 SALARY INTELLIGENCE                                     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  YOUR MARKET VALUE                                          │
│  Based on: React Developer, 4 yrs exp, Remote/USA           │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │         $95k      $125k      $155k                  │   │
│  │          ├──────────┼──────────┤                    │   │
│  │     Low  ■■■■■■■■■■■■■■■■■■■■■  High                │   │
│  │                    ▲                                │   │
│  │              YOUR WORTH                              │   │
│  │              $120k-$145k                            │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  📊 FACTORS AFFECTING YOUR SALARY                           │
│                                                             │
│  Skills Premium:        +$15,000                            │
│  ├── React (High demand)       +$8,000                      │
│  ├── TypeScript                +$4,000                      │
│  └── Node.js                   +$3,000                      │
│                                                             │
│  Experience Premium:    +$20,000                            │
│  └── 4 years in field                                       │
│                                                             │
│  Location Factor:       -$5,000                             │
│  └── Remote (vs SF onsite)                                  │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  🎯 NEGOTIATION ASSISTANT                                   │
│                                                             │
│  Got an offer? Enter details:                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Offer Amount: [$130,000        ]                    │   │
│  │ Company:      [Acme Corp       ]                    │   │
│  │ Role:         [Senior React Dev]                    │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [Analyze Offer]                                            │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  📈 OFFER ANALYSIS                                          │
│                                                             │
│  Your offer: $130,000                                       │
│  Market avg: $142,000                                       │
│  Difference: -$12,000 (8% below market)                     │
│                                                             │
│  AI Recommendation:                                         │
│  "Counter with $148,000. Here's why..."                     │
│                                                             │
│  [Generate Negotiation Script]                              │
│  [Email Template for Counter]                               │
│                                                             │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  🏢 COMPANIES PAYING MORE                                   │
│                                                             │
│  │ Company      │ Avg Salary │ Open Roles │                │
│  │──────────────│────────────│────────────│                │
│  │ Stripe       │ $165,000   │ 12         │                │
│  │ Vercel       │ $158,000   │ 5          │                │
│  │ Shopify      │ $152,000   │ 8          │                │
│  │ Datadog      │ $148,000   │ 15         │                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Salary Calculation Algorithm

```javascript
// Base salary by role and experience
const BASE_SALARIES = {
  'Software Engineer': { entry: 70000, mid: 100000, senior: 140000, lead: 170000 },
  'Frontend Developer': { entry: 65000, mid: 95000, senior: 130000, lead: 160000 },
  'Backend Developer': { entry: 70000, mid: 100000, senior: 140000, lead: 170000 },
  'Full Stack Developer': { entry: 68000, mid: 98000, senior: 135000, lead: 165000 },
  // ... more roles
}

// Skill premiums (annual)
const SKILL_PREMIUMS = {
  'React': 8000,
  'TypeScript': 4000,
  'Node.js': 3000,
  'AWS': 6000,
  'Kubernetes': 7000,
  'Python': 3000,
  'Go': 8000,
  'Rust': 10000,
  // ... more skills
}

// Location multipliers
const LOCATION_MULTIPLIERS = {
  'San Francisco': 1.3,
  'New York': 1.25,
  'Seattle': 1.2,
  'Austin': 1.1,
  'Remote (US)': 1.0,
  'Remote (Global)': 0.9,
  // ... more locations
}

// Calculate salary range
function calculateSalaryRange(profile) {
  const baseRole = findClosestRole(profile.target_roles)
  const expLevel = getExperienceLevel(profile.parsed_experience)

  let baseSalary = BASE_SALARIES[baseRole][expLevel]

  // Add skill premiums
  let skillPremium = 0
  profile.all_skills.forEach(skill => {
    skillPremium += SKILL_PREMIUMS[skill.name] || 0
  })

  // Apply location multiplier
  const locationMultiplier = LOCATION_MULTIPLIERS[profile.location] || 1.0

  const estimatedSalary = (baseSalary + skillPremium) * locationMultiplier

  return {
    low: Math.round(estimatedSalary * 0.85),
    mid: Math.round(estimatedSalary),
    high: Math.round(estimatedSalary * 1.15),
  }
}
```

---

## Files Created/Modified

### NEW FILES CREATED: ✅

1. **`dashboard/src/pages/SuccessPredictorPage.jsx`** ✅
   - Main page component
   - Job selector dropdown
   - Score visualization with progress bars
   - AI recommendations with aiClient integration

2. **`dashboard/src/pages/SalaryIntelligencePage.jsx`** ✅
   - Salary range calculator with visualization
   - Negotiation assistant
   - Offer analyzer with verdict
   - AI-powered negotiation script generator
   - Top paying companies table

3. **`dashboard/src/services/successPredictorService.js`** ✅
   - `calculateSuccessScore(job, userProfile)` - Main scoring function
   - `extractJobSkills(description)` - Extract skills from job description
   - `extractExperienceRequirement(description)` - Parse experience needs
   - `calculateSkillsMatch()`, `calculateExperienceMatch()`, etc.
   - `getAIRecommendations(job, scores)` - Generate improvement tips via AI

4. **`dashboard/src/services/salaryIntelligenceService.js`** ✅
   - `calculateSalaryRange(profile)` - Estimate salary range
   - `analyzeOffer(offer, marketData)` - Compare offer to market
   - `generateNegotiationScript(offer, targetSalary)` - AI negotiation help
   - `getTopPayingCompanies(role)` - High-paying company list
   - Includes BASE_SALARIES, SKILL_PREMIUMS, LOCATION_MULTIPLIERS data

### MODIFIED FILES: ✅

1. **`dashboard/src/components/Sidebar.jsx`** ✅
   - Added "Success Predictor" menu item under AI Tools
   - Added "Salary Intelligence" menu item under AI Tools

2. **`dashboard/src/App.jsx`** ✅
   - Added lazy imports for new pages
   - Added tab titles for new pages
   - Added rendering conditions for new pages

---

## Implementation Order

### Phase 1: Sidebar & Routing ✅ DONE
1. ✅ Add menu items to Sidebar.jsx
2. ✅ Add page imports to App.jsx
3. ✅ Create basic page shells

### Phase 2: Success Predictor ✅ DONE
1. ✅ Create successPredictorService.js with scoring logic
2. ✅ Build SuccessPredictorPage.jsx UI
3. ✅ Integrate with user profile and jobs data
4. ✅ Add AI recommendations using Groq

### Phase 3: Salary Intelligence ✅ DONE
1. ✅ Salary data integrated in service
2. ✅ Create salaryIntelligenceService.js
3. ✅ Build SalaryIntelligencePage.jsx UI
4. ✅ Add negotiation script generator

### Phase 4: Polish
1. ✅ Add loading states
2. ✅ Add error handling
3. ✅ Mobile responsive design
4. ⏳ Cache calculations for performance (future)

---

## Data Dependencies

### From User Profile:
```javascript
const {
  parsed_skills,      // Resume skills
  parsed_experience,  // Work history
  parsed_education,   // Education
  target_roles,       // Desired job titles
  target_locations,   // Preferred locations
  work_type,          // remote/hybrid/onsite
  experience_level,   // junior/mid/senior
  salary_min,         // Expected min salary
  salary_max,         // Expected max salary
  github_skills,      // GitHub verified skills
  all_skills,         // Combined skills
} = useUserProfile()
```

### From Jobs:
```javascript
const {
  title,              // Job title
  company,            // Company name
  location,           // Job location
  job_type,           // remote/hybrid/onsite
  salary_min,         // Salary range
  salary_max,
  description,        // Full description (for AI parsing)
  requirements,       // Required skills
  match_score,        // Existing match score
} = job
```

---

## AI Integration

Uses `aiChat` from `lib/ai/aiClient.js` - supports Groq, OpenAI, Gemini, and other providers with auto-fallback.

### Success Predictor AI Prompt:
```
Analyze this job application match:

Job: {title} at {company}
Requirements: {requirements}

Candidate Profile:
- Skills: {userSkills}
- Experience: {experience}
- Location: {location}

Current Match Scores:
- Skills: {skillsScore}%
- Experience: {expScore}%
- Location: {locationScore}%

Provide:
1. 3 specific recommendations to improve chances
2. Key strengths to highlight in cover letter
3. Potential concerns the employer might have
```

### Salary Negotiation AI Prompt:
```
Help negotiate this job offer:

Offer: ${offerAmount} for {role} at {company}
Market Average: ${marketAvg}
User's Target: ${targetSalary}

User's Strengths:
- {skills}
- {experience}
- {achievements}

Generate:
1. Recommended counter-offer amount with justification
2. Key talking points for negotiation
3. Email template for counter-offer
4. What to do if they can't meet salary (alternatives)
```

---

## Success Metrics

- Users check success score before applying
- Users use salary data in negotiations
- Increase in successful negotiations (self-reported)
- Feature engagement rate > 30% of active users
