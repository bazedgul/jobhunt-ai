/**
 * Warm-Intro Message Drafter (Phase 4)
 * Generates short, honest LinkedIn intro messages for a chosen connection.
 *
 * Privacy:
 *  - Only non-identifying, verified facts are sent to the LLM: the connection's
 *    FIRST name, company, position, relation type, and the user's own verified
 *    profile summary. Email, profile URLs, and last names are NEVER included.
 *  - The universal AI client additionally runs the PII stripper.
 *
 * Honesty:
 *  - Output passes through the Honesty Guard so no fabricated skills/claims
 *    survive.
 *
 * No auto-send: this only returns a draft for the user to copy/approve.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
 */

import { aiChat as defaultAiChat } from '../../../lib/ai/aiClient.js'
import { validateHonesty } from '../../../lib/jobs/honestyGuard.js'
import { PROMPT_SAFETY_GUIDANCE, wrapUntrusted } from '../../../lib/ai/promptSafety.js'
import { RELATION_LABELS } from './introRanker.js'

export const DRAFT_VARIANTS = [
  {
    id: 'advice',
    label: 'Ask for advice',
    default: true,
    instruction:
      'Ask for a small amount of career advice or insight about their team/company. Do NOT ask for a job, referral, or an introduction. Keep it low-pressure.',
  },
  {
    id: 'professional',
    label: 'Professional',
    default: false,
    instruction:
      'Warm and professional tone, concise, mention the genuine common ground, and express soft interest in the company. Still do NOT ask for a job directly.',
  },
  {
    id: 'casual',
    label: 'Casual',
    default: false,
    instruction:
      'Friendly, casual, short message. No corporate jargon. Soft and human.',
  },
]

export const DEFAULT_VARIANT = 'advice'

/**
 * Get a variant definition by id (falls back to the default advice variant).
 * @param {string} id
 * @returns {Object}
 */
export function getVariant(id) {
  return DRAFT_VARIANTS.find(v => v.id === id) || DRAFT_VARIANTS.find(v => v.default)
}

/**
 * Build the LLM messages for a warm-intro draft. Only whitelisted, PII-free
 * fields are included.
 * @param {Object} params
 * @param {Object} params.connection - { first_name, company_raw, position }
 * @param {Object} params.company - { name }
 * @param {string} params.relationType
 * @param {Object} params.userContext - { summary, firstName }
 * @param {string} [params.variant='advice']
 * @returns {Array<{role: string, content: string}>}
 */
export function buildIntroMessages({
  connection = {},
  company = {},
  relationType = 'possible_current_employee',
  userContext = {},
  variant = DEFAULT_VARIANT,
} = {}) {
  const variantDef = getVariant(variant)
  const relationLabel = RELATION_LABELS[relationType] || relationType

  const system = [
    'You write short, honest LinkedIn connection messages.',
    'Use ONLY the facts provided below. Never invent employers, job titles, skills, metrics, schools, projects, or shared history.',
    'If a detail is not provided, simply omit it.',
    'Never mention the recipient\'s email, profile link, or last name.',
    'Keep the message under 90 words. Use a friendly, natural tone.',
    PROMPT_SAFETY_GUIDANCE,
  ].join(' ')

  const facts = [
    `Recipient first name: ${wrapUntrusted(connection.first_name || 'there', 'recipient_first_name')}`,
    `Recipient company: ${wrapUntrusted(company.name || connection.company_raw || 'unknown', 'recipient_company')}`,
    `Recipient position: ${wrapUntrusted(connection.position || 'unknown', 'recipient_position')}`,
    `How you know them: ${relationLabel}`,
    `Your verified background: ${userContext.summary || 'not provided'}`,
    `Sign the message as: ${userContext.firstName || 'Me'}`,
  ]

  const user = [
    `Task: ${variantDef.instruction}`,
    '',
    'Facts:',
    ...facts.map(f => `- ${f}`),
    '',
    'Write the message only, no preamble or labels.',
  ].join('\n')

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

/**
 * Draft a single warm-intro message variant.
 * @param {Object} params
 * @param {Function} [params.aiChatFn] - Injection point for tests
 * @returns {Promise<{ variant: string, draft: string, warnings: Array<string>, provider: string|null }>}
 */
export async function draftIntro({
  connection,
  company,
  relationType,
  userContext = {},
  variant = DEFAULT_VARIANT,
  aiChatFn = defaultAiChat,
} = {}) {
  const messages = buildIntroMessages({ connection, company, relationType, userContext, variant })

  const response = await aiChatFn({
    feature: 'hidden_market_intro',
    messages,
    temperature: 0.6,
    maxTokens: 400,
    userId: userContext.userId || null,
  })

  const raw = (response?.content || '').trim()

  const guard = validateHonesty(
    { coverNote: raw, draftAnswers: {} },
    userContext.profile || {}
  )

  return {
    variant: getVariant(variant).id,
    draft: guard.sanitizedCoverNote,
    warnings: guard.warnings,
    provider: response?.provider || null,
  }
}

/**
 * Draft multiple variants (used by the UI tab switcher / "generate all").
 * @param {Object} params
 * @param {Array<string>} [params.variants]
 * @returns {Promise<Array<Object>>}
 */
export async function draftIntroVariants({
  variants = DRAFT_VARIANTS.map(v => v.id),
  ...rest
} = {}) {
  const results = []
  for (const variant of variants) {
    results.push(await draftIntro({ ...rest, variant }))
  }
  return results
}

export default {
  DRAFT_VARIANTS,
  DEFAULT_VARIANT,
  getVariant,
  buildIntroMessages,
  draftIntro,
  draftIntroVariants,
}
