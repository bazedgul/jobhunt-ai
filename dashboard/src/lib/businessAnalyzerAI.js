/**
 * Business Analyzer AI
 * Analyzes client businesses for pain points and opportunities
 * Used in Freelancing/Client Hunter feature
 */

import { aiJSON } from './ai/aiClient'

// =====================================================
// SENDER PROFILE - Your personal/business details
// =====================================================
export const SENDER_PROFILE = {
  name: 'Bazed Gul',
  business_name: 'Digital Solutions',
  role: 'Full-Stack Developer & Digital Consultant',

  // What you offer
  services: [
    'Professional Website Design & Development',
    'E-commerce & Online Ordering Systems',
    'SEO & Google Rankings',
    'Social Media Management',
    'Google My Business Optimization',
    'POS Systems Integration',
    'Online Booking Systems',
    'Email Marketing Setup',
  ],

  // Your value proposition
  value_prop: 'I help local businesses get more customers through professional online presence and modern web solutions',

  // Experience/credibility
  credibility: '5+ years helping local businesses grow online with custom web solutions',

  // Contact info
  email: 'bazedmmii@gmail.com',
  phone: '+923100933994',
  whatsapp: '+923100933994',
  portfolio: 'https://bazed-portfolio.vercel.app/',
  linkedin: '', // Add your LinkedIn URL if you have one

  // Signature style
  signature_style: 'professional', // professional, friendly, minimal
}

// Function to get sender profile - ALWAYS uses hardcoded profile
// This ensures correct contact details are always used
export const getSenderProfile = () => {
  // Always return the hardcoded profile with your actual details
  // This prevents old cached data from overriding your info
  return SENDER_PROFILE
}

// Save custom profile (for future settings page)
export const saveSenderProfile = (profile) => {
  try {
    localStorage.setItem('freelancing_sender_profile', JSON.stringify(profile))
    return true
  } catch (e) {
    console.error('Error saving sender profile:', e)
    return false
  }
}

// Clear old cached profile on module load (browser only)
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('freelancing_sender_profile')
  } catch (e) {
    // Ignore errors
  }
}

/**
 * Build a professional signature block
 */
const buildSignatureBlock = (sender) => {
  const lines = ['Best Regards,', sender.name]

  if (sender.role) {
    lines.push(sender.role)
  }

  if (sender.email) {
    lines.push(`📧 ${sender.email}`)
  }

  if (sender.phone || sender.whatsapp) {
    lines.push(`📱 ${sender.whatsapp || sender.phone} (WhatsApp)`)
  }

  if (sender.portfolio) {
    lines.push(`🌐 ${sender.portfolio}`)
  }

  if (sender.linkedin) {
    lines.push(`💼 ${sender.linkedin}`)
  }

  return lines.join('\n')
}

// Country to Language mapping
const COUNTRY_LANGUAGE_MAP = {
  // English
  'usa': 'English',
  'united states': 'English',
  'us': 'English',
  'uk': 'English',
  'united kingdom': 'English',
  'england': 'English',
  'australia': 'English',
  'canada': 'English',
  'new zealand': 'English',
  'ireland': 'English',

  // German
  'germany': 'German',
  'deutschland': 'German',
  'austria': 'German',
  'österreich': 'German',
  'switzerland': 'German', // Could be French/Italian too
  'schweiz': 'German',

  // French
  'france': 'French',
  'belgium': 'French',
  'luxembourg': 'French',

  // Spanish
  'spain': 'Spanish',
  'españa': 'Spanish',
  'mexico': 'Spanish',
  'argentina': 'Spanish',
  'colombia': 'Spanish',
  'chile': 'Spanish',
  'peru': 'Spanish',

  // Polish
  'poland': 'Polish',
  'polska': 'Polish',

  // Italian
  'italy': 'Italian',
  'italia': 'Italian',

  // Portuguese
  'portugal': 'Portuguese',
  'brazil': 'Portuguese',
  'brasil': 'Portuguese',

  // Dutch
  'netherlands': 'Dutch',
  'holland': 'Dutch',
  'nederland': 'Dutch',

  // Arabic
  'saudi arabia': 'Arabic',
  'uae': 'Arabic',
  'united arab emirates': 'Arabic',
  'dubai': 'Arabic',
  'qatar': 'Arabic',
  'kuwait': 'Arabic',
  'egypt': 'Arabic',

  // Hindi/English
  'india': 'English', // Business English common
  'pakistan': 'English', // Business English common

  // Turkish
  'turkey': 'Turkish',
  'türkiye': 'Turkish',

  // Russian
  'russia': 'Russian',
  'россия': 'Russian',

  // Chinese
  'china': 'Chinese',
  'hong kong': 'Chinese',
  'taiwan': 'Chinese',

  // Japanese
  'japan': 'Japanese',

  // Korean
  'south korea': 'Korean',
  'korea': 'Korean',

  // Swedish
  'sweden': 'Swedish',

  // Norwegian
  'norway': 'Norwegian',

  // Danish
  'denmark': 'Danish',

  // Finnish
  'finland': 'Finnish',

  // Greek
  'greece': 'Greek',

  // Czech
  'czech republic': 'Czech',
  'czechia': 'Czech',

  // Romanian
  'romania': 'Romanian',

  // Hungarian
  'hungary': 'Hungarian',
}

/**
 * Detect language from client location
 * @param {string} location - Client's location string
 * @returns {Object} - { language, country, isEnglish }
 */
export const detectLanguageFromLocation = (location) => {
  if (!location) return { language: 'English', country: 'Unknown', isEnglish: true }

  const locationLower = location.toLowerCase()

  // Check each country in the map
  for (const [country, language] of Object.entries(COUNTRY_LANGUAGE_MAP)) {
    if (locationLower.includes(country)) {
      return {
        language,
        country: country.charAt(0).toUpperCase() + country.slice(1),
        isEnglish: language === 'English'
      }
    }
  }

  // Check for common city names to detect country
  const cityCountryMap = {
    'new york': 'English', 'los angeles': 'English', 'chicago': 'English', 'houston': 'English',
    'london': 'English', 'manchester': 'English', 'birmingham': 'English', 'liverpool': 'English',
    'sydney': 'English', 'melbourne': 'English', 'brisbane': 'English',
    'toronto': 'English', 'vancouver': 'English', 'montreal': 'French',
    'berlin': 'German', 'munich': 'German', 'hamburg': 'German', 'frankfurt': 'German', 'köln': 'German',
    'paris': 'French', 'lyon': 'French', 'marseille': 'French',
    'madrid': 'Spanish', 'barcelona': 'Spanish', 'valencia': 'Spanish',
    'warsaw': 'Polish', 'krakow': 'Polish', 'kraków': 'Polish', 'gdansk': 'Polish', 'wroclaw': 'Polish',
    'rome': 'Italian', 'milan': 'Italian', 'milano': 'Italian', 'napoli': 'Italian',
    'amsterdam': 'Dutch', 'rotterdam': 'Dutch',
    'lisbon': 'Portuguese', 'porto': 'Portuguese',
    'moscow': 'Russian', 'saint petersburg': 'Russian',
    'istanbul': 'Turkish', 'ankara': 'Turkish',
    'tokyo': 'Japanese', 'osaka': 'Japanese',
    'seoul': 'Korean', 'busan': 'Korean',
    'beijing': 'Chinese', 'shanghai': 'Chinese',
    'dubai': 'Arabic', 'abu dhabi': 'Arabic', 'riyadh': 'Arabic',
    'stockholm': 'Swedish', 'gothenburg': 'Swedish',
    'oslo': 'Norwegian', 'bergen': 'Norwegian',
    'copenhagen': 'Danish',
    'helsinki': 'Finnish',
    'athens': 'Greek',
    'prague': 'Czech',
    'budapest': 'Hungarian',
    'bucharest': 'Romanian',
  }

  for (const [city, language] of Object.entries(cityCountryMap)) {
    if (locationLower.includes(city)) {
      return {
        language,
        country: city.charAt(0).toUpperCase() + city.slice(1),
        isEnglish: language === 'English'
      }
    }
  }

  // Default to English
  return { language: 'English', country: 'Unknown', isEnglish: true }
}

/**
 * Analyze a client's business based on available information
 * @param {Object} client - Client data
 * @returns {Promise<Object>} - Analysis result
 */
export const analyzeClientBusiness = async (client) => {
  // Detect language from location
  const { language, country } = detectLanguageFromLocation(client.location)
  const prompt = buildAnalysisPrompt(client, language, country)

  try {
    const analysis = await aiJSON({
      feature: 'businessAnalysis',
      messages: [
        {
          role: 'system',
          content: `You are a business analyst specializing in digital presence for small businesses.
Your job is to identify SPECIFIC things that are MISSING or BROKEN for a business.

Be VERY SPECIFIC about what's missing. Examples:
- "No website at all" or "Website exists but no online ordering"
- "No Google My Business listing" or "GMB exists but outdated"
- "No social media presence" or "Facebook page inactive for 6+ months"
- "No SEO - not ranking for '[industry] near me'"
- "No email marketing or newsletter"
- "No online booking/reservation system"
- "Website not mobile-friendly"
- "No customer reviews strategy"

Focus on things a freelancer can FIX and SELL as services.
Always respond in valid JSON format.
Be direct and specific - no fluff.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      maxTokens: 2500,
    })

    return {
      success: true,
      data: {
        ...analysis,
        analyzed_at: new Date().toISOString(),
        analysis_type: 'basic',
        detected_language: language,
        detected_country: country
      }
    }
  } catch (error) {
    console.error('Business analysis error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Build the analysis prompt from client data
 */
const buildAnalysisPrompt = (client, language, country) => {
  const sections = []

  sections.push(`Analyze this ${client.industry || 'business'} from ${country || 'unknown location'} and identify what's MISSING or BROKEN:`)
  sections.push(`**Detected Language:** ${language} (for reference)`)
  sections.push(``)
  sections.push(`**Business:** ${client.company_name || 'Unknown'}`)
  sections.push(`**Industry:** ${client.industry || 'Unknown'}`)

  if (client.business_size) {
    sections.push(`**Size:** ${client.business_size}`)
  }

  if (client.location) {
    sections.push(`**Location:** ${client.location}`)
  }

  if (client.website) {
    sections.push(`**Website:** ${client.website} (EXISTS - check if it's good)`)
  } else {
    sections.push(`**Website:** NO WEBSITE FOUND`)
  }

  if (client.linkedin_url) {
    sections.push(`**LinkedIn:** ${client.linkedin_url}`)
  }

  if (client.google_maps_url) {
    sections.push(`**Google Maps:** Has listing`)
  }

  if (client.phone) {
    sections.push(`**Phone:** ${client.phone}`)
  }

  if (client.notes) {
    sections.push(`**Notes:** ${client.notes}`)
  }

  sections.push(``)
  sections.push(`Based on this ${client.industry || 'business'}, identify:
1. What digital assets are COMPLETELY MISSING?
2. What EXISTS but is probably BAD/OUTDATED?
3. What would give them the BIGGEST ROI to fix?

For a ${client.industry || 'local business'}, think about:
- Do they have a website? Is it modern/mobile-friendly?
- Do they have online ordering/booking/reservation? (critical for restaurants, salons, etc.)
- Are they on Google Maps with good reviews?
- Do they have active social media?
- Are they doing any SEO? Can people find them searching "[service] near me"?
- Do they have email marketing?
- Do they have a customer review strategy?

Respond in this JSON format:
{
  "website_score": <1-10, 1 if no website>,
  "website_status": "none" | "basic" | "outdated" | "good",
  "what_exists": [
    "<thing they have>",
    "<another thing>"
  ],
  "whats_missing": [
    {
      "item": "<specific thing missing like 'Online Ordering System'>",
      "why_critical": "<1 sentence why this hurts their business>",
      "fix_cost": "<estimated cost range like '$300-$500'>"
    }
  ],
  "whats_broken": [
    {
      "item": "<thing that exists but is bad>",
      "problem": "<what's wrong with it>",
      "fix_cost": "<estimated cost>"
    }
  ],
  "pain_points": [
    {
      "issue": "<specific problem>",
      "impact": "high|medium|low",
      "description": "<how this is costing them money/customers>"
    }
  ],
  "opportunities": [
    {
      "service": "<service you can sell>",
      "priority": "high|medium|low",
      "description": "<what you'll build/fix>",
      "estimated_value": {
        "min": <number>,
        "max": <number>,
        "currency": "USD"
      }
    }
  ],
  "suggested_approach": {
    "lead_with": "<the ONE thing to mention first - their biggest pain>",
    "hook": "<attention-grabbing opening line>",
    "angle": "<your selling strategy>",
    "cta": "<specific call to action>"
  },
  "industry_insights": "<what customers in this industry expect digitally>",
  "quick_wins": ["<easy first project>", "<another quick win>"],
  "competitor_advantage": "<what competitors probably have that they don't>"
}`)

  return sections.join('\n')
}

/**
 * Generate a personalized email based on analysis
 * @param {Object} client - Client data
 * @param {Object} analysis - Previous analysis result
 * @param {string} templateType - Type of email (cold_outreach, follow_up, etc.)
 * @param {boolean} useOriginLanguage - If true, use client's origin language; if false, use English
 * @returns {Promise<Object>} - Generated email
 */
export const generateOutreachEmail = async (client, analysis, templateType = 'cold_outreach', useOriginLanguage = false) => {
  // Get sender profile
  const sender = getSenderProfile()

  // Detect language from client location
  const detected = detectLanguageFromLocation(client.location)

  // Use English by default, or origin language if requested
  const language = useOriginLanguage ? detected.language : 'English'
  const country = detected.country
  const isEnglish = language === 'English'

  // Build detailed issue list from analysis
  const missingItems = analysis?.whats_missing || []
  const brokenItems = analysis?.whats_broken || []
  const opportunities = analysis?.opportunities || []
  const painPoints = analysis?.pain_points || []

  // Build issues summary
  const issuesSummary = missingItems.map(m =>
    `• ${m.item}: ${m.why_critical} (Can fix for ~${m.fix_cost || '$300-500'})`
  ).join('\n')

  const brokenSummary = brokenItems.map(b =>
    `• ${b.item}: ${b.problem}`
  ).join('\n')

  // Services the sender offers that match client needs
  const relevantServices = sender.services.slice(0, 4).join(', ')

  // Language instruction
  const languageInstruction = isEnglish
    ? ''
    : `\n\n**CRITICAL: Write the ENTIRE email in ${language}.**
The client is from ${country}. Subject line AND body must be in ${language}.`

  const templateInstructions = {
    cold_outreach: `Write a PROFESSIONAL outreach email (150-200 words) that:

**STRUCTURE:**
1. **Opening (1-2 lines):** Personal observation about THEIR specific business
2. **Their Problems (3-4 lines):** List 2-3 SPECIFIC issues you found with their business
3. **Impact (1-2 lines):** How these issues are costing them customers/money
4. **Your Solution (2-3 lines):** How you can help fix these specific problems
5. **Your Intro (2-3 lines):** Brief intro about yourself and what you do
6. **CTA (1-2 lines):** Soft call to action (free consultation, quick call)
7. **Professional Signature:** Name, role, contact

**TONE:** Professional consultant who genuinely wants to help, NOT a pushy salesperson.
- Be specific, not generic
- Show you've done research
- Don't be desperate or salesy
- Don't use "I hope this email finds you well"

**AVOID:** Spam words like "FREE!!!", "ACT NOW", "LIMITED TIME"${languageInstruction}`,

    follow_up: `Write a professional follow-up email (100-120 words) that:
1. References the first email professionally
2. Adds ONE new valuable insight about their business
3. Reiterates how you can help with specific issues
4. Makes it easy to respond
5. Includes professional signature

Don't be pushy or desperate. Be helpful and professional.${languageInstruction}`,

    meeting_request: `Write a professional meeting request (120-150 words) that:
1. States a specific reason for the call based on their issues
2. Shows you've done research on their business
3. Mentions 2-3 specific things you want to discuss
4. Offers flexible timing
5. Includes professional signature${languageInstruction}`,

    proposal: `Write a professional proposal introduction email (150-180 words) that:
1. Summarizes the specific issues you discussed
2. Outlines the solutions you're proposing
3. Highlights the business benefits
4. Mentions next steps
5. Includes professional signature${languageInstruction}`,

    thank_you: `Write a professional thank you email (80-100 words) that:
1. Thanks them for their time
2. Recaps 1-2 key points discussed
3. States the clear next step
4. Includes professional signature${languageInstruction}`
  }

  const prompt = `Generate a ${templateType.replace('_', ' ')} email.

=== CLIENT INFORMATION ===
**Business Name:** ${client.company_name}
**Contact Person:** ${client.owner_name || 'Business Owner'}
**Industry:** ${client.industry || 'Local Business'}
**Location:** ${client.location || 'Unknown'}
**Country:** ${country}
**Email Language:** ${language}

=== PROBLEMS FOUND (BE SPECIFIC ABOUT THESE) ===
**What's MISSING from their business:**
${issuesSummary || '- Need to identify specific digital gaps'}

**What's BROKEN/Outdated:**
${brokenSummary || '- Need to identify specific issues'}

**Main Pain Point:** ${painPoints[0]?.issue || 'Limited online presence'}
**Biggest Opportunity:** ${opportunities[0]?.service || 'Digital presence improvement'}

=== ABOUT THE SENDER (include in email signature) ===
**Name:** ${sender.name}
**Role:** ${sender.role}
**Business:** ${sender.business_name}
**Services Offered:** ${relevantServices}
**Value Proposition:** ${sender.value_prop}
**Credibility:** ${sender.credibility}
${sender.email ? `**Email:** ${sender.email}` : ''}
${sender.phone ? `**Phone/WhatsApp:** ${sender.phone}` : ''}
${sender.portfolio ? `**Portfolio:** ${sender.portfolio}` : ''}
${sender.linkedin ? `**LinkedIn:** ${sender.linkedin}` : ''}

**IMPORTANT: Include a professional signature at the end with:**
- Best Regards,
- Name
- Role
- Email
- WhatsApp/Phone number
- Portfolio link

=== EMAIL INSTRUCTIONS ===
${templateInstructions[templateType] || templateInstructions.cold_outreach}

=== OUTPUT FORMAT ===
Respond in JSON:
{
  "subject": "<Professional, specific subject line - NOT spammy>",
  "body": "<Full email body with proper formatting, paragraphs, and signature>",
  "language": "${language}",
  "notes": "<Tips for the sender (in English) - best time to send, follow-up timing, etc.>"
}`

  try {
    const email = await aiJSON({
      feature: 'businessAnalysis',
      messages: [
        {
          role: 'system',
          content: `You are a professional business consultant writing personalized outreach emails.
${!isEnglish ? `CRITICAL: Write the ENTIRE email in ${language} because the client is from ${country}.` : ''}

Your emails are:
- PROFESSIONAL: Sound like a real consultant, not a mass email
- SPECIFIC: Reference THEIR actual business issues (no website, no online ordering, etc.)
- VALUABLE: Show how fixing these issues will get them more customers
- PERSONAL: Include sender's intro and credentials
- STRUCTURED: Clear paragraphs, proper formatting, professional signature

**Format Rules:**
- Use proper paragraph breaks (double line breaks between sections)
- Start with a personalized observation about THEIR business
- List their specific issues clearly
- Explain how YOU can help
- End with a COMPLETE professional signature block that includes:
  * "Best Regards," or "Warm Regards,"
  * Full name (from sender info)
  * Role/Title
  * Email address
  * Phone/WhatsApp number
  * Portfolio website link

**Subject Line Rules:**
- Be specific to their business or issue
- No spam words (FREE, ACT NOW, URGENT)
- Create curiosity without being clickbait
- Examples:
  - "Quick question about ${client.company_name}'s online ordering"
  - "Noticed something about your website"
  - "Idea for ${client.company_name}"

**Bad Examples to AVOID:**
- "I help businesses grow" (too generic)
- "I hope this finds you well" (cliché)
- "I came across your business" (sounds like mass email)
- "LIMITED TIME OFFER!!!" (spammy)

**Good Examples:**
- "I was looking at ${client.company_name}'s Google listing and noticed..."
- "As a ${client.industry || 'local business'} owner, you know how important..."

Respond in valid JSON format.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      maxTokens: 1500,
    })

    // Build correct signature block with actual details
    const signatureBlock = buildSignatureBlock(sender)

    // ALWAYS replace/fix the signature to ensure correct contact info
    let finalBody = email.body || ''

    // Remove any existing signature (after "regards" variations)
    const signaturePatterns = [
      /Best regards,[\s\S]*$/i,
      /Warm regards,[\s\S]*$/i,
      /Kind regards,[\s\S]*$/i,
      /Regards,[\s\S]*$/i,
      /Sincerely,[\s\S]*$/i,
      /Best,[\s\S]*$/i,
    ]

    for (const pattern of signaturePatterns) {
      if (pattern.test(finalBody)) {
        finalBody = finalBody.replace(pattern, '').trim()
        break
      }
    }

    // Always append the correct signature
    finalBody = finalBody + '\n\n' + signatureBlock

    return {
      success: true,
      data: {
        ...email,
        body: finalBody,
        detected_language: language,
        detected_country: country
      }
    }
  } catch (error) {
    console.error('Email generation error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Get industry-specific insights
 * @param {string} industry - Industry name
 * @returns {Promise<Object>} - Industry insights
 */
export const getIndustryInsights = async (industry) => {
  const prompt = `For a ${industry} business, what digital things do customers EXPECT in 2024?

Respond in JSON:
{
  "must_haves": ["<thing every ${industry} needs>"],
  "nice_to_haves": ["<bonus features>"],
  "common_missing": ["<what most small ${industry} businesses lack>"],
  "typical_budget": {
    "website": { "min": <number>, "max": <number> },
    "monthly_marketing": { "min": <number>, "max": <number> }
  },
  "buying_triggers": ["<when they decide to invest in digital>"],
  "decision_makers": ["<who makes buying decisions>"],
  "best_pitch_angle": "<what resonates most with ${industry} owners>"
}`

  try {
    const insights = await aiJSON({
      feature: 'businessAnalysis',
      messages: [
        {
          role: 'system',
          content: 'You are a B2B sales expert. Give practical, specific insights. JSON format only.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      maxTokens: 1000,
    })

    return {
      success: true,
      data: insights
    }
  } catch (error) {
    console.error('Industry insights error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

export default {
  analyzeClientBusiness,
  generateOutreachEmail,
  getIndustryInsights,
  getSenderProfile,
  saveSenderProfile,
  SENDER_PROFILE,
  detectLanguageFromLocation
}
