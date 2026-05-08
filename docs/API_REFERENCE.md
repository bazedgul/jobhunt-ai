# API Reference

## Overview

JobHunt AI integrates with two external APIs:

1. **Supabase** - Authentication & Database
2. **Groq** - AI/LLM capabilities

---

## Supabase API

### Configuration

```javascript
// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```

### Authentication API

#### Sign In

```javascript
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
})

// Response
data: {
  user: { id, email, user_metadata },
  session: { access_token, refresh_token }
}
```

#### Sign Out

```javascript
const { error } = await supabase.auth.signOut()
```

#### Get Session

```javascript
const { data: { session }, error } = await supabase.auth.getSession()
```

#### Reset Password

```javascript
const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
  redirectTo: `${window.location.origin}/reset-password`
})
```

---

### Jobs API

#### Get All Jobs

```javascript
// For regular users (RLS filters automatically)
const { data, error } = await supabase
  .from('jobs')
  .select('*')
  .order('created_at', { ascending: false })

// Response: Array of job objects
```

#### Add Job

```javascript
const { data, error } = await supabase
  .from('jobs')
  .insert({
    title: 'Software Engineer',
    company: 'TechCorp',
    location: 'Remote',
    user_id: userId,
    status: 'saved',
    // ...other fields
  })
  .select()
  .single()
```

#### Update Job

```javascript
const { data, error } = await supabase
  .from('jobs')
  .update({
    status: 'applied',
    applied_date: new Date().toISOString(),
    notes: 'Updated notes',
    tags: ['Priority', 'Remote']
  })
  .eq('id', jobId)
  .select()
  .single()
```

#### Delete Job

```javascript
const { error } = await supabase
  .from('jobs')
  .delete()
  .eq('id', jobId)
```

---

### User Roles API

#### Get User Role

```javascript
const { data, error } = await supabase
  .from('user_roles')
  .select('role')
  .eq('user_id', userId)
  .single()

// Response: { role: 'user' | 'super_admin' }
```

#### Get All Users (Admin)

```javascript
const { data, error } = await supabase
  .from('user_roles')
  .select('*')
  .order('created_at', { ascending: false })
```

#### Update User Role (Admin)

```javascript
const { data, error } = await supabase
  .from('user_roles')
  .update({ role: 'super_admin' })
  .eq('user_id', userId)
```

---

## Groq API

### Configuration

```javascript
// src/lib/gemini.js (naming legacy, uses Groq)
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'
```

### Base Request

```javascript
const response = await fetch(GROQ_API_URL, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${GROQ_API_KEY}`
  },
  body: JSON.stringify({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: 'System prompt...' },
      { role: 'user', content: 'User prompt...' }
    ],
    max_tokens: 1024,
    temperature: 0.7
  })
})

// Response
{
  choices: [{
    message: {
      content: 'AI response text...'
    }
  }]
}
```

---

### AI Functions

#### analyzeJobMatch(job, userSkills)

**Purpose**: Analyze job-skill match

**Request Prompt**:
```
Analyze this job posting:
Job Title: ${job.title}
Company: ${job.company}
Description: ${job.description}

Return JSON: {
  matchScore, requiredSkills, experienceLevel,
  pros, cons, tips, summary
}
```

**Response**:
```json
{
  "matchScore": 85,
  "requiredSkills": ["React", "Node.js", "TypeScript"],
  "experienceLevel": "mid",
  "pros": ["Remote work", "Good salary"],
  "cons": ["Long hours expected"],
  "tips": ["Highlight React experience"],
  "summary": "Strong match for your profile"
}
```

---

#### assessJobRisk(job)

**Purpose**: Detect red flags in job posting

**Request Prompt**:
```
Analyze this job for red flags:
Job Title: ${job.title}
Salary: ${job.salary}
Description: ${job.description}

Return JSON: {
  riskLevel, riskScore, redFlags,
  greenFlags, legitimacyScore, recommendation
}
```

**Response**:
```json
{
  "riskLevel": "low",
  "riskScore": 15,
  "redFlags": ["Vague job description"],
  "greenFlags": ["Established company", "Clear salary"],
  "legitimacyScore": 90,
  "recommendation": "Safe to apply"
}
```

---

#### getInterviewPrep(job)

**Purpose**: Generate interview preparation

**Response**:
```json
{
  "likelyQuestions": [
    "Tell me about yourself",
    "Why this company?",
    "Describe a challenging project"
  ],
  "technicalTopics": ["React hooks", "REST APIs"],
  "companyResearch": "Review their recent product launch",
  "questionsToAsk": ["Team structure", "Growth plans"],
  "dresscode": "Business casual"
}
```

---

#### Cover Letter Generation

**Request Prompt**:
```
Generate a cover letter for:
Job: ${job.title} at ${job.company}
Applicant: ${name}, ${experience}
Skills: ${skills}
Tone: ${tone}
```

**Response**: Plain text cover letter (250-350 words)

---

## Error Handling

### Supabase Errors

```javascript
const { data, error } = await supabase.from('jobs').select()

if (error) {
  console.error('Supabase error:', error.message)
  // error.code, error.details, error.hint
}
```

### Groq Errors

```javascript
if (!response.ok) {
  const errorData = await response.json()
  throw new Error(errorData.error?.message || 'API Error')
}
```

### Common Error Codes

| Code | Meaning | Action |
|------|---------|--------|
| 401 | Unauthorized | Re-authenticate |
| 403 | Forbidden | Check permissions |
| 404 | Not found | Check resource ID |
| 429 | Rate limited | Wait and retry |
| 500 | Server error | Retry later |

---

## Rate Limits

### Groq API
- Free tier: 30 requests/minute
- Max tokens: 8192 per request

### Supabase
- Free tier: 500MB database
- Unlimited API requests

---

**Last Updated:** March 2026
