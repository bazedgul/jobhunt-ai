// AI Integration for JobHunt AI
// Using Groq API with Llama 3 (FREE tier - very fast!)
// Get free API key from: https://console.groq.com/keys

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || ''
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

export const isGeminiConfigured = () => {
  const configured = !!GROQ_API_KEY && GROQ_API_KEY.length > 10
  console.log('Groq AI configured:', configured)
  return configured
}

// Generic Groq API call
async function callAI(prompt, maxTokens = 1024) {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured. Get free key from https://console.groq.com/keys')
  }

  console.log('Calling Groq API...')

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful job analysis assistant. Always respond with valid JSON only, no markdown or extra text.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: maxTokens,
      temperature: 0.7
    })
  })

  console.log('Groq response status:', response.status)

  if (!response.ok) {
    const errorData = await response.json()
    console.error('Groq API error:', errorData)
    throw new Error(errorData.error?.message || `API Error: ${response.status}`)
  }

  const data = await response.json()
  console.log('Groq response received')

  const text = data.choices?.[0]?.message?.content || ''
  return text
}

// Parse JSON from AI response
function parseAIJson(text) {
  try {
    let jsonStr = text
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim()

    return JSON.parse(jsonStr)
  } catch (e) {
    console.error('JSON parse error:', e, 'Text:', text.substring(0, 200))
    return null
  }
}

// Analyze job match
export async function analyzeJobMatch(job, userSkills = []) {
  const prompt = `Analyze this job posting:

Job Title: ${job.title || 'Unknown'}
Company: ${job.company || 'Unknown'}
Location: ${job.location || 'Unknown'}
Description: ${job.description?.substring(0, 1000) || 'No description'}

Return JSON:
{
  "matchScore": 75,
  "requiredSkills": ["skill1", "skill2"],
  "experienceLevel": "mid",
  "pros": ["pro1", "pro2"],
  "cons": ["con1", "con2"],
  "tips": ["tip1", "tip2"],
  "summary": "Brief summary"
}

Return ONLY valid JSON.`

  try {
    const result = await callAI(prompt)
    return parseAIJson(result)
  } catch (error) {
    console.error('analyzeJobMatch error:', error)
    throw error
  }
}

// Risk assessment
export async function assessJobRisk(job) {
  const prompt = `Analyze this job for red flags:

Job Title: ${job.title || 'Unknown'}
Company: ${job.company || 'Unknown'}
Salary: ${job.salary_min ? `$${job.salary_min}` : 'Not specified'} - ${job.salary_max ? `$${job.salary_max}` : 'Not specified'}
Description: ${job.description?.substring(0, 1000) || 'No description'}

Return JSON:
{
  "riskLevel": "low",
  "riskScore": 25,
  "redFlags": ["flag1"],
  "greenFlags": ["good1"],
  "legitimacyScore": 85,
  "recommendation": "Brief advice"
}

riskLevel: "low", "medium", or "high"
Return ONLY valid JSON.`

  try {
    const result = await callAI(prompt)
    return parseAIJson(result)
  } catch (error) {
    console.error('assessJobRisk error:', error)
    throw error
  }
}

// Interview prep
export async function getInterviewPrep(job) {
  const prompt = `Interview prep for:

Job Title: ${job.title || 'Unknown'}
Company: ${job.company || 'Unknown'}
Description: ${job.description?.substring(0, 800) || 'No description'}

Return JSON:
{
  "likelyQuestions": ["q1", "q2", "q3", "q4", "q5"],
  "technicalTopics": ["topic1", "topic2"],
  "companyResearch": "What to research",
  "questionsToAsk": ["ask1", "ask2"],
  "dresscode": "Business casual"
}

Return ONLY valid JSON.`

  try {
    const result = await callAI(prompt)
    return parseAIJson(result)
  } catch (error) {
    console.error('getInterviewPrep error:', error)
    throw error
  }
}

// Generic AI response (for text generation, not JSON)
export async function generateAIResponse(prompt, maxTokens = 2048) {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured. Get free key from https://console.groq.com/keys')
  }

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful career coach and job search assistant. Provide clear, actionable, and professional advice. Format your responses with clear sections and bullet points where appropriate.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: maxTokens,
      temperature: 0.7
    })
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error?.message || `API Error: ${response.status}`)
  }

  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}

export default {
  isGeminiConfigured,
  analyzeJobMatch,
  assessJobRisk,
  getInterviewPrep,
  generateAIResponse
}
