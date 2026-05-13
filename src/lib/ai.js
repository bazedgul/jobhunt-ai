// Re-export all AI functions from gemini.js for cleaner imports
export {
  isGeminiConfigured,
  analyzeJobMatch,
  assessJobRisk,
  getInterviewPrep,
  generateAIResponse
} from './gemini'

export { default } from './gemini'
