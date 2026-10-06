/**
 * Default Job Sources Configuration
 * 30-50 Curated Target Companies for Greenhouse, Lever, and other ATS sources
 */

export const DEFAULT_GREENHOUSE_BOARDS = [
  'stripe',
  'figma',
  'airbnb',
  'github',
  'gitlab',
  'discord',
  'cloudflare',
  'datadog',
  'coinbase',
  'dropbox',
  'instacart',
  'brex',
  'notion',
  'reddit',
  'affirm',
  'plaid',
  'ramp',
  'gusto',
  'elastic',
  'hashicorp',
  'pagerduty',
  'chainlink',
  'mongodb',
  'automattic',
  'canonical',
  'checkr',
  'crunchbase',
  'doordash',
  'duolingo',
  'eventbrite',
]

export const DEFAULT_LEVER_COMPANIES = [
  'palantir',
  'atlassian',
  'shopify',
  'kuda',
  'lyft',
  'remote',
  'benchling',
  'clever',
  'lever',
  'spotify',
  'box',
  'nerdwallet',
  'quora',
  'twitch',
  'coursera',
]

export const DEFAULT_SOURCES_CONFIG = [
  {
    type: 'greenhouse',
    name: 'Greenhouse Top Tech Boards',
    enabled: true,
    config: {
      boards: DEFAULT_GREENHOUSE_BOARDS,
      limit_per_board: 20,
    },
  },
  {
    type: 'lever',
    name: 'Lever Top Tech Companies',
    enabled: true,
    config: {
      companies: DEFAULT_LEVER_COMPANIES,
      limit_per_company: 20,
    },
  },
  {
    type: 'hiringcafe',
    name: 'Hiring Cafe Tech Index',
    enabled: true,
    config: {
      workplace_types: ['remote'],
      limit: 50,
    },
  },
  {
    type: 'remoteok',
    name: 'RemoteOK Public Feed',
    enabled: true,
    config: {
      tags: ['dev', 'engineer', 'frontend', 'backend', 'fullstack'],
    },
  },
]
