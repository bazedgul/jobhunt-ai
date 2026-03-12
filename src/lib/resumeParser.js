/**
 * AI Resume Parser
 *
 * Uses Groq AI to extract structured data from resumes
 * Production-ready with timeouts and error handling
 */

import { fetchWithTimeout } from './utils/fetchWithTimeout'

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || ''
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

// Timeouts
const AI_TIMEOUT = 45000 // 45 seconds for AI calls
const PDF_LOAD_TIMEOUT = 15000 // 15 seconds for PDF.js CDN

/**
 * Check if parser is configured
 */
export const isParserConfigured = () => {
  return Boolean(GROQ_API_KEY)
}

/**
 * Load PDF.js library dynamically with timeout
 */
const loadPdfJs = async () => {
  if (window.pdfjsLib) return window.pdfjsLib

  // Load PDF.js from CDN with timeout
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('PDF.js CDN load timeout. Please try again.'))
    }, PDF_LOAD_TIMEOUT)

    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
    script.onload = () => {
      clearTimeout(timeoutId)
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
      resolve(window.pdfjsLib)
    }
    script.onerror = () => {
      clearTimeout(timeoutId)
      reject(new Error('Failed to load PDF.js from CDN'))
    }
    document.head.appendChild(script)
  })
}

/**
 * Extract text from PDF file
 */
const extractTextFromPdf = async (file) => {
  try {
    const pdfjsLib = await loadPdfJs()
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

    let fullText = ''
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const textContent = await page.getTextContent()
      const pageText = textContent.items.map(item => item.str).join(' ')
      fullText += pageText + '\n'
    }

    return fullText.trim()
  } catch (error) {
    console.error('PDF extraction error:', error)
    throw new Error('Failed to extract text from PDF. Try uploading a .txt or .docx file.')
  }
}

/**
 * Extract text from file (PDF, DOC, TXT)
 */
export const extractTextFromFile = async (file) => {
  const fileType = file.type
  const fileName = file.name.toLowerCase()

  // Handle PDF files
  if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
    return await extractTextFromPdf(file)
  }

  // Handle text files and doc files
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      let text = e.target.result

      // Clean up any binary artifacts from doc files
      if (fileName.endsWith('.doc') || fileName.endsWith('.docx')) {
        // Basic cleanup for doc files read as text
        text = text.replace(/[^\x20-\x7E\n\r\t]/g, ' ')
        text = text.replace(/\s+/g, ' ')
      }

      resolve(text.trim())
    }

    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}

/**
 * Parse resume text using AI
 */
export const parseResumeWithAI = async (resumeText) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an expert resume parser. Extract structured information from the resume text provided.

Return a JSON object with this exact structure:
{
  "full_name": "string",
  "email": "string or null",
  "phone": "string or null",
  "location": "string or null",
  "linkedin": "string or null",
  "portfolio": "string or null",
  "summary": "A 2-3 sentence professional summary",
  "headline": "A short professional title like 'Senior Software Engineer'",
  "skills": [
    {
      "name": "skill name",
      "level": "beginner|intermediate|advanced|expert",
      "category": "programming|framework|tool|database|cloud|soft_skill|other"
    }
  ],
  "experience": [
    {
      "company": "company name",
      "role": "job title",
      "location": "city, country or Remote",
      "start_date": "YYYY-MM or string",
      "end_date": "YYYY-MM or Present",
      "duration_months": number,
      "description": "brief description of responsibilities",
      "achievements": ["achievement 1", "achievement 2"],
      "technologies": ["tech1", "tech2"]
    }
  ],
  "education": [
    {
      "degree": "degree name",
      "field": "field of study",
      "school": "school name",
      "year": "graduation year",
      "gpa": "GPA if mentioned"
    }
  ],
  "certifications": [
    {
      "name": "certification name",
      "issuer": "issuing organization",
      "year": "year obtained",
      "url": "verification url if any"
    }
  ],
  "projects": [
    {
      "name": "project name",
      "description": "brief description",
      "technologies": ["tech1", "tech2"],
      "url": "project url if any",
      "github": "github url if any"
    }
  ],
  "languages": [
    {
      "language": "language name",
      "proficiency": "native|fluent|professional|basic"
    }
  ],
  "total_experience_years": number,
  "experience_level": "entry|mid|senior|lead|executive"
}

Be thorough in extracting skills - include programming languages, frameworks, tools, databases, cloud services, and soft skills.
For experience level:
- entry: 0-2 years
- mid: 2-5 years
- senior: 5-10 years
- lead: 10+ years or management experience
- executive: C-level or VP positions

If information is not found, use null or empty arrays.`

  try {
    const response = await fetchWithTimeout(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Parse this resume:\n\n${resumeText}` }
        ],
        temperature: 0.1,
        max_tokens: 4000,
        response_format: { type: 'json_object' },
      }),
    }, AI_TIMEOUT)

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error?.message || `AI API error: ${response.status}`)
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    if (!content) {
      throw new Error('No response from AI')
    }

    return JSON.parse(content)
  } catch (error) {
    console.error('Error parsing resume:', error)
    if (error.message.includes('timed out')) {
      throw new Error('AI is taking too long. Please try again.')
    }
    throw error
  }
}

/**
 * Analyze resume and generate improvement suggestions
 */
export const analyzeResumeQuality = async (parsedResume) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an expert resume reviewer. Analyze the parsed resume data and provide actionable feedback.

Return a JSON object with this structure:
{
  "score": number (0-100),
  "strengths": ["strength 1", "strength 2"],
  "weaknesses": ["weakness 1", "weakness 2"],
  "suggestions": [
    {
      "priority": "high|medium|low",
      "category": "content|format|skills|experience|education",
      "title": "short title",
      "description": "detailed suggestion"
    }
  ],
  "missing_sections": ["section names that should be added"],
  "keyword_suggestions": ["keywords to add for better ATS matching"],
  "ats_score": number (0-100, how well it would pass ATS systems),
  "impact_score": number (0-100, how impactful the achievements are),
  "summary_quality": number (0-100),
  "skills_coverage": {
    "technical": number (0-100),
    "soft_skills": number (0-100),
    "tools": number (0-100)
  }
}`

  try {
    const response = await fetchWithTimeout(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Analyze this resume:\n\n${JSON.stringify(parsedResume, null, 2)}` }
        ],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: { type: 'json_object' },
      }),
    }, AI_TIMEOUT)

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error?.message || 'Failed to analyze resume')
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    return JSON.parse(content)
  } catch (error) {
    console.error('Error analyzing resume:', error)
    if (error.message.includes('timed out')) {
      throw new Error('Analysis is taking too long. Please try again.')
    }
    throw error
  }
}

/**
 * Match resume skills against job requirements
 */
export const matchResumeToJob = async (parsedResume, jobDescription) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an expert job matching analyst. Compare the resume against the job requirements.

Return a JSON object with this structure:
{
  "match_score": number (0-100),
  "matching_skills": [
    {
      "skill": "skill name",
      "resume_level": "beginner|intermediate|advanced|expert",
      "required_level": "beginner|intermediate|advanced|expert",
      "match": "perfect|good|partial|missing"
    }
  ],
  "missing_skills": [
    {
      "skill": "skill name",
      "importance": "required|preferred|nice_to_have",
      "difficulty_to_learn": "easy|medium|hard",
      "suggested_resources": ["resource 1", "resource 2"]
    }
  ],
  "experience_match": {
    "required_years": number,
    "candidate_years": number,
    "match": "exceeds|meets|below"
  },
  "education_match": {
    "required": "degree or null",
    "candidate": "degree or null",
    "match": "exceeds|meets|below|not_required"
  },
  "strengths_for_role": ["strength 1", "strength 2"],
  "concerns": ["concern 1", "concern 2"],
  "interview_topics": ["topic 1", "topic 2"],
  "salary_range_estimate": {
    "min": number,
    "max": number,
    "currency": "USD"
  },
  "recommendation": "strong_match|good_match|partial_match|not_recommended",
  "application_tips": ["tip 1", "tip 2"]
}`

  try {
    const response = await fetchWithTimeout(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Resume:\n${JSON.stringify(parsedResume, null, 2)}\n\nJob Description:\n${jobDescription}`
          }
        ],
        temperature: 0.2,
        max_tokens: 3000,
        response_format: { type: 'json_object' },
      }),
    }, AI_TIMEOUT)

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error?.message || 'Failed to match resume to job')
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    return JSON.parse(content)
  } catch (error) {
    console.error('Error matching resume to job:', error)
    if (error.message.includes('timed out')) {
      throw new Error('Matching is taking too long. Please try again.')
    }
    throw error
  }
}

/**
 * Generate skill gap analysis
 */
export const generateSkillGapAnalysis = async (currentSkills, targetRole, marketData = null) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are a career development expert. Analyze the skill gap between current skills and target role requirements.

Return a JSON object with this structure:
{
  "target_role": "role name",
  "readiness_score": number (0-100),
  "current_strengths": [
    {
      "skill": "skill name",
      "level": "beginner|intermediate|advanced|expert",
      "relevance": "high|medium|low"
    }
  ],
  "skill_gaps": [
    {
      "skill": "skill name",
      "current_level": "none|beginner|intermediate|advanced|expert",
      "required_level": "beginner|intermediate|advanced|expert",
      "priority": "critical|high|medium|low",
      "time_to_learn": "1-2 weeks|1 month|2-3 months|6+ months",
      "learning_path": [
        {
          "step": 1,
          "action": "action description",
          "resources": ["resource 1"],
          "duration": "time estimate"
        }
      ]
    }
  ],
  "recommended_certifications": [
    {
      "name": "certification name",
      "provider": "provider name",
      "cost": "free|paid|varies",
      "duration": "time to complete",
      "value": "high|medium|low"
    }
  ],
  "recommended_projects": [
    {
      "name": "project name",
      "description": "what to build",
      "skills_practiced": ["skill 1", "skill 2"],
      "difficulty": "beginner|intermediate|advanced"
    }
  ],
  "timeline": {
    "months_to_ready": number,
    "milestones": [
      {
        "month": number,
        "goal": "goal description",
        "skills_acquired": ["skill 1"]
      }
    ]
  },
  "market_insights": {
    "demand": "high|medium|low",
    "avg_salary": number,
    "growth_rate": "percentage",
    "top_companies": ["company 1", "company 2"]
  }
}`

  try {
    const response = await fetchWithTimeout(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Current Skills: ${JSON.stringify(currentSkills)}\n\nTarget Role: ${targetRole}\n\n${marketData ? `Market Data: ${JSON.stringify(marketData)}` : ''}`
          }
        ],
        temperature: 0.3,
        max_tokens: 4000,
        response_format: { type: 'json_object' },
      }),
    }, AI_TIMEOUT)

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error?.message || 'Failed to generate skill gap analysis')
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    return JSON.parse(content)
  } catch (error) {
    console.error('Error generating skill gap analysis:', error)
    if (error.message.includes('timed out')) {
      throw new Error('Analysis is taking too long. Please try again.')
    }
    throw error
  }
}

export default {
  isParserConfigured,
  extractTextFromFile,
  parseResumeWithAI,
  analyzeResumeQuality,
  matchResumeToJob,
  generateSkillGapAnalysis,
}
