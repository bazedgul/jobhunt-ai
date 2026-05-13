/**
 * Intent Prediction Services
 * Export all services for the feature
 *
 * Phase 1: Signal Detection & Scoring
 * Phase 2: AI Outbound Agent
 */

// =====================================================
// PHASE 1: Signal Detection & Scoring
// =====================================================
export * from './signalProcessor'
export * from './dataCollector'

export { default as signalProcessor } from './signalProcessor'
export { default as dataCollector } from './dataCollector'

// =====================================================
// PHASE 2: AI Outbound Agent
// =====================================================
export * from './contactFinder'
export * from './emailGenerator'
export * from './outreachQueue'
export * from './replyDetector'
export * from './conversationHandler'
export * from './meetingBooker'

export { default as contactFinder } from './contactFinder'
export { default as emailGenerator } from './emailGenerator'
export { default as outreachQueue } from './outreachQueue'
export { default as replyDetector } from './replyDetector'
export { default as conversationHandler } from './conversationHandler'
export { default as meetingBooker } from './meetingBooker'
