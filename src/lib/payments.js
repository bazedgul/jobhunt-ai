/**
 * Payment Integration with LemonSqueezy
 *
 * Setup Instructions:
 * 1. Create account at https://lemonsqueezy.com
 * 2. Create a Store
 * 3. Create Products (Pro Monthly, Pro Yearly, Lifetime)
 * 4. Get your Store ID and API Key
 * 5. Add to .env:
 *    VITE_LEMONSQUEEZY_STORE_ID=your_store_id
 *    VITE_LEMONSQUEEZY_API_KEY=your_api_key
 * 6. Create Checkout Links for each product in LemonSqueezy dashboard
 */

// LemonSqueezy Configuration
const LEMONSQUEEZY_CONFIG = {
  storeId: import.meta.env.VITE_LEMONSQUEEZY_STORE_ID || '',
  apiKey: import.meta.env.VITE_LEMONSQUEEZY_API_KEY || '',

  // Replace these with your actual LemonSqueezy checkout URLs
  checkoutUrls: {
    // Individual plans
    pro_monthly: import.meta.env.VITE_CHECKOUT_PRO_MONTHLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/pro-monthly',
    pro_yearly: import.meta.env.VITE_CHECKOUT_PRO_YEARLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/pro-yearly',
    master_monthly: import.meta.env.VITE_CHECKOUT_MASTER_MONTHLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/master-monthly',
    master_yearly: import.meta.env.VITE_CHECKOUT_MASTER_YEARLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/master-yearly',
    // Organization team plans
    org_pro_monthly: import.meta.env.VITE_CHECKOUT_ORG_PRO_MONTHLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/org-pro-monthly',
    org_pro_yearly: import.meta.env.VITE_CHECKOUT_ORG_PRO_YEARLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/org-pro-yearly',
    org_master_monthly: import.meta.env.VITE_CHECKOUT_ORG_MASTER_MONTHLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/org-master-monthly',
    org_master_yearly: import.meta.env.VITE_CHECKOUT_ORG_MASTER_YEARLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/org-master-yearly',
  },

  // Product IDs (get from LemonSqueezy dashboard)
  productIds: {
    pro_monthly: import.meta.env.VITE_PRODUCT_PRO_MONTHLY || '',
    pro_yearly: import.meta.env.VITE_PRODUCT_PRO_YEARLY || '',
    master_monthly: import.meta.env.VITE_PRODUCT_MASTER_MONTHLY || '',
    master_yearly: import.meta.env.VITE_PRODUCT_MASTER_YEARLY || '',
    org_pro_monthly: import.meta.env.VITE_PRODUCT_ORG_PRO_MONTHLY || '',
    org_pro_yearly: import.meta.env.VITE_PRODUCT_ORG_PRO_YEARLY || '',
    org_master_monthly: import.meta.env.VITE_PRODUCT_ORG_MASTER_MONTHLY || '',
    org_master_yearly: import.meta.env.VITE_PRODUCT_ORG_MASTER_YEARLY || '',
  },

  // Variant IDs (get from LemonSqueezy dashboard)
  variantIds: {
    pro_monthly: import.meta.env.VITE_VARIANT_PRO_MONTHLY || '',
    pro_yearly: import.meta.env.VITE_VARIANT_PRO_YEARLY || '',
    master_monthly: import.meta.env.VITE_VARIANT_MASTER_MONTHLY || '',
    master_yearly: import.meta.env.VITE_VARIANT_MASTER_YEARLY || '',
    org_pro_monthly: import.meta.env.VITE_VARIANT_ORG_PRO_MONTHLY || '',
    org_pro_yearly: import.meta.env.VITE_VARIANT_ORG_PRO_YEARLY || '',
    org_master_monthly: import.meta.env.VITE_VARIANT_ORG_MASTER_MONTHLY || '',
    org_master_yearly: import.meta.env.VITE_VARIANT_ORG_MASTER_YEARLY || '',
  }
}

/**
 * Check if LemonSqueezy is configured
 */
export const isPaymentConfigured = () => {
  return Boolean(LEMONSQUEEZY_CONFIG.storeId && LEMONSQUEEZY_CONFIG.apiKey)
}

/**
 * Get checkout URL for a plan
 * @param {string} plan - 'pro_monthly', 'pro_yearly', or 'lifetime'
 * @param {object} options - Additional options like email, name
 * @returns {string} Checkout URL
 */
export const getCheckoutUrl = (plan, options = {}) => {
  const baseUrl = LEMONSQUEEZY_CONFIG.checkoutUrls[plan]

  if (!baseUrl) {
    console.error(`No checkout URL configured for plan: ${plan}`)
    return null
  }

  // Build URL with pre-filled data
  const params = new URLSearchParams()

  if (options.email) {
    params.set('checkout[email]', options.email)
  }
  if (options.name) {
    params.set('checkout[name]', options.name)
  }
  if (options.userId) {
    params.set('checkout[custom][user_id]', options.userId)
  }

  // Enable test mode in development
  if (import.meta.env.DEV) {
    params.set('checkout[test]', 'true')
  }

  const queryString = params.toString()
  return queryString ? `${baseUrl}?${queryString}` : baseUrl
}

/**
 * Open checkout in new window/tab
 * @param {string} plan - Plan to purchase
 * @param {object} options - User options
 */
export const openCheckout = (plan, options = {}) => {
  const url = getCheckoutUrl(plan, options)
  if (url) {
    window.open(url, '_blank')
  }
}

/**
 * Redirect to checkout
 * @param {string} plan - Plan to purchase
 * @param {object} options - User options
 */
export const redirectToCheckout = (plan, options = {}) => {
  const url = getCheckoutUrl(plan, options)
  if (url) {
    window.location.href = url
  }
}

/**
 * Get customer portal URL
 * Used for customers to manage their subscription
 */
export const getCustomerPortalUrl = () => {
  return `https://app.lemonsqueezy.com/my-orders`
}

/**
 * Individual Plans configuration for UI
 */
export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    period: null,
    features: [
      '10 jobs via extension',
      'Basic job tracking',
      'Application pipeline',
      'View analytics',
    ],
    limits: {
      jobs: 10,
      aiAnalysis: 0,
      coverLetters: 0,
    }
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: 9,
    period: 'month',
    trialDays: 7,
    features: [
      '50 jobs via extension',
      'AI Job Analysis (Groq)',
      'Cover Letter Generator',
      'Resume Matcher',
      'Google Calendar Sync',
      'Referral Network',
      'Market Insights',
      'Skill Gap Analysis',
      '7-day free trial',
    ],
    limits: {
      jobs: 50,
      aiAnalysis: -1, // unlimited
      coverLetters: -1,
    },
    aiModel: 'groq',
  },
  pro_yearly: {
    id: 'pro_yearly',
    name: 'Pro (Yearly)',
    price: 84, // $7/mo billed yearly
    period: 'year',
    features: [
      'Everything in Pro Monthly',
      '22% savings ($84/year)',
      'Annual billing',
    ],
    limits: {
      jobs: 50,
      aiAnalysis: -1,
      coverLetters: -1,
    },
    aiModel: 'groq',
  },
  master: {
    id: 'master',
    name: 'Master',
    price: 19,
    period: 'month',
    features: [
      'Unlimited jobs',
      'Premium AI (Claude/GPT-4)',
      'All Pro features',
      'Priority support',
      'Early access features',
      'API access',
    ],
    limits: {
      jobs: -1,
      aiAnalysis: -1,
      coverLetters: -1,
    },
    aiModel: 'premium',
  },
  master_yearly: {
    id: 'master_yearly',
    name: 'Master (Yearly)',
    price: 180, // $15/mo billed yearly
    period: 'year',
    features: [
      'Everything in Master Monthly',
      '21% savings ($180/year)',
      'Annual billing',
    ],
    limits: {
      jobs: -1,
      aiAnalysis: -1,
      coverLetters: -1,
    },
    aiModel: 'premium',
  }
}

/**
 * Organization Team Plans - Per Seat Pricing
 */
export const ORG_PLANS = {
  free: {
    id: 'org_free',
    name: 'Free Team',
    pricePerSeat: 0,
    period: null,
    minMembers: 1,
    maxMembers: 3,
    jobsPerMember: 20,
    features: [
      'Up to 3 team members',
      '20 shared jobs per member/month',
      'Basic team workspace',
      'Shared job board',
    ],
    limits: {
      aiAnalysis: false,
      coverLetters: false,
      resumeMatcher: false,
      teamAnalytics: false,
      activityHistory: 7, // days
      realtime: false,
    }
  },
  pro: {
    id: 'org_pro',
    name: 'Pro Team',
    pricePerSeat: 7,
    period: 'month',
    minMembers: 3,
    maxMembers: 10,
    jobsPerMember: 100,
    features: [
      '3-10 team members',
      '100 shared jobs per member/month',
      'Full Pro features for all members',
      'Team analytics dashboard',
      'Job assignment',
      'Real-time collaboration',
      '30-day activity history',
    ],
    limits: {
      aiAnalysis: true,
      coverLetters: true,
      resumeMatcher: true,
      teamAnalytics: true,
      activityHistory: 30,
      realtime: true,
    },
    aiModel: 'groq',
  },
  pro_yearly: {
    id: 'org_pro_yearly',
    name: 'Pro Team (Yearly)',
    pricePerSeat: 5.6, // $67/year per seat = $5.6/mo
    period: 'year',
    yearlyPrice: 67, // per seat per year
    minMembers: 3,
    maxMembers: 10,
    jobsPerMember: 100,
    features: [
      'Everything in Pro Team Monthly',
      '20% savings (billed yearly)',
    ],
    limits: {
      aiAnalysis: true,
      coverLetters: true,
      resumeMatcher: true,
      teamAnalytics: true,
      activityHistory: 30,
      realtime: true,
    },
    aiModel: 'groq',
  },
  master: {
    id: 'org_master',
    name: 'Master Team',
    pricePerSeat: 15,
    period: 'month',
    minMembers: 5,
    maxMembers: 30,
    jobsPerMember: -1, // unlimited
    features: [
      '5-30 team members',
      'Unlimited shared jobs',
      'Full Master features for all members',
      'Premium AI for all members',
      'Advanced team analytics',
      'Custom branding',
      'Data export & API access',
      'Priority support',
      'Unlimited activity history',
    ],
    limits: {
      aiAnalysis: true,
      coverLetters: true,
      resumeMatcher: true,
      teamAnalytics: true,
      activityHistory: -1, // unlimited
      realtime: true,
      customBranding: true,
      apiAccess: true,
      prioritySupport: true,
    },
    aiModel: 'premium',
  },
  master_yearly: {
    id: 'org_master_yearly',
    name: 'Master Team (Yearly)',
    pricePerSeat: 12, // $144/year per seat = $12/mo
    period: 'year',
    yearlyPrice: 144, // per seat per year
    minMembers: 5,
    maxMembers: 30,
    jobsPerMember: -1,
    features: [
      'Everything in Master Team Monthly',
      '20% savings (billed yearly)',
    ],
    limits: {
      aiAnalysis: true,
      coverLetters: true,
      resumeMatcher: true,
      teamAnalytics: true,
      activityHistory: -1,
      realtime: true,
      customBranding: true,
      apiAccess: true,
      prioritySupport: true,
    },
    aiModel: 'premium',
  }
}

/**
 * Discounts for existing individual subscribers
 */
export const ORG_DISCOUNTS = {
  // Current individual plan -> discount on org plan
  pro: {
    org_pro: 0.25, // 25% off Pro Team if user has Pro individual
    org_master: 0.15, // 15% off Master Team
  },
  master: {
    org_pro: 0.30, // 30% off Pro Team if user has Master individual
    org_master: 0.30, // 30% off Master Team
  }
}

/**
 * Calculate organization plan price
 * @param {string} plan - 'pro', 'master', etc.
 * @param {number} members - Number of team members
 * @param {string} userPlan - User's current individual plan for discount
 * @returns {object} Price details
 */
export const calculateOrgPrice = (plan, members, userPlan = 'free') => {
  const orgPlan = ORG_PLANS[plan]
  if (!orgPlan) return null

  const basePrice = orgPlan.pricePerSeat * members
  let discount = 0

  // Apply discount if user has individual subscription
  if (userPlan && ORG_DISCOUNTS[userPlan]) {
    discount = ORG_DISCOUNTS[userPlan][`org_${plan}`] || 0
  }

  const discountAmount = basePrice * discount
  const finalPrice = basePrice - discountAmount

  return {
    basePrice: basePrice.toFixed(2),
    discount: discount * 100, // percentage
    discountAmount: discountAmount.toFixed(2),
    finalPrice: finalPrice.toFixed(2),
    pricePerSeat: (finalPrice / members).toFixed(2),
    period: orgPlan.period,
    isYearly: orgPlan.period === 'year',
    yearlyTotal: orgPlan.period === 'year' ? (finalPrice).toFixed(2) : (finalPrice * 12).toFixed(2)
  }
}

/**
 * Get checkout URL for organization plan
 * @param {string} plan - 'pro', 'master', etc.
 * @param {number} members - Number of seats
 * @param {object} options - Additional options
 */
export const getOrgCheckoutUrl = (plan, members, options = {}) => {
  const planKey = `org_${plan}_${options.yearly ? 'yearly' : 'monthly'}`
  const baseUrl = LEMONSQUEEZY_CONFIG.checkoutUrls[planKey]

  if (!baseUrl) {
    console.error(`No checkout URL configured for org plan: ${planKey}`)
    return null
  }

  const params = new URLSearchParams()

  // Quantity (number of seats)
  params.set('checkout[quantity]', members.toString())

  if (options.email) {
    params.set('checkout[email]', options.email)
  }
  if (options.name) {
    params.set('checkout[name]', options.name)
  }
  if (options.userId) {
    params.set('checkout[custom][user_id]', options.userId)
  }
  if (options.orgId) {
    params.set('checkout[custom][org_id]', options.orgId)
  }
  if (options.orgName) {
    params.set('checkout[custom][org_name]', options.orgName)
  }

  // Apply discount code if user has individual subscription
  if (options.discountCode) {
    params.set('checkout[discount_code]', options.discountCode)
  }

  // Enable test mode in development
  if (import.meta.env.DEV) {
    params.set('checkout[test]', 'true')
  }

  const queryString = params.toString()
  return queryString ? `${baseUrl}?${queryString}` : baseUrl
}

/**
 * Open organization checkout
 */
export const openOrgCheckout = (plan, members, options = {}) => {
  const url = getOrgCheckoutUrl(plan, members, options)
  if (url) {
    window.open(url, '_blank')
  }
}

/**
 * Check if user has active subscription
 * This should be called after webhook updates user metadata in Supabase
 */
export const checkSubscription = async (userId) => {
  // In a real implementation, this would check Supabase for subscription status
  // The webhook from LemonSqueezy would update user's subscription_status in DB

  try {
    // TODO: Implement actual check against Supabase
    // const { data, error } = await supabase
    //   .from('user_subscriptions')
    //   .select('*')
    //   .eq('user_id', userId)
    //   .single()

    return {
      isActive: false,
      plan: 'free',
      expiresAt: null,
      trialEndsAt: null,
    }
  } catch (error) {
    console.error('Error checking subscription:', error)
    return {
      isActive: false,
      plan: 'free',
      expiresAt: null,
      trialEndsAt: null,
    }
  }
}

/**
 * Start free trial
 * Creates a trial period for the user
 */
export const startFreeTrial = async (userId) => {
  const trialDays = 7
  const trialEndsAt = new Date()
  trialEndsAt.setDate(trialEndsAt.getDate() + trialDays)

  // TODO: Save to Supabase
  // await supabase
  //   .from('user_subscriptions')
  //   .upsert({
  //     user_id: userId,
  //     plan: 'pro_trial',
  //     trial_ends_at: trialEndsAt.toISOString(),
  //   })

  return {
    success: true,
    trialEndsAt: trialEndsAt.toISOString(),
  }
}

export default {
  isPaymentConfigured,
  getCheckoutUrl,
  openCheckout,
  redirectToCheckout,
  getCustomerPortalUrl,
  checkSubscription,
  startFreeTrial,
  PLANS,
  ORG_PLANS,
  ORG_DISCOUNTS,
  calculateOrgPrice,
  getOrgCheckoutUrl,
  openOrgCheckout,
}
