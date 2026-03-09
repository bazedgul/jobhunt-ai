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
    pro_monthly: import.meta.env.VITE_CHECKOUT_PRO_MONTHLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/pro-monthly',
    pro_yearly: import.meta.env.VITE_CHECKOUT_PRO_YEARLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/pro-yearly',
    master_monthly: import.meta.env.VITE_CHECKOUT_MASTER_MONTHLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/master-monthly',
    master_yearly: import.meta.env.VITE_CHECKOUT_MASTER_YEARLY || 'https://jobhuntai.lemonsqueezy.com/checkout/buy/master-yearly',
  },

  // Product IDs (get from LemonSqueezy dashboard)
  productIds: {
    pro_monthly: import.meta.env.VITE_PRODUCT_PRO_MONTHLY || '',
    pro_yearly: import.meta.env.VITE_PRODUCT_PRO_YEARLY || '',
    master_monthly: import.meta.env.VITE_PRODUCT_MASTER_MONTHLY || '',
    master_yearly: import.meta.env.VITE_PRODUCT_MASTER_YEARLY || '',
  },

  // Variant IDs (get from LemonSqueezy dashboard)
  variantIds: {
    pro_monthly: import.meta.env.VITE_VARIANT_PRO_MONTHLY || '',
    pro_yearly: import.meta.env.VITE_VARIANT_PRO_YEARLY || '',
    master_monthly: import.meta.env.VITE_VARIANT_MASTER_MONTHLY || '',
    master_yearly: import.meta.env.VITE_VARIANT_MASTER_YEARLY || '',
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
 * Plans configuration for UI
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
}
