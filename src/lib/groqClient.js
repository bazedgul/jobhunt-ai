/**
 * Groq AI Client Wrapper
 * Implements callGroqAI interface on top of the Universal AI Client (aiChat)
 * to resolve B2B salary and success predictor dependencies.
 */

import { aiChat } from './ai/aiClient'

/**
 * Sends a single text prompt to the Groq AI model (or fallback providers).
 * @param {string} prompt - Prompt to send
 * @param {Object} options - API configurations
 * @param {number} [options.temperature=0.7] - Model temperature
 * @param {number} [options.maxTokens=1000] - Max response tokens
 * @returns {Promise<string>} - Raw response text
 */
export async function callGroqAI(prompt, options = {}) {
  try {
    const response = await aiChat({
      feature: 'default',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: options.temperature !== undefined ? options.temperature : 0.7,
      maxTokens: options.maxTokens !== undefined ? options.maxTokens : 1000,
      providerId: 'groq' // Request Groq primary, will fallback if autoFallback is true
    })

    return response.content || ''
  } catch (error) {
    console.error('Error in callGroqAI wrapper:', error)
    throw error
  }
}
