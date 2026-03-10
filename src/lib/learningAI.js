/**
 * Learning Path Generator - AI Helper Functions
 */

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || ''
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

/**
 * Generate a personalized learning path
 */
export const generateLearningPath = async ({
  targetRole,
  currentSkills = [],
  experienceLevel = 'mid',
  availableHoursPerWeek = 10,
  preferredLearningStyle = 'mixed', // 'video', 'reading', 'hands-on', 'mixed'
  budget = 'free' // 'free', 'low', 'any'
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an expert career coach creating personalized learning paths.

Return a JSON object with this structure:
{
  "path_title": "Path name",
  "description": "What this path will help you achieve",
  "target_role": "Role name",
  "difficulty": "beginner|intermediate|advanced",
  "estimated_weeks": number,
  "total_hours": number,
  "skills": [
    {
      "name": "Skill name",
      "category": "programming|framework|tool|database|cloud|soft_skill",
      "priority": "critical|high|medium|low",
      "current_level": "none|beginner|intermediate|advanced",
      "target_level": "beginner|intermediate|advanced|expert",
      "estimated_hours": number,
      "order": number,
      "description": "Why this skill matters",
      "resources": [
        {
          "title": "Resource name",
          "url": "URL or search term",
          "type": "course|tutorial|documentation|book|project",
          "platform": "YouTube|Udemy|Coursera|FreeCodeCamp|Docs|Other",
          "duration": "2 hours|5 hours|etc",
          "cost": "free|paid",
          "difficulty": "beginner|intermediate|advanced"
        }
      ],
      "projects": [
        {
          "name": "Project name",
          "description": "What to build",
          "skills_practiced": ["skill1", "skill2"]
        }
      ],
      "milestones": ["Milestone 1", "Milestone 2"]
    }
  ],
  "weekly_schedule": [
    {
      "week": 1,
      "focus": "What to focus on",
      "skills": ["skill1"],
      "hours": number,
      "deliverable": "What to complete"
    }
  ],
  "quick_wins": ["Things you can learn in 1-2 weeks"],
  "certifications": [
    {
      "name": "Cert name",
      "provider": "Provider",
      "value": "high|medium|low",
      "cost": "free|paid"
    }
  ]
}`

  const userPrompt = `Create a learning path for:

Target Role: ${targetRole}
Current Skills: ${currentSkills.join(', ') || 'Beginner/None specified'}
Experience Level: ${experienceLevel}
Available Time: ${availableHoursPerWeek} hours/week
Preferred Learning: ${preferredLearningStyle}
Budget: ${budget}

Create a realistic, actionable learning path that:
1. Prioritizes most important skills first
2. Includes free/affordable resources
3. Has practical projects
4. Shows clear progression
5. Can be completed within reasonable time`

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
        temperature: 0.5,
        max_tokens: 6000,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || 'Failed to generate learning path')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error generating learning path:', error)
    throw error
  }
}

/**
 * Get skill gap analysis with learning recommendations
 */
export const analyzeSkillGap = async ({
  currentSkills = [],
  targetRole,
  jobRequirements = []
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an expert career advisor analyzing skill gaps.

Return a JSON object with this structure:
{
  "match_percentage": 0-100,
  "readiness_level": "not_ready|getting_there|almost_ready|ready",
  "matching_skills": [
    {"skill": "name", "your_level": "level", "required_level": "level", "match": "perfect|good|partial"}
  ],
  "missing_skills": [
    {
      "skill": "name",
      "importance": "required|preferred|nice_to_have",
      "difficulty_to_learn": "easy|medium|hard",
      "time_to_learn": "1-2 weeks|1 month|2-3 months|6+ months",
      "priority_rank": 1
    }
  ],
  "improvement_skills": [
    {"skill": "name", "current": "level", "needed": "level", "gap": "small|medium|large"}
  ],
  "action_plan": [
    {"priority": 1, "action": "What to do", "timeframe": "time", "impact": "high|medium|low"}
  ],
  "timeline_to_ready": "X weeks/months"
}`

  const userPrompt = `Analyze skill gap for:

Target Role: ${targetRole}
Current Skills: ${currentSkills.map(s => typeof s === 'string' ? s : s.name).join(', ')}
Job Requirements: ${jobRequirements.join(', ') || 'Standard requirements for ' + targetRole}

Provide honest, actionable analysis.`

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
        max_tokens: 3000,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to analyze skill gap')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error analyzing skill gap:', error)
    throw error
  }
}

/**
 * Get learning resources for a specific skill
 */
export const getSkillResources = async ({
  skillName,
  currentLevel = 'beginner',
  targetLevel = 'intermediate',
  learningStyle = 'mixed',
  budget = 'free'
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are a learning resources expert.

Return a JSON object with this structure:
{
  "skill": "Skill name",
  "learning_path": "beginner → intermediate → advanced",
  "estimated_hours": number,
  "resources": [
    {
      "title": "Resource name",
      "url": "URL",
      "type": "course|tutorial|documentation|book|video|project",
      "platform": "Platform name",
      "duration": "X hours",
      "cost": "free|$XX",
      "rating": "highly_recommended|recommended|optional",
      "best_for": "What type of learner",
      "description": "Brief description"
    }
  ],
  "projects": [
    {
      "name": "Project name",
      "difficulty": "beginner|intermediate|advanced",
      "description": "What to build",
      "time": "X hours",
      "learning_outcomes": ["outcome1", "outcome2"]
    }
  ],
  "practice_exercises": ["Exercise 1", "Exercise 2"],
  "communities": [
    {"name": "Community name", "url": "URL", "type": "discord|reddit|forum"}
  ]
}`

  const userPrompt = `Find learning resources for:

Skill: ${skillName}
Current Level: ${currentLevel}
Target Level: ${targetLevel}
Learning Style: ${learningStyle}
Budget: ${budget}

Provide high-quality, verified resources with real URLs where possible.`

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
        temperature: 0.5,
        max_tokens: 3000,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to get resources')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error getting skill resources:', error)
    throw error
  }
}

/**
 * Generate progress report for learning path
 */
export const generateProgressReport = async ({
  pathTitle,
  targetRole,
  completedSkills = [],
  inProgressSkills = [],
  totalSkills,
  hoursSpent,
  startedAt
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are a learning coach providing progress feedback.

Return a JSON object with this structure:
{
  "progress_percentage": 0-100,
  "pace": "ahead|on_track|behind",
  "summary": "2-3 sentence progress summary",
  "achievements": ["Achievement 1", "Achievement 2"],
  "momentum_score": 0-100,
  "strengths": ["What's going well"],
  "recommendations": ["What to focus on next"],
  "motivation_message": "Encouraging message",
  "estimated_completion": "X weeks from now",
  "next_milestone": {
    "skill": "Next skill to complete",
    "why": "Why this matters",
    "time": "Estimated time"
  }
}`

  const daysSinceStart = startedAt
    ? Math.floor((Date.now() - new Date(startedAt).getTime()) / (1000 * 60 * 60 * 24))
    : 0

  const userPrompt = `Generate progress report for:

Learning Path: ${pathTitle}
Target Role: ${targetRole}
Progress: ${completedSkills.length}/${totalSkills} skills completed
In Progress: ${inProgressSkills.join(', ') || 'None'}
Completed: ${completedSkills.join(', ') || 'None yet'}
Time Spent: ${hoursSpent} hours
Days Since Start: ${daysSinceStart}

Provide encouraging but honest feedback.`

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
        temperature: 0.5,
        max_tokens: 1500,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to generate report')
    }

    const data = await response.json()
    return JSON.parse(data.choices[0]?.message?.content)
  } catch (error) {
    console.error('Error generating progress report:', error)
    throw error
  }
}

/**
 * Get AI mentor response for learning questions
 */
export const askLearningMentor = async ({
  question,
  context = {},
  conversationHistory = []
}) => {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured')
  }

  const systemPrompt = `You are an expert learning mentor helping someone advance their tech career.

You have context about their:
- Current skills: ${context.currentSkills?.join(', ') || 'Not specified'}
- Target role: ${context.targetRole || 'Not specified'}
- Current learning: ${context.currentLearning || 'Not specified'}

Be helpful, encouraging, and specific. Give actionable advice.
Keep responses concise but comprehensive.`

  const messages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory.slice(-10), // Last 10 messages for context
    { role: 'user', content: question }
  ]

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages,
        temperature: 0.7,
        max_tokens: 1500,
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to get mentor response')
    }

    const data = await response.json()
    return data.choices[0]?.message?.content
  } catch (error) {
    console.error('Error getting mentor response:', error)
    throw error
  }
}

export default {
  generateLearningPath,
  analyzeSkillGap,
  getSkillResources,
  generateProgressReport,
  askLearningMentor,
}
