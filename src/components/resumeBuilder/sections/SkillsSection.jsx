import { useState } from 'react'
import { useResumeBuilder } from '../../../context/ResumeBuilderContext'
import { useTheme } from '../../../context/ThemeContext'
import { useUserProfile } from '../../../context/UserProfileContext'
import SkillsAutocomplete from '../SkillsAutocomplete'

const SKILL_CATEGORIES = [
  { id: 'technical', label: 'Technical Skills', placeholder: 'Search: React, Python, AWS...' },
  { id: 'tools', label: 'Tools & Platforms', placeholder: 'Search: Git, Docker, Jira...' },
  { id: 'soft', label: 'Soft Skills', placeholder: 'Search: Leadership, Communication...' },
  { id: 'languages', label: 'Languages', placeholder: 'Search: English, Spanish...' },
]

// Categorization keywords for skills
const TECH_KEYWORDS = ['react', 'vue', 'angular', 'node', 'python', 'java', 'javascript', 'typescript', 'c++', 'c#', 'ruby', 'go', 'rust', 'php', 'swift', 'kotlin', 'sql', 'html', 'css', 'sass', 'less', 'graphql', 'rest', 'api', 'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'ci/cd', 'machine learning', 'ai', 'data science', 'tensorflow', 'pytorch', 'pandas', 'numpy', 'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch', 'kafka', 'rabbitmq', 'spring', 'django', 'flask', 'express', 'next', 'nuxt', 'gatsby', 'webpack', 'vite', 'tailwind', 'bootstrap', 'material', 'laravel', 'inertia', 'redux', 'rtk', 'supabase', 'cloudinary', 's3', 'socket', 'websocket', 'oauth', 'jwt', 'groq', 'gemini', 'openai', 'claude', 'bert', 'jest', 'vitest', 'testing', 'postman', 'thunder']
const TOOL_KEYWORDS = ['git', 'github', 'gitlab', 'bitbucket', 'jira', 'confluence', 'slack', 'trello', 'asana', 'notion', 'vscode', 'intellij', 'postman', 'insomnia', 'chrome devtools', 'npm', 'yarn', 'pnpm', 'linux', 'windows', 'macos', 'bash', 'powershell', 'vim', 'emacs', 'figma', 'canva', 'photoshop', 'illustrator', 'premiere', 'after effects', 'office', 'excel', 'word', 'powerpoint', 'teams', 'zoom', 'vercel', 'netlify', 'heroku', 'digitalocean', 'firebase', 'railway', 'clickup', 'cursor', 'copilot', 'wordpress', 'browser extension']
const SOFT_KEYWORDS = ['leadership', 'communication', 'teamwork', 'problem solving', 'critical thinking', 'time management', 'adaptability', 'creativity', 'collaboration', 'presentation', 'negotiation', 'conflict resolution', 'mentoring', 'coaching', 'decision making', 'project management', 'agile', 'scrum', 'kanban', 'strategic thinking', 'analytical', 'attention to detail', 'customer service', 'interpersonal', 'organizational', 'oop', 'solid', 'design pattern', 'unit testing', 'cors', 'rate limiting', 'input validation', 'https', 'ssl']
const LANGUAGE_KEYWORDS = ['english', 'spanish', 'french', 'german', 'chinese', 'mandarin', 'japanese', 'korean', 'arabic', 'hindi', 'portuguese', 'russian', 'italian', 'dutch', 'swedish', 'polish', 'turkish', 'vietnamese', 'thai', 'indonesian', 'malay', 'tagalog', 'urdu', 'bengali', 'punjabi']

// Extract skill name from various formats
function extractSkillName(skill) {
  if (typeof skill === 'string') {
    // If it's already a string, return it
    return skill.trim()
  }
  if (typeof skill === 'object' && skill !== null) {
    // Extract name from object - handle various property names
    return (skill.name || skill.skill || skill.title || '').trim()
  }
  return ''
}

// Function to categorize a skill
function categorizeSkill(skillName) {
  const lower = skillName.toLowerCase()
  if (LANGUAGE_KEYWORDS.some(k => lower.includes(k))) return 'languages'
  if (SOFT_KEYWORDS.some(k => lower.includes(k))) return 'soft'
  if (TOOL_KEYWORDS.some(k => lower.includes(k))) return 'tools'
  if (TECH_KEYWORDS.some(k => lower.includes(k))) return 'technical'
  return 'technical' // default to technical
}

function SkillsSection() {
  const { isDark } = useTheme()
  const { skills, addSkill, removeSkill } = useResumeBuilder()
  const { profile } = useUserProfile()
  const [detecting, setDetecting] = useState(false)
  const [detectedSkills, setDetectedSkills] = useState(null)

  // Get all current skills for suggestion filtering
  const allCurrentSkills = [
    ...(skills.technical || []),
    ...(skills.tools || []),
    ...(skills.soft || []),
    ...(skills.languages || []),
  ]

  // Auto-detect skills from resume
  const handleAutoDetect = () => {
    setDetecting(true)

    // Get skills from parsed resume
    const parsedSkills = profile.parsed_skills || []
    const allSkills = profile.all_skills || []

    // Combine all possible skill sources - extract ONLY names
    const resumeSkills = new Set()

    // From parsed_skills array
    parsedSkills.forEach(skill => {
      const skillName = extractSkillName(skill)
      if (skillName && skillName.length > 0 && skillName.length < 50) {
        // Skip if it looks like JSON
        if (!skillName.startsWith('{') && !skillName.startsWith('[')) {
          resumeSkills.add(skillName)
        }
      }
    })

    // From all_skills array
    allSkills.forEach(skill => {
      const skillName = extractSkillName(skill)
      if (skillName && skillName.length > 0 && skillName.length < 50) {
        // Skip if it looks like JSON
        if (!skillName.startsWith('{') && !skillName.startsWith('[')) {
          resumeSkills.add(skillName)
        }
      }
    })

    // Categorize detected skills
    const categorized = {
      technical: [],
      tools: [],
      soft: [],
      languages: []
    }

    resumeSkills.forEach(skillName => {
      // Skip if already exists in current skills
      if (allCurrentSkills.some(s => s.toLowerCase() === skillName.toLowerCase())) {
        return
      }
      const category = categorizeSkill(skillName)
      categorized[category].push(skillName)
    })

    setDetectedSkills(categorized)
    setDetecting(false)
  }

  // Add all detected skills
  const handleAddDetectedSkills = () => {
    if (!detectedSkills) return

    Object.entries(detectedSkills).forEach(([category, skillList]) => {
      skillList.forEach(skill => {
        addSkill(category, skill)
      })
    })

    setDetectedSkills(null)
  }

  // Count total detected skills
  const totalDetected = detectedSkills
    ? Object.values(detectedSkills).reduce((sum, arr) => sum + arr.length, 0)
    : 0

  // Check if resume has skills to detect
  const hasResumeSkills = (profile.parsed_skills?.length > 0 || profile.all_skills?.length > 0)

  return (
    <div className="space-y-5">
      {/* Auto-detect from resume */}
      {hasResumeSkills && !detectedSkills && (
        <div className={`p-3 rounded-lg border ${isDark ? 'border-neon-purple/30 bg-neon-purple/5' : 'border-purple-200 bg-purple-50'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Auto-detect skills from your resume
              </p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                AI will extract and categorize skills from your uploaded resume
              </p>
            </div>
            <button
              onClick={handleAutoDetect}
              disabled={detecting}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                isDark
                  ? 'bg-neon-purple/20 text-neon-purple hover:bg-neon-purple/30'
                  : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
              } disabled:opacity-50`}
            >
              {detecting ? (
                <>
                  <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Detecting...
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                  Detect Skills
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Detected skills preview */}
      {detectedSkills && totalDetected > 0 && (
        <div className={`p-4 rounded-lg border ${isDark ? 'border-neon-green/30 bg-neon-green/5' : 'border-green-200 bg-green-50'}`}>
          <div className="flex items-center justify-between mb-3">
            <p className={`text-sm font-medium ${isDark ? 'text-neon-green' : 'text-green-700'}`}>
              Found {totalDetected} skills from your resume
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setDetectedSkills(null)}
                className={`px-2 py-1 rounded text-xs ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Cancel
              </button>
              <button
                onClick={handleAddDetectedSkills}
                className={`px-3 py-1 rounded text-xs font-medium ${
                  isDark
                    ? 'bg-neon-green text-gray-900 hover:bg-neon-green/90'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                Add All Skills
              </button>
            </div>
          </div>
          <div className="space-y-2">
            {Object.entries(detectedSkills).map(([category, skillList]) => (
              skillList.length > 0 && (
                <div key={category}>
                  <p className={`text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {SKILL_CATEGORIES.find(c => c.id === category)?.label}:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {skillList.map((skill, i) => (
                      <span
                        key={i}
                        className={`text-xs px-2 py-0.5 rounded ${
                          isDark ? 'bg-white/10 text-gray-300' : 'bg-white text-gray-700'
                        }`}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        </div>
      )}

      {detectedSkills && totalDetected === 0 && (
        <div className={`p-3 rounded-lg border ${isDark ? 'border-yellow-500/30 bg-yellow-500/5' : 'border-yellow-200 bg-yellow-50'}`}>
          <p className={`text-sm ${isDark ? 'text-yellow-400' : 'text-yellow-700'}`}>
            No new skills detected. All skills from your resume are already added.
          </p>
          <button
            onClick={() => setDetectedSkills(null)}
            className={`mt-2 text-xs ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Dismiss
          </button>
        </div>
      )}

      {SKILL_CATEGORIES.map(category => (
        <div key={category.id}>
          <label className={`block text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            {category.label}
            {skills[category.id]?.length > 0 && (
              <span className={`ml-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                ({skills[category.id].length})
              </span>
            )}
          </label>

          {/* Skill Tags */}
          {skills[category.id]?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {skills[category.id].map((skill, index) => (
                <span
                  key={index}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs ${
                    isDark
                      ? 'bg-white/10 text-gray-300'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {skill}
                  <button
                    onClick={() => removeSkill(category.id, index)}
                    className={`p-0.5 rounded hover:bg-black/10 ${
                      isDark ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Autocomplete Input */}
          <SkillsAutocomplete
            placeholder={category.placeholder}
            existingSkills={allCurrentSkills}
            category={category.id}
            onAdd={(skill) => addSkill(category.id, skill)}
          />
        </div>
      ))}

      {/* Quick tip */}
      <div className={`p-3 rounded-lg ${isDark ? 'bg-neon-cyan/5 border border-neon-cyan/20' : 'bg-cyan-50 border border-cyan-100'}`}>
        <p className={`text-xs ${isDark ? 'text-neon-cyan' : 'text-cyan-700'}`}>
          <strong>Tip:</strong> Use "Detect Skills" to auto-import from your resume, or type to search from 500+ common skills.
        </p>
      </div>
    </div>
  )
}

export default SkillsSection
