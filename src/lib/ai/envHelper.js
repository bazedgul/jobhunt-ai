/**
 * Universal Environment and Storage Helpers
 * Safely handles browser (Vite / localStorage) and server-side (Node.js / in-memory) runtimes.
 */

const memoryStore = new Map()

export const safeStorage = {
  getItem: (key) => {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
        return localStorage.getItem(key)
      }
    } catch {
      // Access denied or not available
    }
    return memoryStore.has(key) ? memoryStore.get(key) : null
  },
  setItem: (key, value) => {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
        localStorage.setItem(key, value)
        return
      }
    } catch {
      // Fallback
    }
    memoryStore.set(key, String(value))
  },
  removeItem: (key) => {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.removeItem === 'function') {
        localStorage.removeItem(key)
        return
      }
    } catch {}
    memoryStore.delete(key)
  },
  clear: () => {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.clear === 'function') {
        localStorage.clear()
        return
      }
    } catch {}
    memoryStore.clear()
  },
}

/**
 * Get environment variable safely across Vite browser and Node.js runtimes
 * @param {string} key - e.g. 'VITE_GROQ_API_KEY'
 * @returns {string|null}
 */
export const safeEnv = (key) => {
  if (!key || typeof key !== 'string') return null

  // 1. Check Vite import.meta.env (Browser build)
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      return import.meta.env[key]
    }
  } catch {}

  // 2. Check Node.js process.env (Server / CLI / Cron run)
  if (typeof process !== 'undefined' && process.env) {
    if (process.env[key]) return process.env[key]
    // Also check stripped version without VITE_ prefix (e.g. GROQ_API_KEY)
    const stripped = key.replace(/^VITE_/, '')
    if (process.env[stripped]) return process.env[stripped]
  }

  return null
}

export default {
  safeStorage,
  safeEnv,
}
