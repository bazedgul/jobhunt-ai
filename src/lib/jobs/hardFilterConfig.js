/**
 * Hard Filter Rules Configuration
 * Rules are evaluated in pure code before any LLM call to save quota.
 */

export const DEFAULT_FILTER_CONFIG = {
  // Stale age limit
  maxPostingAgeDays: 30,

  // Maximum allowed experience gap above candidate's experience
  // (e.g., if candidate has 2 years, don't show jobs requiring 6+ years)
  maxExperienceGapYears: 3,

  // Required stack overlap
  minSkillOverlapCount: 1, // Requires at least 1 skill match

  // Location & Visa filters
  strictLocationCheck: true,
  disallowedLocations: [], // e.g. ['US Only (No Sponsorship)'] if candidate needs visa

  // Blocklisted companies or keywords
  blocklistedCompanies: [],
  blocklistedTitleKeywords: ['unpaid', 'internship', 'volunteer', 'commission only'],

  // Salary floor
  enforceSalaryFloor: true,
}
