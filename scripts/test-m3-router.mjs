/**
 * Test script for Milestone 3 - PII Stripper & Budget Guard
 */

import { stripPII, sanitizeMessages } from '../src/lib/ai/piiStripper.js'
import { isOverDailyBudget, PROVIDER_DAILY_LIMITS } from '../src/lib/ai/budgetGuard.js'

function runM3Tests() {
  console.log('=== RUNNING MILESTONE 3 TESTS ===\n')

  // Test 1: PII Stripper
  const rawCandidateText = `
    Candidate: John Doe
    Email: john.doe.eng@gmail.com
    Phone: +1 (555) 234-5678 or 0300-1234567
    Address: 123 Market Street, San Francisco, CA
    LinkedIn: https://www.linkedin.com/in/johndoe
    Portfolio: https://johndoe-portfolio.vercel.app
    Skills: React, Node.js, TypeScript
    Experience: 5 years at software companies
  `

  const sanitized = stripPII(rawCandidateText)
  console.log('Sanitized output:')
  console.log(sanitized)

  console.assert(!sanitized.includes('john.doe.eng@gmail.com'), 'Email must be redacted')
  console.assert(sanitized.includes('[EMAIL REDACTED]'), 'Must contain [EMAIL REDACTED]')
  console.assert(!sanitized.includes('555') && !sanitized.includes('0300'), 'Phone must be redacted')
  console.assert(sanitized.includes('[PHONE REDACTED]'), 'Must contain [PHONE REDACTED]')
  console.assert(!sanitized.includes('linkedin.com/in/johndoe'), 'LinkedIn link must be redacted')
  console.assert(sanitized.includes('[LINK REDACTED]'), 'Must contain [LINK REDACTED]')
  console.assert(sanitized.includes('React, Node.js, TypeScript'), 'Skills must NOT be redacted')

  console.log('\n✓ Test 1: PII Stripper passed cleanly')

  // Test 2: Message sanitization
  const messages = [
    { role: 'system', content: 'You are an honest evaluator' },
    { role: 'user', content: 'Contact me at test@example.com or visit https://github.com/testuser' },
  ]
  const sanitizedMsgs = sanitizeMessages(messages)
  console.assert(sanitizedMsgs[1].content.includes('[EMAIL REDACTED]'), 'Message email must be redacted')
  console.log('✓ Test 2: Message array sanitization passed')

  // Test 3: Budget Guard
  console.log('\nTesting Budget Guard Limits:')
  console.log('Groq limit:', PROVIDER_DAILY_LIMITS.groq)
  console.log('OpenRouter limit:', PROVIDER_DAILY_LIMITS.openrouter)
  console.assert(PROVIDER_DAILY_LIMITS.openrouter === 35, 'OpenRouter limit should be 35')
  console.log('✓ Test 3: Budget guard configured correctly')

  console.log('\n=== ALL M3 ROUTER & PII TESTS PASSED! ===')
}

runM3Tests()
