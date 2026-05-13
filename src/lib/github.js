/**
 * GitHub Integration Service
 *
 * Handles OAuth connection and data fetching from GitHub
 */

import { supabase } from './supabase'

// Timeout wrapper for fetch
const fetchWithTimeout = async (url, options = {}, timeout = 10000) => {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    return response
  } catch (error) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      throw new Error('Request timed out')
    }
    throw error
  }
}

// GitHub OAuth Config
const GITHUB_CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID || ''
const GITHUB_REDIRECT_URI = `${window.location.origin}/auth/github/callback`

/**
 * Check if GitHub is configured
 */
export const isGitHubConfigured = () => {
  return Boolean(GITHUB_CLIENT_ID)
}

/**
 * Initiate GitHub OAuth flow
 */
export const connectGitHub = () => {
  const scope = 'read:user user:email repo'
  const authUrl = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&redirect_uri=${encodeURIComponent(GITHUB_REDIRECT_URI)}&scope=${encodeURIComponent(scope)}`

  window.location.href = authUrl
}

/**
 * Connect GitHub via Supabase OAuth
 */
export const connectGitHubViaSupabase = async () => {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: window.location.origin,
        scopes: 'read:user user:email repo',
      }
    })

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    return { data: null, error }
  }
}

/**
 * Fetch GitHub user profile
 */
export const fetchGitHubUser = async (accessToken) => {
  try {
    const response = await fetchWithTimeout('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github.v3+json',
      },
    }, 15000)

    if (!response.ok) throw new Error('Failed to fetch user')

    return await response.json()
  } catch (error) {
    console.error('Error fetching GitHub user:', error)
    return null
  }
}

/**
 * Fetch user's repositories
 */
export const fetchGitHubRepos = async (username, accessToken = null) => {
  try {
    const headers = {
      Accept: 'application/vnd.github.v3+json',
    }

    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`
    }

    const response = await fetchWithTimeout(
      `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
      { headers },
      15000
    )

    if (!response.ok) throw new Error('Failed to fetch repos')

    return await response.json()
  } catch (error) {
    console.error('Error fetching repos:', error)
    return []
  }
}

/**
 * Fetch repository languages
 */
export const fetchRepoLanguages = async (owner, repo, accessToken = null) => {
  try {
    const headers = {
      Accept: 'application/vnd.github.v3+json',
    }

    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`
    }

    const response = await fetchWithTimeout(
      `https://api.github.com/repos/${owner}/${repo}/languages`,
      { headers },
      10000
    )

    if (!response.ok) return {}

    return await response.json()
  } catch (error) {
    return {}
  }
}

/**
 * Fetch user's contribution stats
 */
export const fetchContributionStats = async (username) => {
  try {
    // GitHub GraphQL API for contribution data
    // For now, we'll estimate from public events
    const response = await fetchWithTimeout(
      `https://api.github.com/users/${username}/events/public?per_page=100`,
      {
        headers: {
          Accept: 'application/vnd.github.v3+json',
        },
      },
      15000
    )

    if (!response.ok) return { commits: 0, prs: 0, issues: 0 }

    const events = await response.json()

    const stats = {
      commits: events.filter(e => e.type === 'PushEvent').reduce((sum, e) => sum + (e.payload?.commits?.length || 0), 0),
      prs: events.filter(e => e.type === 'PullRequestEvent').length,
      issues: events.filter(e => e.type === 'IssuesEvent').length,
      reviews: events.filter(e => e.type === 'PullRequestReviewEvent').length,
    }

    return stats
  } catch (error) {
    console.error('Error fetching contribution stats:', error)
    return { commits: 0, prs: 0, issues: 0, reviews: 0 }
  }
}

/**
 * Analyze user's tech stack from repositories
 */
export const analyzeGitHubSkills = async (username, accessToken = null) => {
  try {
    // Fetch repos
    const repos = await fetchGitHubRepos(username, accessToken)

    if (!repos || repos.length === 0) {
      return { skills: {}, topLanguages: [], totalRepos: 0 }
    }

    // Aggregate language data
    const languageBytes = {}
    const techStack = new Set()
    let totalBytes = 0

    // Analyze each repo
    for (const repo of repos.slice(0, 30)) { // Limit to 30 repos to avoid rate limits
      // Add primary language
      if (repo.language) {
        languageBytes[repo.language] = (languageBytes[repo.language] || 0) + (repo.size * 1000)
        techStack.add(repo.language)
      }

      // Check repo name and description for frameworks/tools
      const text = `${repo.name} ${repo.description || ''}`.toLowerCase()

      // Detect frameworks and tools
      const detections = {
        'React': /react|next\.?js|gatsby/i,
        'Vue.js': /vue|nuxt/i,
        'Angular': /angular/i,
        'Node.js': /node|express|fastify|nest\.?js/i,
        'Django': /django/i,
        'Flask': /flask/i,
        'FastAPI': /fastapi/i,
        'Spring': /spring|springboot/i,
        'Docker': /docker|container/i,
        'Kubernetes': /kubernetes|k8s|helm/i,
        'AWS': /aws|amazon|lambda|s3|ec2/i,
        'GraphQL': /graphql|apollo/i,
        'MongoDB': /mongo|mongoose/i,
        'PostgreSQL': /postgres|postgresql/i,
        'Redis': /redis/i,
        'TensorFlow': /tensorflow|keras/i,
        'PyTorch': /pytorch/i,
        'Machine Learning': /ml|machine.?learning|ai|deep.?learning/i,
        'TypeScript': /typescript|\.ts/i,
        'Tailwind CSS': /tailwind/i,
        'Material UI': /material.?ui|mui/i,
      }

      for (const [tech, pattern] of Object.entries(detections)) {
        if (pattern.test(text) || pattern.test(repo.topics?.join(' ') || '')) {
          techStack.add(tech)
        }
      }
    }

    // Calculate total bytes
    totalBytes = Object.values(languageBytes).reduce((a, b) => a + b, 0)

    // Calculate skill scores (0-100)
    const skills = {}

    // Language scores based on usage
    for (const [lang, bytes] of Object.entries(languageBytes)) {
      const percentage = (bytes / totalBytes) * 100
      // Score: 30-100 based on percentage (even small usage gets 30+)
      skills[lang] = Math.min(100, Math.round(30 + (percentage * 0.7)))
    }

    // Add detected tech with base score
    for (const tech of techStack) {
      if (!skills[tech]) {
        skills[tech] = 50 // Base score for detected tech
      }
    }

    // Get top languages sorted by bytes
    const topLanguages = Object.entries(languageBytes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([lang, bytes]) => ({
        name: lang,
        percentage: Math.round((bytes / totalBytes) * 100),
        bytes,
      }))

    return {
      skills,
      topLanguages,
      totalRepos: repos.length,
      techStack: Array.from(techStack),
    }
  } catch (error) {
    console.error('Error analyzing GitHub skills:', error)
    return { skills: {}, topLanguages: [], totalRepos: 0, techStack: [] }
  }
}

/**
 * Get full GitHub profile data
 */
export const getFullGitHubProfile = async (username, accessToken = null) => {
  try {
    // Fetch user data
    const userResponse = await fetchWithTimeout(`https://api.github.com/users/${username}`, {
      headers: {
        Accept: 'application/vnd.github.v3+json',
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
    }, 15000)

    if (!userResponse.ok) throw new Error('User not found')

    const userData = await userResponse.json()

    // Fetch repos and analyze skills
    const skillsData = await analyzeGitHubSkills(username, accessToken)

    // Fetch contribution stats
    const contributions = await fetchContributionStats(username)

    return {
      username: userData.login,
      name: userData.name,
      avatar_url: userData.avatar_url,
      bio: userData.bio,
      company: userData.company,
      location: userData.location,
      blog: userData.blog,
      public_repos: userData.public_repos,
      followers: userData.followers,
      following: userData.following,
      created_at: userData.created_at,
      ...skillsData,
      contributions,
    }
  } catch (error) {
    console.error('Error fetching full GitHub profile:', error)
    return null
  }
}

/**
 * Language to category mapping
 */
export const LANGUAGE_CATEGORIES = {
  // Frontend
  'JavaScript': 'frontend',
  'TypeScript': 'frontend',
  'HTML': 'frontend',
  'CSS': 'frontend',
  'SCSS': 'frontend',
  'Vue': 'frontend',

  // Backend
  'Python': 'backend',
  'Java': 'backend',
  'Go': 'backend',
  'Rust': 'backend',
  'C#': 'backend',
  'PHP': 'backend',
  'Ruby': 'backend',
  'Kotlin': 'backend',

  // Mobile
  'Swift': 'mobile',
  'Dart': 'mobile',
  'Objective-C': 'mobile',

  // Systems
  'C': 'systems',
  'C++': 'systems',
  'Assembly': 'systems',

  // Data
  'R': 'data',
  'Julia': 'data',
  'MATLAB': 'data',
  'Jupyter Notebook': 'data',

  // DevOps
  'Shell': 'devops',
  'Dockerfile': 'devops',
  'HCL': 'devops', // Terraform
}

export default {
  isGitHubConfigured,
  connectGitHub,
  connectGitHubViaSupabase,
  fetchGitHubUser,
  fetchGitHubRepos,
  analyzeGitHubSkills,
  getFullGitHubProfile,
  LANGUAGE_CATEGORIES,
}
