// JobHunt AI Extension - Configuration

const CONFIG = {
  // Supabase credentials (same as dashboard)
  SUPABASE_URL: 'https://xcyyyowmsyaljrywacra.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjeXl5b3dtc3lhbGpyeXdhY3JhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI2OTU4NTMsImV4cCI6MjA4ODI3MTg1M30.-DnJlRAgZiEr23yenMOn4Vl111FsiD6ygr8RpBLm40Q',

  // Dashboard URL (where extension opens dashboard)
  DASHBOARD_URL: 'https://jobhunt-ai-eight.vercel.app',

  // AI Configuration for Interview Assistant
  // Groq is FREE & FAST - Get key from: https://console.groq.com/keys
  AI_PROVIDER: 'groq',
  GROQ_API_KEY: '', // Add your Groq API key here
  GROQ_MODEL: 'llama-3.3-70b-versatile',
  GROQ_API_URL: 'https://api.groq.com/openai/v1/chat/completions'
}

// Store config in chrome storage on load
if (typeof chrome !== 'undefined' && chrome.storage) {
  chrome.storage.local.set({
    supabaseUrl: CONFIG.SUPABASE_URL,
    supabaseAnonKey: CONFIG.SUPABASE_ANON_KEY,
    groqApiKey: CONFIG.GROQ_API_KEY,
    groqModel: CONFIG.GROQ_MODEL,
    groqApiUrl: CONFIG.GROQ_API_URL
  })
}

// Export for use in other scripts
if (typeof window !== 'undefined') {
  window.JOBHUNT_CONFIG = CONFIG
}
