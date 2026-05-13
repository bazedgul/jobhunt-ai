/**
 * AI Interview Coach - AI Helper Functions
 */

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || ''
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

/**
 * Generate interview questions based on job and user profile
 */
export const generateInterviewQuestions = async ({
  jobTitle,
  jobDescription,
  company,
  userSkills = [],
  experienceLevel = 'mid',
  questionCount = 10,
  questionTypes = ['behavioral', 'technical', 'situational']
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an expert interview coach. Generate realistic interview questions for a job candidate.

Return a JSON object with this structure:
{
  "questions": [
    {
      "id": 1,
      "question": "The interview question",
      "category": "behavioral|technical|situational|role_specific",
      "difficulty": "easy|medium|hard",
      "tips": "Brief tip for answering",
      "key_points": ["point1", "point2", "point3"],
      "time_limit_seconds": 120,
      "follow_up": "Possible follow-up question"
    }
  ],
  "interview_tips": ["General tip 1", "General tip 2"],
  "company_research_points": ["Thing to research about company"]
}`

  const userPrompt = `Generate ${questionCount} interview questions for:

Job Title: ${jobTitle}
Company: ${company || 'Not specified'}
Experience Level: ${experienceLevel}
Question Types: ${questionTypes.join(', ')}

Job Description:
${jobDescription || 'Not provided'}

Candidate Skills:
${userSkills.join(', ') || 'Not provided'}

Generate a mix of questions that:
1. Test relevant skills for this role
2. Include common behavioral questions
3. Have role-specific technical questions
4. Progress from easy to hard
5. Are realistic and commonly asked`

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 4000,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || 'Failed to generate questions')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error generating interview questions:', error)
    throw error
  }
}

/**
 * Evaluate user's answer and provide feedback
 */
export const evaluateAnswer = async ({
  question,
  userAnswer,
  jobTitle,
  idealPoints = []
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an expert interview coach evaluating a candidate's answer.

Return a JSON object with this structure:
{
  "score": 0-100,
  "rating": "poor|fair|good|excellent",
  "strengths": ["What they did well"],
  "improvements": ["What could be better"],
  "missing_points": ["Key points they missed"],
  "revised_answer": "A better version of their answer",
  "tips": ["Specific tips for improvement"],
  "confidence_assessment": "How confident they seem"
}`

  const userPrompt = `Evaluate this interview answer:

Question: ${question}

Candidate's Answer:
${userAnswer}

Job Role: ${jobTitle}
${idealPoints.length > 0 ? `Key points to cover: ${idealPoints.join(', ')}` : ''}

Provide constructive feedback that helps the candidate improve.`

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to evaluate answer')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error evaluating answer:', error)
    throw error
  }
}

/**
 * Generate a complete mock interview session
 */
export const generateMockInterview = async ({
  jobTitle,
  company,
  duration = 30, // minutes
  experienceLevel = 'mid',
  focusAreas = []
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const questionCount = Math.floor(duration / 3) // ~3 min per question

  const systemPrompt = `You are an expert interviewer conducting a mock interview.

Return a JSON object with this structure:
{
  "interview_intro": "Welcome message and context",
  "questions": [
    {
      "id": 1,
      "question": "Question text",
      "category": "behavioral|technical|situational",
      "order": 1,
      "expected_duration_seconds": 180,
      "interviewer_notes": "What interviewer is looking for",
      "follow_ups": ["Possible follow-up 1", "Follow-up 2"]
    }
  ],
  "closing_questions": ["Questions candidate should ask"],
  "evaluation_criteria": ["What makes a great candidate"],
  "red_flags": ["Warning signs in answers"]
}`

  const userPrompt = `Create a ${duration}-minute mock interview for:

Position: ${jobTitle}
Company: ${company || 'Tech Company'}
Experience Level: ${experienceLevel}
Focus Areas: ${focusAreas.join(', ') || 'General'}

Create ${questionCount} questions that:
1. Start with an icebreaker
2. Progress logically
3. Cover different competencies
4. End with candidate questions
5. Feel like a real interview`

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 4000,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to generate mock interview')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error generating mock interview:', error)
    throw error
  }
}

/**
 * Generate final interview session report
 */
export const generateSessionReport = async ({
  questions,
  answers,
  scores,
  jobTitle,
  duration
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an interview coach providing a comprehensive session report.

Return a JSON object with this structure:
{
  "overall_score": 0-100,
  "performance_level": "needs_work|developing|competent|strong|exceptional",
  "summary": "2-3 sentence overall assessment",
  "strengths": [
    {"area": "Area name", "description": "Details"}
  ],
  "improvements": [
    {"area": "Area name", "description": "Details", "action": "Specific action to take"}
  ],
  "category_scores": {
    "communication": 0-100,
    "technical": 0-100,
    "problem_solving": 0-100,
    "cultural_fit": 0-100
  },
  "ready_for_interview": true|false,
  "recommended_practice": ["Specific practice recommendations"],
  "next_steps": ["What to do next"]
}`

  const qaData = questions.map((q, i) => ({
    question: q.question,
    answer: answers[i]?.answer || 'Not answered',
    score: scores[i] || 0
  }))

  const userPrompt = `Generate a session report for:

Role: ${jobTitle}
Duration: ${duration} minutes
Questions & Answers:
${JSON.stringify(qaData, null, 2)}

Provide an honest, constructive assessment.`

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to generate report')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error generating session report:', error)
    throw error
  }
}

/**
 * Get quick practice questions (no job context)
 */
export const getQuickPracticeQuestions = async (category = 'mixed', count = 5) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an interview coach providing quick practice questions.

Return a JSON object with this structure:
{
  "questions": [
    {
      "id": 1,
      "question": "Question text",
      "category": "behavioral|technical|situational",
      "difficulty": "easy|medium|hard",
      "tips": "Quick tip",
      "time_limit_seconds": 120
    }
  ]
}`

  const userPrompt = `Generate ${count} ${category === 'mixed' ? 'mixed category' : category} interview questions for quick practice.
Include a variety of difficulties.`

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.8,
        max_tokens: 2000,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to get questions')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error getting practice questions:', error)
    throw error
  }
}

export default {
  generateInterviewQuestions,
  evaluateAnswer,
  generateMockInterview,
  generateSessionReport,
  getQuickPracticeQuestions,
}
